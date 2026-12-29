-- TikTok ve diğer hesaplar; bayinin davet ettiği arkadaşının satışından kazanç.
alter table public.uyeler
  add column tiktok text not null default '' check (length(tiktok) <= 80),
  add column diger_hesap text not null default '' check (length(diger_hesap) <= 160),
  add column davet_kodu text not null default upper(substr(md5(gen_random_uuid()::text), 1, 7)),
  add column davet_eden uuid references public.uyeler(id) check (davet_eden <> id),
  add column davet_odenen bigint not null default 0;
create unique index on public.uyeler (davet_kodu);
create index on public.uyeler (davet_eden);

insert into public.ayarlar (k, v, acik) values ('davet_yuzde', '3', true), ('davet_esik', '100000', true);
alter table public.ayarlar add constraint ayarlar_davet check ((k <> 'davet_yuzde' or v ~ '^(1?[0-9]|20)$') and (k <> 'davet_esik' or v ~ '^[1-9][0-9]{3,8}$'));

-- Kazanç sipariş verilirken, o günkü orana göre yazılır; ödeme yalnız teslim edilen siparişten doğar.
create table public.davet_kazanclari (
  siparis bigint primary key references public.siparisler(id),
  eden uuid not null references public.uyeler(id),
  tutar bigint not null check (tutar > 0), tarih timestamptz not null default now());
create index on public.davet_kazanclari (eden);
alter table public.davet_kazanclari enable row level security; -- yalnız davet_ozet üzerinden okunur
revoke all on public.davet_kazanclari from anon, authenticated;

create or replace function ozel.bakiye_isle(p_uye uuid, p_tutar bigint, p_aciklama text, p_siparis bigint default null, p_anahtar uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare b bigint;
begin
  select bakiye into b from public.uyeler where id = p_uye for update;
  if not found then raise exception 'Bayi bulunamadı.'; end if;
  if b + p_tutar < 0 then raise exception 'Bakiye yetersiz. Mevcut bakiye: %', ozel.tl(b); end if;
  update public.uyeler set bakiye = b + p_tutar where id = p_uye;
  insert into public.hareketler (uye, tutar, kalan, aciklama, siparis, yapan, anahtar)
    values (p_uye, p_tutar, b + p_tutar, p_aciklama, p_siparis, coalesce(auth.uid(), p_uye), p_anahtar); -- kargo bildiriminde oturum yoktur
end $$;

create function ozel.davet_yaz() returns trigger language plpgsql security definer set search_path = '' as $$
declare e uuid; t bigint;
begin
  select d.id into e from public.uyeler u join public.uyeler d on d.id = u.davet_eden where u.id = new.bayi and d.durum = 'aktif' and d.rol = 'bayi';
  t := (new.ara_toplam + new.kazanc) * ozel.ayar_tl('davet_yuzde') / 100; -- ürünlerin satış fiyatı üzerinden
  if e is not null and t > 0 then insert into public.davet_kazanclari (siparis, eden, tutar) values (new.id, e, t); end if;
  return null;
end $$;
create trigger davet_yaz after insert on public.siparisler for each row execute function ozel.davet_yaz();

create function ozel.davet_ode() returns trigger language plpgsql security definer set search_path = '' as $$
declare e uuid; odenen bigint; kesin bigint; esik bigint; n bigint;
begin
  select eden into e from public.davet_kazanclari where siparis = new.id;
  if not found then return null; end if;
  select davet_odenen into odenen from public.uyeler where id = e for update; -- aynı anda iki teslimatta çift ödeme olmasın
  select coalesce(sum(k.tutar), 0) into kesin from public.davet_kazanclari k join public.siparisler s on s.id = k.siparis where k.eden = e and s.durum = 'teslim';
  esik := ozel.ayar_tl('davet_esik'); if esik < 1 then return null; end if;
  n := (kesin - odenen) / esik;
  if n > 0 then
    perform ozel.bakiye_isle(e, n * esik, 'Arkadaş kazancınız bakiyenize eklendi');
    update public.uyeler set davet_odenen = odenen + n * esik where id = e;
  end if;
  return null;
end $$;
create trigger davet_ode after update of durum on public.siparisler for each row when (new.durum = 'teslim' and old.durum <> 'teslim') execute function ozel.davet_ode();
revoke execute on function ozel.davet_yaz(), ozel.davet_ode() from public;

create function public.davet_ozet(p_uye uuid default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare h uuid := auth.uid(); y boolean := ozel.yonetici();
begin
  if not ozel.aktif() then raise exception 'Hesabınız aktif değil.'; end if;
  if p_uye is not null and p_uye <> h then if not y then raise exception 'Yetkiniz yok.'; end if; h := p_uye; end if;
  return (select jsonb_build_object('kod', u.davet_kodu, 'odenen', u.davet_odenen,
    'kesin', (select coalesce(sum(k.tutar), 0) from public.davet_kazanclari k join public.siparisler s on s.id = k.siparis where k.eden = h and s.durum = 'teslim'),
    'yolda', (select coalesce(sum(k.tutar), 0) from public.davet_kazanclari k join public.siparisler s on s.id = k.siparis where k.eden = h and s.durum not in ('teslim','iptal')),
    'arkadas', (select coalesce(jsonb_agg(x order by x->>'tarih' desc), '[]') from (
      select jsonb_build_object('ad', case when y then a.ad else split_part(a.ad, ' ', 1) || coalesce(' ' || left(nullif(split_part(a.ad, ' ', 2), ''), 1) || '.', '') end, 'id', case when y then a.id end,
        'durum', a.durum, 'tarih', a.tarih, 'adet', count(k.siparis) filter (where s.durum = 'teslim'), 'kazanc', coalesce(sum(k.tutar) filter (where s.durum = 'teslim'), 0)) x
      from public.uyeler a left join public.siparisler s on s.bayi = a.id left join public.davet_kazanclari k on k.siparis = s.id and k.eden = h
      where a.davet_eden = h group by a.id) z)) from public.uyeler u where u.id = h);
end $$;

create function public.davet_ata(p_uye uuid, p_eden uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform ozel.yonetici_sart();
  if p_eden is not null and (p_eden = p_uye or not exists (select 1 from public.uyeler where id = p_eden and rol = 'bayi')) then raise exception 'Davet eden bayi geçerli değil.'; end if;
  if exists (select 1 from public.uyeler where id = p_eden and davet_eden = p_uye) then raise exception 'İki bayi birbirini davet etmiş olamaz.'; end if;
  update public.uyeler set davet_eden = p_eden where id = p_uye and rol = 'bayi';
  if not found then raise exception 'Bayi bulunamadı.'; end if;
end $$;
revoke execute on function public.davet_ozet(uuid), public.davet_ata(uuid, uuid) from public, anon, authenticated;
grant execute on function public.davet_ozet(uuid), public.davet_ata(uuid, uuid) to authenticated;
