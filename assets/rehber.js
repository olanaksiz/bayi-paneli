'use strict';
/* Rehber sayfaları: ziyaret sayımı, panel ayarından gelen oranlar ve kazanç hesaplayıcı */
(async () => {
  if (document.body.dataset.sayfa) sayfaSay(document.body.dataset.sayfa);
  const tl = n => Math.round(n).toLocaleString('tr-TR') + ' ₺', $ = i => document.getElementById(i); let oran = 25;
  const hesapla = () => {
    document.querySelectorAll('[data-hesap]').forEach(x => { x.textContent = tl(x.dataset.hesap * oran / 100); });
    document.querySelectorAll('[data-kalan]').forEach(x => { x.textContent = tl(x.dataset.kalan * (100 - oran) / 100); });
    if (!$('hesap')) return; const f = +$('h-fiyat').value, a = +$('h-adet').value;
    $('h-fiyat-y').textContent = tl(f); $('h-adet-y').textContent = a; $('h-sonuc').textContent = tl(f * a * oran / 100);
  };
  $('hesap')?.addEventListener('input', hesapla); $('hesap')?.addEventListener('submit', e => e.preventDefault());
  if (!document.querySelector('[data-ayar],[data-hesap]')) return;
  try {
    const r = await fetch(AYAR.url + '/rest/v1/ayarlar?select=k,v&k=in.(kazanc_yuzde,davet_yuzde,davet_esik)', { headers: { apikey: AYAR.anahtar } }), a = Object.fromEntries((await r.json()).map(x => [x.k, x.v]));
    document.querySelectorAll('[data-ayar]').forEach(x => { const v = a[x.dataset.ayar]; if (/^\d+$/.test(v ?? '')) x.textContent = x.dataset.tur === 'tl' ? tl(v / 100) : v; });
    if (+a.kazanc_yuzde > 0) oran = +a.kazanc_yuzde;
  } catch { /* sayfadaki yazılı oranlar kalır */ }
  hesapla();
})();
