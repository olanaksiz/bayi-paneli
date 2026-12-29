-- Giriş yapmamış ziyaretçiye açık vitrin: yalnız satıştaki ürünün adı, sitedeki satış fiyatı ve görseli. Stok adedi ve bayi fiyatı verilmez.
create function public.vitrin() returns table (id bigint, ad text, kategori text, satis bigint, gorsel text) language sql stable security definer set search_path = '' as
$$ select u.id, u.ad, u.kategori, u.onerilen, u.gorsel from public.urunler u where u.aktif and u.gorsel <> '' and (u.stok is null or u.stok > 0) order by u.id desc $$;
revoke execute on function public.vitrin() from public, anon, authenticated;
grant execute on function public.vitrin() to anon, authenticated;
