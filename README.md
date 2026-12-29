# Bayi Paneli

Influencer bayilerin bakiye ile sipariş verdiği, yöneticinin sipariş, bayi, ödeme ve ürünleri yönettiği panel.
Sayfalar GitHub Pages'te, veriler Supabase'de durur.

## Kurulum
1. Supabase'de proje açın, `supabase/migrations/0001_bayi_paneli.sql` dosyasını çalıştırın.
2. `supabase/functions/uyelik` işlevini **JWT doğrulaması kapalı** olarak yayınlayın (denetim işlevin içinde yapılır).
3. `ayar.js` içine proje adresini ve *publishable* anahtarı yazın. Gizli (`service_role`) anahtarı asla buraya koymayın.
4. Depoda Settings > Pages'i `main` dalı için açın.
5. İlk yönetici: siteden başvuru formunu doldurun, sonra Supabase SQL ekranında
   `update public.uyeler set rol='yonetici', durum='aktif' where eposta='...';`

## Bilinmesi gerekenler
- Tutarlar kuruş olarak saklanır. Bakiye yalnız veritabanı işlemleriyle değişir, her değişiklik `hareketler` tablosuna yazılır.
- Bayi yalnız kendi kayıtlarını okuyabilir; hiçbir tabloya doğrudan yazılamaz.
