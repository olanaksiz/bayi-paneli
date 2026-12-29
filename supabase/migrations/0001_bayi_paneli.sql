-- Bayi paneli: tablolar, erişim kuralları ve işlemler. Tutarlar kuruş olarak tutulur.
create schema if not exists ozel;
revoke all on schema ozel from public, anon;
grant usage on schema ozel to authenticated;

create table public.uyeler (
  id uuid primary key references auth.users(id) on delete restrict,
  rol text not null default 'bayi' check (rol in ('bayi','yonetici')),
  durum text not null default 'bekliyor' check (durum in ('bekliyor','aktif','pasif')),
  ad text not null check (length(ad) between 1 and 120),
  eposta text not null unique check (length(eposta) <= 160),
  telefon text not null check (telefon ~ '^0[2-5][0-9]{9}$'),
  instagram text not null default '' check (length(instagram) <= 80),
  il text not null default '' check (length(il) <= 40),
  hakkinda text not null default '' check (length(hakkinda) <= 500),
  fatura text not null default '' check (length(fatura) <= 300),
  bakiye bigint not null default 0 check (bakiye >= 0),
  iskonto smallint not null default 0 check (iskonto between 0 and 90),
  tarih timestamptz not null default now());
create index on public.uyeler (rol, durum);

create table public.bayi_notlari (
  uye uuid primary key references public.uyeler(id), metin text not null check (length(metin) <= 1000));

create table public.urunler (
  id bigint generated always as identity primary key,
  ad text not null check (length(ad) between 1 and 160),
  kod text not null default '' check (length(kod) <= 60),
  kategori text not null default '' check (length(kategori) <= 60),
  aciklama text not null default '' check (length(aciklama) <= 2000),
  fiyat bigint not null check (fiyat > 0 and fiyat <= 100000000),
  onerilen bigint not null default 0 check (onerilen between 0 and 100000000),
  stok integer not null default 0 check (stok between 0 and 1000000),
  gorsel text not null default '' check (length(gorsel) <= 120),
  aktif boolean not null default true,
  tarih timestamptz not null default now());

create table public.siparisler (
  id bigint generated always as identity (start with 1001) primary key,
  bayi uuid not null references public.uyeler(id),
  anahtar uuid not null unique,
  durum text not null default 'yeni' check (durum in ('yeni','hazirlaniyor','kargoda','teslim','iptal')),
  musteri text not null check (length(musteri) between 1 and 120),
  telefon text not null check (telefon ~ '^0[2-5][0-9]{9}$'),
  il text not null check (length(il) between 1 and 40),
  ilce text not null check (length(ilce) between 1 and 60),
  adres text not null check (length(adres) between 1 and 500),
  notu text not null default '' check (length(notu) <= 500),
  ara_toplam bigint not null, kargo_ucreti bigint not null, toplam bigint not null,
  satis bigint check (satis between 0 and 100000000000),
  kargo_firma text not null default '' check (length(kargo_firma) <= 60),
  takip_no text not null default '' check (length(takip_no) <= 80),
  iptal_nedeni text not null default '' check (length(iptal_nedeni) <= 300),
  tarih timestamptz not null default now());
create index on public.siparisler (bayi, id desc);
create index on public.siparisler (durum, id desc);

create table public.siparis_kalemleri (
  id bigint generated always as identity primary key,
  siparis bigint not null references public.siparisler(id),
  urun bigint not null references public.urunler(id),
  ad text not null, kod text not null, adet integer not null check (adet > 0), fiyat bigint not null);
create index on public.siparis_kalemleri (siparis);
create index on public.siparis_kalemleri (urun);

create table public.siparis_gecmisi (
  id bigint generated always as identity primary key,
  siparis bigint not null references public.siparisler(id),
  durum text not null, yapan uuid not null references public.uyeler(id), tarih timestamptz not null default now());
create index on public.siparis_gecmisi (siparis);

create table public.hareketler (
  id bigint generated always as identity primary key,
  uye uuid not null references public.uyeler(id),
  tutar bigint not null check (tutar <> 0), kalan bigint not null,
  aciklama text not null check (length(aciklama) <= 300),
  siparis bigint references public.siparisler(id), yapan uuid not null references public.uyeler(id),
  anahtar uuid unique, tarih timestamptz not null default now());
create index on public.hareketler (uye, id desc);

create table public.odemeler (
  id bigint generated always as identity primary key,
  uye uuid not null references public.uyeler(id),
  tutar bigint not null check (tutar > 0 and tutar <= 100000000000),
  odeme_gunu date not null, gonderen text not null check (length(gonderen) between 1 and 120),
  notu text not null default '' check (length(notu) <= 300),
  durum text not null default 'bekliyor' check (durum in ('bekliyor','onay','red')),
  anahtar uuid not null unique, tarih timestamptz not null default now());
create index on public.odemeler (durum, id desc);
create index on public.odemeler (uye, id desc);

-- acik=true olan ayarları (firma adı, logo, telefon, koşullar) giriş yapmayanlar da görür.
create table public.ayarlar (k text primary key check (length(k) <= 40), v text not null check (length(v) <= 50000), acik boolean not null default false);
insert into public.ayarlar (k, v, acik) values
  ('firma','Elyapa Kozmetik',true), ('logo','',true), ('telefon','',true), ('kosullar','',true),
  ('iban','',false), ('banka','',false), ('hesap_adi','',false),
  ('kargo_ucret','0',false), ('kargo_bedava','0',false), ('min_siparis','0',false);

create table ozel.denemeler (anahtar text not null, tarih timestamptz not null default now());
create index on ozel.denemeler (anahtar, tarih);

-- ---------- Yetki yardımcıları ----------
create function ozel.aktif() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.uyeler where id = (select auth.uid()) and durum = 'aktif') $$;
create function ozel.yonetici() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.uyeler where id = (select auth.uid()) and durum = 'aktif' and rol = 'yonetici') $$;
create function ozel.yonetici_sart() returns void language plpgsql stable security definer set search_path = '' as
$$ begin if not ozel.yonetici() then raise exception 'Bu işlem için yetkiniz yok.'; end if; end $$;
create function ozel.ayar_tl(p text) returns bigint language sql stable security definer set search_path = '' as
$$ select coalesce((select case when v ~ '^[0-9]{1,12}$' then v::bigint end from public.ayarlar where k = p), 0) $$;
create function ozel.tl(p bigint) returns text language sql immutable set search_path = '' as
$$ select translate(to_char(p / 100.0, 'FM999,999,999,990.00'), ',.', '.,') || ' ₺' $$;

-- ---------- Erişim kuralları: herkes yalnız kendi kaydını okur, yazma sadece işlemlerle ----------
alter table public.uyeler enable row level security;
alter table public.bayi_notlari enable row level security;
alter table public.urunler enable row level security;
alter table public.siparisler enable row level security;
alter table public.siparis_kalemleri enable row level security;
alter table public.siparis_gecmisi enable row level security;
alter table public.hareketler enable row level security;
alter table public.odemeler enable row level security;
alter table public.ayarlar enable row level security;
alter table ozel.denemeler enable row level security;

revoke all on public.uyeler, public.bayi_notlari, public.urunler, public.siparisler, public.siparis_kalemleri, public.siparis_gecmisi, public.hareketler, public.odemeler, public.ayarlar from public, anon, authenticated;
grant select on public.uyeler, public.bayi_notlari, public.urunler, public.siparisler, public.siparis_kalemleri, public.siparis_gecmisi, public.hareketler, public.odemeler, public.ayarlar to authenticated;
grant select on public.ayarlar to anon;
grant all on public.uyeler to service_role;

create policy oku on public.uyeler for select to authenticated using (id = (select auth.uid()) or (select ozel.yonetici()));
create policy oku on public.bayi_notlari for select to authenticated using ((select ozel.yonetici()));
create policy oku on public.urunler for select to authenticated using ((aktif and (select ozel.aktif())) or (select ozel.yonetici()));
create policy oku on public.siparisler for select to authenticated using ((bayi = (select auth.uid()) and (select ozel.aktif())) or (select ozel.yonetici()));
create policy oku on public.siparis_kalemleri for select to authenticated using (exists (select 1 from public.siparisler s where s.id = siparis));
create policy oku on public.siparis_gecmisi for select to authenticated using (exists (select 1 from public.siparisler s where s.id = siparis));
create policy oku on public.hareketler for select to authenticated using ((uye = (select auth.uid()) and (select ozel.aktif())) or (select ozel.yonetici()));
create policy oku on public.odemeler for select to authenticated using ((uye = (select auth.uid()) and (select ozel.aktif())) or (select ozel.yonetici()));
create policy oku_acik on public.ayarlar for select to anon using (acik);
create policy oku on public.ayarlar for select to authenticated using (acik or (select ozel.aktif()));

-- ---------- Bakiye: paranın değiştiği tek yer ----------
create function ozel.bakiye_isle(p_uye uuid, p_tutar bigint, p_aciklama text, p_siparis bigint default null, p_anahtar uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare b bigint;
begin
  select bakiye into b from public.uyeler where id = p_uye for update;
  if not found then raise exception 'Bayi bulunamadı.'; end if;
  if b + p_tutar < 0 then raise exception 'Bakiye yetersiz. Mevcut bakiye: %', ozel.tl(b); end if;
  update public.uyeler set bakiye = b + p_tutar where id = p_uye;
  insert into public.hareketler (uye, tutar, kalan, aciklama, siparis, yapan, anahtar)
    values (p_uye, p_tutar, b + p_tutar, p_aciklama, p_siparis, auth.uid(), p_anahtar);
end $$;

-- ---------- Bayi işlemleri ----------
create function public.siparis_olustur(p_anahtar uuid, p_gorulen bigint, p_kalemler jsonb, p_musteri text, p_telefon text, p_il text, p_ilce text, p_adres text, p_not text default '', p_satis bigint default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare u public.uyeler; oid bigint; sahip uuid; r record; f bigint; ara bigint := 0; kargo bigint; sinir bigint; top bigint; kalem jsonb := '[]';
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
    kalem := kalem || jsonb_build_object('urun', r.urun, 'ad', r.ad, 'kod', r.kod, 'adet', r.adet, 'fiyat', f);
  end loop;
  if jsonb_array_length(kalem) = 0 then raise exception 'Sepete en az bir ürün ekleyin.'; end if;

  if ara < ozel.ayar_tl('min_siparis') then raise exception 'En düşük sipariş tutarı %.', ozel.tl(ozel.ayar_tl('min_siparis')); end if;
  sinir := ozel.ayar_tl('kargo_bedava');
  kargo := case when sinir > 0 and ara >= sinir then 0 else ozel.ayar_tl('kargo_ucret') end;
  top := ara + kargo;
  if top is distinct from p_gorulen then raise exception 'Fiyatlar güncellendi, yeni toplam %. Sayfayı yenileyip kontrol edin.', ozel.tl(top); end if;
  if u.bakiye < top then raise exception 'Bakiyeniz yetersiz. Bu sipariş için % daha yüklemeniz gerekiyor.', ozel.tl(top - u.bakiye); end if;

  insert into public.siparisler (bayi, anahtar, musteri, telefon, il, ilce, adres, notu, ara_toplam, kargo_ucreti, toplam, satis)
    values (u.id, p_anahtar, trim(p_musteri), p_telefon, trim(p_il), trim(p_ilce), trim(p_adres), trim(coalesce(p_not,'')), ara, kargo, top, p_satis) returning id into oid;
  insert into public.siparis_kalemleri (siparis, urun, ad, kod, adet, fiyat)
    select oid, (x->>'urun')::bigint, x->>'ad', x->>'kod', (x->>'adet')::int, (x->>'fiyat')::bigint from jsonb_array_elements(kalem) x;
  update public.urunler p set stok = p.stok - (x->>'adet')::int from jsonb_array_elements(kalem) x where p.id = (x->>'urun')::bigint;
  insert into public.siparis_gecmisi (siparis, durum, yapan) values (oid, 'yeni', u.id);
  perform ozel.bakiye_isle(u.id, -top, 'Sipariş #' || oid, oid);
  return oid;
end $$;

-- Bayi yalnız kendi "yeni" siparişini, yönetici her siparişi iptal edebilir. Tutar bakiyeye döner.
create function public.siparis_iptal(p_id bigint, p_neden text default '', p_stok boolean default true)
returns void language plpgsql security definer set search_path = '' as $$
declare s public.siparisler; y boolean := ozel.yonetici();
begin
  if not ozel.aktif() then raise exception 'Hesabınız aktif değil.'; end if;
  select * into s from public.siparisler where id = p_id for update;
  if not found or (not y and s.bayi <> auth.uid()) then raise exception 'Sipariş bulunamadı.'; end if;
  if s.durum = 'iptal' then raise exception 'Bu sipariş zaten iptal edilmiş.'; end if;
  if not y and s.durum <> 'yeni' then raise exception 'Sipariş hazırlanmaya başladı, artık panelden iptal edilemez. Bizimle iletişime geçin.'; end if;
  update public.siparisler set durum = 'iptal', iptal_nedeni = case when y then trim(coalesce(p_neden,'')) else 'Bayi iptal etti' end where id = p_id;
  insert into public.siparis_gecmisi (siparis, durum, yapan) values (p_id, 'iptal', auth.uid());
  perform ozel.bakiye_isle(s.bayi, s.toplam, 'Sipariş #' || p_id || ' iptal iadesi', p_id);
  if p_stok or not y then
    perform 1 from public.urunler where id in (select urun from public.siparis_kalemleri where siparis = p_id) order by id for update;
    update public.urunler p set stok = p.stok + k.adet from public.siparis_kalemleri k where k.siparis = p_id and k.urun = p.id;
  end if;
end $$;

create function public.odeme_bildir(p_anahtar uuid, p_tutar bigint, p_gun date, p_gonderen text, p_not text default '')
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.uyeler where id = auth.uid() and durum = 'aktif' and rol = 'bayi' for update;
  if not found then raise exception 'Hesabınız aktif değil.'; end if;
  if exists (select 1 from public.odemeler where anahtar = p_anahtar) then return; end if;
  if coalesce(p_tutar,0) <= 0 then raise exception 'Tutarı kontrol edin.'; end if;
  if p_gun is null or p_gun > (now() at time zone 'Europe/Istanbul')::date then raise exception 'Ödeme tarihini kontrol edin.'; end if;
  if (select count(*) from public.odemeler where uye = auth.uid() and durum = 'bekliyor') >= 5 then raise exception 'İncelenmeyi bekleyen 5 bildiriminiz var. Önce bunlar sonuçlanmalı.'; end if;
  insert into public.odemeler (uye, tutar, odeme_gunu, gonderen, notu, anahtar) values (auth.uid(), p_tutar, p_gun, trim(p_gonderen), trim(coalesce(p_not,'')), p_anahtar);
end $$;

create function public.bilgilerim(p_ad text, p_telefon text, p_fatura text default '')
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not ozel.aktif() then raise exception 'Hesabınız aktif değil.'; end if;
  update public.uyeler set ad = trim(p_ad), telefon = p_telefon, fatura = trim(coalesce(p_fatura,'')) where id = auth.uid();
end $$;

create function public.ozet() returns jsonb language plpgsql stable security definer set search_path = '' as $$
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
    return (select jsonb_build_object('adet', count(*), 'gider', coalesce(sum(toplam),0), 'kazanc', coalesce(sum(satis - toplam),0))
      from public.siparisler where bayi = auth.uid() and durum <> 'iptal' and tarih >= ay);
  end if;
  raise exception 'Hesabınız aktif değil.';
end $$;

-- ---------- Yönetici işlemleri ----------
create function public.siparis_guncelle(p_id bigint, p_durum text, p_kargo text default '', p_takip text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare eski text;
begin
  perform ozel.yonetici_sart();
  if p_durum not in ('yeni','hazirlaniyor','kargoda','teslim') then raise exception 'Geçersiz sipariş durumu.'; end if;
  select durum into eski from public.siparisler where id = p_id for update;
  if not found then raise exception 'Sipariş bulunamadı.'; end if;
  if eski = 'iptal' then raise exception 'İptal edilmiş sipariş değiştirilemez.'; end if;
  update public.siparisler set durum = p_durum, kargo_firma = trim(coalesce(p_kargo,'')), takip_no = trim(coalesce(p_takip,'')) where id = p_id;
  if eski <> p_durum then insert into public.siparis_gecmisi (siparis, durum, yapan) values (p_id, p_durum, auth.uid()); end if;
end $$;

create function public.bakiye_degistir(p_uye uuid, p_tutar bigint, p_aciklama text, p_anahtar uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform ozel.yonetici_sart();
  if coalesce(p_tutar,0) = 0 or abs(p_tutar) > 100000000000 then raise exception 'Tutarı kontrol edin.'; end if;
  perform 1 from public.uyeler where id = p_uye and rol = 'bayi' and durum <> 'bekliyor' for update;
  if not found then raise exception 'Önce bayinin hesabını onaylayın.'; end if;
  if exists (select 1 from public.hareketler where anahtar = p_anahtar) then return; end if;
  perform ozel.bakiye_isle(p_uye, p_tutar, coalesce(nullif(trim(p_aciklama),''), case when p_tutar > 0 then 'Bakiye yükleme' else 'Bakiye düzeltme' end), null, p_anahtar);
end $$;

create function public.odeme_karar(p_id bigint, p_onay boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare o public.odemeler;
begin
  perform ozel.yonetici_sart();
  select * into o from public.odemeler where id = p_id for update;
  if not found then raise exception 'Ödeme bildirimi bulunamadı.'; end if;
  if o.durum <> 'bekliyor' then raise exception 'Bu bildirim daha önce sonuçlandırılmış.'; end if;
  update public.odemeler set durum = case when p_onay then 'onay' else 'red' end where id = p_id;
  if p_onay then perform ozel.bakiye_isle(o.uye, o.tutar, 'Bakiye yükleme (' || to_char(o.odeme_gunu,'DD.MM.YYYY') || ' ödemesi)'); end if;
end $$;

create function public.bayi_guncelle(p_uye uuid, p_durum text, p_iskonto int, p_not text default '')
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform ozel.yonetici_sart();
  if p_durum not in ('bekliyor','aktif','pasif') then raise exception 'Geçersiz hesap durumu.'; end if;
  if p_iskonto is null or p_iskonto not between 0 and 90 then raise exception 'İskonto 0 ile 90 arasında olmalı.'; end if;
  update public.uyeler set durum = p_durum, iskonto = p_iskonto where id = p_uye and rol = 'bayi';
  if not found then raise exception 'Bayi bulunamadı.'; end if;
  insert into public.bayi_notlari (uye, metin) values (p_uye, coalesce(p_not,'')) on conflict (uye) do update set metin = excluded.metin;
end $$;

create function public.rol_ver(p_uye uuid, p_rol text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform ozel.yonetici_sart();
  if p_uye = auth.uid() then raise exception 'Kendi yetkinizi değiştiremezsiniz.'; end if;
  if p_rol not in ('bayi','yonetici') then raise exception 'Geçersiz yetki.'; end if;
  update public.uyeler set rol = p_rol where id = p_uye and durum = 'aktif';
  if not found then raise exception 'Önce hesabı onaylayın.'; end if;
end $$;

-- Stok, farkla güncellenir: form açıkken gelen sipariş stoğu bozmaz.
create function public.urun_kaydet(p_id bigint, p_ad text, p_kod text, p_kategori text, p_aciklama text, p_fiyat bigint, p_onerilen bigint, p_stok int, p_stok_eski int, p_gorsel text, p_aktif boolean)
returns bigint language plpgsql security definer set search_path = '' as $$
declare n bigint;
begin
  perform ozel.yonetici_sart();
  if coalesce(trim(p_ad),'') = '' then raise exception 'Ürün adını yazın.'; end if;
  if coalesce(p_fiyat,0) <= 0 then raise exception 'Bayi fiyatını yazın.'; end if;
  if coalesce(p_stok,-1) < 0 then raise exception 'Stok sıfırdan küçük olamaz.'; end if;
  if p_id is null then
    insert into public.urunler (ad, kod, kategori, aciklama, fiyat, onerilen, stok, gorsel, aktif)
      values (trim(p_ad), trim(p_kod), trim(p_kategori), trim(p_aciklama), p_fiyat, coalesce(p_onerilen,0), p_stok, p_gorsel, p_aktif) returning id into n;
  else
    update public.urunler set ad = trim(p_ad), kod = trim(p_kod), kategori = trim(p_kategori), aciklama = trim(p_aciklama), fiyat = p_fiyat,
      onerilen = coalesce(p_onerilen,0), stok = greatest(0, stok + p_stok - p_stok_eski), gorsel = p_gorsel, aktif = p_aktif where id = p_id returning id into n;
    if n is null then raise exception 'Ürün bulunamadı.'; end if;
  end if;
  return n;
end $$;

create function public.ayar_kaydet(p jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform ozel.yonetici_sart();
  update public.ayarlar a set v = trim(x.value) from jsonb_each_text(p) x where a.k = x.key;
end $$;

-- Başvuru sınırlaması (yalnız sunucu işlevi çağırır): 15 dakikada p_sinir deneme.
create function public.deneme_say(p_anahtar text, p_sinir int)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  delete from ozel.denemeler where tarih < now() - interval '1 day';
  insert into ozel.denemeler (anahtar) values (p_anahtar);
  return (select count(*) from ozel.denemeler where anahtar = p_anahtar and tarih > now() - interval '15 minutes') <= p_sinir;
end $$;

revoke execute on all functions in schema ozel from public, anon, authenticated;
grant execute on function ozel.aktif(), ozel.yonetici() to authenticated;
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in
    ('siparis_olustur','siparis_iptal','odeme_bildir','bilgilerim','ozet','siparis_guncelle','bakiye_degistir','odeme_karar','bayi_guncelle','rol_ver','urun_kaydet','ayar_kaydet','deneme_say')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to %I', f, case when f::text like '%deneme_say%' then 'service_role' else 'authenticated' end);
  end loop;
end $$;

-- ---------- Görseller: herkes görür, yalnız yönetici yükler ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('gorseller', 'gorseller', true, 2097152, array['image/webp','image/png','image/jpeg']);
create policy bayi_gorsel_oku on storage.objects for select to authenticated using (bucket_id = 'gorseller' and (select ozel.yonetici()));
create policy bayi_gorsel_ekle on storage.objects for insert to authenticated with check (bucket_id = 'gorseller' and (select ozel.yonetici()));
create policy bayi_gorsel_sil on storage.objects for delete to authenticated using (bucket_id = 'gorseller' and (select ozel.yonetici()));
