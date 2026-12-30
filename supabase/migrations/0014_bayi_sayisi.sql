-- Ana sayfadaki canlı sayaç: yalnız onaylı bayi sayısını verir, kimlik bilgisi vermez.
create function public.bayi_sayisi() returns integer language sql stable security definer set search_path = '' as
$$ select count(*)::int from public.uyeler where rol = 'bayi' and durum = 'aktif' $$;
revoke execute on function public.bayi_sayisi() from public, anon, authenticated;
grant execute on function public.bayi_sayisi() to anon, authenticated;
