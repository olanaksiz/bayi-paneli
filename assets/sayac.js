'use strict';
/* Ziyaretçi sayacı: yalnız sayfa adını ve gelinen yeri bildirir. Çerez, IP ya da kişiye özel iz tutmaz.
   Giriş yapmış yönetici ve bayiler ile robotlar sayılmaz. */
const sayfaSay = (() => {
  let son, ilk = true;
  const KAYNAK = [['google', /(^|\.)google\./], ['instagram', /(^|\.)instagram\.com$/], ['tiktok', /(^|\.)tiktok\.com$/], ['facebook', /(^|\.)(facebook\.com|fb\.me)$/], ['youtube', /(^|\.)(youtube\.com|youtu\.be)$/], ['whatsapp', /(^|\.)(whatsapp\.com|wa\.me)$/]];
  const girisli = () => { try { return Object.keys(localStorage).some(k => /^sb-.+-auth-token$/.test(k)); } catch { return false; } };
  return sayfa => {
    if (sayfa === son) return; son = sayfa;
    const ua = navigator.userAgent; if (navigator.webdriver || /bot|crawl|spider|slurp|headless|lighthouse|inspection/i.test(ua) || girisli()) return;
    let yer = ''; try { yer = new URL(document.referrer).hostname; } catch { /* doğrudan gelmiş */ }
    const giris = ilk && yer !== location.hostname && !['reload', 'back_forward'].includes(performance.getEntriesByType('navigation')[0]?.type); ilk = false;
    const kaynak = KAYNAK.find(([, r]) => r.test(yer))?.[0] ?? (yer ? 'diger' : /Instagram/i.test(ua) ? 'instagram' : /TikTok|musical_ly|BytedanceWebview/i.test(ua) ? 'tiktok' : /FBAN|FBAV/.test(ua) ? 'facebook' : 'dogrudan');
    fetch(AYAR.url + '/rest/v1/rpc/ziyaret_yaz', { method: 'POST', keepalive: true, headers: { apikey: AYAR.anahtar, 'content-type': 'application/json' }, body: JSON.stringify({ p_sayfa: sayfa, p_kaynak: kaynak, p_giris: giris }) }).catch(() => {});
  };
})();
