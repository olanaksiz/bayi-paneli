-- Ziyaretçi sayacı: yalnız günlük toplamlar tutulur. IP adresi, çerez ya da kişiyi tanıtan bilgi saklanmaz.
create table ozel.ziyaretler (
  gun date not null, sayfa text not null, kaynak text not null,
  giris int not null default 0, gorunum int not null default 0,
  primary key (gun, sayfa, kaynak)
);
alter table ozel.ziyaretler enable row level security;

create function public.ziyaret_yaz(p_sayfa text, p_kaynak text default '', p_giris boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare g date := (now() at time zone 'Europe/Istanbul')::date;
  k text := case when p_giris is not true then 'ic' when p_kaynak in ('google','instagram','tiktok','facebook','youtube','whatsapp','dogrudan') then p_kaynak else 'diger' end;
begin
  if p_sayfa is null or p_sayfa !~ '^[a-z0-9][a-z0-9/-]{0,79}$' then return; end if;
  update ozel.ziyaretler set gorunum = gorunum + 1, giris = giris + (p_giris is true)::int where gun = g and sayfa = p_sayfa and kaynak = k;
  if found then return; end if;
  if (select count(*) from ozel.ziyaretler where gun = g) >= 1000 then return; end if; -- uydurma sayfa adlarıyla şişirilemez
  insert into ozel.ziyaretler as z values (g, p_sayfa, k, (p_giris is true)::int, 1)
    on conflict (gun, sayfa, kaynak) do update set gorunum = z.gorunum + 1, giris = z.giris + excluded.giris;
end $$;

create function public.ziyaret_ozet() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare g date := (now() at time zone 'Europe/Istanbul')::date;
begin
  perform ozel.yonetici_sart();
  return jsonb_build_object(
    'bugun', (select coalesce(sum(giris), 0) from ozel.ziyaretler where gun = g),
    'dun', (select coalesce(sum(giris), 0) from ozel.ziyaretler where gun = g - 1),
    'hafta', (select coalesce(sum(giris), 0) from ozel.ziyaretler where gun > g - 7),
    'ay', (select coalesce(sum(giris), 0) from ozel.ziyaretler where gun > g - 30),
    'toplam', (select coalesce(sum(giris), 0) from ozel.ziyaretler),
    'gorunum', (select coalesce(sum(gorunum), 0) from ozel.ziyaretler where gun > g - 30),
    'ilk', (select min(gun) from ozel.ziyaretler),
    'gunler', (select jsonb_agg(jsonb_build_object('gun', d::date, 'giris', coalesce(z.n, 0), 'gorunum', coalesce(z.m, 0)) order by d)
      from generate_series(g - 29, g, interval '1 day') d left join (select gun, sum(giris) n, sum(gorunum) m from ozel.ziyaretler group by gun) z on z.gun = d::date),
    'sayfalar', (select coalesce(jsonb_agg(x), '[]') from (select sayfa, sum(gorunum) n from ozel.ziyaretler where gun > g - 30 group by sayfa order by n desc, sayfa limit 25) x),
    'kaynaklar', (select coalesce(jsonb_agg(x), '[]') from (select kaynak, sum(giris) n from ozel.ziyaretler where gun > g - 30 and kaynak <> 'ic' group by kaynak order by n desc) x));
end $$;
revoke execute on function public.ziyaret_yaz(text, text, boolean), public.ziyaret_ozet() from public, anon, authenticated;
grant execute on function public.ziyaret_yaz(text, text, boolean) to anon, authenticated;
grant execute on function public.ziyaret_ozet() to authenticated;
