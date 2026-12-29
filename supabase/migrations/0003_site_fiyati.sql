-- Bayi fiyatı = sitedeki satış fiyatı (onerilen) - ürün başına kazanç. Ayrı bayi fiyatı tutulmaz.
-- stok boşsa (null) adet takip edilmez, ürün her zaman sipariş edilebilir; 0 ise tükenmiştir.
alter table public.urunler drop column fiyat;
alter table public.urunler alter column onerilen drop default, alter column stok drop not null, alter column stok drop default;
alter table public.urunler add constraint urunler_satis_fiyati check (onerilen > 0);

create or replace function public.siparis_olustur(p_anahtar uuid, p_gorulen bigint, p_kalemler jsonb, p_musteri text, p_telefon text, p_il text, p_ilce text, p_adres text, p_not text default '', p_satis bigint default null)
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

  insert into public.siparisler (bayi, anahtar, musteri, telefon, il, ilce, adres, notu, ara_toplam, kargo_ucreti, toplam, satis, kazanc)
    values (u.id, p_anahtar, trim(p_musteri), p_telefon, trim(p_il), trim(p_ilce), trim(p_adres), trim(coalesce(p_not,'')), ara, kargo, top, p_satis, kar) returning id into oid;
  insert into public.siparis_kalemleri (siparis, urun, ad, kod, adet, fiyat)
    select oid, (x->>'urun')::bigint, x->>'ad', x->>'kod', (x->>'adet')::int, (x->>'fiyat')::bigint from jsonb_array_elements(kalem) x;
  update public.urunler p set stok = p.stok - (x->>'adet')::int from jsonb_array_elements(kalem) x where p.id = (x->>'urun')::bigint;
  insert into public.siparis_gecmisi (siparis, durum, yapan) values (oid, 'yeni', u.id);
  perform ozel.bakiye_isle(u.id, -top, 'Sipariş #' || oid, oid);
  return oid;
end $$;

drop function public.urun_kaydet(bigint, text, text, text, text, bigint, bigint, int, int, text, boolean);
create function public.urun_kaydet(p_id bigint, p_ad text, p_kod text, p_kategori text, p_aciklama text, p_satis bigint, p_stok int, p_stok_eski int, p_gorsel text, p_aktif boolean)
returns bigint language plpgsql security definer set search_path = '' as $$
declare n bigint;
begin
  perform ozel.yonetici_sart();
  if coalesce(trim(p_ad),'') = '' then raise exception 'Ürün adını yazın.'; end if;
  if coalesce(p_satis,0) <= ozel.ayar_tl('urun_kazanc') then raise exception 'Satış fiyatı, bayinin ürün başına kazancından (%) yüksek olmalı.', ozel.tl(ozel.ayar_tl('urun_kazanc')); end if;
  if p_stok < 0 then raise exception 'Stok sıfırdan küçük olamaz.'; end if;
  if p_id is null then
    insert into public.urunler (ad, kod, kategori, aciklama, onerilen, stok, gorsel, aktif)
      values (trim(p_ad), trim(p_kod), trim(p_kategori), trim(p_aciklama), p_satis, p_stok, p_gorsel, p_aktif) returning id into n;
  else
    update public.urunler set ad = trim(p_ad), kod = trim(p_kod), kategori = trim(p_kategori), aciklama = trim(p_aciklama), onerilen = p_satis,
      stok = case when p_stok is null then null when p_stok_eski is null or stok is null then p_stok else greatest(0, stok + p_stok - p_stok_eski) end,
      gorsel = p_gorsel, aktif = p_aktif where id = p_id returning id into n;
    if n is null then raise exception 'Ürün bulunamadı.'; end if;
  end if;
  return n;
end $$;
revoke execute on function public.urun_kaydet(bigint, text, text, text, text, bigint, int, int, text, boolean) from public, anon, authenticated;
grant execute on function public.urun_kaydet(bigint, text, text, text, text, bigint, int, int, text, boolean) to authenticated;
