-- İptalin kaydı: kim, ne zaman, neden.
alter table public.siparisler add column iptal_eden text not null default '' check (iptal_eden in ('','bayi','yonetici')), add column iptal_tarihi timestamptz;
update public.siparisler s set iptal_eden = case when g.yapan = s.bayi then 'bayi' else 'yonetici' end, iptal_tarihi = g.tarih,
  iptal_nedeni = case when s.iptal_nedeni = 'Bayi iptal etti' then '' else s.iptal_nedeni end
  from public.siparis_gecmisi g where s.durum = 'iptal' and g.siparis = s.id and g.durum = 'iptal';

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
  update public.siparisler set durum = 'iptal', iptal_nedeni = left(trim(coalesce(p_neden,'')), 300), iptal_eden = case when y then 'yonetici' else 'bayi' end, iptal_tarihi = now() where id = p_id;
  insert into public.siparis_gecmisi (siparis, durum, yapan) values (p_id, 'iptal', auth.uid());
  perform ozel.bakiye_isle(s.bayi, s.toplam, 'Sipariş #' || p_id || ' iptal iadesi', p_id);
  if p_stok or not y then
    perform 1 from public.urunler where id in (select urun from public.siparis_kalemleri where siparis = p_id) order by id for update;
    update public.urunler p set stok = p.stok + k.adet from public.siparis_kalemleri k where k.siparis = p_id and k.urun = p.id;
  end if;
end $$;
