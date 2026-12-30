'use strict';
const sb = supabase.createClient(AYAR.url, AYAR.anahtar);
const kok = document.getElementById('uygulama');
const DURUM = { yeni: 'Yeni', hazirlaniyor: 'Hazırlanıyor', kargoda: 'Kargoda', teslim: 'Teslim edildi', iptal: 'İptal edildi' };
const UYE = { bekliyor: 'Onay bekliyor', aktif: 'Aktif', pasif: 'Kapalı' };
const ODEME = { bekliyor: 'İnceleniyor', onay: 'Yüklendi', red: 'Onaylanmadı' };
const ILLER = 'Adana,Adıyaman,Afyonkarahisar,Ağrı,Aksaray,Amasya,Ankara,Antalya,Ardahan,Artvin,Aydın,Balıkesir,Bartın,Batman,Bayburt,Bilecik,Bingöl,Bitlis,Bolu,Burdur,Bursa,Çanakkale,Çankırı,Çorum,Denizli,Diyarbakır,Düzce,Edirne,Elazığ,Erzincan,Erzurum,Eskişehir,Gaziantep,Giresun,Gümüşhane,Hakkari,Hatay,Iğdır,Isparta,İstanbul,İzmir,Kahramanmaraş,Karabük,Karaman,Kars,Kastamonu,Kayseri,Kırıkkale,Kırklareli,Kırşehir,Kilis,Kocaeli,Konya,Kütahya,Malatya,Manisa,Mardin,Mersin,Muğla,Muş,Nevşehir,Niğde,Ordu,Osmaniye,Rize,Sakarya,Samsun,Siirt,Sinop,Sivas,Şanlıurfa,Şırnak,Tekirdağ,Tokat,Trabzon,Tunceli,Uşak,Van,Yalova,Yozgat,Zonguldak'.split(',');
const KARGOLAR = ['Aras Kargo', 'Yurtiçi Kargo', 'MNG Kargo', 'PTT Kargo', 'Sürat Kargo', 'HepsiJET', 'Kolay Gelsin'];
const SAYFA = 30;
let ben = null, ayar = {}, sayac = {};

/* ---------- Şablon: değerler kendiliğinden kaçışlanır ---------- */
class Ham { constructor(s) { this.s = s; } toString() { return this.s; } }
const kac = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const yaz = v => v instanceof Ham ? v.s : Array.isArray(v) ? v.map(yaz).join('') : v === false || v == null ? '' : kac(v);
const H = (p, ...v) => new Ham(p.reduce((a, x, i) => a + yaz(v[i - 1]) + x));

/* ---------- Biçimleme ---------- */
const tl = k => (k < 0 ? '-' : '') + (Math.abs(k) / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₺';
const tlYaz = k => k ? (k / 100).toFixed(2).replace('.', ',') : '';
function para(s) { // "1.250,50", "1250.50", "1250" -> kuruş; geçersizse null
  s = String(s ?? '').replace(/[\s₺]/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return /^\d{1,9}(\.\d{1,2})?$/.test(s) ? Math.round(parseFloat(s) * 100) : null;
}
const telOku = s => { const d = String(s ?? '').replace(/\D/g, '').replace(/^(0090|90|0)(?=\d{10}$)/, ''); return /^[2-5]\d{9}$/.test(d) ? '0' + d : null; };
const tel = t => String(t).replace(/^(\d{4})(\d{3})(\d{2})(\d{2})$/, '$1 $2 $3 $4');
const zaman = t => new Date(t).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', dateStyle: 'short', timeStyle: 'short' });
const gun = t => t.split('-').reverse().join('.');
const bugun = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
const yuzdeDus = f => f - Math.floor((f * yuzde() + 50) / 100);
const bayiFiyat = p => { const f = yuzdeDus(p.onerilen); return f - Math.floor((f * ben.iskonto + 50) / 100); }; // veritabanındaki hesapla aynı
const bitti = p => p.stok === 0;
const tlKisa = k => tl(k).replace(',00', '');
const yuzde = () => +ayar.kazanc_yuzde || 0;
const kucuk = s => s.toLocaleLowerCase('tr');

/* ---------- Veri ---------- */
class Hata extends Error {}
const al = async istek => {
  const r = await istek;
  if (r.error) {
    if (r.error.code === 'P0001') throw new Hata(r.error.message);
    if (r.error.code === '23514') throw new Hata('Bir alan geçersiz ya da çok uzun. Bilgileri kontrol edin.');
    console.error(r.error); throw new Hata('Bağlantı kurulamadı ya da işlem tamamlanamadı. İnternetinizi kontrol edip yeniden deneyin.');
  }
  return r;
};
const cek = async q => (await al(q)).data;
const islem = (ad, p) => cek(sb.rpc(ad, p));
const islev = ad => async g => { const { data, error } = await sb.functions.invoke(ad, { body: g }); if (error) throw new Hata('İşlem tamamlanamadı. Biraz sonra yeniden deneyin.'); if (data.hata) throw new Hata(data.hata); return data; };
const uyelik = islev('uyelik'), kargo = islev('kargo');
const resim = ad => ad.startsWith('https://') ? ad : `${AYAR.url}/storage/v1/object/public/gorseller/${ad}`;
async function ayarlariAl() { ayar = Object.fromEntries((await cek(sb.from('ayarlar').select('k,v'))).map(x => [x.k, x.v])); }
async function beniAl() {
  const { data: { session } } = await sb.auth.getSession();
  ben = session ? await cek(sb.from('uyeler').select('*').eq('id', session.user.id).maybeSingle()) : null;
  if (session && ben?.durum !== 'aktif') { const d = ben?.durum; ben = null; await sb.auth.signOut({ scope: 'local' }); return d ?? 'yok'; }
  return null;
}
async function gorselYukle(dosya, kenar) { // tarayıcıda küçültür, konum gibi gizli bilgileri de atar
  if (dosya.size > 25 << 20) throw new Hata('Görsel en fazla 25 MB olabilir.');
  let b; try { b = await createImageBitmap(dosya); } catch { throw new Hata('Görsel okunamadı. JPG, PNG ya da WEBP seçin.'); }
  const o = Math.min(1, kenar / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(b.width * o)); c.height = Math.max(1, Math.round(b.height * o));
  c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
  const d = await new Promise(r => c.toBlob(r, 'image/webp', .85)); // Safari webp yazamazsa PNG verir
  const ad = crypto.randomUUID() + (d.type === 'image/webp' ? '.webp' : '.png');
  const { error } = await sb.storage.from('gorseller').upload(ad, d, { contentType: d.type, cacheControl: '31536000' });
  if (error) { console.error(error); throw new Hata('Görsel yüklenemedi. Daha küçük bir görsel deneyin.'); }
  return ad;
}

/* ---------- Ortak parçalar ---------- */
const S = { goz: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>', davet: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c.6-3.8 3-5.5 6-5.5s5.4 1.7 6 5.5M18.5 7.5v6M15.5 10.500h6"/>', ev: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', kutu: '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>', ruj: '<path d="M9 12V7l5-3v8M7 12h9v8H7z"/>', cuzdan: '<path d="M4 7h15v12H4zM4 7l11-3v3M14 12h5v3h-5z"/>', kisi: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1-4 4-6 8-6s7 2 8 6"/>', ayar: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', bilgi: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 7.8v.2"/>', gelen: '<path d="M4 13l3-8h10l3 8v6H4zM4 13h5l1 2h4l1-2h5"/>' };
const simge = n => new Ham(`<svg viewBox="0 0 24 24" aria-hidden="true">${S[n]}</svg>`);
const MENU = { bayi: [['panel', 'Panel', 'ev'], ['urunler', 'Ürünler', 'ruj'], ['siparisler', 'Siparişler', 'kutu'], ['bakiye', 'Bakiye', 'cuzdan'], ['davet', new Ham('Davet<i> et, kazan</i>'), 'davet'], ['bilgi', 'Bilgi', 'bilgi'], ['hesap', 'Hesabım', 'kisi']], yonetici: [['ozet', 'Özet', 'ev'], ['gelen', new Ham('Gelen<i> siparişler</i>'), 'gelen'], ['bayiler', 'Bayiler', 'kisi'], ['odemeler', 'Ödemeler', 'cuzdan'], ['stok', 'Ürünler', 'ruj'], ['ziyaret', new Ham('Ziyaret<i>çiler</i>'), 'goz'], ['ayarlar', 'Ayarlar', 'ayar']] };
const AILE = { toplu: 'gelen', barkodlar: 'gelen', siparis: 'siparisler', kargo: 'siparisler', barkod: 'siparisler', yeni: 'siparisler', bayi: 'bayiler', duzenle: 'bayiler', urun: 'stok' };
const marka = () => ayar.logo ? H`<img class="logo" src="${resim(ayar.logo)}" alt="${ayar.firma}">` : H`<img class="logo" src="assets/logo.png" alt="${ayar.firma}">`;
const durum = (d, l = DURUM) => H`<span class="durum d-${d}">${l[d]}</span>`;
const TON = ['#A96F81', '#D08A78', '#7D4356', '#C9A08E', '#D79AAA', '#8C5247', '#96638A', '#BC6F78'];
const gorsel = p => p.gorsel ? H`<span class="gor"><img src="${resim(p.gorsel)}" alt="" loading="lazy"></span>` : H`<span class="gor bos" style="--t:${TON[p.id % 8]}" aria-hidden="true"></span>`;
const alan = (ad, etiket, o = {}) => H`<label class="alan"><span>${etiket}</span>${o.satir ? H`<textarea name="${ad}" rows="${o.satir}" maxlength="${o.max ?? 500}" ${o.zorunlu && new Ham('required')}>${o.deger}</textarea>` : H`<input name="${ad}" type="${o.tip ?? 'text'}" value="${o.deger}" maxlength="${o.max ?? 160}" ${new Ham(o.oz ?? '')} ${o.zorunlu && new Ham('required')}>`}${o.ipucu && H`<small>${o.ipucu}</small>`}</label>`;
const secim = (ad, etiket, sec, deger, bos) => H`<label class="alan"><span>${etiket}</span><select name="${ad}" required>${bos && H`<option value="">${bos}</option>`}${sec.map(([k, v]) => H`<option value="${k}" ${k === deger && new Ham('selected')}>${v}</option>`)}</select></label>`;
const hesapAlanlari = (u = {}) => H`<fieldset class="hesaplar"><legend>Sosyal medya hesaplarınız</legend><p class="yardim">En az birini yazmanız yeterli.</p><div class="iki">${alan('instagram', 'Instagram hesabınız', { deger: u.instagram, max: 80, oz: 'autocapitalize="none" autocomplete="off" placeholder="@kullaniciadi"' })}${alan('tiktok', 'TikTok hesabınız', { deger: u.tiktok, max: 80, oz: 'autocapitalize="none" autocomplete="off" placeholder="@kullaniciadi"' })}</div>${alan('diger_hesap', 'Diğer hesabınız (YouTube, Facebook, Telegram…)', { deger: u.diger_hesap, max: 160, oz: 'autocapitalize="none" autocomplete="off" placeholder="Bağlantısı ya da adı"' })}</fieldset>`;
const uyeAlanlari = (u = {}) => H`${alan('ad', 'Ad soyad', { deger: u.ad, zorunlu: 1, max: 120, oz: 'autocomplete="off"' })}${hesapAlanlari(u)}<div class="iki">${alan('telefon', 'Telefon', { tip: 'tel', deger: u.telefon && tel(u.telefon), zorunlu: 1, oz: 'autocomplete="off" placeholder="05XX XXX XX XX"' })}${ilSec(u.il)}</div>${alan('fatura', 'Vergi dairesi ve numarası (varsa)', { deger: u.fatura, max: 300 })}${alan('eposta', 'E-posta', { tip: 'email', deger: u.eposta, zorunlu: 1, oz: 'autocomplete="off"', ipucu: u.id && 'Bayi panele bu adresle girer. Değiştirirseniz yeni adresi ona iletin.' })}`;
const ilSec = d => secim('il', 'İl', ILLER.map(x => [x, x]), d, 'Seçin');
const PARA = 'inputmode="decimal" placeholder="0,00"', TELOZ = 'autocomplete="tel" placeholder="05XX XXX XX XX"';
const bos = m => H`<p class="bos-durum">${m}</p>`;
const dugme = (ad, sinif = 'ana-dugme') => H`<button class="${sinif}">${ad}</button><p class="form-hata" role="alert" hidden></p>`;
/* Instagram: bayinin yazdığı ad, @ad ya da profil linki; profil Instagram'ın kendi gömme sayfasıyla gelir */
const igAd = s => /^(?:https?:\/\/)?(?:(?:www\.|m\.)?instagram\.com\/)?@?([a-z0-9._]{1,30})\/?(?:\?.*)?$/i.exec(String(s ?? '').trim())?.[1];
const ttAd = s => /^(?:https?:\/\/)?(?:(?:www\.|m\.)?tiktok\.com\/)?@?([a-z0-9._]{1,30})\/?(?:\?.*)?$/i.exec(String(s ?? '').trim())?.[1];
const hesapAdi = u => igAd(u.instagram) ? '@' + igAd(u.instagram) : u.instagram || (u.tiktok ? 'TikTok @' + (ttAd(u.tiktok) ?? u.tiktok) : u.diger_hesap) || 'Hesap yazılmamış';
const hesapLink = u => [[igAd(u.instagram), 'Instagram', x => `https://www.instagram.com/${x}/`], [ttAd(u.tiktok), 'TikTok', x => `https://www.tiktok.com/@${x}`]].filter(x => x[0]); // TikTok profili gömülemiyor, düğmeyle açılır
const igKart = (u, baslik, alt) => { const a = igAd(u.instagram), l = hesapLink(u); return H`<section class="kart insta" data-insta-kart><header><div><h2>${baslik}</h2>${ben.rol === 'yonetici' && H`<p><a href="#/bayi/${u.id}">${u.ad}</a></p>`}${l.map(([x, y]) => H`<p>${y}: @${x}</p>`)}${u.diger_hesap && H`<p>Diğer: ${guvenli(u.diger_hesap) ? dis(u.diger_hesap, u.diger_hesap, '') : u.diger_hesap}</p>`}</div><div class="insta-dug">${l.map(([x, y, z]) => dis(z(x), `${y}’${y === 'TikTok' ? 'ta' : 'da'} aç`))}</div></header>${a ? H`<div class="insta-cer"><iframe src="https://www.instagram.com/${a}/embed/" title="@${a} Instagram profili" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>${alt || H`<p class="yardim">Kutuda “bağlantı bozuk” yazıyorsa bayinin hesabı gizlidir ya da başka sitelerde gösterilmesi kapalıdır. Üstteki düğmeyle açabilirsiniz.</p>`}` : u.instagram && H`<p class="yardim">Kayıtlı Instagram adı hatalı görünüyor, bu yüzden profil açılamıyor.</p>`}</section>`; };
function igAc(d) {
  const u = { id: d.insta, ad: d.ad, instagram: d.ig, tiktok: d.tt, diger_hesap: d.dg }, k = yaz(igKart(u, 'Siparişi veren'));
  kok.insertAdjacentHTML('beforeend', `<dialog class="insta-pencere">${k}<button class="dugme tam" type="button">Kapat</button></dialog>`);
  const p = kok.querySelector('.insta-pencere'); p.addEventListener('click', e => { if (e.target === p || e.target.closest('button,a[href^="#"]')) p.close(); }); p.addEventListener('close', () => p.remove()); p.showModal();
}
const iptalOlur = o => ben.rol === 'bayi' && ['yeni', 'hazirlaniyor'].includes(o.durum) && o.kargolar?.asama !== 'hazir'; // kargosu oluşturulana kadar
const iptalDugme = o => H`<button class="dugme tehlike" type="button" data-iptal="${o.id}" data-kim="${o.musteri}" data-tutar="${tl(o.toplam)}">Siparişi iptal et</button>`;
const IPTAL_NEDEN = ['Müşteri vazgeçti', 'Yanlış ürün ya da adet girdim', 'Müşteri bilgisi ya da adres hatalı', 'Diğer'];
function iptalSor({ iptal, kim, tutar }) {
  kok.insertAdjacentHTML('beforeend', yaz(H`<dialog class="iptal-sor" aria-labelledby="iptal-bas"><form data-form="iptal"><h2 id="iptal-bas">Sipariş #${iptal} iptal edilsin mi?</h2><p>${kim}, ${tutar}. Tutar bakiyenize iade edilir.</p><input type="hidden" name="no" value="${iptal}"><fieldset><legend>İptal nedeni</legend>${IPTAL_NEDEN.map(n => H`<label class="tik"><input type="radio" name="neden" value="${n}" required><span>${n}</span></label>`)}</fieldset>${alan('aciklama', 'Açıklama (isteğe bağlı)', { satir: 2, max: 200 })}${dugme('Siparişi iptal et', 'ana-dugme tehlike')}<button class="dugme tam" type="button" data-kapat>Vazgeç, sipariş kalsın</button></form></dialog>`));
  const d = kok.querySelector('.iptal-sor'), a = d.querySelector('[name=aciklama]');
  d.addEventListener('change', e => { if (e.target.name === 'neden') { a.required = e.target.value === 'Diğer'; a.previousElementSibling.textContent = a.required ? 'Nedenini yazın' : 'Açıklama (isteğe bağlı)'; if (a.required) a.focus(); } });
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-kapat]')) d.close(); });
  d.addEventListener('close', () => d.remove()); d.showModal();
}
const damga = () => H`<span class="damga">İptal edildi</span>`;
const iptalBilgi = (o, y) => [o.iptal_eden === 'bayi' ? (y ? 'Bayi iptal etti' : 'Siz iptal ettiniz') : 'Elyapa iptal etti', o.iptal_tarihi && zaman(o.iptal_tarihi)].filter(Boolean).join(', ');
const gizli = () => ben.rol === 'yonetici' ? 'gizli_yonetici' : 'gizli_bayi'; // panelden silinmiş iptaller
const siparisListesi = (l, bayi, sec) => H`<ul class="liste">${l.map(o => H`<li class="${o.durum === 'iptal' && 'iptalli'} ${sec && o.durum === 'iptal' && 'secmeli'}"><a href="#/siparis/${o.id}"><span class="no">#${o.id}</span><span class="kim"><b>${o.musteri}</b><small>${bayi && o.uyeler?.ad + ', '}${o.ilce} / ${o.il}</small></span>${o.durum === 'iptal' ? damga() : durum(o.durum)}<span class="tut"><span>${tl(o.toplam)}</span><small>${zaman(o.tarih)}</small></span>${o.durum === 'iptal' && H`<span class="neden">${iptalBilgi(o, ben.rol === 'yonetici')}${o.iptal_nedeni && `. Neden: ${o.iptal_nedeni}`}</span>`}</a>${iptalOlur(o) && iptalDugme(o)}${sec && o.durum === 'iptal' && H`<label class="sec-kutu"><input type="checkbox" value="${o.id}" aria-label="Sipariş #${o.id} seç"></label>`}</li>`)}</ul>`;
const hareketListesi = l => l.length ? H`<ul class="liste">${l.map(x => H`<li><span class="kim"><b>${x.aciklama}</b><small>${zaman(x.tarih)}</small></span><span class="tut ${x.tutar > 0 && 'arti'}">${x.tutar > 0 && '+'}${tl(x.tutar)}<small>Kalan ${tl(x.kalan)}</small></span></li>`)}</ul>` : bos('Henüz bakiye hareketi yok.');
const link = (yol, p) => { const q = new URLSearchParams(Object.entries(p).filter(([, v]) => v)).toString(); return `#/${yol}${q ? '?' + q : ''}`; };
const sayfalar = (yol, p, n, toplam) => { const son = Math.ceil(toplam / SAYFA); return son > 1 && H`<nav class="sayfa" aria-label="Sayfalar">${n > 1 && H`<a href="${link(yol, { ...p, n: n - 1 })}">Önceki</a>`}<span>${n} / ${son}</span>${n < son && H`<a href="${link(yol, { ...p, n: n + 1 })}">Sonraki</a>`}</nav>`; };
const aralik = n => [(n - 1) * SAYFA, n * SAYFA - 1];
const sekme = (yol, secenek, secili, p = {}) => H`<nav class="sekme" aria-label="Duruma göre">${[['', 'Tümü'], ...Object.entries(secenek)].map(([k, v]) => H`<a href="${link(yol, { ...p, durum: k })}" ${k === (secili ?? '') && new Ham('aria-current="true"')}>${v}</a>`)}</nav>`;
const aramaKutu = (yer, q) => H`<form class="suzgec" data-form="ara"><input class="ara" type="search" name="q" value="${q}" placeholder="${yer}" aria-label="Ara"><button class="dugme">Ara</button></form>`;
const suruntu = new Ham('<svg class="suruntu" viewBox="0 0 600 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><filter id="p" x="-10%" y="-20%" width="120%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".006 .11" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="46" xChannelSelector="R" yChannelSelector="G"/></filter></defs><g filter="url(#p)" fill="none" stroke-linecap="round" stroke-width="66"><path stroke="#7D4356" d="M70 70C220 40 380 80 500 50"/><path stroke="#A96F81" d="M110 165C260 140 400 175 545 150"/><path stroke="#D79AAA" d="M50 262C200 235 330 275 455 246"/><path stroke="#E8C3C4" d="M130 356C270 332 410 370 530 344"/></g></svg>');
const kapi = (baslik, metin, form) => H`<div class="kapi"><section class="tanitim">${suruntu}<div><a class="ana" href="#/">${marka()}</a><h1>${baslik}</h1><p>${metin}</p></div></section><section class="form">${form}</section></div>${altBilgi()}`;
const yokSayfa = () => ({ baslik: 'Bulunamadı', html: H`<h1>Bu kayıt bulunamadı</h1><p>Bağlantı eskimiş olabilir. <a href="#/">Ana sayfaya dönün</a>.</p>` });

/* ---------- Sayfalar: { baslik, html, kur? } döndürür ---------- */
const yukle = (ad, o) => new Promise((r, x) => { const n = Object.assign(document.createElement(ad), o, { onload: r, onerror: () => { n.remove(); x(new Hata('Sayfa yüklenemedi. İnternetinizi kontrol edin.')); } }); document.head.append(n); });
let anaHazir = null; // ana sayfanın dosyaları yalnız ilk açılışta iner
const genel = {
  async ana() {
    anaHazir ??= Promise.all([yukle('link', { rel: 'stylesheet', href: 'assets/ana.css?v=8' }), yukle('script', { src: 'assets/harita.js?v=1' }), yukle('script', { src: 'assets/ana.js?v=10' })]).catch(e => { anaHazir = null; throw e; });
    await anaHazir; return anaSayfa();
  },
  giris: () => ({ baslik: 'Giriş', html: kapi('Siz satın, kargosunu biz yapalım.', 'Takipçinizden siparişi alın, adresi panele girin. Ürün bayi fiyatıyla bakiyenizden düşer, müşterinize biz göndeririz.',
    H`<form data-form="giris"><h2>Bayi girişi</h2>${alan('eposta', 'E-posta', { tip: 'email', zorunlu: 1, oz: 'autocomplete="username"' })}${alan('sifre', 'Şifre', { tip: 'password', zorunlu: 1, max: 72, oz: 'autocomplete="current-password"' })}${dugme('Giriş yap')}<p class="yardim">Şifrenizi unuttuysanız ${ayar.telefon && H`<a href="tel:${ayar.telefon}">${tel(ayar.telefon)}</a> numarasından `}bize ulaşın, yenisini verelim.</p></form><div class="ikinci"><b>Henüz bayimiz değil misiniz?</b><a class="dugme" href="#/basvuru">Bayilik başvurusu yap</a></div>`) }),
  basvuru: (_, p) => { if (/^[0-9a-f]{7}$/i.test(p.davet ?? '')) hatirla('davet', p.davet.toUpperCase()); const davet = hatirla('davet') ?? ''; return ({ baslik: 'Bayilik başvurusu', html: kapi('Bayilik başvurusu', 'Instagram’da, TikTok’ta ya da başka bir yerde takipçiniz varsa başvurun. Bilgilerinizi inceleyip hesabınızı açacağız. Bayi fiyatlarını giriş yaptıktan sonra görürsünüz.',
    H`<form data-form="basvuru">${davet && H`<p class="davetli">Arkadaşınızın davetiyle başvuruyorsunuz.</p>`}<input type="hidden" name="davet" value="${davet}">${alan('ad', 'Ad soyad', { zorunlu: 1, max: 120, oz: 'autocomplete="name"' })}${hesapAlanlari()}<div class="iki">${alan('telefon', 'Telefon', { tip: 'tel', zorunlu: 1, oz: TELOZ })}${ilSec()}</div>${alan('fatura', 'Vergi dairesi ve numarası (varsa)', { max: 300 })}${alan('hakkinda', 'Kendinizden kısaca bahsedin (isteğe bağlı)', { satir: 3 })}${alan('eposta', 'E-posta', { tip: 'email', zorunlu: 1, oz: 'autocomplete="username"' })}${alan('sifre', 'Şifre', { tip: 'password', zorunlu: 1, max: 72, oz: 'minlength="8" autocomplete="new-password"', ipucu: 'En az 8 karakter' })}<label class="tik"><input type="checkbox" name="kabul" required><span><a href="#/kurumsal/bayilik-kosullari" target="_blank">Bayilik koşullarını</a> okudum, kabul ediyorum. <a href="#/kurumsal/kvkk" target="_blank">KVKK aydınlatma metnini</a> okudum.</span></label>${dugme('Başvuruyu gönder')}<p class="yardim">Hesabınız varsa <a href="#/giris">giriş yapın</a>.</p></form>`) }); },
};
/* Kurumsal sayfalar ve sitenin alt bölümü */
const KURUM = { hakkimizda: 'Hakkımızda', iletisim: 'İletişim', 'bayilik-kosullari': 'Bayilik koşulları', 'on-bilgilendirme': 'Ön bilgilendirme formu', 'mesafeli-satis': 'Mesafeli satış sözleşmesi', 'iptal-iade': 'İptal ve iade', teslimat: 'Teslimat ve kargo', 'fatura-vergi': 'Fatura ve vergi', gizlilik: 'Gizlilik ve güvenlik', kvkk: 'KVKK aydınlatma metni', cerez: 'Çerez politikası' };
const KURUM_GRUP = [['Kurumsal', ['hakkimizda', 'iletisim', 'bayilik-kosullari']], ['Sözleşmeler', ['on-bilgilendirme', 'mesafeli-satis', 'iptal-iade', 'teslimat', 'fatura-vergi']], ['Gizlilik', ['gizlilik', 'kvkk', 'cerez']]];
const kurumLink = (u, m) => H`<a href="#/kurumsal/${u}">${m ?? KURUM[u]}</a>`;
const REHBER = [['kore-kozmetik-bayilik', 'Kore kozmetik bayilik'], ['rehber/kozmetik-dropshipping', 'Kozmetik dropshipping'], ['rehber/bayilik-kazanc-hesabi', 'Kazanç hesabı'], ['rehber/influencer-satis-ortakligi', 'Influencer satış ortaklığı'], ['rehber/evden-kozmetik-satisi', 'Evden kozmetik satışı'], ['rehber/bayilik-sorulari', 'Sık sorulanlar']];
const altBilgi = () => H`<footer class="alt-bilgi ekran"><div class="alt-ic"><div class="alt-firma"><a href="#/">${marka()}</a><b>${ayar.unvan || ayar.firma}</b>${ayar.adres && H`<p>${ayar.adres}</p>`}<p>${ayar.telefon && H`<a href="tel:${ayar.telefon}">${tel(ayar.telefon)}</a>`}${ayar.eposta && H`<a href="mailto:${ayar.eposta}">${ayar.eposta}</a>`}</p>${[['Vergi dairesi', ayar.vergi_dairesi], ['Vergi no', ayar.vergi_no], ['MERSİS no', ayar.mersis], ['Ticaret sicil no', ayar.ticaret_sicil], ['KEP', ayar.kep]].filter(x => x[1]).map(([a, b]) => H`<small>${a}: ${b}</small>`)}</div>
  ${KURUM_GRUP.map(([ad, l]) => H`<nav aria-label="${ad}"><h2>${ad}</h2><ul>${l.map(u => H`<li>${kurumLink(u)}</li>`)}</ul></nav>`)}
  <nav aria-label="Bağlantılar"><h2>Elyapa</h2><ul><li><a href="https://elyapa.com" target="_blank" rel="noopener">elyapa.com</a></li><li><a href="https://www.instagram.com/elyapakorea/" target="_blank" rel="noopener">Instagram</a></li>${!ben && H`<li><a href="#/giris">Bayi girişi</a></li><li><a href="#/basvuru">Bayilik başvurusu</a></li>`}</ul></nav></div><nav class="alt-rehber" aria-label="Rehber"><a href="/rehber/">Rehber</a>${REHBER.map(([u, m]) => H`<a href="/${u}/">${m}</a>`)}</nav><p class="alt-son">© ${new Date().getFullYear()} ${ayar.unvan || ayar.firma}. Bağlantınız SSL ile korunur.</p></footer>`;
let kurumHazir;
async function kurumsal(u) {
  if (!Object.hasOwn(KURUM, u ?? '')) u = 'iletisim';
  if (!kurumHazir) kurumHazir = yukle('script', { src: 'assets/kurumsal.js?v=3' }).catch(e => { kurumHazir = null; throw e; });
  await kurumHazir; return { baslik: KURUM[u], html: H`${kurumSayfa(u)}` };
}
const acikSayfa = { kurumsal, kosullar: () => kurumsal('bayilik-kosullari') };

const bakiyeKart = () => H`<section class="bakiye"><div><span>Kullanılabilir bakiye</span><strong>${tl(ben.bakiye)}</strong></div><div class="dug"><a class="dugme acik" href="#/yeni">Sipariş oluştur</a><a class="dugme cizgi" href="#/bakiye">Bakiye yükle</a></div></section>`;
const hesap = () => ({ baslik: 'Hesabım', html: H`<h1>Hesabım</h1><div class="kolon"><form class="kart" data-form="bilgi"><h2>Bilgilerim</h2>${alan('ad', 'Ad soyad', { deger: ben.ad, zorunlu: 1, max: 120 })}${alan('telefon', 'Telefon', { tip: 'tel', deger: tel(ben.telefon), zorunlu: 1 })}${alan('fatura', 'Vergi dairesi ve numarası (varsa)', { deger: ben.fatura, max: 300 })}<p class="yardim">E-posta: ${ben.eposta}</p>${dugme('Bilgileri kaydet')}</form><form class="kart" data-form="sifre"><h2>Şifre değiştir</h2>${alan('eski', 'Mevcut şifre', { tip: 'password', zorunlu: 1, max: 72, oz: 'autocomplete="current-password"' })}${alan('sifre', 'Yeni şifre', { tip: 'password', zorunlu: 1, max: 72, oz: 'minlength="8" autocomplete="new-password"', ipucu: 'En az 8 karakter' })}${dugme('Şifreyi değiştir')}</form></div><button class="dugme mobil-cik" data-cikis>Çıkış yap</button>` });

const siparisAra = (q, t) => { const r = t.replace(/\D/g, ''); return q.or([`musteri.ilike.%${t}%`, `takip_no.ilike.%${t}%`, ...(r ? [`telefon.ilike.%${r}%`, `id.eq.${r.slice(0, 12)}`] : [])].join(',')); };
async function siparisler(_, p) {
  const n = Math.max(1, +p.n || 1), d = DURUM[p.durum] ? p.durum : '', t = (p.q ?? '').replace(/[,()"\\%*:]/g, ' ').trim();
  let q = sb.from('siparisler').select('*,uyeler(ad),kargolar(asama)', { count: 'exact' }).eq(gizli(), false).order('id', { ascending: false }).range(...aralik(n));
  if (d) q = q.eq('durum', d);
  if (t) q = siparisAra(q, t);
  const { data, count } = await al(q), f = { durum: d, q: t };
  return { baslik: 'Siparişler', html: H`<div class="bas"><h1>Siparişler</h1><a class="dugme koyu" href="#/yeni">Sipariş oluştur</a></div>${aramaKutu('Müşteri, telefon, sipariş ya da takip no', t)}${sekme('siparisler', DURUM, d, { q: t })}${iptalCubuk(data)}${data.length ? [siparisListesi(data, false, true), sayfalar('siparisler', f, n, count)] : bos(d || t ? 'Bu aramaya uyan sipariş yok.' : 'Henüz sipariş yok.')}`,
    kur: () => { secimKur(t); } };
}
const iptalCubuk = l => l.some(o => o.durum === 'iptal') && H`<div class="secim-cubuk"><label class="tik"><input type="checkbox" data-hepsi><span>İptal edilenlerin tamamını seç</span></label><button class="dugme tehlike" type="button" data-temizle disabled>Panelden sil</button></div>`;
function secimKur(arama) {
  const c = kok.querySelector('.secim-cubuk'); if (!c) return;
  const hepsi = c.querySelector('[data-hepsi]'), sil = c.querySelector('[data-temizle]'), kutu = [...kok.querySelectorAll('.sec-kutu input')], secili = new Set();
  const goster2 = () => { kutu.forEach(k => { k.checked = secili.has(+k.value); }); const s = secili.size, say = kutu.filter(k => k.checked).length; hepsi.checked = s > 0 && say === kutu.length; hepsi.indeterminate = s > 0 && !hepsi.checked; sil.disabled = !s; sil.textContent = s ? `Panelden sil (${s})` : 'Panelden sil'; };
  kutu.forEach(k => k.addEventListener('change', () => { secili[k.checked ? 'add' : 'delete'](+k.value); goster2(); }));
  hepsi.addEventListener('change', async () => {
    secili.clear(); if (!hepsi.checked) return goster2();
    kutu.forEach(k => secili.add(+k.value)); goster2(); if (arama) return; // aramada yalnız görünenler
    hepsi.disabled = sil.disabled = true; // öteki sayfalardaki iptaller de seçilir
    try { const q = sb.from('siparisler').select('id').eq('durum', 'iptal').eq(gizli(), false).order('id', { ascending: false }).limit(1000); (await cek(q)).forEach(o => secili.add(o.id)); } catch { /* bu sayfadakiler seçili kalır */ }
    hepsi.disabled = false; goster2();
  });
  sil.addEventListener('click', async () => {
    if (!confirm(`İptal edilmiş ${secili.size} sipariş panelinizden silinsin mi? Bakiye hareketleri değişmez.`)) return;
    sil.disabled = true;
    try { const n = await islem('siparis_temizle', { p_ids: [...secili] }); bildir(`${n} sipariş panelden silindi.`); goster(); } catch (x) { bildir(x.message, 'hata'); bildirimGoster(); goster2(); }
  });
}
/* ---------- Yönetici sipariş tablosu ---------- */
const SIRA = { '': 'Sipariş tarihi (yeniden eskiye)', eski: 'Sipariş tarihi (eskiden yeniye)', tutar: 'Tutar (yüksekten düşüğe)' }, ADET = [20, 50, 100];
const SEKME = { yeni: 'Yeni', islemde: 'İşleme alınanlar', hazirlaniyor: 'Hazırlanıyor', kargoda: 'Kargoda', teslim: 'Teslim edildi', iptal: 'İptal edildi' };
const suz = (q, f) => { // "işleme alınan": kargo kodu oluşmuş, henüz kargoya verilmemiş sipariş. Sorguda kargolar(...) bulunmalı
  q = q.eq('gizli_yonetici', false);
  if (f.durum === 'islemde') q = q.in('durum', TAHTA).eq('kargolar.asama', 'hazir').not('kargolar', 'is', null);
  else if (f.durum === 'hazirlaniyor') q = q.eq('durum', f.durum).eq('kargolar.asama', 'hazir').is('kargolar', null);
  else if (f.durum) q = q.eq('durum', f.durum);
  if (f.bayi) q = q.eq('bayi', f.bayi); return f.q ? siparisAra(q, f.q) : q;
};
const tur = o => TAHTA.includes(o.durum) && o.kargolar?.asama === 'hazir' ? 'islemde' : o.durum;
const sayfaNo = (p, n, son) => son > 1 && H`<nav class="sayfa-no" aria-label="Sayfalar">${n > 1 && H`<a href="${link('siparisler', { ...p, n: n - 1 })}" aria-label="Önceki sayfa">‹</a>`}${[...new Set([1, n - 1, n, n + 1, son])].filter(x => x >= 1 && x <= son).map((x, i, l) => H`${i > 0 && x - l[i - 1] > 1 && H`<span>…</span>`}<a href="${link('siparisler', { ...p, n: x })}" ${x === n && new Ham('aria-current="page"')}>${x}</a>`)}${n < son && H`<a href="${link('siparisler', { ...p, n: n + 1 })}" aria-label="Sonraki sayfa">›</a>`}</nav>`;
const tabloSatir = (o, taze) => {
  const k = o.kargolar?.asama === 'hazir' && o.durum !== 'iptal' ? o.kargolar : null, acik = TAHTA.includes(o.durum), iptal = o.durum === 'iptal', no = k ? k.takip_no || k.barkod : o.takip_no, l = o.siparis_kalemleri;
  return H`<tr class="${iptal && 'iptalli'} ${taze && 'taze'}"><td class="t-sec"><label><input type="checkbox" value="${o.id}" data-durum="${tur(o)}" aria-label="Sipariş #${o.id} seç"></label></td>
  <td class="t-no"><p><a class="no" href="#/siparis/${o.id}">#${o.id}</a><button type="button" class="kopya" data-kopya="${o.id}">Kopyala</button></p><p>Sipariş tarihi: <b>${zaman(o.tarih)}</b></p><p>Bayi: <a href="#/bayi/${o.uyeler.id}">${o.uyeler.ad}</a></p><p><button type="button" class="kopya" data-insta="${o.uyeler.id}" data-ad="${o.uyeler.ad}" data-ig="${o.uyeler.instagram}" data-tt="${o.uyeler.tiktok}" data-dg="${o.uyeler.diger_hesap}">${hesapAdi(o.uyeler)}</button></p>${iptal && H`<p class="neden">${iptalBilgi(o, true)}${o.iptal_nedeni && H`<br>Neden: ${o.iptal_nedeni}`}</p>`}</td>
  <td data-b="Alıcı"><b>${o.musteri}</b><p>${o.ilce} / ${o.il}</p><p><a href="tel:${o.telefon}">${tel(o.telefon)}</a></p></td>
  <td class="t-urun" data-b="Ürünler">${l.slice(0, 3).map(u => H`<div><span class="t-gor">${gorsel(u.urunler ?? { id: 0 })}<i>${u.adet}</i></span><span><b>${u.ad}</b>${u.kod && H`<small>Ürün kodu: ${u.kod}</small>`}<small>Birim fiyat: ${tl(u.fiyat)}</small></span></div>`)}${l.length > 3 && H`<a href="#/siparis/${o.id}">${l.length - 3} ürün daha</a>`}</td>
  <td data-b="Kargo">${k?.firma || o.kargo_firma ? H`<b>${k?.firma || o.kargo_firma}</b>${no && H`<p>${no}</p><button type="button" class="kopya" data-kopya="${no}">Kopyala</button>`}` : H`<p>${iptal ? 'Kargo yok' : 'Henüz oluşturulmadı'}</p>`}</td>
  <td class="t-tutar" data-b="Tutar"><p>Satış tutarı</p><b>${tl(o.ara_toplam + o.kazanc)}</b><p>Bayi kârı: ${tl(o.kazanc)}</p>${o.kargo_ucreti > 0 && H`<p>Kargo: ${tl(o.kargo_ucreti)}</p>`}<p>${iptal ? 'İade edilen' : 'Bakiyeden düşen'}</p><b>${tl(o.toplam)}</b></td>
  <td class="t-durum" data-b="Durum">${iptal ? damga() : k && acik ? H`<span class="durum d-hazirlaniyor">İşleme alındı</span>` : durum(o.durum)}${k && acik ? H`<a class="dugme gul" href="#/barkod/${o.id}">Barkodu yazdır</a>` : acik ? H`<a class="dugme gul" href="#/kargo/${o.id}">Kargo oluştur</a>` : k ? H`<a class="dugme gul" href="${takipLinki(k)}" target="_blank" rel="noopener noreferrer">Kargo takip</a>` : false}
    <details class="acilir"><summary>İşlemler</summary><div><a href="#/siparis/${o.id}">Sipariş ayrıntısı</a>${!iptal && H`<a href="#/fis/${o.id}">Paket fişi</a>`}${k && acik && H`<a href="${takipLinki(k)}" target="_blank" rel="noopener noreferrer">Kargo takip</a><form data-form="yolaCikti"><input type="hidden" name="no" value="${o.id}"><input type="hidden" name="kargo" value="${o.kargo_firma}"><input type="hidden" name="takip" value="${o.takip_no}"><button>Kargoya teslim ettim</button><p class="form-hata" role="alert" hidden></p></form>`}${o.durum === 'yeni' && H`<form data-form="hazirla"><input type="hidden" name="no" value="${o.id}"><button>Hazırlamaya başla</button><p class="form-hata" role="alert" hidden></p></form>`}<button type="button" data-kopya="${`${o.musteri}\n${tel(o.telefon)}\n${o.adres}\n${o.ilce} / ${o.il}`}">Adresi kopyala</button>${acik && !k && H`<a class="kotu" href="#/siparis/${o.id}">İptal ve iade</a>`}</div></details></td></tr>`;
};
async function siparisTablosu(_, p) {
  const k = ADET.includes(+p.k) ? +p.k : 20, n = Math.max(1, +p.n || 1), d = SEKME[p.durum] ? p.durum : '', s = SIRA[p.s] ? p.s : '', t = (p.q ?? '').replace(/[,()"\\%*:]/g, ' ').trim();
  let q = sb.from('siparisler').select('*,uyeler(id,ad,instagram,tiktok,diger_hesap),siparis_kalemleri(id,ad,kod,adet,fiyat,urunler(id,gorsel)),kargolar(*)', { count: 'exact' });
  if (s === 'tutar') q = q.order('toplam', { ascending: false }); q = q.order('id', { ascending: s === 'eski' }).order('id', { referencedTable: 'siparis_kalemleri' }).range((n - 1) * k, n * k - 1);
  q = suz(q, { durum: d, q: t, bayi: p.bayi });
  let iq = sb.from('siparisler').select('id').eq('durum', 'iptal').eq('gizli_yonetici', false).order('id', { ascending: false }).limit(1000); if (p.bayi) iq = iq.eq('bayi', p.bayi);
  const [{ data, count }, iptaller, l, b] = await Promise.all([al(q), cek(iq), cek(sb.from('siparisler').select('id,durum,kargolar(asama)').in('durum', TAHTA).order('id').limit(500)), cek(sb.from('siparisler').select('toplam').neq('durum', 'iptal').gte('tarih', new Date(bugun() + 'T00:00:00+03:00').toISOString()))]);
  const eski = gorulen, ses = hatirla('ses') !== '0', adet = x => l.filter(o => tur(o) === x).length, isle = l.filter(o => tur(o) !== 'islemde').slice(0, TOPLU); gorulen = new Set([...(eski ?? []), ...l.map(o => o.id)]);
  const sekmeler = Object.fromEntries(Object.entries(SEKME).map(([a, x]) => [a, ['yeni', 'islemde', 'hazirlaniyor'].includes(a) && adet(a) ? `${x} (${adet(a)})` : x])), f = { durum: d, q: t, bayi: p.bayi, s, k: k === 20 ? '' : k };
  return { baslik: d ? SEKME[d] : 'Gelen siparişler', imza: 'i' + imza(l), idler: l.map(o => o.id), html: H`<div class="genis"><div class="bas"><h1>${d ? SEKME[d] + (d === 'islemde' ? '' : ' siparişler') : 'Gelen siparişler'}</h1><p class="nabiz">Canlı</p><button class="duz" type="button" data-ses aria-pressed="${ses}">${ses ? 'Ses açık' : 'Ses kapalı'}</button><p class="t-toplam">Bugün <b>${b.length}</b> sipariş, <b>${tl(b.reduce((t, x) => t + x.toplam, 0))}</b><small>${d || t ? 'Bu listede' : 'Toplam'} ${count} sipariş. Son güncelleme: ${zaman(Date.now())}</small></p><button class="dugme" type="button" data-csv>Excel ile indir</button></div>
  ${aramaKutu('Müşteri, telefon, sipariş ya da takip no', t)}${sekme('siparisler', sekmeler, d, { ...f, durum: undefined })}
  <button class="tazele" type="button" data-yenile-tahta hidden>Liste değişti, göstermek için dokunun</button>
  <div class="t-arac">${isle.length > 0 && H`<a class="dugme gul" href="${link('toplu', { no: isle.map(o => o.id).join() })}">Hepsini işleme al (${isle.length})</a>`}<details class="acilir toplu"><summary>Toplu işlemler</summary><div><button type="button" data-toplu="hazirla">Yalnız hazırlanıyor yap</button><button type="button" data-toplu="excel">Seçilenleri Excel ile indir</button><button type="button" class="kotu" data-toplu="sil">İptalleri panelden sil</button></div></details>${count > 0 && H`<button class="dugme" type="button" data-tamami>Tamamını seç (${count})</button>`}${!d && !t && iptaller.length > 0 && H`<button class="dugme tehlike" type="button" data-iptaller>İptallerin tamamını seç (${iptaller.length})</button>`}<label>Sırala <select data-git="s">${Object.entries(SIRA).map(([a, b]) => H`<option value="${a}" ${a === s && new Ham('selected')}>${b}</option>`)}</select></label><label class="t-sag">Her sayfada <select data-git="k">${ADET.map(a => H`<option value="${a}" ${a === k && new Ham('selected')}>${a} sipariş</option>`)}</select></label>${sayfaNo(f, n, Math.ceil(count / k))}</div>
  <div class="t-secili" hidden><b role="status"></b><button class="dugme gul" type="button" data-toplu="isle"></button><button class="dugme gul" type="button" data-toplu="yazdir"></button><button class="dugme" type="button" data-toplu="teslim"></button><button class="duz" type="button" data-birak>Seçimi bırak</button></div>
  ${data.length ? H`<table class="tablo"><thead><tr><th class="t-sec"><label><input type="checkbox" data-hepsi aria-label="Bu sayfadakilerin tamamını seç"></label></th><th>Sipariş bilgileri</th><th>Alıcı</th><th>Ürünler</th><th>Kargo</th><th>Tutar</th><th>Durum</th></tr></thead><tbody>${data.map(o => tabloSatir(o, eski && !eski.has(o.id) && TAHTA.includes(o.durum)))}</tbody></table>${sayfaNo(f, n, Math.ceil(count / k))}` : bos(d || t || p.bayi ? 'Bu aramaya uyan sipariş yok.' : 'Henüz sipariş yok.')}</div>`,
    kur: () => tabloKur(f, iptaller.map(x => x.id)) };
}
function tabloKur(f, iptaller) {
  const g = kok.querySelector('.genis'), kutu = [...g.querySelectorAll('tbody .t-sec input')], hepsi = g.querySelector('[data-hepsi]'), bilgi = g.querySelector('.t-secili'), toplu = g.querySelector('.toplu'), secili = new Map(); // no -> durum
  const say = (...d) => [...secili].filter(([, x]) => d.includes(x)).map(([no]) => no);
  const yenile = () => {
    kutu.forEach(k => { k.checked = secili.has(+k.value); k.closest('tr').classList.toggle('secili', k.checked); });
    const n = kutu.filter(k => k.checked).length; if (hepsi) { hepsi.checked = n > 0 && n === kutu.length; hepsi.indeterminate = n > 0 && n < kutu.length; }
    bilgi.hidden = !secili.size; bilgi.querySelector('b').textContent = `${secili.size} sipariş seçili`; toplu.classList.toggle('kapali', !secili.size); if (!secili.size) toplu.open = false;
    for (const [is, l, ad] of [['hazirla', say('yeni'), 'Yalnız hazırlanıyor yap'], ['isle', say('yeni', 'hazirlaniyor'), 'İşleme al, kargo kodu oluştur'], ['yazdir', say('islemde'), 'Barkodları yazdır'], ['teslim', say('islemde'), 'Kargoya teslim ettim'], ['excel', [...secili.keys()], 'Seçilenleri Excel ile indir'], ['sil', say('iptal'), 'İptalleri panelden sil']]) { const b = g.querySelector(`[data-toplu=${is}]`); b.disabled = !l.length; if (b.closest('.t-secili')) b.hidden = !l.length; b.textContent = l.length ? `${ad} (${l.length})` : ad; }
  };
  const koy = (k, d) => d ? secili.set(+k.value, k.dataset.durum) : secili.delete(+k.value);
  kutu.forEach(k => k.addEventListener('change', () => { koy(k, k.checked); yenile(); }));
  hepsi?.addEventListener('change', () => { const d = hepsi.checked; if (!d) secili.clear(); else kutu.forEach(k => koy(k, true)); yenile(); });
  toplu.querySelector('summary').addEventListener('click', e => { if (!secili.size) e.preventDefault(); });
  g.querySelector('[data-iptaller]')?.addEventListener('click', () => { secili.clear(); iptaller.forEach(no => secili.set(no, 'iptal')); yenile(); toplu.open = true; });
  g.querySelector('[data-tamami]')?.addEventListener('click', async e => { // öteki sayfalardakiler de seçilir
    const b = e.currentTarget; b.disabled = true;
    try { const l = await cek(suz(sb.from('siparisler').select('id,durum,kargolar(asama)'), f).order('id', { ascending: false }).limit(1000)); l.forEach(o => secili.set(o.id, tur(o))); yenile(); } catch (x) { bildir(x.message, 'hata'); bildirimGoster(); }
    b.disabled = false;
  });
  g.querySelector('[data-birak]').addEventListener('click', () => { secili.clear(); yenile(); });
  g.querySelectorAll('[data-git]').forEach(x => x.addEventListener('change', () => { location.hash = link('siparisler', { ...f, [x.dataset.git]: x.value === '20' ? '' : x.value }); }));
  g.querySelector('[data-csv]').addEventListener('click', e => csvIndir(e.target, f));
  g.addEventListener('click', async e => {
    const b = e.target.closest('[data-toplu]'); if (!b) return; const is = b.dataset.toplu;
    if (is === 'excel') { await csvIndir(b, { ids: [...secili.keys()] }); return yenile(); }
    if (is === 'isle' || is === 'yazdir') {
      const l = is === 'isle' ? say('yeni', 'hazirlaniyor') : say('islemde'); if (l.length > TOPLU) { bildir(`Bir seferde en çok ${TOPLU} sipariş seçebilirsiniz.`, 'hata'); return bildirimGoster(); }
      location.hash = link(is === 'isle' ? 'toplu' : 'barkodlar', { no: l.join() }); return;
    }
    if (is === 'teslim') return void await teslimEt(say('islemde'), b);
    const l = say(is === 'sil' ? 'iptal' : 'yeni');
    if (!confirm(is === 'sil' ? `İptal edilmiş ${l.length} sipariş panelinizden silinsin mi? Bakiye hareketleri değişmez.` : `${l.length} sipariş “Hazırlanıyor” yapılsın mı?`)) return;
    b.disabled = true;
    try { if (is === 'sil') bildir(`${await islem('siparis_temizle', { p_ids: l })} sipariş panelden silindi.`); else { for (const no of l) await islem('siparis_guncelle', { p_id: no, p_durum: 'hazirlaniyor' }); bildir(`${l.length} sipariş hazırlanıyor.`); } } catch (x) { bildir(x.message, 'hata'); }
    goster();
  });
  yenile();
}
/* ---------- Toplu kargo ---------- */
const TOPLU = 100, noListe = p => [...new Set((p.no ?? '').split(',').map(Number))].filter(n => Number.isSafeInteger(n) && n > 0).slice(0, TOPLU);
const ayniAnda = async (l, n, f) => { const k = [...l]; await Promise.all(Array.from({ length: n }, async () => { while (k.length) await f(k.shift()); })); };
async function teslimEt(l, b) {
  if (!l.length || !confirm(`${l.length} sipariş kargoya teslim edildi olarak işaretlensin mi? Bayiler siparişlerini “Kargoda” görür.`)) return;
  b.disabled = true; let n = 0;
  try { for (const o of await cek(sb.from('siparisler').select('id,kargo_firma,takip_no').in('id', l).in('durum', TAHTA))) { await islem('siparis_guncelle', { p_id: o.id, p_durum: 'kargoda', p_kargo: o.kargo_firma, p_takip: o.takip_no }); n++; } bildir(`${n} sipariş kargoda.`); }
  catch (x) { bildir(`${n} sipariş işaretlendi, kalanlar işaretlenemedi: ${x.message}`, 'hata'); }
  if (adres().yol === 'siparisler') goster(); else git('siparisler?durum=kargoda');
}
async function topluIsle(_, p) {
  const no = noListe(p), l = no.length ? await cek(sb.from('siparisler').select('id,durum,musteri,il,ilce,siparis_kalemleri(ad,adet),kargolar(asama)').in('id', no).order('id')) : [];
  const acik = l.filter(o => ['yeni', 'hazirlaniyor'].includes(tur(o)));
  if (!acik.length) return { baslik: 'İşleme al', html: H`<h1>İşleme al</h1>${bos('Seçtiğiniz siparişlerin hepsi zaten işleme alınmış.')}<a class="dugme koyu" href="#/siparisler?durum=islemde">İşleme alınanlara git</a>` };
  if (!ayar.geliver) return { baslik: 'Geliver’i bağlayın', html: H`<h1>Önce Geliver’i bağlayın</h1>${geliverForm()}` };
  const olcu = 'inputmode="decimal"';
  return { baslik: 'İşleme al', html: H`<h1>${acik.length} siparişi işleme al</h1><form class="kart t-paket"><h2>Paket ölçüsü (hepsi için)</h2><div>${alan('en', 'En (cm)', { deger: ayar.paket_en, zorunlu: 1, max: 6, oz: olcu })}${alan('boy', 'Boy (cm)', { deger: ayar.paket_boy, zorunlu: 1, max: 6, oz: olcu })}${alan('yuk', 'Yükseklik (cm)', { deger: ayar.paket_yuk, zorunlu: 1, max: 6, oz: olcu })}${alan('kg', 'Ağırlık (kg)', { deger: ayar.paket_kg, zorunlu: 1, max: 6, oz: olcu })}<button class="dugme">Fiyatları yenile</button></div></form>
    <ul class="liste t-is">${acik.map(o => H`<li data-no="${o.id}"><span class="no">#${o.id}</span><span class="kim"><b>${o.musteri}</b><small>${o.ilce} / ${o.il}</small><small>${o.siparis_kalemleri.map(k => `${k.ad} ×${k.adet}`).join(', ')}</small></span><span class="t-sonuc" aria-live="polite">Sırada</span></li>`)}</ul>
    <div class="t-alt"><p aria-live="polite"></p><button class="dugme gul" type="button" data-al disabled>Kargo kodlarını oluştur</button></div>`, kur: () => topluKur(acik) };
}
function topluKur(l) {
  const f = kok.querySelector('.t-paket'), alt = kok.querySelector('.t-alt'), bilgi = alt.querySelector('p'), al = alt.querySelector('[data-al]'), d = new Map(l.map(o => [o.id, { o, hal: 'sirada' }])), ilceler = {}; let is = 0, aliyor = false;
  const yer = x => kok.querySelector(`.t-is [data-no="${x.o.id}"] .t-sonuc`);
  const ciz = x => {
    const y = yer(x); if (!y) return; y.className = 't-sonuc h-' + x.hal;
    y.innerHTML = yaz(x.hal === 'fiyat' ? H`<select aria-label="Sipariş #${x.o.id} kargo firması" ${aliyor && new Ham('disabled')}>${x.teklifler.map(t => H`<option value="${t.id}" ${t === x.sec && new Ham('selected')}>${t.ad}: ${tl(t.tutar)}</option>`)}</select>${x.baska && H`<small>${ayar.kargo_firma} fiyat vermedi, en uygunu seçildi.</small>`}`
      : x.hal === 'ilce' ? H`<select data-ilce aria-label="Sipariş #${x.o.id} ilçesi"><option value="">İlçeyi seçin</option>${x.ilceler.map(i => H`<option>${i}</option>`)}</select><small>Bayi ilçeyi “${x.o.ilce}” yazmış, Geliver’de yok.</small>`
      : x.hal === 'hata' ? H`<b>${x.hata}</b><button type="button" class="kopya" data-yeniden>Yeniden dene</button>` : x.hal === 'bitti' ? H`<b>Kargo kodu oluştu</b>` : { sirada: 'Sırada', soruyor: 'Fiyat alınıyor…', aliyor: 'Kargo kodu oluşturuluyor…' }[x.hal]);
  };
  const topla = () => {
    const h = n => [...d.values()].filter(x => x.hal === n), hz = h('fiyat'), bt = h('bitti'), bek = h('sirada').length + h('soruyor').length, sorun = h('hata').length + h('ilce').length, tutar = hz.reduce((t, x) => t + x.sec.tutar, 0);
    bilgi.innerHTML = yaz(aliyor ? H`Kargo kodları oluşturuluyor: <b>${bt.length} / ${d.size - sorun}</b>. Bu sayfayı kapatmayın.` : bek ? H`Fiyatlar alınıyor: <b>${d.size - bek} / ${d.size}</b>` : H`${bt.length > 0 && H`<b>${bt.length} siparişin kargo kodu hazır.</b> `}${hz.length > 0 && H`${hz.length} sipariş, toplam <b>${tl(tutar)}</b> Geliver bakiyenizden düşecek. `}${sorun > 0 && H`${sorun} siparişte düzeltme gerekiyor.`}`);
    al.disabled = aliyor || bek > 0 || !hz.length; al.hidden = !aliyor && !bek && !hz.length; al.textContent = hz.length ? `Kargo kodlarını oluştur (${hz.length})` : 'Kargo kodlarını oluştur';
    let y = alt.querySelector('.t-bitti'); if (bt.length && !aliyor) { if (!y) { y = document.createElement('div'); y.className = 't-bitti'; alt.append(y); } y.innerHTML = yaz(H`<a class="dugme gul" href="${link('barkodlar', { no: bt.map(x => x.o.id).join() })}">Barkodları yazdır (${bt.length})</a><a class="dugme" href="#/siparisler?durum=islemde">İşleme alınanlar</a>`); }
  };
  const koy = (x, y) => { Object.assign(x, y); ciz(x); topla(); };
  const sor = async (x, no) => {
    if (no !== is || !f.isConnected) return; koy(x, { hal: 'soruyor' });
    try {
      if (!x.ilce) { const h = await (ilceler[x.o.il + '|' + x.o.ilce] ??= kargo({ is: 'hazirla', siparis: x.o.id }).catch(e => { delete ilceler[x.o.il + '|' + x.o.ilce]; throw e; })); if (no !== is) return; if (!h.ilce) return koy(x, { hal: 'ilce', ilceler: h.ilceler }); x.ilce = h.ilce; }
      const r = await kargo({ is: 'teklif', siparis: x.o.id, ilce: x.ilce, ...Object.fromEntries(new FormData(f)) }); if (no !== is) return;
      if (r.hazir) return koy(x, { hal: 'bitti' });
      const v = r.teklifler.find(t => ayar.kargo_firma && t.ad.startsWith(ayar.kargo_firma)); koy(x, { hal: 'fiyat', gonderi: r.gonderi, teklifler: r.teklifler, sec: v ?? r.teklifler[0], baska: !!ayar.kargo_firma && !v });
    } catch (e) { if (no === is) koy(x, { hal: 'hata', hata: e instanceof Hata ? e.message : 'Fiyat alınamadı.' }); }
  };
  const hepsineSor = () => { const no = ++is, k = [...d.values()].filter(x => x.hal !== 'bitti'); k.forEach(x => { x.hal = 'sirada'; ciz(x); }); topla(); ayniAnda(k, 3, x => sor(x, no)); };
  f.addEventListener('submit', e => { e.preventDefault(); if (!aliyor) hepsineSor(); });
  f.addEventListener('input', () => { if (aliyor) return; is++; d.forEach(x => { if (x.hal !== 'bitti') { x.hal = 'sirada'; ciz(x); } }); bilgi.textContent = 'Ölçü değişti. Fiyatları yenileyin.'; al.disabled = true; });
  const liste = kok.querySelector('.t-is');
  liste.addEventListener('change', e => { const x = d.get(+e.target.closest('[data-no]').dataset.no); if ('ilce' in e.target.dataset) { x.ilce = e.target.value; if (x.ilce) sor(x, is); } else { x.sec = x.teklifler.find(t => t.id === e.target.value); x.baska = false; topla(); } });
  liste.addEventListener('click', e => { if (e.target.closest('[data-yeniden]') && !aliyor) sor(d.get(+e.target.closest('[data-no]').dataset.no), is); });
  al.addEventListener('click', async () => {
    const k = [...d.values()].filter(x => x.hal === 'fiyat'), tutar = k.reduce((t, x) => t + x.sec.tutar, 0); let bakiyeBitti = '';
    if (!confirm(`${k.length} sipariş için kargo kodu oluşturulsun mu? Geliver bakiyenizden toplam ${tl(tutar)} düşer.`)) return;
    aliyor = true; const uyar = e => e.preventDefault(); addEventListener('beforeunload', uyar); f.querySelector('button').disabled = true; k.forEach(ciz); topla();
    await ayniAnda(k, 2, async x => {
      if (bakiyeBitti) return koy(x, { hal: 'hata', hata: bakiyeBitti });
      koy(x, { hal: 'aliyor' });
      try { await kargo({ is: 'al', siparis: x.o.id, gonderi: x.gonderi, teklif: x.sec.id }); koy(x, { hal: 'bitti' }); }
      catch (e) { const m = e instanceof Hata ? e.message : 'Kargo oluşturulamadı.'; if (m.startsWith('Geliver bakiyeniz')) bakiyeBitti = m; koy(x, { hal: 'hata', hata: m }); }
    });
    aliyor = false; removeEventListener('beforeunload', uyar); f.querySelector('button').disabled = false; topla();
    if (f.isConnected) sayaclar(); else { bildir(`${k.filter(x => x.hal === 'bitti').length} siparişin kargo kodu oluşturuldu.`); bildirimGoster(true); }
  });
  hepsineSor();
}
const pdfYazdir = (c, u) => { if (matchMedia('(pointer:coarse)').matches) return void open(u); try { c.contentWindow.focus(); c.contentWindow.print(); } catch { open(u); } }; // telefonda gömülü PDF yazdırılamaz, ayrı sekmede açılır
let pdfHazir;
async function barkodlar(_, p) {
  const no = noListe(p), l = (no.length ? await cek(sb.from('siparisler').select('id,durum,musteri,il,ilce,siparis_kalemleri(ad,adet),kargolar(asama,firma,takip_no,barkod)').in('id', no).order('id')) : []).filter(o => tur(o) === 'islemde');
  const urun = o => o.siparis_kalemleri.map(k => `${k.ad} ×${k.adet}`).sort().join(', '); l.sort((a, b) => urun(a).localeCompare(urun(b), 'tr') || a.id - b.id); // aynı ürünün barkodları art arda çıkar
  if (!l.length) return { baslik: 'Barkodlar', html: H`<h1>Barkodlar</h1>${bos('Yazdırılacak barkod yok. Önce siparişleri işleme alın.')}<a href="#/siparisler">Siparişlere dön</a>` };
  return { baslik: 'Barkodlar', html: H`<div class="bas"><h1>${l.length} kargo barkodu</h1><div class="kargo-dug sag"><button class="dugme gul" type="button" data-hepsini-yazdir disabled>Tamamını yazdır</button><a class="dugme" data-indir hidden download="barkodlar-${bugun()}.pdf">PDF indir</a><button class="dugme" type="button" data-teslim>Hepsini kargoya teslim ettim</button></div></div>
    <p class="t-durumu" role="status">Barkodlar hazırlanıyor: 0 / ${l.length}</p><iframe class="barkod" title="Kargo barkodları" hidden></iframe><h2>Paket sırası</h2><p class="yardim">Barkodlar bu sırayla çıkar. Aynı ürünler art arda gelir.</p><ol class="t-sira">${l.map(o => H`<li data-no="${o.id}"><a href="#/siparis/${o.id}">#${o.id}</a> <b>${o.musteri}</b>, ${o.ilce} / ${o.il}<small>${urun(o)}</small></li>`)}</ol><p><a href="#/siparisler?durum=islemde">İşleme alınanlara dön</a></p>`, kur: () => barkodlarKur(l) };
}
async function barkodlarKur(l) {
  const q = s => kok.querySelector(s), c = q('.barkod'), durumu = q('.t-durumu'), b = q('[data-hepsini-yazdir]'), i = q('[data-indir]');
  q('[data-teslim]').addEventListener('click', e => teslimEt(l.map(o => o.id), e.target));
  try {
    if (!window.PDFLib) await (pdfHazir ??= yukle('script', { src: 'assets/pdf-lib.js?v=1' }).catch(e => { pdfHazir = null; throw e; }));
    const dosya = new Map(), hata = []; let n = 0;
    await ayniAnda(l, 4, async o => { if (!c.isConnected) return; try { dosya.set(o.id, await PDFLib.PDFDocument.load(await (await kargo({ is: 'etiket', siparis: o.id })).arrayBuffer(), { ignoreEncryption: true })); } catch (e) { hata.push(o.id); const s = q(`.t-sira [data-no="${o.id}"]`); s?.insertAdjacentHTML('beforeend', yaz(H`<small class="neden">${e instanceof Hata ? e.message : 'Barkod okunamadı.'}</small>`)); } durumu.textContent = `Barkodlar hazırlanıyor: ${++n} / ${l.length}`; });
    if (!c.isConnected) return; if (!dosya.size) { durumu.textContent = 'Barkodlar alınamadı. Biraz sonra sayfayı yenileyin.'; return; }
    const t = await PDFLib.PDFDocument.create(); for (const o of l) { const d = dosya.get(o.id); if (d) (await t.copyPages(d, d.getPageIndices())).forEach(s => t.addPage(s)); }
    const u = URL.createObjectURL(new Blob([await t.save()], { type: 'application/pdf' }));
    c.src = u + '#toolbar=0&navpanes=0&view=Fit'; c.hidden = false; i.href = u; i.hidden = false; b.disabled = false; b.textContent = `Tamamını yazdır (${dosya.size})`; b.addEventListener('click', () => pdfYazdir(c, u));
    durumu.textContent = hata.length ? `${dosya.size} barkod hazır, ${hata.length} barkod alınamadı. Aşağıda kırmızıyla yazıyor.` : `${dosya.size} barkod hazır.`;
  } catch (e) { durumu.textContent = e instanceof Hata ? e.message : 'Barkodlar birleştirilemedi. Biraz sonra yeniden deneyin.'; }
}
/* ---------- Kargo takibi ---------- */
const KARGO = { information_received: 'Kargo kaydı oluşturuldu', package_accepted: 'Kargo şubeye teslim edildi', package_departed: 'Yolda', package_processing: 'Aktarma merkezinde', delivery_scheduled: 'Alıcının şubesinde', out_for_delivery: 'Dağıtımda', package_damaged: 'Paket hasarlı', package_forwarded_to_another_carrier: 'Aracı firmaya verildi', delivery_rescheduled: 'Dağıtım zamanı değişti', delivered: 'Teslim edildi', package_lost: 'Paket kayıp', package_undeliverable: 'Teslim edilemiyor', return_to_sender: 'Gönderene geri dönüyor' };
const KARGO_ADIM = ['Hazırlandı', 'Yolda', 'Dağıtımda', 'Teslim edildi'];
const yolaCikmadi = k => ['', 'PRE_TRANSIT', 'UNKNOWN'].includes(k.kod);
const kargoAdim = k => k.kod === 'DELIVERED' ? 3 : k.altkod === 'out_for_delivery' ? 2 : yolaCikmadi(k) ? 0 : 1;
const guvenli = u => /^https?:\/\//.test(u ?? '') ? u : '';
const takipLinki = k => guvenli(k.takip_url) || `https://app.geliver.io/tracking/${k.gonderi_id}`; // firma linki şubeye teslimde oluşur, Geliver sayfası baştan çalışır
const dis = (u, ad, sinif = 'dugme') => H`<a class="${sinif}" href="${u}" target="_blank" rel="noopener noreferrer">${ad}</a>`;
const kargoKart = (o, k, y) => {
  const a = kargoAdim(k), u = takipLinki(k), sorun = ['FAILURE', 'RETURNED'].includes(k.kod) || k.altkod === 'package_damaged';
  return H`<section class="kart kargo"><h2>Kargo takibi</h2><p>${k.firma} <b>${k.takip_no || k.barkod}</b>${!k.takip_no && H`<small>Kargo kodu. Takip numarası paket şubeye teslim edilince oluşur.</small>`}</p>
  <ol class="kargo-yol ${sorun && 'sorun'}">${KARGO_ADIM.map((x, i) => H`<li class="${i <= a && 'gecti'}" ${i === a && new Ham('aria-current="step"')}>${x}</li>`)}</ol>
  <p class="kargo-son"><b>${KARGO[k.altkod] ?? (k.detay || 'Kargo kaydı oluşturuldu')}</b>${k.konum && `, ${k.konum}`}${k.kod_tarihi && H`<small>${zaman(k.kod_tarihi)}</small>`}</p>
  <div class="kargo-dug">${y && H`<a class="dugme koyu" href="#/barkod/${o.id}">Barkodu yazdır</a>`}${dis(`https://wa.me/9${o.telefon}?text=${encodeURIComponent(`Merhaba ${o.musteri}, siparişinizin kargo takip linki: ${u}`)}`, 'Müşteriye WhatsApp’tan gönder', y ? 'dugme' : 'dugme koyu')}<button class="dugme" type="button" data-kopya="${u}">Takip linkini kopyala</button>${dis(u, 'Kargoyu izle')}</div>
  ${y && ['', 'PRE_TRANSIT'].includes(k.kod) && H`<form data-form="kargoIptal" data-onay="Kargo iptal edilsin mi? Etiket geçersiz olur, sipariş açık kalır.">${dugme('Kargoyu iptal et', 'duz')}</form>`}</section>`;
};
const geliverForm = () => H`<form class="kart geliver" data-form="geliver"><h2>Kargo bağlantısı (Geliver)</h2>${ayar.geliver ? H`<p>${durum('aktif', { aktif: 'Bağlı' })} Kargo oluşturabilir, barkod yazdırabilirsiniz. Takip bilgisi kendiliğinden güncellenir.</p>` : H`<ol><li>${dis('https://app.geliver.io/apitokens', 'Geliver API anahtarları sayfasını açın', '')}.</li><li>Yeni anahtar oluşturup tamamını kopyalayın.</li><li>Aşağıya yapıştırıp bağlayın.</li></ol>`}${alan('anahtar', ayar.geliver ? 'Yeni API anahtarı' : 'Geliver API anahtarı', { tip: 'password', zorunlu: 1, max: 4000, oz: 'autocomplete="off"', ipucu: 'Sunucuda saklanır, panelde bir daha gösterilmez.' })}${dugme(ayar.geliver ? 'Anahtarı değiştir' : 'Geliver’i bağla')}</form>`;
async function kargoTazele(id) { // Geliver'den son durumu sorar, değiştiyse sayfayı yeniler
  try { if ((await kargo({ is: 'yenile', siparis: +id })).degisti && adres().yol === 'siparis' && adres().id === id && !kok.querySelector('form:focus-within')) goster(true); } catch { /* eldeki bilgi görünmeye devam eder */ }
}
async function siparisAl(id) { return /^\d+$/.test(id ?? '') ? cek(sb.from('siparisler').select('*,uyeler(id,ad,instagram,tiktok,diger_hesap,telefon),siparis_kalemleri(*),siparis_gecmisi(*),kargolar(*)').eq('id', id).order('id', { referencedTable: 'siparis_kalemleri' }).order('id', { referencedTable: 'siparis_gecmisi' }).maybeSingle()) : null; }
async function siparis(id) {
  const o = await siparisAl(id), y = ben.rol === 'yonetici'; if (!o) return yokSayfa();
  const k = o.kargolar?.asama === 'hazir' && o.durum !== 'iptal' ? o.kargolar : null, acik = ['yeni', 'hazirlaniyor'].includes(o.durum);
  return { baslik: `Sipariş #${id}`, kur: () => k && kargoTazele(id), html: H`<div class="bas"><h1 class="${o.durum === 'iptal' && 'cizik'}">Sipariş #${id}</h1>${o.durum !== 'iptal' && durum(o.durum)}${y && H`<a class="dugme sag" href="#/fis/${id}">Paket fişi</a>`}</div>
  ${k ? kargoKart(o, k, y) : y && acik && H`<section class="takip"><div><b>Kargosu henüz oluşturulmadı</b><span>Alıcı bilgileri Geliver’e gider, barkodu buradan yazdırırsınız.</span></div><a class="dugme koyu" href="#/kargo/${id}">Geliver’den kargo oluştur</a></section>`}
  ${!y && !k && o.takip_no && H`<section class="takip"><div><span>${o.kargo_firma || 'Kargo'} takip numarası</span><b>${o.takip_no}</b></div><button class="dugme" type="button" data-kopya="${o.takip_no}">Kopyala</button></section>`}
  ${iptalOlur(o) && H`<section class="takip iptal"><div><b>Siparişten vazgeçtiyseniz iptal edebilirsiniz</b><span>Kargosu oluşturulana kadar iptal açık. Tutar hemen bakiyenize döner.</span></div>${iptalDugme(o)}</section>`}
  ${o.durum === 'iptal' && H`<section class="iptal-kart">${damga()}<div><b>${iptalBilgi(o, y)}</b><p>Neden: ${o.iptal_nedeni || 'yazılmadı'}</p><p>${tl(o.toplam)} ${y ? 'bayinin bakiyesine' : 'bakiyenize'} iade edildi.${y && ' Bu paketi göndermeyin.'}</p></div></section>`}
  <div class="kolon"><section class="kart"><h2>Ürünler</h2><div class="kaydir"><table><thead><tr><th>Ürün</th><th class="s">Adet</th><th class="s">Tutar</th></tr></thead><tbody>${o.siparis_kalemleri.map(k => H`<tr><td>${k.ad}<small>${k.kod && k.kod + ', '}birim ${tl(k.fiyat)}</small></td><td class="s">${k.adet}</td><td class="s">${tl(k.fiyat * k.adet)}</td></tr>`)}</tbody><tfoot><tr><td colspan="2">Kargo</td><td class="s">${o.kargo_ucreti ? tl(o.kargo_ucreti) : 'Ücretsiz'}</td></tr><tr class="top"><td colspan="2">Bakiyeden düşen</td><td class="s">${tl(o.toplam)}</td></tr></tfoot></table></div>
  ${!y && o.kazanc > 0 && o.durum !== 'iptal' && H`<p class="kazanc-satir">Bu siparişten kazancınız <b>${tl(o.kazanc)}</b></p>`}${y && H`<p class="yardim">Bayi: <a href="#/bayi/${o.uyeler.id}">${o.uyeler.ad}</a> (${hesapAdi(o.uyeler)})</p>`}
  <h2>Geçmiş</h2><ol class="gecmis">${o.siparis_gecmisi.map(g => H`<li>${durum(g.durum)}<small>${zaman(g.tarih)}</small></li>`)}</ol></section>
  <div><section class="kart"><h2>Teslimat</h2><address><b>${o.musteri}</b><br><a href="tel:${o.telefon}">${tel(o.telefon)}</a><br>${o.eposta && H`${o.eposta}<br>`}<span class="coklu">${o.adres}</span><br>${o.ilce} / ${o.il}</address>${o.notu && H`<p class="not"><b>Sipariş notu:</b> ${o.notu}</p>`}
  ${y && H`<button class="dugme" type="button" data-kopya="${`${o.musteri}\n${tel(o.telefon)}\n${o.adres}\n${o.ilce} / ${o.il}`}">Adresi kopyala</button>`}</section>${y && igKart(o.uyeler, 'Siparişi veren bayi')}
  ${y && o.durum !== 'iptal' && H`<form class="kart" data-form="siparisDurum"><h2>Durumu güncelle</h2>${secim('durum', 'Durum', Object.entries(DURUM).filter(([k]) => k !== 'iptal'), o.durum)}<div class="iki">${alan('kargo', 'Kargo firması', { deger: o.kargo_firma, max: 60, oz: 'list="kargolar"' })}${alan('takip', 'Takip numarası', { deger: o.takip_no, max: 80 })}</div><datalist id="kargolar">${KARGOLAR.map(x => H`<option value="${x}">`)}</datalist>${dugme('Durumu kaydet')}</form>
  <form class="kart" data-form="iptal" data-onay="Sipariş iptal edilsin mi? ${tl(o.toplam)} bayinin bakiyesine iade edilir."><h2>İptal ve iade</h2>${alan('neden', 'İptal nedeni (bayi görür)', { max: 300 })}<label class="tik"><input type="checkbox" name="stok" checked><span>Ürünleri stoğa geri ekle</span></label>${dugme('İptal et ve bakiyeyi iade et', 'dugme tehlike')}</form>`}</div></div>` };
}

const bayi = {
  async panel() {
    const [o, l] = await Promise.all([islem('ozet'), cek(sb.from('siparisler').select('*,kargolar(asama)').eq('gizli_bayi', false).order('id', { ascending: false }).limit(6))]);
    return { baslik: 'Panel', kur: () => secimKur(), html: H`<h1>Merhaba, ${ben.ad.split(' ')[0]}</h1>${bakiyeKart()}<dl class="ozet"><div><dt>Bu ay sipariş</dt><dd>${o.adet}</dd></div><div><dt>Bu ay satılan ürün</dt><dd>${o.urun}</dd></div><div><dt>Bu ay kazancınız</dt><dd>${tl(o.kazanc)}</dd></div></dl>${yuzde() > 0 && H`<p class="kazanc-satir">Satışlarınızdan <b>%${yuzde()} net kâr</b> kazanırsınız. <a href="#/bilgi">Nasıl çalışır?</a></p>`}${+ayar.davet_yuzde > 0 && H`<a class="davet-serit" href="#/davet"><span><b>Arkadaşını davet et, sattığı her üründen %${ayar.davet_yuzde} ekstra kazan</b>Referans bağlantını tek dokunuşla paylaş.</span><i>Bağlantımı aç</i></a>`}<div class="yanli"><div><div class="bas"><h2>Son siparişler</h2>${l.length > 0 && H`<a href="#/siparisler">Tümünü gör</a>`}</div>${iptalCubuk(l)}${l.length ? siparisListesi(l, false, true) : bos('Henüz siparişiniz yok. Bakiyeniz yüklendiğinde ilk siparişinizi oluşturabilirsiniz.')}</div>${igKart(ben, 'Sosyal medya hesaplarınız', H`<details class="diger"><summary>Profiliniz burada açılmıyor mu?</summary><p>Kutuda “bağlantı bozuk olabilir” yazıyorsa Instagram hesabınız gizlidir ya da başka sitelerde gösterilmesi kapalıdır. Açmak için Instagram uygulamasında:</p><ol><li>Ayarlar’dan hesap gizliliğine girin, hesabınız gizliyse herkese açık yapın.</li><li>Ayarlar’daki paylaşım bölümünde “web sitelerine gömmeye izin ver” seçeneğini açın.</li></ol><p>Başka bir hesap görünüyorsa bize yazın, düzeltelim.</p></details>`)}</div>` };
  },
  async urunler() {
    const l = (await cek(sb.from('urunler').select('*').order('kategori').order('ad'))).sort((a, b) => bitti(a) - bitti(b));
    return { baslik: 'Ürünler', html: H`<div class="bas"><h1>Ürünler</h1><a class="dugme koyu" href="#/yeni">Birden çok ürün sipariş et</a></div>${l.length ? H`<input class="ara" type="search" data-ara=".urun" placeholder="Ürün ara" aria-label="Ürün ara"><div class="urunler">${l.map(p => H`<article class="urun">${gorsel(p)}<div><small>${p.kategori}</small><h3>${p.ad}</h3>${p.aciklama && H`<p class="coklu">${p.aciklama}</p>`}<dl><div class="satis"><dt>Satış fiyatı</dt><dd>${tl(p.onerilen)}</dd></div><div><dt>Bakiyenizden düşer</dt><dd>${tl(bayiFiyat(p))}</dd></div><div class="kazanc"><dt>Net kârınız</dt><dd>${tl(p.onerilen - bayiFiyat(p))}</dd></div></dl>${p.stok > 0 && p.stok <= 5 && H`<span class="durum d-yeni">Son ${p.stok} adet</span>`}</div>${bitti(p) ? H`<button class="dugme" disabled>Tükendi</button>` : H`<a class="dugme koyu" href="#/yeni?urun=${p.id}">Bu ürün için sipariş oluştur</a>`}</article>`)}</div>` : bos('Henüz satışta ürün yok. Ürünler eklendiğinde burada göreceksiniz.')}` };
  },
  async yeni(_, p0) {
    const sec = +p0.urun || 0, l = (await cek(sb.from('urunler').select('*').or('stok.is.null,stok.gt.0').order('kategori').order('ad'))).sort((a, b) => (b.id === sec) - (a.id === sec));
    if (!l.length) return { baslik: 'Sipariş oluştur', html: H`<h1>Sipariş oluştur</h1>${bos('Şu anda stokta ürün yok. Stok geldiğinde sipariş oluşturabilirsiniz.')}` };
    return { baslik: 'Sipariş oluştur', html: H`<h1>Sipariş oluştur</h1><form data-form="yeni"><div class="siparis-duzen"><section class="kart urun-sec" id="urun-sec"><div class="sec-ust"><h2>Müşterinizin sepetine ekleyin</h2><button class="dugme koyu" type="button" data-sec="0">Tamam</button></div>${l.length > 6 && H`<input class="ara" type="search" data-ara=".vitrin article" placeholder="Ürün ara" aria-label="Ürün ara">`}<div class="vitrin" tabindex="0" role="group" aria-label="Ürünler">${l.map(p => H`<article data-urun="${p.id}">${gorsel(p)}<h3>${p.ad}</h3><p><b>${tl(p.onerilen)}</b><small>Bakiyeden ${tl(bayiFiyat(p))}</small></p><button class="dugme" type="button" data-ekle="${p.id}">Sepete ekle</button></article>`)}</div></section>
    <section class="kart"><h2>Müşteri ve teslimat</h2><div class="sepet"><header><b data-t="kimin"></b><span data-t="ozet" aria-live="polite"></span></header><p class="sepet-bos">Sepet boş. İlk ürünü ekleyin.</p><div class="satirlar">${l.map(p => H`<div class="satir" data-id="${p.id}" data-fiyat="${bayiFiyat(p)}" data-satis="${p.onerilen}" hidden>${gorsel(p)}<span class="kim"><b>${p.ad}</b><small>${tl(p.onerilen)}${p.stok > 0 && p.stok <= 5 && `, son ${p.stok} adet`}</small></span><span class="adet"><button type="button" data-d="-1" aria-label="${p.ad} azalt">−</button><input type="number" inputmode="numeric" value="${p.id === sec ? 1 : 0}" min="0" max="${p.stok ?? 999}" aria-label="${p.ad} adedi"><button type="button" data-d="1" aria-label="${p.ad} artır">+</button></span></div>`)}</div><button class="dugme koyu urun-ekle" type="button" data-sec="1" aria-controls="urun-sec" aria-expanded="false">Ürün ekle</button><div class="toplam"><dl><div><dt>Ürünler</dt><dd data-t="ara"></dd></div><div><dt>Kargo</dt><dd data-t="kargo"></dd></div><div class="top"><dt>Bakiyeden düşecek</dt><dd data-t="top"></dd></div><div><dt>Kalan bakiye</dt><dd data-t="kalan"></dd></div><div><dt>Müşteriden alacağınız</dt><dd data-t="satis"></dd></div><div class="kazanc"><dt>Sizin kazancınız</dt><dd data-t="kazanc"></dd></div></dl></div></div>${alan('musteri', 'Müşteri adı soyadı', { zorunlu: 1, max: 120, oz: 'autocomplete="off"' })}${alan('telefon', 'Müşteri telefonu', { tip: 'tel', zorunlu: 1, oz: 'autocomplete="off" placeholder="05XX XXX XX XX"' })}<div class="iki">${ilSec()}${alan('ilce', 'İlçe', { zorunlu: 1, max: 60, oz: 'autocomplete="off"' })}</div>${alan('eposta', 'Müşteri e-postası (isteğe bağlı)', { tip: 'email', oz: 'autocomplete="off"', ipucu: 'Yazarsanız kargo firması müşteriyi e-postayla da bilgilendirebilir.' })}${alan('adres', 'Açık adres', { satir: 3, zorunlu: 1, ipucu: 'Mahalle, cadde, bina ve daire numarası' })}${alan('notu', 'Sipariş notu (isteğe bağlı)', { satir: 2 })}
    <div class="onay"><p class="uyari" role="status" hidden></p>${dugme('Siparişi onayla')}<p class="yardim">Onaylayarak <a href="#/kurumsal/on-bilgilendirme" target="_blank">ön bilgilendirme formunu</a> ve <a href="#/kurumsal/mesafeli-satis" target="_blank">mesafeli satış sözleşmesini</a> kabul edersiniz.</p></div></section></div></form>`, kur: sepetKur };
  },
  async bakiye(_, p) {
    const n = Math.max(1, +p.n || 1);
    const [b, h] = await Promise.all([cek(sb.from('odemeler').select('*').order('id', { ascending: false }).limit(10)), al(sb.from('hareketler').select('*', { count: 'exact' }).order('id', { ascending: false }).range(...aralik(n)))]);
    return { baslik: 'Bakiye', html: H`<h1>Bakiye</h1>${bakiyeKart()}<div class="kolon"><section class="kart"><h2>Bakiye yükle</h2>${ayar.iban ? H`<p>Tutarı aşağıdaki hesaba gönderin, ardından formu doldurun.</p><div class="takip"><div><span>${[ayar.hesap_adi, ayar.banka].filter(Boolean).join(', ')}</span><b>${ayar.iban.replace(/(.{4})/g, '$1 ').trim()}</b></div><button class="dugme" type="button" data-kopya="${ayar.iban}">Kopyala</button></div>` : H`<p>Ödeme bilgileri için bizimle iletişime geçin. Ödemeyi yaptıktan sonra formu doldurun.</p>`}
    <form data-form="odeme"><div class="iki">${alan('tutar', 'Gönderdiğiniz tutar', { zorunlu: 1, oz: PARA, max: 20 })}${alan('gun', 'Ödeme tarihi', { tip: 'date', deger: bugun(), zorunlu: 1, oz: `max="${bugun()}"` })}</div>${alan('gonderen', 'Gönderen adı', { deger: ben.ad, zorunlu: 1, max: 120 })}${alan('notu', 'Not (isteğe bağlı)', { max: 300 })}${dugme('Ödemeyi bildir')}</form></section>
    <section class="kart"><h2>Bildirimlerim</h2>${b.length ? H`<ul class="liste">${b.map(x => H`<li><span class="kim"><b>${tl(x.tutar)}</b><small>${gun(x.odeme_gunu)}</small></span>${durum(x.durum, ODEME)}</li>`)}</ul>` : H`<p class="yardim">Henüz ödeme bildirimi yapmadınız.</p>`}</section></div><h2>Hesap hareketleri</h2>${hareketListesi(h.data)}${sayfalar('bakiye', {}, n, h.count)}` };
  },
  async davet() {
    const d = await islem('davet_ozet'), esik = +ayar.davet_esik || 100000, y = +ayar.davet_yuzde || 0, birikim = Math.max(0, d.kesin - d.odenen), oran = Math.min(100, birikim * 100 / esik), u = `${location.origin + location.pathname}#/basvuru?davet=${d.kod}`;
    const metin = `Elyapa’nın influencer satış ağında satış yapıyorum. Ürünü sen anlatıyorsun, kargoyu onlar gönderiyor, satıştan %${yuzde()} kâr sende kalıyor. Benim bağlantımla başvurabilirsin: ${u}`;
    return { baslik: 'Arkadaş kazancı', html: H`<h1>Arkadaşınızdan %${y} ekstra kazanç</h1><section class="davet-kart"><div><p>Biriken ekstra kazancınız</p><strong>${tl(birikim)}</strong><progress max="100" value="${oran}" aria-label="Biriken kazanç"></progress><p>${tlKisa(esik)} olunca bakiyenize kendiliğinden eklenir. Kalan: <b>${tl(Math.max(0, esik - birikim))}</b></p></div><div><h2>Referans bağlantınız</h2><button class="davet-link" type="button" data-kopya="${u}">${u.replace(/^https?:\/\//, '')}</button><small>Kopyalamak için bağlantıya dokunun</small><button class="dugme acik tam" type="button" data-paylas="${metin}">Arkadaşınla paylaş</button></div></section>
    <dl class="ozet"><div><dt>Toplam arkadaş kazancı</dt><dd>${tl(d.kesin)}</dd></div><div><dt>Bakiyenize eklenen</dt><dd>${tl(d.odenen)}</dd></div><div><dt>Teslimi beklenen</dt><dd>${tl(d.yolda)}</dd></div></dl>
    <h2>Davet ettiğiniz arkadaşlar</h2>${d.arkadas.length ? H`<ul class="liste">${d.arkadas.map(a => H`<li><span class="kim"><b>${a.ad}</b><small>${gun(a.tarih.slice(0, 10))}, ${a.adet} teslim edilen sipariş</small></span>${durum(a.durum, UYE)}<span class="tut">${tl(a.kazanc)}</span></li>`)}</ul>` : bos('Henüz arkadaşınız katılmadı. Bağlantınızı paylaşarak başlayın.')}
    <h2>Nasıl çalışır?</h2><ol class="adimlar"><li><h3>Bağlantınızı gönderin</h3><p>Arkadaşınız bağlantınızla başvurur. Onayladığımızda sizin davetiniz olarak kaydolur.</p></li><li><h3>Arkadaşınız satsın</h3><p>Sattığı her üründen, satış fiyatı üzerinden %${y} ekstra kazanç sağlarsınız. Örneğin 1.000 ₺’lik satıştan ${tlKisa(y * 1000)} ekstra kazanırsınız. Arkadaşınızın kendi kârı azalmaz.</p></li><li><h3>Kazancınız bakiyeniz olsun</h3><p>Sipariş teslim edilince kazanç kesinleşir. Her ${tlKisa(esik)} birikince ${tlKisa(esik)} bakiyenize kendiliğinden eklenir. İptal edilen siparişten kazanç doğmaz.</p></li></ol>` };
  },
  async bilgi() {
    const k = yuzde();
    const adim = [['Numuneniz gelir', 'Satacağınız ürünlerin numunelerini size göndeririz. Ürünü deneyin, elinizde tutun, içeriğinizi onunla çekin.'],
      ['Çevrenize satarsınız', 'Ürünü takipçilerinize ve çevrenize elyapa.com’daki fiyattan satar, ödemeyi müşterinizden siz alırsınız.'],
      ['Bakiyeniz yüklenir', 'Bakiye sayfasındaki hesaba ödemenizi yapıp bildirin. Kontrol edince bakiyenizi yükleriz.'],
      ['Siparişi panele girersiniz', 'Ürünü seçin, müşterinizin adını, telefonunu ve adresini yazın. Satış fiyatından %${k} kârınız çıkarılır, kalanı bakiyenizden düşer.'],
      ['Biz göndeririz', 'Siparişi hazırlayıp müşterinize kargolarız. Takip numarasını sipariş sayfanızda görürsünüz.']];
    const soru = [['Kazancımı nasıl alırım?', `Müşterinizden satış fiyatının tamamını siz alırsınız, bakiyenizden ise %${k} eksiği düşer. Aradaki fark net kârınızdır.`],
      ['Bakiyem ne zaman yüklenir?', 'Ödemenizi bildirdikten sonra hesabımızı kontrol edip onaylarız. Durumu Bakiye sayfasından izleyebilirsiniz.'],
      ['Siparişi iptal edebilir miyim?', 'Evet. Kargosu oluşturulana kadar sipariş sayfasından iptal edebilirsiniz, tutar hemen bakiyenize döner. Kargosu oluşturulduysa bize ulaşın.'],
      ['Kargo nerede, nasıl öğrenirim?', 'Kargo oluşturulunca sipariş sayfasında takip bölümü açılır. Takip linkini tek dokunuşla WhatsApp’tan müşterinize gönderebilirsiniz.'],
      ['Pakette fiyat yazar mı?', 'Hayır. Panelden çıkan paket fişinde yalnız ürün ve teslimat bilgisi yer alır.']];
    return { baslik: 'Bayilik bilgileri', html: H`<h1>Bayilik nasıl çalışır?</h1>${k > 0 && H`<section class="kazanc-kart"><div><p>Satışlarınızdan</p><strong>%${k}</strong><p>net kâr kazanırsınız</p></div><div class="hesapla"><label for="kac">Ayda ne kadarlık satış yaparsınız?</label><input id="kac" type="range" min="1000" max="200000" step="1000" value="20000"><p>Ayda <output for="kac" data-t="adet"></output> satarsanız <b data-t="tutar"></b> net kâr edersiniz.</p></div></section>`}
    <h2>Beş adımda satış</h2><ol class="adimlar">${adim.map(([a, b]) => H`<li><h3>${a}</h3><p>${b}</p></li>`)}</ol><div class="bilgi-dug"><a class="dugme koyu" href="#/yeni">Sipariş oluştur</a><a class="dugme" href="#/urunler">Ürünlere bak</a></div>
    <h2>Sık sorulanlar</h2><div class="sorular">${soru.map(([a, b]) => H`<details><summary>${a}</summary><p>${b}</p></details>`)}</div>${ayar.telefon && H`<p>Başka sorunuz varsa bizi arayın: <a href="tel:${ayar.telefon}">${tel(ayar.telefon)}</a></p>`}`,
      kur: () => { const r = kok.querySelector('#kac'); if (!r) return; const y = () => { kok.querySelector('[data-t=adet]').textContent = tlKisa(r.value * 100); kok.querySelector('[data-t=tutar]').textContent = tlKisa(r.value * k); }; r.addEventListener('input', y); y(); } };
  },
  siparisler, siparis, hesap,
};

/* ---------- Gelen siparişler tahtası ---------- */
const hatirla = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };

let sesAygit = null;
function zil() { // kısa iki notalı uyarı; tarayıcı ilk dokunuştan önce sese izin vermez
  if (hatirla('ses') === '0') return;
  try {
    sesAygit ??= new AudioContext(); sesAygit.resume();
    [[880, 0], [1318, .16]].forEach(([f, g]) => { const o = sesAygit.createOscillator(), s = sesAygit.createGain(), t = sesAygit.currentTime + g; o.frequency.value = f; s.gain.setValueAtTime(.0001, t); s.gain.exponentialRampToValueAtTime(.22, t + .02); s.gain.exponentialRampToValueAtTime(.0001, t + .5); o.connect(s).connect(sesAygit.destination); o.start(t); o.stop(t + .55); });
  } catch { /* ses yoksa görsel uyarı yeterli */ }
}
let gorulen = null; // tabloda daha önce görünen açık siparişler
const imza = l => l.map(o => o.id + o.durum).join();
const eksikKurum = () => [['telefon', 'telefon'], ['vergi_dairesi', 'vergi dairesi'], ['vergi_no', 'vergi numarası'], ['mersis', 'MERSİS numarası'], ['kep', 'KEP adresi']].filter(([k]) => !ayar[k]).map(x => x[1]);
const GELIVER_FIRMA = ['Sürat Kargo', 'Yurtiçi Kargo', 'Aras Kargo', 'MNG Kargo', 'PTT Kargo', 'hepsiJET', 'Sendeo', 'Kolay Gelsin', 'UPS', 'DHL']; // kargo işlevindeki adlarla aynı
const TAHTA = ['yeni', 'hazirlaniyor'];
async function tahtaBak() {
  if (ben?.rol !== 'yonetici' || document.hidden || !simdiki.imza) return;
  try {
    const sayfa = simdiki, l = await cek(sb.from('siparisler').select('id,durum').in('durum', TAHTA).order('id').limit(500));
    if (sayfa !== simdiki) return;
    if ('i' + imza(l) === simdiki.imza) return;
    const giden = simdiki.idler.filter(id => !l.some(o => o.id === id));
    if (giden.length && !simdiki.caldi) for (const o of await cek(sb.from('siparisler').select('id,musteri,iptal_nedeni').in('id', giden).eq('durum', 'iptal').eq('iptal_eden', 'bayi'))) { bildir(`Sipariş #${o.id} (${o.musteri}) bayi tarafından iptal edildi.${o.iptal_nedeni && ` Neden: ${o.iptal_nedeni}.`} Paketi göndermeyin.`, 'hata'); zil(); }
    const yeni = l.filter(o => !gorulen.has(o.id)).length, dolu = kok.querySelector('.t-secili:not([hidden]),.acilir[open],dialog[open],.suzgec:focus-within,.t-arac select:focus');
    if (yeni && !simdiki.caldi) zil();
    if (!dolu) return goster(true);
    simdiki.caldi = true; const b = kok.querySelector('.tazele'); if (b) b.hidden = false; // seçim ya da açık menü kaybolmasın
  } catch { /* bir sonraki turda yeniden denenir */ }
}
setInterval(tahtaBak, 10000);

const KAYNAK_AD = { google: 'Google', instagram: 'Instagram', tiktok: 'TikTok', facebook: 'Facebook', youtube: 'YouTube', whatsapp: 'WhatsApp', dogrudan: 'Doğrudan ya da bilinmiyor', diger: 'Diğer siteler' };
const REHBER_AD = {"kore-kozmetik-bayilik": "Kore kozmetik bayilik sistemi nasıl çalışır?", "rehber/kozmetik-dropshipping": "Kozmetikte dropshipping: stoksuz satış nasıl işler?", "rehber/xml-bayilik-mi-panel-mi": "XML bayilik mi, panelden bayilik mi?", "rehber/bayilik-kazanc-hesabi": "Bayilik kazancı nasıl hesaplanır?", "rehber/evden-kozmetik-satisi": "Evden kozmetik satışına nasıl başlanır?", "rehber/influencer-satis-ortakligi": "Influencer satış ortaklığı ile bayilik arasındaki fark", "rehber/instagramda-kozmetik-satisi": "Instagram’da kozmetik nasıl satılır?", "rehber/tiktokta-kozmetik-satisi": "TikTok’ta Kore kozmetiği nasıl tanıtılır?", "rehber/mesajdan-siparise": "Gelen mesajı siparişe çevirmek", "rehber/yapay-zeka-ile-icerik": "Kozmetik satışında yapay zekâdan nasıl yararlanılır?", "rehber/reklam-kurallari": "Kozmetik paylaşımında reklam kuralları", "rehber/influencer-vergi": "Influencer satışında fatura ve vergi", "rehber/kargo-ve-iade": "Stoksuz satışta kargo ve iade nasıl yürür?", "rehber/kore-cilt-bakimi-sirasi": "Kore cilt bakımı sırası: hangi ürün ne zaman?", "rehber/bayilik-sorulari": "Kozmetik bayiliği hakkında sık sorulanlar", "rehber/kore-kozmetik-markalari": "Elyapa’da satılan Kore kozmetik markaları"}; // yeni rehber sayfası eklenince buraya da yazın
const sayfaAdi = s => ({ ana: 'Ana sayfa', giris: 'Bayi girişi', basvuru: 'Başvuru formu', rehber: 'Rehber' })[s] ?? (s.startsWith('kurumsal/') ? KURUM[s.slice(9)] : null) ?? REHBER_AD[s] ?? s;
const cubuklar = (l, ad) => { const m = Math.max(1, ...l.map(x => +x.n)); return H`<ul class="cubuk">${l.map(x => H`<li><span>${ad(x)}</span><b>${x.n}</b><u style="width:${100 * x.n / m}%"></u></li>`)}</ul>`; };
const yonetici = {
  async ziyaret() {
    const z = await islem('ziyaret_ozet'), m = Math.max(1, ...z.gunler.map(g => +g.giris)), gun = t => new Date(t + 'T12:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
    return { baslik: 'Ziyaretçiler', html: H`<h1>Ziyaretçiler</h1><dl class="ozet ziyaret"><div><dt>Bugün</dt><dd>${z.bugun}</dd></div><div><dt>Dün</dt><dd>${z.dun}</dd></div><div><dt>Son 7 gün</dt><dd>${z.hafta}</dd></div><div><dt>Son 30 gün</dt><dd>${z.ay}</dd></div><div><dt>Toplam</dt><dd>${z.toplam}</dd></div></dl>
      ${z.ilk ? H`<h2>Günlük ziyaret</h2><div class="gunluk" role="img" aria-label="Son 30 günün ziyaret sayıları">${z.gunler.map(g => H`<i title="${gun(g.gun)}: ${g.giris} ziyaret, ${g.gorunum} sayfa" style="height:${100 * g.giris / m}%"></i>`)}</div><p class="gunluk-alt"><span>${gun(z.gunler[0].gun)}</span><span>En yoğun gün: ${m}</span><span>Bugün</span></p>
      <div class="kolon"><section class="kart"><h2>Nereden geldiler?</h2>${z.kaynaklar.length ? cubuklar(z.kaynaklar, x => KAYNAK_AD[x.kaynak] ?? x.kaynak) : bos('Henüz kayıt yok.')}</section><section class="kart"><h2>Hangi sayfalara baktılar?</h2>${cubuklar(z.sayfalar, x => sayfaAdi(x.sayfa))}</section></div>` : bos('Sayaç çalışıyor, ilk ziyaretçi gelince burada görünür.')}
      <p class="yardim">Siteye her geliş bir ziyaret sayılır; aynı kişi iki kez gelirse iki yazar. Son 30 günde ${z.gorunum} sayfa açıldı. Siz, giriş yapmış bayiler ve arama robotları sayılmaz. Bu sayfayı yalnız yöneticiler görür.</p>` };
  },
  async ozet() {
    const [o, l, az] = await Promise.all([islem('ozet'), cek(sb.from('siparisler').select('*,uyeler(ad)').in('durum', ['yeni', 'hazirlaniyor']).order('id').limit(15)), cek(sb.from('urunler').select('id,ad,stok,gorsel').eq('aktif', true).gt('stok', 0).lte('stok', 5).order('stok').limit(10))]);
    const is = [[o.yeni, 'yeni sipariş', '#/gelen'], [o.odeme, 'ödeme bildirimi', '#/odemeler'], [o.basvuru, 'bayilik başvurusu', '#/bayiler?durum=bekliyor']].filter(x => x[0]);
    return { baslik: 'Özet', html: H`<h1>Özet</h1>${is.length ? H`<section class="bekleyen"><h2>Sizi bekleyenler</h2>${is.map(([n, a, u]) => H`<a href="${u}"><strong>${n}</strong>${a}</a>`)}</section>` : bos('Bekleyen iş yok. Yeni sipariş, ödeme ve başvurular burada görünür.')}<dl class="ozet"><div><dt>Bu ay sipariş</dt><dd>${o.ay_adet}</dd></div><div><dt>Bu ay bayi cirosu</dt><dd>${tl(o.ay_ciro)}</dd></div><div><dt>Bayilerin toplam bakiyesi</dt><dd>${tl(o.bakiyeler)}</dd></div></dl><h2>Gönderilecek siparişler</h2>${l.length ? siparisListesi(l, true) : bos('Gönderilecek sipariş yok.')}${az.length > 0 && H`<h2>Stoğu azalan ürünler</h2><ul class="liste">${az.map(p => H`<li><a href="#/urun/${p.id}">${gorsel(p)}<span class="kim"><b>${p.ad}</b></span><span class="durum ${p.stok ? 'd-yeni' : 'd-iptal'}">${p.stok ? p.stok + ' adet' : 'Tükendi'}</span></a></li>`)}</ul>`}` };
  },
  gelen: siparisTablosu, siparisler: siparisTablosu, siparis, hesap, toplu: topluIsle, barkodlar,
  async barkod(id) {
    const o = await siparisAl(id); if (!o) return yokSayfa();
    if (o.kargolar?.asama !== 'hazir') return siparis(id);
    const k = o.kargolar, u = URL.createObjectURL(new Blob([await kargo({ is: 'etiket', siparis: +id })], { type: 'application/pdf' }));
    return { baslik: `Barkod #${id}`, html: H`<div class="bas"><h1>Kargo barkodu</h1><div class="kargo-dug sag"><button class="dugme koyu" type="button" data-barkod>Barkodu yazdır</button><a class="dugme" href="${u}" download="barkod-${id}.pdf">PDF indir</a></div></div><p>${k.firma} <b>${k.takip_no || k.barkod}</b>, sipariş #${id}: ${o.musteri}, ${o.ilce} / ${o.il}</p><iframe class="barkod" src="${u}#toolbar=0&navpanes=0&view=Fit" title="Kargo barkodu"></iframe><p><a href="#/siparis/${id}">Siparişe dön</a></p>`,
      kur: () => kok.querySelector('[data-barkod]').addEventListener('click', () => pdfYazdir(kok.querySelector('.barkod'), u)) };
  },
  async kargo(id) {
    const o = await siparisAl(id); if (!o) return yokSayfa();
    if (o.kargolar?.asama === 'hazir' || !['yeni', 'hazirlaniyor'].includes(o.durum)) return siparis(id);
    if (!ayar.geliver) return { baslik: 'Geliver’i bağlayın', html: H`<h1>Önce Geliver’i bağlayın</h1><p>Bir kez bağlamanız yeterli. Ardından bu siparişin kargosuna kaldığınız yerden devam edersiniz.</p>${geliverForm()}<a href="#/siparis/${id}">Siparişe dön</a>` };
    const { ilceler, ilce } = await kargo({ is: 'hazirla', siparis: +id }), olcu = 'inputmode="decimal"';
    return { baslik: `Kargo oluştur #${id}`, html: H`<h1>Geliver’den kargo oluştur</h1><div class="kolon"><form class="kart" data-form="kargoFiyat"><h2>Paket</h2>${!ilce && H`<p class="uyari">Bayi ilçeyi “${o.ilce}” yazmış, Geliver listesinde yok. Doğru ilçeyi seçin.</p>`}${secim('ilce', `${o.il} ilçesi`, ilceler.map(x => [x, x]), ilce, 'İlçe seçin')}
      <div class="iki">${alan('en', 'En (cm)', { deger: ayar.paket_en, zorunlu: 1, max: 6, oz: olcu })}${alan('boy', 'Boy (cm)', { deger: ayar.paket_boy, zorunlu: 1, max: 6, oz: olcu })}${alan('yuk', 'Yükseklik (cm)', { deger: ayar.paket_yuk, zorunlu: 1, max: 6, oz: olcu })}${alan('kg', 'Ağırlık (kg)', { deger: ayar.paket_kg, zorunlu: 1, max: 6, oz: olcu })}</div>${dugme('Fiyatları yenile')}</form>
      <section class="kart"><h2>Geliver’e gidecek alıcı bilgileri</h2><address><b>${o.musteri}</b><br>${tel(o.telefon)}<br>${o.eposta && H`${o.eposta}<br>`}<span class="coklu">${o.adres}</span><br>${o.ilce} / ${o.il}</address><p class="yardim">Sipariş #${id}: ${o.siparis_kalemleri.map(x => `${x.ad} ×${x.adet}`).join(', ')}</p></section></div><div data-teklifler aria-live="polite"></div><a href="#/siparis/${id}">Siparişe dön</a>`,
      kur: () => { const f = kok.querySelector('[data-form=kargoFiyat]'); f.addEventListener('input', () => { kok.querySelector('[data-teklifler]').innerHTML = ''; }); if (ilce) f.requestSubmit(); } }; // ölçü değişince eski fiyat geçersiz
  },
  async fis(id) {
    const o = await siparisAl(id); if (!o) return yokSayfa();
    return { baslik: `Paket fişi #${id}`, html: H`<div class="bas ekran"><a href="#/siparis/${id}">Siparişe dön</a><button class="dugme koyu" data-yazdir>Yazdır</button></div><article class="fis">${o.durum === 'iptal' && H`<p class="fis-iptal">${damga()} Bu paketi göndermeyin.</p>`}<header>${marka()}<b>#${id}</b></header><h2>Alıcı</h2><address><b>${o.musteri}</b><br>${tel(o.telefon)}<br><span class="coklu">${o.adres}</span><br>${o.ilce} / ${o.il}</address>${o.notu && H`<p><b>Not:</b> ${o.notu}</p>`}<table><thead><tr><th>Ürün</th><th class="s">Adet</th></tr></thead><tbody>${o.siparis_kalemleri.map(k => H`<tr><td>${k.ad}<small>${k.kod}</small></td><td class="s">${k.adet}</td></tr>`)}</tbody></table><p class="yardim">Sipariş tarihi: ${zaman(o.tarih)}</p></article>` };
  },
  async bayiler(_, p) {
    const n = Math.max(1, +p.n || 1), d = UYE[p.durum] ? p.durum : '', t = (p.q ?? '').replace(/[,()"\\%*:]/g, ' ').trim();
    let q = sb.from('uyeler').select('*', { count: 'exact' }).eq('rol', 'bayi').order('tarih', { ascending: false }).range(...aralik(n));
    if (d) q = q.eq('durum', d);
    if (t) q = q.or(['ad', 'instagram', 'tiktok', 'eposta', 'telefon'].map(k => `${k}.ilike.%${t}%`).join(','));
    const { data, count } = await al(q);
    return { baslik: 'Bayiler', html: H`<div class="bas"><h1>Bayiler</h1><a class="dugme koyu" href="#/bayi/yeni">Yeni bayi ekle</a></div>${aramaKutu('Ad, sosyal medya hesabı, e-posta ya da telefon', t)}${sekme('bayiler', UYE, d, { q: t })}${data.length ? H`<ul class="liste">${data.map(u => H`<li><a href="#/bayi/${u.id}"><span class="kim"><b>${u.ad}</b><small>${hesapAdi(u)}, ${u.il}</small></span>${durum(u.durum, UYE)}<span class="tut">${tl(u.bakiye)}</span></a></li>`)}</ul>` : bos(d || t ? 'Bu aramaya uyan bayi yok.' : 'Henüz bayi yok. Başvuru sayfasının bağlantısını influencerlara gönderin.')}${sayfalar('bayiler', { durum: d, q: t }, n, count)}<div class="takip"><div><span>Başvuru bağlantısı</span><b>${location.origin + location.pathname}#/basvuru</b></div><button class="dugme" type="button" data-kopya="${location.origin + location.pathname}#/basvuru">Kopyala</button></div>` };
  },
  async bayi(id) {
    if (id === 'yeni') return { baslik: 'Yeni bayi ekle', html: H`<h1>Yeni bayi ekle</h1><form class="kart dar" data-form="bayiEkle"><p>Eklediğiniz bayi onay beklemeden giriş yapabilir. E-posta ve şifresini ona siz iletin.</p>${uyeAlanlari()}${alan('sifre', 'Geçici şifre', { zorunlu: 1, max: 72, oz: 'minlength="8" autocomplete="off" autocapitalize="none"', ipucu: 'En az 8 karakter. Bayi girişten sonra Hesabım sayfasından değiştirebilir.' })}${dugme('Bayiyi ekle')}</form>` };
    if (!/^[0-9a-f-]{36}$/.test(id ?? '')) return yokSayfa();
    const [u, nt, h, dv, tum] = await Promise.all([cek(sb.from('uyeler').select('*').eq('id', id).maybeSingle()), cek(sb.from('bayi_notlari').select('metin').eq('uye', id).maybeSingle()), cek(sb.from('hareketler').select('*').eq('uye', id).order('id', { ascending: false }).limit(30)), islem('davet_ozet', { p_uye: id }), cek(sb.from('uyeler').select('id,ad').eq('rol', 'bayi').neq('id', id).order('ad'))]);
    if (!u || u.rol !== 'bayi') return yokSayfa();
    return { baslik: u.ad, html: H`<div class="bas"><h1>${u.ad}</h1>${durum(u.durum, UYE)}</div>${u.durum === 'bekliyor' && H`<section class="takip"><div><b>Bu başvuru onayınızı bekliyor</b><span>Onayladığınızda bayi hemen giriş yapabilir.</span></div><form data-form="onayla">${dugme('Başvuruyu onayla', 'dugme koyu')}</form></section>`}
    <div class="kolon"><div><section class="kart"><h2>Bilgiler</h2><dl class="bilgi"><div><dt>Telefon</dt><dd><a href="tel:${u.telefon}">${tel(u.telefon)}</a></dd></div><div><dt>E-posta</dt><dd>${u.eposta}</dd></div><div><dt>İl</dt><dd>${u.il}</dd></div>${u.fatura && H`<div><dt>Vergi bilgisi</dt><dd>${u.fatura}</dd></div>`}<div><dt>Başvuru</dt><dd>${zaman(u.tarih)}</dd></div></dl>${u.hakkinda && H`<p class="not">${u.hakkinda}</p>`}<p><a class="dugme" href="#/duzenle/${u.id}">Bilgileri düzenle</a></p><a href="#/siparisler?bayi=${u.id}">Bu bayinin siparişleri</a></section>${igKart(u, 'Sosyal medya')}
    <form class="kart" data-form="bayiAyar"><h2>Hesap ayarları</h2><div class="iki">${secim('durum', 'Hesap durumu', Object.entries(UYE), u.durum)}${alan('iskonto', 'Ek iskonto (%)', { tip: 'number', deger: String(u.iskonto), zorunlu: 1, oz: 'min="0" max="90"' })}</div><label class="alan"><span>Davet eden bayi</span><select name="davet_eden"><option value="">Yok, kendi başvurdu</option>${tum.map(x => H`<option value="${x.id}" ${x.id === u.davet_eden && new Ham('selected')}>${x.ad}</option>`)}</select><small>Bu bayinin yeni satışlarından davet eden %${ayar.davet_yuzde} kazanır.</small></label>${alan('notu', 'Not (yalnız siz görürsünüz)', { deger: nt?.metin, satir: 3, max: 1000 })}${dugme('Ayarları kaydet')}</form></div>
    <div>${dv?.arkadas.length > 0 && H`<section class="kart"><h2>Davet ettikleri</h2><ul class="liste">${dv.arkadas.map(a => H`<li><a href="#/bayi/${a.id}"><span class="kim"><b>${a.ad}</b><small>${a.adet} teslim edilen sipariş</small></span><span class="tut">${tl(a.kazanc)}</span></a></li>`)}</ul><p class="yardim">Arkadaş kazancı ${tl(dv.kesin)}, bakiyesine eklenen ${tl(dv.odenen)}.</p></section>`}<section class="kart"><h2>Bakiye</h2><p class="buyuk">${tl(u.bakiye)}</p>${u.durum === 'bekliyor' ? H`<p class="yardim">Bakiye eklemek için önce başvuruyu onaylayın.</p>` : H`<form data-form="bakiye">${secim('yon', 'İşlem', [['1', 'Bakiye ekle'], ['-1', 'Bakiyeden düş']], '1')}${alan('tutar', 'Tutar', { zorunlu: 1, oz: PARA, max: 20 })}${alan('aciklama', 'Açıklama (bayi görür)', { max: 200, oz: 'placeholder="Havale, nakit, düzeltme…"' })}${dugme('Bakiyeyi güncelle')}</form>`}</section>
    <form class="kart" data-form="sifreVer"><h2>Yeni şifre ver</h2>${alan('sifre', 'Geçici şifre', { zorunlu: 1, max: 72, oz: 'minlength="8" autocomplete="off"', ipucu: 'Bayiye iletin, girişten sonra Hesabım sayfasından değiştirsin.' })}${dugme('Şifreyi yenile', 'dugme')}</form>${u.durum === 'aktif' && H`<form data-form="yoneticiYap" data-onay="${u.ad} yönetici yapılsın mı? Tüm siparişleri, bayileri ve bakiyeleri yönetebilir.">${dugme('Yönetici yap', 'duz')}</form>`}</div></div><h2>Bakiye hareketleri</h2>${hareketListesi(h)}` };
  },
  async duzenle(id) {
    const u = /^[0-9a-f-]{36}$/.test(id ?? '') ? await cek(sb.from('uyeler').select('*').eq('id', id).maybeSingle()) : null; if (!u || u.rol !== 'bayi') return yokSayfa();
    return { baslik: 'Bilgileri düzenle', html: H`<h1>Bilgileri düzenle</h1><form class="kart dar" data-form="bayiDuzenle">${uyeAlanlari(u)}${dugme('Bilgileri kaydet')}</form><a href="#/bayi/${id}">Vazgeç, bayi sayfasına dön</a>` };
  },
  async odemeler(_, p) {
    const n = Math.max(1, +p.n || 1), d = p.durum in ODEME ? p.durum : '';
    let q = sb.from('odemeler').select('*,uyeler(id,ad)', { count: 'exact' }).order('id', { ascending: false }).range(...aralik(n)); if (d) q = q.eq('durum', d);
    const { data, count } = await al(q);
    return { baslik: 'Ödemeler', html: H`<h1>Ödeme bildirimleri</h1><p>Parayı banka hesabınızda gördükten sonra onaylayın. Onayladığınız tutar bayinin bakiyesine eklenir.</p>${sekme('odemeler', ODEME, d)}${data.length ? H`<ul class="liste odemeler">${data.map(x => H`<li><span class="kim"><b><a href="#/bayi/${x.uyeler.id}">${x.uyeler.ad}</a></b><small>Gönderen: ${x.gonderen}, ${gun(x.odeme_gunu)}${x.notu && H`<br>${x.notu}`}</small></span><span class="tut">${tl(x.tutar)}</span>${x.durum === 'bekliyor' ? H`<span class="karar"><button class="dugme koyu" data-karar="${x.id}" data-onayla="1" data-metin="${x.uyeler.ad} bayisine ${tl(x.tutar)} yüklensin mi?">Onayla</button><button class="dugme" data-karar="${x.id}" data-metin="Bu ödeme bildirimi reddedilsin mi?">Reddet</button></span>` : durum(x.durum, ODEME)}</li>`)}</ul>` : bos('Burada ödeme bildirimi yok.')}${sayfalar('odemeler', { durum: d }, n, count)}` };
  },
  async stok() {
    const l = await cek(sb.from('urunler').select('*').order('aktif', { ascending: false }).order('kategori').order('ad'));
    return { baslik: 'Ürünler', html: H`<div class="bas"><h1>Ürünler</h1><a class="dugme koyu" href="#/urun/yeni">Ürün ekle</a></div>${l.length ? H`<input class="ara" type="search" data-ara=".liste li" placeholder="Ürün ara" aria-label="Ürün ara"><ul class="liste">${l.map(p => H`<li><a href="#/urun/${p.id}">${gorsel(p)}<span class="kim"><b>${p.ad}</b><small>${[p.kategori, p.kod].filter(Boolean).join(', ')}</small></span>${!p.aktif ? H`<span class="durum d-iptal">Satışta değil</span>` : bitti(p) && H`<span class="durum d-yeni">Tükendi</span>`}<span class="tut">${tl(p.onerilen)}<small>Bayiye ${tl(yuzdeDus(p.onerilen))}${p.stok > 0 && `, ${p.stok} adet`}</small></span></a></li>`)}</ul>` : bos('Henüz ürün yok. İlk ürününüzü ekleyin, bayiler hemen görsün.')}` };
  },
  async urun(id) {
    const y = id === 'yeni', p = y ? { ad: '', aktif: true, stok: null, gorsel: '' } : /^\d+$/.test(id ?? '') ? await cek(sb.from('urunler').select('*').eq('id', id).maybeSingle()) : null; if (!p) return yokSayfa();
    return { baslik: y ? 'Ürün ekle' : p.ad, veri: p, html: H`<h1>${y ? 'Ürün ekle' : p.ad}</h1><form class="kart dar" data-form="urun">${alan('ad', 'Ürün adı', { deger: p.ad, zorunlu: 1 })}<div class="iki">${alan('kategori', 'Kategori', { deger: p.kategori, max: 60 })}${alan('kod', 'Ürün kodu', { deger: p.kod, max: 60 })}</div>${alan('onerilen', 'Satış fiyatı (sitedeki fiyat)', { deger: tlYaz(p.onerilen), zorunlu: 1, oz: PARA, max: 20, ipucu: `Bayinin bakiyesinden bu tutarın %${yuzde()} eksiği düşer.` })}${alan('stok', 'Stok adedi (isteğe bağlı)', { tip: 'number', deger: p.stok === null ? '' : String(p.stok), oz: 'min="0" max="1000000" inputmode="numeric"', ipucu: 'Boş bırakırsanız adet takip edilmez, ürün hep sipariş edilebilir. Tükendi göstermek için 0 yazın.' })}${alan('aciklama', 'Açıklama', { deger: p.aciklama, satir: 4, max: 2000 })}<div class="gorsel-sec">${!y && gorsel(p)}<label class="alan"><span>Ürün görseli</span><input type="file" name="dosya" accept="image/jpeg,image/png,image/webp"></label></div><label class="tik"><input type="checkbox" name="aktif" ${p.aktif && new Ham('checked')}><span>Satışta, bayiler sipariş verebilir</span></label>${dugme('Ürünü kaydet')}</form>` };
  },
  async ayarlar() {
    const y = await cek(sb.from('uyeler').select('id,ad,eposta').eq('rol', 'yonetici').order('ad'));
    return { baslik: 'Ayarlar', html: H`<h1>Ayarlar</h1><form data-form="ayarlar"><div class="kolon"><section class="kart"><h2>Firma</h2>${alan('firma', 'Panel adı', { deger: ayar.firma, zorunlu: 1, max: 60 })}<div class="gorsel-sec">${marka()}<label class="alan"><span>Logo</span><input type="file" name="logo" accept="image/jpeg,image/png,image/webp"><small>Saydam zeminli PNG en iyi sonucu verir. Açık zeminde görünür.</small></label></div>${ayar.logo && H`<label class="tik"><input type="checkbox" name="logoSil"><span>Yüklenen logoyu kaldır, Elyapa logosuna dön</span></label>`}${alan('telefon', 'Destek telefonu', { tip: 'tel', deger: tel(ayar.telefon) })}</section>
    <section class="kart"><h2>Ödeme alınan hesap</h2>${alan('hesap_adi', 'Hesap sahibi', { deger: ayar.hesap_adi, max: 120 })}${alan('banka', 'Banka', { deger: ayar.banka, max: 60 })}${alan('iban', 'IBAN', { deger: ayar.iban, max: 40 })}</section>
    <section class="kart"><h2>Kurumsal bilgiler</h2><p class="yardim">Sitenin altında, İletişim sayfasında ve sözleşmelerde görünür. Vergi levhanızdaki gibi yazın.</p>${eksikKurum().length > 0 && H`<p class="uyari">Eksik: ${eksikKurum().join(', ')}. Sanal POS başvurusundan önce tamamlayın.</p>`}${alan('unvan', 'Ticaret unvanı', { deger: ayar.unvan, zorunlu: 1, max: 200 })}${alan('adres', 'Merkez adresi', { deger: ayar.adres, zorunlu: 1, satir: 2, max: 300 })}${alan('eposta', 'E-posta', { tip: 'email', deger: ayar.eposta, zorunlu: 1 })}<div class="iki">${alan('vergi_dairesi', 'Vergi dairesi', { deger: ayar.vergi_dairesi, max: 80 })}${alan('vergi_no', 'Vergi numarası', { deger: ayar.vergi_no, max: 11, oz: 'inputmode="numeric"' })}${alan('mersis', 'MERSİS numarası', { deger: ayar.mersis, max: 20, oz: 'inputmode="numeric"' })}${alan('ticaret_sicil', 'Ticaret sicil numarası', { deger: ayar.ticaret_sicil, max: 40 })}</div>${alan('kep', 'KEP adresi', { deger: ayar.kep, max: 120 })}</section>
    <section class="kart"><h2>Arkadaş daveti</h2>${alan('davet_yuzde', 'Davet edenin kazancı (%)', { tip: 'number', zorunlu: 1, deger: ayar.davet_yuzde, oz: 'min="0" max="20" step="1" inputmode="numeric"', ipucu: 'Arkadaşının sattığı ürünün satış fiyatından. 0 yazarsanız yeni kazanç yazılmaz.' })}${alan('davet_esik', 'Bakiyeye eklenme tutarı', { zorunlu: 1, deger: tlYaz(+ayar.davet_esik), oz: PARA, max: 20, ipucu: 'Kazanç bu tutara her ulaştığında bakiyeye kendiliğinden eklenir. En az 10 ₺.' })}</section>
    <section class="kart"><h2>Sipariş kuralları</h2>${alan('kargo_ucret', 'Kargo ücreti', { deger: tlYaz(+ayar.kargo_ucret), oz: PARA, max: 20, ipucu: 'Boş bırakırsanız kargo ücretsiz olur.' })}${alan('kargo_bedava', 'Ücretsiz kargo sınırı', { deger: tlYaz(+ayar.kargo_bedava), oz: PARA, max: 20, ipucu: 'Bu tutar ve üzerinde kargo alınmaz.' })}${alan('min_siparis', 'En düşük sipariş tutarı', { deger: tlYaz(+ayar.min_siparis), oz: PARA, max: 20 })}${alan('kazanc_yuzde', 'Bayinin net kâr oranı (%)', { tip: 'number', zorunlu: 1, deger: String(yuzde()), oz: 'min="1" max="99" step="1" inputmode="numeric"', ipucu: 'Bayi satış fiyatının bu yüzdesini kazanır, kalanı bakiyesinden düşer. Değişiklik yeni siparişlere uygulanır.' })}</section>
    <section class="kart"><h2>Kargo</h2><label class="alan"><span>Varsayılan kargo firması</span><select name="kargo_firma"><option value="">En uygun fiyatlı firma</option>${GELIVER_FIRMA.map(x => H`<option ${x === ayar.kargo_firma && new Ham('selected')}>${x}</option>`)}</select><small>Kargo oluştururken bu firma seçili gelir. Siparişte başka firma seçebilirsiniz.</small></label><h3>Standart paket</h3><div class="iki">${[['en', 'En (cm)'], ['boy', 'Boy (cm)'], ['yuk', 'Yükseklik (cm)'], ['kg', 'Ağırlık (kg)']].map(([x, e]) => alan('paket_' + x, e, { deger: ayar['paket_' + x], max: 6, oz: 'inputmode="decimal"' }))}</div><p class="yardim">Kargo oluştururken hazır gelir, her siparişte değiştirebilirsiniz.</p></section>
    <section class="kart"><h2>Bayilik koşulları</h2>${alan('kosullar', 'Başvuruda onaylatılacak metin', { deger: ayar.kosullar, satir: 9, max: 50000, ipucu: 'Boş bırakırsanız sitedeki hazır bayilik koşulları kullanılır.' })}</section></div>${dugme('Ayarları kaydet')}</form>
    ${geliverForm()}
    <h2>Yöneticiler</h2><ul class="liste">${y.map(u => H`<li><span class="kim"><b>${u.ad}</b><small>${u.eposta}</small></span>${u.id === ben.id ? H`<span class="yardim">Siz</span>` : H`<button class="dugme" data-rol="${u.id}" data-metin="${u.ad} yöneticilikten çıkarılsın mı? Hesabı bayi olarak kalır.">Yetkiyi kaldır</button>`}</li>`)}</ul><p class="yardim">Yeni yönetici için kişi başvuru formunu doldursun. Onayladıktan sonra bayi sayfasından “Yönetici yap” seçin.</p>` };
  },
};

/* ---------- Sepet ---------- */
function sepet() {
  const k = [...kok.querySelectorAll('.satir')].map(s => ({ urun: +s.dataset.id, adet: +s.querySelector('input').value || 0, f: +s.dataset.fiyat, satis: +s.dataset.satis })).filter(x => x.adet > 0);
  const ara = k.reduce((t, x) => t + x.f * x.adet, 0), sinir = +ayar.kargo_bedava;
  const kargo = !ara || (sinir > 0 && ara >= sinir) ? 0 : +ayar.kargo_ucret;
  return { kalemler: k.map(({ urun, adet }) => ({ urun, adet })), ara, kargo, top: ara + kargo, satis: k.reduce((t, x) => t + x.satis * x.adet, 0) };
}
function ucur(resim, hedef, sinir) { // eklenen ürünün görseli vitrinden sepetteki yerine uçar
  const kutu = hedef.querySelector('.gor'), a = resim.getBoundingClientRect(), b = kutu.getBoundingClientRect();
  if (matchMedia('(prefers-reduced-motion:reduce)').matches || !a.width) return;
  const k = resim.cloneNode(true), dx = b.left + b.width / 2 - a.left - a.width / 2, dy = Math.min(b.top, sinir - b.height - 12) + b.height / 2 - a.top - a.height / 2, o = b.width / a.width;
  k.classList.add('ucan'); k.style.cssText += `;left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`;
  document.body.append(k); kutu.style.opacity = 0;
  k.animate([{ transform: 'none' }, { transform: `translate(${dx * .4}px,${Math.min(0, dy) - 46}px) scale(.8) rotate(-7deg)`, offset: .38 }, { transform: `translate(${dx}px,${dy}px) scale(${o})` }], { duration: 620, easing: 'cubic-bezier(.45,.05,.4,1)' }).finished.catch(() => {}).then(() => {
    k.remove(); kutu.style.opacity = '';
    hedef.closest('.sepet')?.animate([{ transform: 'none' }, { transform: 'scale(1.018)' }, { transform: 'none' }], { duration: 240, easing: 'ease-out' });
  });
}
function sepetKur() {
  const f = kok.querySelector('form'), t = a => f.querySelector(`[data-t=${a}]`);
  const satirlar = f.querySelector('.satirlar');
  const hesapla = yaziyor => {
    const s = sepet(), kalan = ben.bakiye - s.top, u = f.querySelector('.uyari');
    t('ara').textContent = tl(s.ara); t('kargo').textContent = s.kargo ? tl(s.kargo) : s.ara ? 'Ücretsiz' : tl(0); t('top').textContent = tl(s.top); t('kalan').textContent = tl(kalan); t('kazanc').textContent = tl(s.satis - s.ara); t('satis').textContent = tl(s.satis);
    u.textContent = kalan < 0 ? `Bakiyeniz ${tl(-kalan)} eksik. Önce bakiye yükleyin.` : s.ara && s.ara < +ayar.min_siparis ? `En düşük sipariş tutarı ${tl(+ayar.min_siparis)}.` : '';
    u.hidden = !u.textContent; const on = f.querySelector('.ana-dugme'); on.textContent = s.ara ? `Siparişi onayla (${tl(s.top)})` : 'Siparişi onayla'; on.disabled = !s.ara || !!u.textContent;
    let adet = 0;
    f.querySelectorAll('.satir').forEach(x => {
      const n = +x.querySelector('input').value, d = f.querySelector(`[data-ekle="${x.dataset.id}"]`); adet += n;
      if (yaziyor !== true) x.hidden = !n; // adet silinip yeniden yazılırken satır kaybolmasın
      d.textContent = n ? `Sepette: ${n}` : 'Sepete ekle'; d.classList.toggle('koyu', !n); d.disabled = n >= +x.querySelector('input').max;
    });
    t('ozet').textContent = adet ? `${adet} ürün, ${tl(s.satis)}` : ''; f.querySelector('.sepet-bos').hidden = adet > 0 || yaziyor === true;
  };
  const sinirla = i => { i.value = Math.min(+i.max, Math.max(0, Math.floor(+i.value || 0))); };
  f.addEventListener('click', e => {
    const b = e.target.closest('[data-ekle]'); if (!b) return;
    const x = satirlar.querySelector(`[data-id="${b.dataset.ekle}"]`), i = x.querySelector('input');
    if (x.hidden) satirlar.append(x);
    i.value = +i.value + 1; sinirla(i); hesapla(); ucur(b.closest('article').querySelector('.gor'), x, dar.matches ? sec.getBoundingClientRect().top : innerHeight);
  });
  const sec = f.querySelector('.urun-sec'), dar = matchMedia('(max-width:1080px)'); // dar ekranda ürünler alttan açılır
  const ac = (d, odak) => {
    sec.classList.toggle('acik', d); f.classList.toggle('seciyor', d);
    const b = f.querySelector('.urun-ekle'); b.setAttribute('aria-expanded', d);
    if (!dar.matches) return;
    if (d) f.querySelector('.sepet').scrollIntoView({ block: 'start', behavior: odak ? 'smooth' : 'auto' });
    if (odak) (d ? sec.querySelector('[data-sec]') : b).focus({ preventScroll: true });
  };
  f.addEventListener('click', e => { const b = e.target.closest('[data-sec]'); if (b) ac(b.dataset.sec === '1', true); });
  f.addEventListener('keydown', e => { if (e.key === 'Escape' && sec.classList.contains('acik')) ac(false, true); });
  const kimin = () => { const ad = f.musteri.value.trim(); t('kimin').textContent = ad ? `${ad} için sepet` : 'Müşterinizin sepeti'; };
  f.musteri.addEventListener('input', kimin); kimin();
  f.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; const i = b.parentNode.querySelector('input'); i.value = +i.value + +b.dataset.d; sinirla(i); hesapla(); });
  satirlar.addEventListener('input', () => hesapla(true));
  satirlar.addEventListener('change', e => { sinirla(e.target); hesapla(); });
  hesapla(); if (!sepet().kalemler.length) ac(true);
}

/* ---------- Formlar: (değerler, sayfa numarası, tek kullanımlık anahtar) ---------- */
const zorunluTel = s => telOku(s) ?? (() => { throw new Hata('Telefon numarasını 05XX XXX XX XX biçiminde yazın.'); })();
const zorunluPara = (s, bosOlur) => { if (bosOlur && !String(s).trim()) return 0; const k = para(s); if (k === null || (!bosOlur && k === 0)) throw new Hata('Tutarı 1250,50 gibi yazın.'); return k; };
const formlar = {
  async ara(v) { const { yol, p } = adres(); location.hash = link(yol, { ...p, q: v.q.trim(), n: '' }); },
  async giris(v) {
    const { error } = await sb.auth.signInWithPassword({ email: v.eposta.trim().toLowerCase(), password: v.sifre });
    if (error) throw new Hata(error.code === 'invalid_credentials' ? 'E-posta ya da şifre yanlış.' : error.status === 429 ? 'Çok fazla deneme yapıldı. Biraz sonra yeniden deneyin.' : 'Giriş yapılamadı. İnternetinizi kontrol edip yeniden deneyin.');
    const d = await beniAl();
    if (d) throw new Hata(d === 'bekliyor' ? 'Başvurunuz inceleniyor. Onaylandığında bu ekrandan giriş yapabilirsiniz.' : 'Hesabınız kapalı. Bilgi almak için bizimle iletişime geçin.');
    await ayarlariAl(); git('');
  },
  async basvuru(v) { await uyelik({ is: 'basvuru', ...v, telefon: zorunluTel(v.telefon) }); bildir('Başvurunuz bize ulaştı. Onayladığımızda e-posta ve şifrenizle giriş yapabilirsiniz.'); hatirla('davet', ''); git('giris'); },
  async bilgi(v) { await islem('bilgilerim', { p_ad: v.ad, p_telefon: zorunluTel(v.telefon), p_fatura: v.fatura }); await beniAl(); bildir('Bilgileriniz kaydedildi.'); git('hesap'); },
  async sifre(v) {
    const { error } = await sb.auth.signInWithPassword({ email: ben.eposta, password: v.eski }); if (error) throw new Hata('Mevcut şifreniz yanlış.');
    const { error: e } = await sb.auth.updateUser({ password: v.sifre }); if (e) throw new Hata(e.code === 'same_password' ? 'Yeni şifre eskisinden farklı olmalı.' : 'Şifre değiştirilemedi. Daha güçlü bir şifre deneyin.');
    bildir('Şifreniz değiştirildi.'); git('hesap');
  },
  async yeni(v, _, a) {
    const s = sepet();
    const id = await islem('siparis_olustur', { p_anahtar: a, p_gorulen: s.top, p_kalemler: s.kalemler, p_musteri: v.musteri, p_telefon: zorunluTel(v.telefon), p_il: v.il, p_ilce: v.ilce, p_adres: v.adres, p_not: v.notu, p_eposta: v.eposta });
    bildir(`Sipariş #${id} oluşturuldu ve bize ulaştı.`); git('siparis/' + id);
  },
  async odeme(v, _, a) { await islem('odeme_bildir', { p_anahtar: a, p_tutar: zorunluPara(v.tutar), p_gun: v.gun, p_gonderen: v.gonderen, p_not: v.notu }); bildir('Ödeme bildiriminiz bize ulaştı. Kontrol edince bakiyeniz yüklenecek.'); git('bakiye'); },
  async iptal(v, id) { await islem('siparis_iptal', { p_id: +(v.no ?? id), p_neden: [v.neden === 'Diğer' ? '' : v.neden, v.aciklama?.trim()].filter(Boolean).join(': '), p_stok: ben.rol === 'bayi' || !!v.stok }); bildir(ben.rol === 'bayi' ? 'Sipariş iptal edildi, tutar bakiyenize iade edildi.' : 'Sipariş iptal edildi, tutar bayinin bakiyesine iade edildi.'); if (v.no) goster(true); else git('siparis/' + id); },
  async hazirla(v) { await islem('siparis_guncelle', { p_id: +v.no, p_durum: 'hazirlaniyor' }); bildir(`Sipariş #${v.no} hazırlanıyor.`); goster(true); },
  async yolaCikti(v) { await islem('siparis_guncelle', { p_id: +v.no, p_durum: 'kargoda', p_kargo: v.kargo, p_takip: v.takip }); bildir(`Sipariş #${v.no} kargoda.`); goster(true); },
  async geliver(v) {
    const r = await kargo({ is: 'bagla', anahtar: v.anahtar }); await ayarlariAl(); bildir('Geliver bağlandı. ');
    if (!r.gonderici) bildir('Geliver’de varsayılan gönderici adresiniz yok. Geliver’in Adresler sayfasından seçin.', 'hata');
    if (!r.bildirim) bildir('Anlık kargo bildirimi açılamadı. Takip bilgisi sipariş sayfası açıldıkça güncellenir.', 'hata');
    if (adres().yol === 'kargo') goster(); else git('ayarlar');
  },
  async kargoFiyat(v, id) {
    const y = kok.querySelector('[data-teklifler]'); y.innerHTML = yaz(H`<p class="yardim">Kargo firmalarından fiyat alınıyor…</p>`);
    try {
      const r = await kargo({ is: 'teklif', siparis: +id, ...v }); if (r.hazir) { bildir('Bu siparişin kargosu Geliver’de zaten oluşturulmuş, buraya alındı.'); return git('siparis/' + id); }
      const satir = (t, ana) => H`<li><span class="kim"><b>${t.ad}</b><small>${[t === r.teklifler[0] && 'En uygun fiyat', t.sure].filter(Boolean).join(', ')}</small></span><span class="tut">${tl(t.tutar)}</span><form data-form="kargoAl" data-onay="${t.ad} ile kargo oluşturulsun mu? Geliver bakiyenizden ${tl(t.tutar)} düşer."><input type="hidden" name="gonderi" value="${r.gonderi}"><input type="hidden" name="teklif" value="${t.id}">${dugme(ana ? 'Kargoyu oluştur' : 'Bununla oluştur', ana ? 'dugme koyu' : 'dugme')}</form></li>`;
      const varsa = r.teklifler.find(t => ayar.kargo_firma && t.ad.startsWith(ayar.kargo_firma)), sec = varsa ?? r.teklifler[0], diger = r.teklifler.filter(t => t !== sec); // teklifler ucuzdan pahalıya sıralı
      y.innerHTML = yaz(H`<h2>Kargo firması</h2>${ayar.kargo_firma && !varsa && H`<p class="uyari">${ayar.kargo_firma} bu gönderi için fiyat vermedi. En uygun fiyatlı firma seçildi.</p>`}<ul class="liste teklifler">${satir(sec, true)}</ul>${diger.length > 0 && H`<details class="diger"><summary>Kargo firmasını değiştir (${diger.length})</summary><ul class="liste teklifler">${diger.map(t => satir(t))}</ul><p class="yardim">Seçiminiz yalnız bu sipariş için geçerlidir. Her siparişte gelen firmayı <a href="#/ayarlar">Ayarlar</a> sayfasından değiştirebilirsiniz.</p></details>`}`);
      y.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (e) { y.innerHTML = ''; throw e; }
  },
  async kargoAl(v, id) { await kargo({ is: 'al', siparis: +id, ...v }); bildir('Kargo oluşturuldu. Barkodu yazdırıp pakete yapıştırın.'); git('barkod/' + id); },
  async kargoIptal(_, id) { await kargo({ is: 'iptal', siparis: +id }); bildir('Kargo iptal edildi.'); git('siparis/' + id); },
  async siparisDurum(v, id) { await islem('siparis_guncelle', { p_id: +id, p_durum: v.durum, p_kargo: v.kargo, p_takip: v.takip }); bildir('Sipariş durumu kaydedildi.'); git('siparis/' + id); },
  async bayiEkle(v) { const r = await uyelik({ is: 'bayiEkle', ...v, telefon: zorunluTel(v.telefon) }); bildir('Bayi eklendi. E-posta ve şifresini ona iletin, bakiyesini buradan ekleyebilirsiniz.'); git('bayi/' + r.id); },
  async bayiDuzenle(v, id) { await uyelik({ is: 'bayiDuzenle', uye: id, ...v, telefon: zorunluTel(v.telefon) }); bildir('Bayi bilgileri kaydedildi.'); git('bayi/' + id); },
  async onayla(_, id) { const f = kok.querySelector('[data-form=bayiAyar]'); await islem('bayi_guncelle', { p_uye: id, p_durum: 'aktif', p_iskonto: +f.iskonto.value, p_not: f.notu.value }); bildir('Başvuru onaylandı. Bayi artık giriş yapabilir.'); git('bayi/' + id); },
  async bayiAyar(v, id) { await islem('bayi_guncelle', { p_uye: id, p_durum: v.durum, p_iskonto: +v.iskonto, p_not: v.notu }); await islem('davet_ata', { p_uye: id, p_eden: v.davet_eden || null }); bildir('Bayi ayarları kaydedildi.'); git('bayi/' + id); },
  async bakiye(v, id, a) { const t = zorunluPara(v.tutar) * +v.yon; await islem('bakiye_degistir', { p_uye: id, p_tutar: t, p_aciklama: v.aciklama, p_anahtar: a }); bildir(t > 0 ? `${tl(t)} bakiyeye eklendi.` : `${tl(-t)} bakiyeden düşüldü.`); git('bayi/' + id); },
  async sifreVer(v, id) { await uyelik({ is: 'sifre', uye: id, sifre: v.sifre }); bildir('Şifre yenilendi. Yeni şifreyi bayiye iletin.'); git('bayi/' + id); },
  async yoneticiYap(_, id) { await islem('rol_ver', { p_uye: id, p_rol: 'yonetici' }); bildir('Yönetici yetkisi verildi.'); git('ayarlar'); },
  async urun(v, id) {
    const e = simdiki.veri, p = { p_id: id === 'yeni' ? null : +id, p_ad: v.ad, p_kod: v.kod, p_kategori: v.kategori, p_aciklama: v.aciklama, p_satis: zorunluPara(v.onerilen), p_stok: v.stok.trim() === '' ? null : +v.stok, p_stok_eski: e.stok, p_gorsel: e.gorsel, p_aktif: !!v.aktif };
    if (v.dosya?.size) p.p_gorsel = await gorselYukle(v.dosya, 900);
    await islem('urun_kaydet', p); if (e.gorsel && !e.gorsel.startsWith('https://') && e.gorsel !== p.p_gorsel) await sb.storage.from('gorseller').remove([e.gorsel]);
    bildir('Ürün kaydedildi.'); git('stok');
  },
  async ayarlar(v) {
    const iban = v.iban.replace(/\s/g, '').toUpperCase(), eski = ayar.logo; if (iban && !/^TR\d{24}$/.test(iban)) throw new Hata('IBAN, TR ile başlayan 26 karakter olmalı.');
    const p = { firma: v.firma, telefon: v.telefon.trim() ? zorunluTel(v.telefon) : '', hesap_adi: v.hesap_adi, banka: v.banka, iban, kosullar: v.kosullar };
    for (const k of ['paket_en', 'paket_boy', 'paket_yuk', 'paket_kg', 'kazanc_yuzde', 'kargo_firma', 'davet_yuzde']) p[k] = v[k];
    for (const k of ['kargo_ucret', 'kargo_bedava', 'min_siparis']) p[k] = String(zorunluPara(v[k], true));
    for (const k of ['unvan', 'adres', 'eposta', 'vergi_dairesi', 'vergi_no', 'mersis', 'ticaret_sicil', 'kep']) p[k] = v[k].trim().replace(/\s+/g, ' ');
    p.vergi_no = p.vergi_no.replace(/\D/g, ''); p.mersis = p.mersis.replace(/\D/g, '');
    if (p.vergi_no && !/^\d{10,11}$/.test(p.vergi_no)) throw new Hata('Vergi numarası 10 haneli olmalı.'); if (p.mersis && !/^\d{16}$/.test(p.mersis)) throw new Hata('MERSİS numarası 16 haneli olmalı.');
    p.davet_esik = String(zorunluPara(v.davet_esik)); if (+p.davet_esik < 1000) throw new Hata('Bakiyeye eklenme tutarı en az 10 ₺ olmalı.');
    if (v.logo?.size) p.logo = await gorselYukle(v.logo, 600); else if (v.logoSil) p.logo = '';
    await islem('ayar_kaydet', { p }); if (eski && 'logo' in p) await sb.storage.from('gorseller').remove([eski]);
    await ayarlariAl(); bildir('Ayarlar kaydedildi.'); git('ayarlar');
  },
};

/* ---------- Excel dosyası ---------- */
async function csvIndir(b, f) {
  b.disabled = true;
  try {
    const s = [['Sipariş', 'Tarih', 'Durum', 'Bayi', 'Müşteri', 'Telefon', 'E-posta', 'İl', 'İlçe', 'Adres', 'Ürünler', 'Toplam', 'Kargo firması', 'Takip no', 'Not', 'İptal eden', 'İptal nedeni']];
    for (let n = 0; ; n += 500) {
      let q = sb.from('siparisler').select('*,uyeler(ad),siparis_kalemleri(ad,adet),kargolar(asama)').order('id', { ascending: false }).range(n, n + 499);
      q = f.ids ? q.in('id', f.ids) : suz(q, f);
      const l = await cek(q);
      for (const o of l) s.push([o.id, zaman(o.tarih), DURUM[o.durum], o.uyeler.ad, o.musteri, tel(o.telefon), o.eposta, o.il, o.ilce, o.adres, o.siparis_kalemleri.map(k => `${k.adet} x ${k.ad}`).join(', '), tlYaz(o.toplam), o.kargo_firma, o.takip_no, o.notu, { bayi: 'Bayi', yonetici: 'Elyapa' }[o.iptal_eden] ?? '', o.iptal_nedeni]);
      if (l.length < 500) break;
    }
    const h = v => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; }; // formül çalıştırmayı önler
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + s.map(x => x.map(h).join(';')).join('\r\n')], { type: 'text/csv' })); a.download = `siparisler-${bugun()}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  } catch (e) { bildir(e.message, 'hata'); bildirimGoster(); }
  b.disabled = false;
}

/* ---------- Gezinme ---------- */
let simdiki = {}, sira = 0, bekleyenBildirim = [];
const adres = () => { const [y, q = ''] = location.hash.replace(/^#\/?/, '').split('?'), [yol, id] = y.split('/'); return { yol, id, p: Object.fromEntries(new URLSearchParams(q)) }; };
const git = y => { const h = '#/' + y; if (location.hash === h) goster(); else location.hash = h; };
const bildir = (m, t = 'tamam') => bekleyenBildirim.push([m, t]);
const bildirimGoster = ekle => { if (!ekle) kok.querySelectorAll('main > .bildirim.gecici, .form > .bildirim.gecici').forEach(x => x.remove()); (kok.querySelector('.form') ?? kok.querySelector('main')).insertAdjacentHTML('afterbegin', yaz(bekleyenBildirim.map(([m, t]) => H`<p class="bildirim gecici ${t}" role="${t === 'hata' ? 'alert' : 'status'}">${m}</p>`))); bekleyenBildirim = []; };
const say = k => H`<b class="say" data-k="${k}" ${!sayac[k] && new Ham('hidden')}>${sayac[k] ?? 0}</b>`;
const aile = yol => { const a = AILE[yol] ?? yol; return a === 'siparisler' && ben.rol === 'yonetici' ? 'gelen' : a; };
const cerceve = (yol, ic) => H`<header class="yan"><a class="ana" href="#/">${marka()}</a><nav aria-label="Ana menü">${MENU[ben.rol].map(([k, a, s]) => H`<a href="#/${k}" data-m="${k}" ${aile(yol) === k && new Ham('aria-current="page"')}>${simge(s)}<span>${a}</span>${ben.rol === 'yonetici' && ['gelen', 'bayiler', 'odemeler'].includes(k) && say(k)}</a>`)}</nav><div class="cik"><span>${ben.ad}</span>${ben.rol === 'yonetici' && H`<a href="#/hesap">Hesabım</a>`}<button class="duz" data-cikis>Çıkış yap</button></div></header><main>${ic}${ben.rol === 'bayi' && altBilgi()}</main>`;
async function goster(koru) { // koru === true: kaydırma yeri korunur
  const s = ++sira; let { yol, id, p } = adres();
  try {
    let dustu = false; if (ben) { const d = await beniAl(); dustu = !!d; if (d) bildir('Hesabınız kapatılmış ya da oturumunuz sona ermiş.', 'hata'); }
    const l = !ben ? genel : ben.rol === 'yonetici' ? yonetici : bayi, ana = !ben ? (yol || dustu ? 'giris' : 'ana') : ben.rol === 'yonetici' ? 'ozet' : 'panel';
    if (!Object.hasOwn(acikSayfa, yol) && !Object.hasOwn(l, yol)) { yol = ana; id = undefined; p = {}; }
    const r = await (acikSayfa[yol] ?? l[yol])(id, p);
    if (s !== sira) return; // bu arada başka sayfa açıldı
    simdiki = r; document.body.className = ben ? 'ic' : 'dis'; document.title = `${r.baslik} | ${ayar.firma}`;
    kok.innerHTML = yaz(ben ? cerceve(yol, r.html) : Object.hasOwn(acikSayfa, yol) ? H`<header class="acik-ust"><a href="#/">${marka()}</a><a class="dugme" href="#/giris">Bayi girişi</a></header><main>${r.html}</main>${altBilgi()}` : r.html);
    kok.querySelectorAll('[data-form]').forEach(f => { f.dataset.anahtar = crypto.randomUUID(); }); // çift gönderimi önler
    if (!ben) sayfaSay(yol === 'kurumsal' ? 'kurumsal/' + (Object.hasOwn(KURUM, id ?? '') ? id : 'iletisim') : yol);
    r.kur?.(); if (bekleyenBildirim.length) bildirimGoster(); if (koru !== true) scrollTo(0, 0);
    if (ben?.rol === 'yonetici') sayaclar();
  } catch (e) { if (s !== sira) return; if (!(e instanceof Hata)) console.error(e); kok.innerHTML = yaz(H`<main><h1>Sayfa açılamadı</h1><p>${e instanceof Hata ? e.message : 'Beklenmeyen bir sorun oluştu.'}</p><button class="dugme koyu" data-yenile>Yeniden dene</button></main>`); }
}
async function sayaclar() {
  try {
    const o = await islem('ozet'), artti = sayac.gelen !== undefined && o.yeni > sayac.gelen;
    sayac = { gelen: o.yeni, bayiler: o.basvuru, odemeler: o.odeme };
    for (const [k, n] of Object.entries(sayac)) { const b = kok.querySelector(`[data-k=${k}]`); if (b) { b.textContent = n; b.hidden = !n; } }
    document.title = (o.yeni ? `(${o.yeni}) ` : '') + document.title.replace(/^\(\d+\) /, '');
    if (artti && !simdiki.imza) { zil(); bildir('Yeni sipariş geldi.'); bildirimGoster(true); }
  } catch { /* bir sonraki denemede güncellenir */ }
}
setInterval(() => { if (ben?.rol === 'yonetici' && !document.hidden) sayaclar(); }, 30000);

kok.addEventListener('submit', async e => {
  const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault();
  if (f.dataset.mesgul || (f.dataset.onay && !confirm(f.dataset.onay))) return;
  const h = f.querySelector('.form-hata'), b = f.querySelector('button:not([type=button])'); f.dataset.mesgul = 1; if (h) h.hidden = true; if (b) b.disabled = true;
  const v = Object.fromEntries(new FormData(f)); if (v.instagram) v.instagram = igAd(v.instagram) ?? v.instagram; if (v.tiktok) v.tiktok = ttAd(v.tiktok) ?? v.tiktok;
  try { await formlar[f.dataset.form](v, adres().id, f.dataset.anahtar); }
  catch (x) { if (!(x instanceof Hata)) console.error(x); if (h) { h.textContent = x instanceof Hata ? x.message : 'Beklenmeyen bir sorun oluştu. Yeniden deneyin.'; h.hidden = false; } }
  delete f.dataset.mesgul; if (b) b.disabled = false;
});
kok.addEventListener('click', async e => {
  kok.querySelectorAll('.acilir[open]').forEach(x => { if (!x.contains(e.target) && !e.target.closest('[data-iptaller]')) x.open = false; });
  const ev = e.target.closest('a[href="#/"]:not([data-in])'); if (ev && ['', '#', '#/'].includes(location.hash)) { e.preventDefault(); if (ben) goster(); scrollTo({ top: 0, behavior: 'smooth' }); return; } // logo, zaten ilk sayfadayken
  const t = e.target.closest('[data-kopya],[data-cikis],[data-yenile],[data-yazdir],[data-karar],[data-rol],[data-ses],[data-yenile-tahta],[data-iptal],[data-insta],[data-paylas]'); if (!t) return; const d = t.dataset;
  if ('iptal' in d) return iptalSor(d);
  if ('insta' in d) return igAc(d);
  if ('paylas' in d) { if (navigator.share) { try { await navigator.share({ text: d.paylas }); } catch { /* vazgeçildi */ } } else open(`https://wa.me/?text=${encodeURIComponent(d.paylas)}`, '_blank', 'noopener'); return; }
  if ('yenile' in d) return baslat();
  if ('yazdir' in d) return print();
  if ('yenileTahta' in d) return goster(true);
  if ('ses' in d) { const a = hatirla('ses') === '0'; hatirla('ses', a ? '1' : '0'); t.textContent = a ? 'Ses açık' : 'Ses kapalı'; t.setAttribute('aria-pressed', a); return zil(); }
  if ('cikis' in d) { await sb.auth.signOut({ scope: 'local' }); ben = null; sayac = {}; gorulen = null; return git(''); }
  if (d.kopya) { try { await navigator.clipboard.writeText(d.kopya); const y = t.textContent; t.textContent = 'Kopyalandı'; setTimeout(() => { t.textContent = y; }, 1500); } catch { prompt('Kopyalamak için seçin:', d.kopya); } return; }
  if (!confirm(d.metin)) return; t.disabled = true;
  try { if (d.karar) { await islem('odeme_karar', { p_id: +d.karar, p_onay: !!d.onayla }); bildir(d.onayla ? 'Ödeme onaylandı, bakiye yüklendi.' : 'Bildirim reddedildi.'); } else { await islem('rol_ver', { p_uye: d.rol, p_rol: 'bayi' }); bildir('Yönetici yetkisi kaldırıldı.'); } }
  catch (x) { bildir(x.message, 'hata'); }
  goster();
});
kok.addEventListener('input', e => { const s = e.target.dataset?.ara; if (!s) return; const q = kucuk(e.target.value.trim()); kok.querySelectorAll(s).forEach(x => { x.hidden = !kucuk(x.textContent).includes(q); }); });
kok.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-ara], .adet input')) e.preventDefault(); });
/* Yeni sürüm: açık kalan panel, bir sonraki sayfa geçişinde kendini yeniler */
const surum = s => +/panel\.js\?v=(\d+)/.exec(s)?.[1] || 0, SURUM = surum(document.currentScript.src);
let yeniSurum = false, sonBakis = Date.now();
async function surumBak() {
  if (Date.now() - sonBakis < 60000) return; sonBakis = Date.now();
  try { yeniSurum = surum(await (await fetch('./', { cache: 'no-store' })).text()) > SURUM; } catch { /* sonraki geçişte yeniden bakılır */ }
}
addEventListener('hashchange', () => { if (yeniSurum) return location.reload(); goster(); surumBak(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) surumBak(); if (!document.hidden && ben && adres().yol === 'siparis' && !kok.querySelector('form:focus-within')) goster(true); }); // açık kalan sipariş sayfası dönünce güncellenir
async function baslat() { try { const d = await beniAl(); if (d) bildir('Oturumunuz sona ermiş. Yeniden giriş yapın.', 'hata'); await ayarlariAl(); } catch { ayar.firma ??= 'Elyapa Kozmetik'; kok.innerHTML = yaz(H`<main><h1>Bağlantı kurulamadı</h1><p>İnternetinizi kontrol edin.</p><button class="dugme koyu" data-yenile>Yeniden dene</button></main>`); return; } goster(); }
baslat();
