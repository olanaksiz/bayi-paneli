-- Geliver kargo bağlantısı. Yazmalar yalnız "kargo" sunucu işlevinden (service_role) gelir.
create table public.kargolar (
  siparis bigint primary key references public.siparisler(id),
  asama text not null default 'teklif' check (asama in ('teklif','aliniyor','hazir')), -- aliniyor: satın alma isteği gönderildi, sonucu bekleniyor
  gonderi_id text not null unique check (gonderi_id ~ '^[0-9a-fA-F-]{8,64}$'),
  firma text not null default '', takip_no text not null default '', takip_url text not null default '', etiket_url text not null default '',
  kod text not null default '', altkod text not null default '', detay text not null default '', konum text not null default '',
  kod_tarihi timestamptz, guncel timestamptz not null default now());
alter table public.kargolar enable row level security;
revoke all on public.kargolar from public, anon, authenticated;
grant select on public.kargolar to authenticated;
grant all on public.kargolar to service_role;
-- Alt sorgu siparisler tablosunun kendi kuralına tabidir: bayi yalnız kendi siparişinin kargosunu görür.
create policy oku on public.kargolar for select to authenticated using ((asama = 'hazir' or (select ozel.yonetici())) and exists (select 1 from public.siparisler s where s.id = siparis));

create table ozel.gizli (k text primary key, v text not null);
alter table ozel.gizli enable row level security;
revoke all on ozel.gizli from public, anon, authenticated;

insert into public.ayarlar (k, v, acik) values ('geliver','',false), ('paket_en','15',false), ('paket_boy','20',false), ('paket_yuk','10',false), ('paket_kg','1',false);

alter table public.siparis_gecmisi alter column yapan drop not null; -- kargo firmasından gelen değişiklikte işlemi yapan kişi yoktur

create function public.gizli_oku() returns jsonb language sql stable security definer set search_path = '' as
$$ select coalesce(jsonb_object_agg(k, v), '{}') from ozel.gizli $$;
create function public.gizli_yaz(p jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into ozel.gizli (k, v) select key, value from jsonb_each_text(p) on conflict (k) do update set v = excluded.v;
  update public.ayarlar set v = '1' where k = 'geliver' and exists (select 1 from ozel.gizli where k = 'geliver_anahtar' and v <> '');
end $$;

create function public.kargo_teklif(p_siparis bigint, p_gonderi text) returns void language plpgsql security definer set search_path = '' as $$
declare d text;
begin
  select durum into d from public.siparisler where id = p_siparis for update;
  if d is null then raise exception 'Sipariş bulunamadı.'; end if;
  if d not in ('yeni','hazirlaniyor') then raise exception 'Bu sipariş artık gönderilecekler arasında değil.'; end if;
  insert into public.kargolar (siparis, gonderi_id) values (p_siparis, p_gonderi)
    on conflict (siparis) do update set gonderi_id = excluded.gonderi_id, guncel = now() where public.kargolar.asama = 'teklif';
  if not found then raise exception 'Bu siparişin kargosu zaten oluşturulmuş.'; end if;
end $$;

-- Satın alma isteğinden hemen önce çağrılır; aynı sipariş için ikinci istek burada durur.
create function public.kargo_al_basla(p_siparis bigint, p_gonderi text, p_yapan uuid) returns void language plpgsql security definer set search_path = '' as $$
declare d text;
begin
  select durum into d from public.siparisler where id = p_siparis for update;
  if d is null or d not in ('yeni','hazirlaniyor') then raise exception 'Bu sipariş artık gönderilecekler arasında değil.'; end if;
  update public.kargolar set asama = 'aliniyor', guncel = now() where siparis = p_siparis and gonderi_id = p_gonderi and asama = 'teklif';
  if not found then raise exception 'Bu kargo için işlem sürüyor ya da fiyatlar yenilendi. Sayfayı yenileyin.'; end if;
  if d = 'yeni' then
    update public.siparisler set durum = 'hazirlaniyor' where id = p_siparis;
    insert into public.siparis_gecmisi (siparis, durum, yapan) values (p_siparis, 'hazirlaniyor', p_yapan);
  end if;
end $$;
create function public.kargo_al_geri(p_siparis bigint) returns void language sql security definer set search_path = '' as
$$ update public.kargolar set asama = 'teklif', guncel = now() where siparis = p_siparis and asama = 'aliniyor' $$;

-- Geliver'den gelen son bilgiyi yazar, sipariş durumunu ilerletir. Eski ya da geriye giden haberler durumu bozmaz.
create function public.kargo_yaz(p_gonderi text, p jsonb, p_hazir boolean default false) returns void language plpgsql security definer set search_path = '' as $$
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
create function public.kargo_sil(p_siparis bigint) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.siparisler where id = p_siparis for update;
  delete from public.kargolar where siparis = p_siparis;
  update public.siparisler set kargo_firma = '', takip_no = '' where id = p_siparis;
end $$;

do $$ declare f regprocedure; begin
  for f in select oid::regprocedure from pg_proc where pronamespace = 'public'::regnamespace and proname in ('gizli_oku','gizli_yaz','kargo_teklif','kargo_al_basla','kargo_al_geri','kargo_yaz','kargo_sil') loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;

-- Ücreti ödenmiş kargo açıkta kalmasın diye iptalden önce kargo iptali istenir.
create or replace function public.siparis_iptal(p_id bigint, p_neden text default '', p_stok boolean default true)
returns void language plpgsql security definer set search_path = '' as $$
declare s public.siparisler; y boolean := ozel.yonetici();
begin
  if not ozel.aktif() then raise exception 'Hesabınız aktif değil.'; end if;
  select * into s from public.siparisler where id = p_id for update;
  if not found or (not y and s.bayi <> auth.uid()) then raise exception 'Sipariş bulunamadı.'; end if;
  if s.durum = 'iptal' then raise exception 'Bu sipariş zaten iptal edilmiş.'; end if;
  if not y and s.durum <> 'yeni' then raise exception 'Sipariş hazırlanmaya başladı, artık panelden iptal edilemez. Bizimle iletişime geçin.'; end if;
  if exists (select 1 from public.kargolar k where k.siparis = p_id and (k.asama = 'aliniyor' or (k.asama = 'hazir' and k.kod in ('','PRE_TRANSIT')))) then raise exception 'Bu siparişin kargosu oluşturulmuş. Önce kargoyu iptal edin.'; end if;
  update public.siparisler set durum = 'iptal', iptal_nedeni = case when y then trim(coalesce(p_neden,'')) else 'Bayi iptal etti' end where id = p_id;
  insert into public.siparis_gecmisi (siparis, durum, yapan) values (p_id, 'iptal', auth.uid());
  perform ozel.bakiye_isle(s.bayi, s.toplam, 'Sipariş #' || p_id || ' iptal iadesi', p_id);
  if p_stok or not y then
    perform 1 from public.urunler where id in (select urun from public.siparis_kalemleri where siparis = p_id) order by id for update;
    update public.urunler p set stok = p.stok + k.adet from public.siparis_kalemleri k where k.siparis = p_id and k.urun = p.id;
  end if;
end $$;
