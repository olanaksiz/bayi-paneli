-- Bayi, sattığı her üründen sabit tutar kazanır. Tutar siparişe yazılır; ayar sonradan değişse de eski siparişler değişmez.
insert into public.ayarlar (k, v, acik) values ('urun_kazanc', '25000', false);
alter table public.siparisler add column kazanc bigint not null default 0;
update public.siparisler s set kazanc = 25000 * (select coalesce(sum(adet),0) from public.siparis_kalemleri k where k.siparis = s.id);

create or replace function public.siparis_olustur(p_anahtar uuid, p_gorulen bigint, p_kalemler jsonb, p_musteri text, p_telefon text, p_il text, p_ilce text, p_adres text, p_not text default '', p_satis bigint default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare u public.uyeler; oid bigint; sahip uuid; r record; f bigint; ara bigint := 0; kargo bigint; sinir bigint; top bigint; kalem jsonb := '[]'; parca bigint := 0;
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

  perform 1 from public.urunler where id in (select (x->>'urun')::bigint from jsonb_array_elements(p_kalemler) x) order by id for update;
  for r in select k.urun, k.adet, p.ad, p.kod, p.fiyat, p.stok, p.aktif
           from (select (x->>'urun')::bigint urun, sum((x->>'adet')::int) adet, min((x->>'adet')::int) enaz from jsonb_array_elements(p_kalemler) x group by 1) k
           left join public.urunler p on p.id = k.urun where k.enaz > 0 order by k.urun
  loop
    if r.ad is null or not r.aktif then raise exception 'Sepetteki bir ürün artık satışta değil. Sayfayı yenileyin.'; end if;
    if r.stok < r.adet then raise exception '“%” için stok yetersiz. Kalan: % adet.', r.ad, r.stok; end if;
    f := r.fiyat - (r.fiyat * u.iskonto + 50) / 100;
    ara := ara + f * r.adet;
    parca := parca + r.adet;
    kalem := kalem || jsonb_build_object('urun', r.urun, 'ad', r.ad, 'kod', r.kod, 'adet', r.adet, 'fiyat', f);
  end loop;
  if jsonb_array_length(kalem) = 0 then raise exception 'Sepete en az bir ürün ekleyin.'; end if;

  if ara < ozel.ayar_tl('min_siparis') then raise exception 'En düşük sipariş tutarı %.', ozel.tl(ozel.ayar_tl('min_siparis')); end if;
  sinir := ozel.ayar_tl('kargo_bedava');
  kargo := case when sinir > 0 and ara >= sinir then 0 else ozel.ayar_tl('kargo_ucret') end;
  top := ara + kargo;
  if top is distinct from p_gorulen then raise exception 'Fiyatlar güncellendi, yeni toplam %. Sayfayı yenileyip kontrol edin.', ozel.tl(top); end if;
  if u.bakiye < top then raise exception 'Bakiyeniz yetersiz. Bu sipariş için % daha yüklemeniz gerekiyor.', ozel.tl(top - u.bakiye); end if;

  insert into public.siparisler (bayi, anahtar, musteri, telefon, il, ilce, adres, notu, ara_toplam, kargo_ucreti, toplam, satis, kazanc)
    values (u.id, p_anahtar, trim(p_musteri), p_telefon, trim(p_il), trim(p_ilce), trim(p_adres), trim(coalesce(p_not,'')), ara, kargo, top, p_satis, parca * ozel.ayar_tl('urun_kazanc')) returning id into oid;
  insert into public.siparis_kalemleri (siparis, urun, ad, kod, adet, fiyat)
    select oid, (x->>'urun')::bigint, x->>'ad', x->>'kod', (x->>'adet')::int, (x->>'fiyat')::bigint from jsonb_array_elements(kalem) x;
  update public.urunler p set stok = p.stok - (x->>'adet')::int from jsonb_array_elements(kalem) x where p.id = (x->>'urun')::bigint;
  insert into public.siparis_gecmisi (siparis, durum, yapan) values (oid, 'yeni', u.id);
  perform ozel.bakiye_isle(u.id, -top, 'Sipariş #' || oid, oid);
  return oid;
end $$;

create or replace function public.ozet() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare ay timestamptz := date_trunc('month', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul';
begin
  if ozel.yonetici() then
    return (select jsonb_build_object(
      'yeni', (select count(*) from public.siparisler where durum = 'yeni'),
      'hazirlaniyor', (select count(*) from public.siparisler where durum = 'hazirlaniyor'),
      'basvuru', (select count(*) from public.uyeler where rol = 'bayi' and durum = 'bekliyor'),
      'odeme', (select count(*) from public.odemeler where durum = 'bekliyor'),
      'bakiyeler', (select coalesce(sum(bakiye),0) from public.uyeler where rol = 'bayi'),
      'ay_adet', (select count(*) from public.siparisler where durum <> 'iptal' and tarih >= ay),
      'ay_ciro', (select coalesce(sum(toplam),0) from public.siparisler where durum <> 'iptal' and tarih >= ay)));
  elsif ozel.aktif() then
    return (select jsonb_build_object('adet', count(*), 'kazanc', coalesce(sum(kazanc),0),
        'urun', coalesce((select sum(k.adet) from public.siparis_kalemleri k join public.siparisler s on s.id = k.siparis where s.bayi = auth.uid() and s.durum <> 'iptal' and s.tarih >= ay),0))
      from public.siparisler where bayi = auth.uid() and durum <> 'iptal' and tarih >= ay);
  end if;
  raise exception 'Hesabınız aktif değil.';
end $$;
