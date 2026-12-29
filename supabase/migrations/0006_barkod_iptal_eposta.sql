-- Müşteri e-postası, kargo barkodu ve bayinin kargo oluşturulana kadar iptal edebilmesi.
alter table public.siparisler add column eposta text not null default '' check (length(eposta) <= 160);
alter table public.kargolar add column barkod text not null default '';

drop function public.siparis_olustur(uuid, bigint, jsonb, text, text, text, text, text, text, bigint);
create function public.siparis_olustur(p_anahtar uuid, p_gorulen bigint, p_kalemler jsonb, p_musteri text, p_telefon text, p_il text, p_ilce text, p_adres text, p_not text default '', p_satis bigint default null, p_eposta text default '')
returns bigint language plpgsql security definer set search_path = '' as $$
declare u public.uyeler; oid bigint; sahip uuid; r record; f bigint; ara bigint := 0; kargo bigint; sinir bigint; top bigint; kalem jsonb := '[]'; kz bigint := ozel.ayar_tl('urun_kazanc'); kar bigint := 0;
begin
  select * into u from public.uyeler where id = auth.uid() and durum = 'aktif' and rol = 'bayi' for update;
  if not found then raise exception 'Hesabınız aktif değil.'; end if;
  select id, bayi into oid, sahip from public.siparisler where anahtar = p_anahtar;
  if found then
    if sahip <> u.id then raise exception 'Form geçersiz. Sayfayı yenileyin.'; end if;
    return oid;
  end if;
  if jsonb_typeof(p_kalemler) is distinct from 'array' or jsonb_array_length(p_kalemler) not between 1 and 200 then raise exception 'Sepete en az bir ürün ekleyin.'; end if;
  if coalesce(trim(p_musteri),'') = '' or coalesce(trim(p_il),'') = '' or coalesce(trim(p_ilce),'') = '' or coalesce(trim(p_adres),'') = '' then raise exception 'Müşteri adı, il, ilçe ve adres alanlarını doldurun.'; end if;
  if coalesce(p_telefon,'') !~ '^0[2-5][0-9]{9}$' then raise exception 'Müşteri telefonunu kontrol edin.'; end if;

  if coalesce(trim(p_eposta),'') <> '' and trim(p_eposta) !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then raise exception 'Müşterinin e-posta adresini kontrol edin.'; end if;

  perform 1 from public.urunler where id in (select (x->>'urun')::bigint from jsonb_array_elements(p_kalemler) x) order by id for update;
  for r in select k.urun, k.adet, p.ad, p.kod, p.onerilen, p.stok, p.aktif
           from (select (x->>'urun')::bigint urun, sum((x->>'adet')::int) adet, min((x->>'adet')::int) enaz from jsonb_array_elements(p_kalemler) x group by 1) k
           left join public.urunler p on p.id = k.urun where k.enaz > 0 order by k.urun
  loop
    if r.ad is null or not r.aktif then raise exception 'Sepetteki bir ürün artık satışta değil. Sayfayı yenileyin.'; end if;
    if r.stok < r.adet then raise exception '“%” için stok yetersiz. Kalan: % adet.', r.ad, r.stok; end if;
    f := r.onerilen - kz;
    if f <= 0 then raise exception '“%” için fiyat tanımlı değil. Bizimle iletişime geçin.', r.ad; end if;
    f := f - (f * u.iskonto + 50) / 100;
    ara := ara + f * r.adet;
    kar := kar + (r.onerilen - f) * r.adet;
    kalem := kalem || jsonb_build_object('urun', r.urun, 'ad', r.ad, 'kod', r.kod, 'adet', r.adet, 'fiyat', f);
  end loop;
  if jsonb_array_length(kalem) = 0 then raise exception 'Sepete en az bir ürün ekleyin.'; end if;

  if ara < ozel.ayar_tl('min_siparis') then raise exception 'En düşük sipariş tutarı %.', ozel.tl(ozel.ayar_tl('min_siparis')); end if;
  sinir := ozel.ayar_tl('kargo_bedava');
  kargo := case when sinir > 0 and ara >= sinir then 0 else ozel.ayar_tl('kargo_ucret') end;
  top := ara + kargo;
  if top is distinct from p_gorulen then raise exception 'Fiyatlar güncellendi, yeni toplam %. Sayfayı yenileyip kontrol edin.', ozel.tl(top); end if;
  if u.bakiye < top then raise exception 'Bakiyeniz yetersiz. Bu sipariş için % daha yüklemeniz gerekiyor.', ozel.tl(top - u.bakiye); end if;

  insert into public.siparisler (bayi, anahtar, musteri, telefon, il, ilce, adres, notu, ara_toplam, kargo_ucreti, toplam, satis, kazanc, eposta)
    values (u.id, p_anahtar, trim(p_musteri), p_telefon, trim(p_il), trim(p_ilce), trim(p_adres), trim(coalesce(p_not,'')), ara, kargo, top, p_satis, kar, trim(coalesce(p_eposta,''))) returning id into oid;
  insert into public.siparis_kalemleri (siparis, urun, ad, kod, adet, fiyat)
    select oid, (x->>'urun')::bigint, x->>'ad', x->>'kod', (x->>'adet')::int, (x->>'fiyat')::bigint from jsonb_array_elements(kalem) x;
  update public.urunler p set stok = p.stok - (x->>'adet')::int from jsonb_array_elements(kalem) x where p.id = (x->>'urun')::bigint;
  insert into public.siparis_gecmisi (siparis, durum, yapan) values (oid, 'yeni', u.id);
  perform ozel.bakiye_isle(u.id, -top, 'Sipariş #' || oid, oid);
  return oid;
end $$;
revoke execute on function public.siparis_olustur(uuid, bigint, jsonb, text, text, text, text, text, text, bigint, text) from public, anon, authenticated;
grant execute on function public.siparis_olustur(uuid, bigint, jsonb, text, text, text, text, text, text, bigint, text) to authenticated;

create or replace function public.kargo_yaz(p_gonderi text, p jsonb, p_hazir boolean default false) returns void language plpgsql security definer set search_path = '' as $$
declare k public.kargolar; d text; yeni text; t timestamptz := (p->>'tarih')::timestamptz; ilerle boolean;
begin
  select siparis into k.siparis from public.kargolar where gonderi_id = p_gonderi;
  if not found then return; end if;
  select durum into d from public.siparisler where id = k.siparis for update;
  select * into k from public.kargolar where gonderi_id = p_gonderi for update;
  if not found or (k.asama <> 'hazir' and not p_hazir) then return; end if;
  ilerle := coalesce(p->>'kod','') <> '' and not (k.kod in ('DELIVERED','RETURNED') and p->>'kod' not in ('DELIVERED','RETURNED')) and not (k.kod_tarihi is not null and t is not null and t < k.kod_tarihi);
  update public.kargolar set asama = 'hazir', guncel = now(),
    firma = coalesce(nullif(p->>'firma',''), firma), takip_no = coalesce(nullif(p->>'takip_no',''), takip_no),
    takip_url = coalesce(nullif(p->>'takip_url',''), takip_url), etiket_url = coalesce(nullif(p->>'etiket_url',''), etiket_url),
    barkod = coalesce(nullif(p->>'barkod',''), barkod),
    kod = case when ilerle then p->>'kod' else kod end, altkod = case when ilerle then coalesce(p->>'altkod','') else altkod end,
    detay = case when ilerle then coalesce(p->>'detay','') else detay end, konum = case when ilerle then coalesce(p->>'konum','') else konum end,
    kod_tarihi = case when ilerle then coalesce(t, kod_tarihi) else kod_tarihi end
    where siparis = k.siparis returning * into k;
  if d = 'iptal' then return; end if;
  update public.siparisler set kargo_firma = left(k.firma, 60), takip_no = coalesce(nullif(left(k.takip_no, 80),''), public.siparisler.takip_no) where id = k.siparis;
  yeni := case when k.kod = 'DELIVERED' and d <> 'teslim' then 'teslim' when k.kod in ('TRANSIT','FAILURE','RETURNED') and d in ('yeni','hazirlaniyor') then 'kargoda' end;
  if yeni is not null then
    update public.siparisler set durum = yeni where id = k.siparis;
    insert into public.siparis_gecmisi (siparis, durum) values (k.siparis, yeni);
  end if;
end $$;

create or replace function public.siparis_iptal(p_id bigint, p_neden text default '', p_stok boolean default true)
returns void language plpgsql security definer set search_path = '' as $$
declare s public.siparisler; y boolean := ozel.yonetici();
begin
  if not ozel.aktif() then raise exception 'Hesabınız aktif değil.'; end if;
  select * into s from public.siparisler where id = p_id for update;
  if not found or (not y and s.bayi <> auth.uid()) then raise exception 'Sipariş bulunamadı.'; end if;
  if s.durum = 'iptal' then raise exception 'Bu sipariş zaten iptal edilmiş.'; end if;
  if not y and s.durum not in ('yeni','hazirlaniyor') then raise exception 'Sipariş kargoya verildi, artık panelden iptal edilemez. Bizimle iletişime geçin.'; end if;
  if exists (select 1 from public.kargolar k where k.siparis = p_id and (k.asama = 'aliniyor' or (k.asama = 'hazir' and k.kod in ('','PRE_TRANSIT')))) then raise exception '%', case when y then 'Bu siparişin kargosu oluşturulmuş. Önce kargoyu iptal edin.' else 'Bu siparişin kargosu oluşturuldu, artık panelden iptal edilemez. Bizimle iletişime geçin.' end; end if;
  update public.siparisler set durum = 'iptal', iptal_nedeni = case when y then trim(coalesce(p_neden,'')) else 'Bayi iptal etti' end where id = p_id;
  insert into public.siparis_gecmisi (siparis, durum, yapan) values (p_id, 'iptal', auth.uid());
  perform ozel.bakiye_isle(s.bayi, s.toplam, 'Sipariş #' || p_id || ' iptal iadesi', p_id);
  if p_stok or not y then
    perform 1 from public.urunler where id in (select urun from public.siparis_kalemleri where siparis = p_id) order by id for update;
    update public.urunler p set stok = p.stok + k.adet from public.siparis_kalemleri k where k.siparis = p_id and k.urun = p.id;
  end if;
end $$;
