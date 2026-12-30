'use strict';
/* Ana sayfa. panel.js içindeki H, tl, resim, tel ve kok ile çalışır; yalnız giriş yapmamış ziyaretçide yüklenir. */
const MARKALAR = ['K-SECRET', 'Medicube', 'Anua', 'Round Lab', 'Beauty of Joseon', 'Dr. Althea', 'Fino', 'Celimax', 'Arencia', 'EQQUALBERRY', 'AXIS-Y', 'SKIN1004', 'Numbuzin', 'VT Cosmetics', 'TOCOBO', 'Some By Mi', 'P.H.C.', 'Sheglam'];
const TONLAR = ['#6B3247', '#8E4B60', '#A96F81', '#C58593', '#D79AAA', '#D08A78', '#B8685F', '#7D4356', '#E3B3B8'];
const haritaSvg = () => H`<svg class="as-harita" viewBox="16 138 1019 456" role="img" aria-label="Türkiye haritası. Siparişler İstanbul’dan 81 ile gönderiliyor."><g class="iller">${HARITA.map(([ad, d], i) => H`<path d="${d}" data-il="${ad}" style="--t:${TONLAR[(i * 5 + (i >> 3)) % 9]}"/>`)}</g><g class="yollar"></g></svg>`;

/* Ücretsiz ticari kullanım lisanslı Unsplash fotoğrafları; temsilîdir, Elyapa bayisi olarak tanıtılmaz */
const foto = (no, alt, en, boy, gen = '100vw') => { const u = w => `https://images.unsplash.com/photo-${no}?auto=format&fit=crop&q=72&w=${w}&h=${Math.round(w * boy / en)}`; return H`<img src="${u(900)}" srcset="${[480, 900, 1500].map(w => `${u(w)} ${w}w`).join(', ')}" sizes="${gen}" width="${en}" height="${boy}" alt="${alt}" loading="lazy">`; };

const ORNEK = { ad: 'Medicube PDRN Pink Peptide Serum 30 ml', satis: 94000, gorsel: '' };
const ekranlar = u => [
  ['Ürünü seçin', 'Rafta ne varsa fotoğrafı ve fiyatıyla panelinizde. Dokunduğunuz ürün müşterinizin sepetine düşer.', H`<h4>Müşterinizin sepetine ekleyin</h4><div class="tel-urunler">${u.slice(0, 2).map(p => H`<div>${gorsel(p)}<b>${p.ad}</b><span>${tl(p.satis)}</span><i>Sepete ekle</i></div>`)}</div>`],
  ['Adresi yazın', 'Müşterinizin adını, telefonunu ve adresini girip onaylayın. Sipariş anında depomuza ulaşır.', H`<h4>Müşteri ve teslimat</h4><div class="tel-sepet"><b>Elif Hanım için sepet</b>${u[0] && H`<div>${gorsel(u[0])}<span>${u[0].ad}</span></div>`}</div><p class="tel-alan"><small>Müşteri adı soyadı</small>Elif Yıldız</p><p class="tel-alan"><small>İl ve ilçe</small>İzmir, Bornova</p><i class="tel-onay">Siparişi onayla</i>`],
  ['Kargoyu izleyin', 'Paketin nerede olduğunu siz de görürsünüz. Takip linkini tek dokunuşla müşterinize WhatsApp’tan gönderirsiniz.', H`<h4>Kargo takibi</h4><ol class="kargo-yol"><li class="gecti">Hazırlandı</li><li class="gecti">Yolda</li><li class="gecti" aria-current="step">Dağıtımda</li><li>Teslim edildi</li></ol><p class="tel-son"><b>Dağıtımda</b>Bornova şubesi</p><i class="tel-onay koyu">Müşteriye WhatsApp’tan gönder</i><i class="tel-onay bosluk">Takip linkini kopyala</i>`],
  ['Kazancınızı görün', `Satışlarınızdan %${yuzde()} net kâr edersiniz, tutar sipariş vermeden önce ekranda yazar. Ay boyunca biriken tutar panelinizde durur.`, H`<h4>Siparişin özeti</h4><dl class="tel-ozet"><div><dt>Müşteriden alacağınız</dt><dd><u style="width:86%"></u></dd></div><div><dt>Bakiyenizden düşen</dt><dd><u style="width:${86 - 86 * yuzde() / 100}%"></u></dd></div><div class="kar"><dt>Sizin kazancınız</dt><dd><u style="width:${86 * yuzde() / 100}%"></u></dd></div></dl><p class="tel-son">Tutarları bayi hesabınız açılınca görürsünüz.</p>`],
];
const UYE_ESIK = 5; // onaylı bayi sayısı buna ulaşınca ana sayfada gerçek sayı görünür
const SORULAR = [
  ['Kimler başvurabilir?', 'Instagram, TikTok, YouTube ya da başka bir yerde kendi takipçisi olan herkes başvurabilir. Başvurunuzu inceler, uygun bulursak hesabınızı açarız.'],
  ['Ürün stoklamam gerekir mi?', 'Hayır. Ürünler bizim depomuzda durur, siparişi müşterinizin adresine biz göndeririz.'],
  ['Müşteriden parayı kim alır?', 'Siz alırsınız. Panelde bir bakiyeniz olur, sipariş verdikçe ürünün bayi tutarı bu bakiyeden düşer.'],
  ['Ne kadar kazanırım?', y => `Satışlarınızdan %${y} net kâr edersiniz. 1.000 ₺’lik bir üründe ${tlKisa(y * 1000)} size kalır. Sipariş vermeden önce kazancınız ekranda yazar.`],
  ['Arkadaşımı davet edebilir miyim?', () => `Evet. Bayi olunca size özel bir davet bağlantınız olur. Arkadaşınızın sattığı her üründen %${ayar.davet_yuzde} ekstra kazanç sağlarsınız, arkadaşınızın kârı azalmaz.`],
  ['Fatura ve vergi işlerini kim yapar?', 'Müşterinizin faturasını biz keseriz, ürün satışının KDV’sini biz beyan ederiz. Size yalnız kendi komisyon gelirinizi takip etmek kalır. Ayrıntılar sitenin altındaki “Fatura ve vergi” sayfasında.'],
  ['Pakette fiyat yazar mı?', 'Hayır. Pakete konan fişte yalnız ürün ve teslimat bilgisi yer alır.'],
];

async function anaSayfa() {
  let u = []; try { u = await islem('vitrin'); } catch { /* vitrin gelmezse sayfanın geri kalanı yine açılır */ }
  const markalar = MARKALAR.filter(m => u.some(p => kucuk(p.ad).startsWith(kucuk(m)))), karma = [], gor = new Set();
  for (const p of u) { const m = p.ad.split(' ')[0]; if (!gor.has(m)) { gor.add(m); karma.push(p); } } // rayda her markadan bir ürün
  let uye = 0; try { uye = await islem('bayi_sayisi'); } catch { /* sayı gelmezse yazı görünür */ }
  const ek = ekranlar(karma.length ? karma : [ORNEK]);
  return { baslik: 'Kore kozmetik bayilik ve influencer satış ağı', html: H`<div class="as">
  <header class="as-ust"><a href="#/" class="as-logo">${marka()}</a><nav aria-label="Sayfa bölümleri"><a href="#/" data-in="is">İş bölümü</a><a href="#/" data-in="raf">Ürünler</a><a href="#/" data-in="panel">Panel</a><a href="#/" data-in="soru">Sorular</a><a href="/rehber/">Rehber</a></nav><a class="as-giris" href="#/giris">Bayi girişi</a><a class="as-dug" href="#/basvuru">Başvuru yap</a></header>
  <main>
  <section class="as-acilis"><div class="as-soz"><h1>Siz satın, Türkiye’nin her yerine biz gönderelim.</h1><p>Elyapa, Kore kozmetiğini influencerlar üzerinden satan bir ağdır. Siz %${yuzde()} net kârla satarsınız; ürün, paket ve kargo bizden çıkar.</p><div class="as-cta"><a class="as-dug acik" href="#/basvuru">Bayilik başvurusu yap</a></div><p class="as-uye">${uye >= UYE_ESIK ? H`<b>${uye.toLocaleString('tr-TR')}</b> influencer sistemimize kayıtlı` : 'İlk influencerlarımızı alıyoruz. Siz de ilk katılanlardan olun.'}</p></div>
    <figure class="as-ag">${haritaSvg()}<figcaption>Bir ile dokunun, paketi yola çıksın.</figcaption></figure></section>

  <section class="as-cekim"><div class="as-cekim-bas"><h2>Satış, çektiğiniz videoyla başlar</h2><p>Ürünü kendi evinizde, kendi sözlerinizle anlatın. Takipçiniz sizden alsın, gerisi panelden yürüsün.</p></div>
    <div class="as-kareler"><figure>${foto('1795786845195-1b0a9b258ea4', 'Telefonun ekranında rimel sürerken kendini çeken bir kadın', 3, 2, '(max-width:760px) 100vw, 60vw')}<figcaption><b>Çekin</b>Numuneyi deneyin, telefonunuzla kaydedin.</figcaption></figure><figure>${foto('1635754338075-786a7dbbf042', 'Elinde cilt bakım ürünü tutan bir kadın', 4, 3, '(max-width:760px) 100vw, 35vw')}<figcaption><b>Önerin</b>Ürünü hikâyenizde ve gönderinizde gösterin.</figcaption></figure><figure>${foto('1758272421578-840698d05a00', 'Evinde kamera karşısında makyaj paletini tanıtan bir kadın', 4, 3, '(max-width:760px) 100vw, 35vw')}<figcaption><b>Satın</b>Siparişi alın, adresi panele yazın.</figcaption></figure></div></section>

  <section class="as-is" id="is"><h2>Size düşen iş kısa, bize düşen uzun</h2><div class="as-defter"><div><h3>Siz</h3><ul><li>Ürünü takipçilerinize anlatırsınız</li><li>Siparişi ve ödemeyi alırsınız</li><li>Adresi panele yazarsınız</li></ul>${foto('1795786492110-f77db7a49643', 'Halka ışığın önünde telefonunu çekime hazırlayan bir kadın', 3, 2, '(max-width:640px) 100vw, 40vw')}</div><div><h3>Elyapa</h3><ul><li>Denemeniz için numune gönderir</li><li>Ürünleri tedarik eder, depoda tutar</li><li>Siparişi hazırlar ve paketler</li><li>Müşterinizin faturasını keser</li><li>Kargo firmasına teslim eder</li><li>Kargo takibini panelinize getirir</li><li>Bakiyenizi ve kazancınızı kayıt altında tutar</li></ul></div></div></section>

  ${karma.length > 0 && H`<section class="as-raf" id="raf"><div class="as-raf-bas"><h2>Rafta ${markalar.length > 1 && `${markalar.length} marka, `}${u.length} ürün var</h2><p>Hepsi <a href="https://elyapa.com" target="_blank" rel="noopener">elyapa.com</a>’da satılan ürünler. Bayi olduğunuzda tamamı panelinize gelir.</p></div>
    <p class="as-markalar">${markalar.join(', ')}</p><div class="as-ray" tabindex="0" role="group" aria-label="Üründen örnekler">${karma.map(p => H`<article>${gorsel(p)}<h3>${p.ad}</h3><p>${tl(p.satis)}</p></article>`)}</div></section>`}

  <section class="as-panel" id="panel"><div><h2>Siparişten teslimata tek ekran</h2><ol class="as-adim">${ek.map(([a, b], i) => H`<li><button type="button" data-ekran="${i}" aria-pressed="${!i}"><b>${a}</b><span>${b}</span></button></li>`)}</ol></div><div class="as-tel"><div class="tel-ic"><p class="tel-ust">${marka()}</p>${ek.map(([, , e], i) => H`<div class="tel-ekran" data-no="${i}" ${i && new Ham('hidden')}>${e}</div>`)}</div><p class="as-not">Panelden örnek görünüm</p></div></section>

  <section class="as-soru" id="soru"><h2>Başvurmadan önce sorulanlar</h2><div class="sorular">${SORULAR.map(([a, b]) => H`<details><summary>${a}</summary><p>${b.call ? b(yuzde()) : b}</p></details>`)}</div></section>

  <section class="as-son"><div><h2>Takipçiniz hazırsa raf da hazır.</h2><p>Formu doldurmak birkaç dakika sürer. İnceleyip size dönüş yaparız.</p><a class="as-dug acik" href="#/basvuru">Bayilik başvurusu yap</a></div>${foto('1758272421501-3544e546cb13', 'Kameraya el sallayarak video çeken bir kadın', 4, 3, '(max-width:1000px) 100vw, 50vw')}</section>
  </main>
  ${altBilgi()}</div>`, kur: anaKur };
}

function anaKur() {
  const s = kok.querySelector('.as'), svg = s.querySelector('.as-harita'), yollar = svg.querySelector('.yollar'), iller = [...svg.querySelectorAll('.iller path')], sakin = matchMedia('(prefers-reduced-motion:reduce)').matches;
  s.addEventListener('click', e => {
    const a = e.target.closest('[data-in]'); if (a) { e.preventDefault(); return s.querySelector('#' + a.dataset.in)?.scrollIntoView({ behavior: sakin ? 'auto' : 'smooth' }); }
    const b = e.target.closest('[data-ekran]'); if (!b) return;
    s.querySelectorAll('[data-ekran]').forEach(x => x.setAttribute('aria-pressed', x === b)); s.querySelectorAll('.tel-ekran').forEach(x => { x.hidden = x.dataset.no !== b.dataset.ekran; });
  });
  /* Harita: paket İstanbul'dan kalkar, vardığı ilin tonu açılır */
  const orta = p => { const b = p.getBBox(); return [b.x + b.width / 2, b.y + b.height / 2]; }, merkez = iller.find(p => p.dataset.il === 'İstanbul'), [mx, my] = orta(merkez);
  merkez.classList.add('merkez');
  const NS = 'http://www.w3.org/2000/svg', yap = (ad, o) => { const n = document.createElementNS(NS, ad); for (const k in o) n.setAttribute(k, o[k]); return n; };
  const gonder = (p, kal) => {
    if (p === merkez || p.dataset.yolda) return; p.dataset.yolda = 1;
    const [x, y] = orta(p), g = yap('g', {}), uz = Math.hypot(x - mx, y - my), yol = yap('path', { d: `M${mx},${my}Q${(mx + x) / 2},${Math.min(my, y) - 26 - uz * .16} ${x},${y}`, class: 'yol', pathLength: 1 }), paket = yap('rect', { x: -5, y: -5, width: 10, height: 10, rx: 2, class: 'paket' }), ad = yap('text', { x: Math.min(950, Math.max(50, x)), y: y - 13, class: 'il-adi' });
    ad.textContent = p.dataset.il; g.append(yol, paket, ad); yollar.append(g);
    if (sakin) { p.classList.add('vardi'); g.classList.add('duruyor'); return; }
    const sure = 900 + uz * 1.1, L = yol.getTotalLength(); let t0;
    const kare = t => { t0 ??= t; const o = Math.min(1, (t - t0) / sure), k = 1 - (1 - o) ** 2, n = yol.getPointAtLength(L * k); yol.style.strokeDashoffset = 1 - k; paket.setAttribute('transform', `translate(${n.x},${n.y}) rotate(${k * 200})`);
      if (o < 1) return requestAnimationFrame(kare);
      paket.remove(); p.classList.add('vardi'); g.classList.add('duruyor'); setTimeout(() => { g.classList.add('bitti'); p.classList.remove('vardi'); setTimeout(() => { g.remove(); delete p.dataset.yolda; }, 700); }, kal); };
    requestAnimationFrame(kare);
  };
  const bul = ad => iller.find(p => p.dataset.il === ad);
  if (sakin) return ['İzmir', 'Ankara', 'Antalya', 'Trabzon', 'Diyarbakır', 'Van', 'Adana'].map(bul).forEach(p => p && gonder(p));
  svg.addEventListener('pointerdown', e => { const p = e.target.closest('[data-il]'); if (p) gonder(p, 2600); });
  let gorunur = true; new IntersectionObserver(([x]) => { gorunur = x.isIntersecting; }).observe(svg);
  const sira = ['İzmir', 'Trabzon', 'Antalya', 'Diyarbakır', 'Ankara', 'Van', 'Adana', 'Samsun', 'Gaziantep', 'Erzurum', 'Muğla', 'Sivas', 'Konya', 'Kars', 'Hatay', 'Kayseri']; let i = 0;
  const at = () => { if (!svg.isConnected) return clearInterval(z); if (gorunur && !document.hidden) { const p = bul(sira[i++ % sira.length]); if (p) gonder(p, 2400); } }, z = setInterval(at, 1100); at();
}
