-- İptal edilen siparişler panelden kaldırılabilir. Satır silinmez: bakiye hareketleri ona bağlıdır. Yönetici ve bayi yalnız kendi listesini temizler.
alter table public.siparisler add column gizli_yonetici boolean not null default false, add column gizli_bayi boolean not null default false;

create function public.siparis_temizle(p_ids bigint[]) returns int language plpgsql security definer set search_path = '' as $$
declare n int; y boolean := ozel.yonetici();
begin
  if not ozel.aktif() then raise exception 'Hesabınız aktif değil.'; end if;
  if coalesce(cardinality(p_ids), 0) not between 1 and 1000 then raise exception 'Silinecek siparişleri seçin.'; end if;
  update public.siparisler set gizli_yonetici = gizli_yonetici or y, gizli_bayi = gizli_bayi or not y
    where id = any(p_ids) and durum = 'iptal' and (y or bayi = auth.uid());
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.siparis_temizle(bigint[]) from public, anon, authenticated;
grant execute on function public.siparis_temizle(bigint[]) to authenticated;
