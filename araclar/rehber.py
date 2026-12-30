#!/usr/bin/env python3
"""Rehber sayfalarını, site haritasını ve robots.txt'yi üretir. Depo kökünde çalıştırın: python3 araclar/rehber.py"""
import json, os, re, sys, html
sys.path.insert(0, os.path.dirname(__file__)); from icerik import SAYFALAR
SITE = 'https://elyapabayi.com'; TARIH = '2026-12-30'; TARIH_YAZI = '30 Aralık 2026'; S = {s[0]: s for s in SAYFALAR}
UNVAN = 'Elyapa E-Ticaret Hizmetleri Limited Şirketi'; ADRES = 'Yakuplu Mah. Hürriyet Blv. Skyport Residence No: 1 İç Kapı No: 151 Beylikdüzü / İstanbul'
FIRMA = {'@type': 'Organization', '@id': SITE + '/#firma', 'name': 'Elyapa Kozmetik', 'legalName': UNVAN, 'url': SITE + '/', 'logo': SITE + '/assets/logo.png', 'email': 'info@elyapa.com', 'telephone': '+905458506838',
  'address': {'@type': 'PostalAddress', 'streetAddress': 'Yakuplu Mah. Hürriyet Blv. Skyport Residence No: 1 İç Kapı No: 151', 'addressLocality': 'Beylikdüzü', 'addressRegion': 'İstanbul', 'addressCountry': 'TR'}, 'sameAs': ['https://elyapa.com', 'https://www.instagram.com/elyapakorea/']}
CSP = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self' https://*.supabase.co; base-uri 'none'; form-action 'none'"
GRUP = ['Bayilik', 'Kazanç', 'Satış', 'Yapay zekâ', 'Kurallar', 'Ürün bilgisi']
e = html.escape
def ld(o): return '<script type="application/ld+json">' + json.dumps(o, ensure_ascii=False).replace('</', '<\\/') + '</script>'
def kalip(yol, sekme, aciklama, govde, veri, noindex=False):
    u = f'{SITE}/{yol}/' if yol else SITE + '/'
    kurum = [('Kurumsal', [('hakkimizda', 'Hakkımızda'), ('iletisim', 'İletişim'), ('bayilik-kosullari', 'Bayilik koşulları')]), ('Sözleşmeler', [('mesafeli-satis', 'Mesafeli satış sözleşmesi'), ('iptal-iade', 'İptal ve iade'), ('teslimat', 'Teslimat ve kargo'), ('fatura-vergi', 'Fatura ve vergi')]), ('Gizlilik', [('gizlilik', 'Gizlilik ve güvenlik'), ('kvkk', 'KVKK aydınlatma metni'), ('cerez', 'Çerez politikası')])]
    return f'''<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#ffffff">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<title>{e(sekme)}</title>
<meta name="description" content="{e(aciklama)}">
{'<meta name="robots" content="noindex">' if noindex else f'<link rel="canonical" href="{u}">'}
<meta property="og:type" content="article"><meta property="og:title" content="{e(sekme)}"><meta property="og:description" content="{e(aciklama)}"><meta property="og:url" content="{u}"><meta property="og:image" content="{SITE}/assets/paylasim.png"><meta property="og:locale" content="tr_TR">
<link rel="icon" href="/assets/simge.svg?v=2">
<link rel="stylesheet" href="/assets/stil.css?v=18">
<link rel="stylesheet" href="/assets/rehber.css?v=2">
{ld(veri) if veri else ''}
</head>
<body class="dis rehber" data-sayfa="{'' if noindex else yol}">
<header class="acik-ust"><a href="/"><img class="logo" src="/assets/logo.png" alt="Elyapa Kozmetik" width="417" height="184"></a><nav aria-label="Üst menü"><a href="/rehber/">Rehber</a><a class="dugme" href="/#/basvuru">Başvuru yap</a></nav></header>
<main>{govde}</main>
<footer class="alt-bilgi"><div class="alt-ic"><div class="alt-firma"><b>{UNVAN}</b><p>{ADRES}</p><p><a href="tel:05458506838">0545 850 68 38</a><a href="mailto:info@elyapa.com">info@elyapa.com</a></p></div>{''.join(f'<nav aria-label="{g}"><h2>{g}</h2><ul>' + ''.join(f'<li><a href="/#/kurumsal/{k}">{m}</a></li>' for k, m in l) + '</ul></nav>' for g, l in kurum)}<nav aria-label="Bağlantılar"><h2>Elyapa</h2><ul><li><a href="https://elyapa.com" target="_blank" rel="noopener">elyapa.com</a></li><li><a href="https://www.instagram.com/elyapakorea/" target="_blank" rel="noopener">Instagram</a></li><li><a href="/#/giris">Bayi girişi</a></li></ul></nav></div><p class="alt-son">© 2026 {UNVAN}</p></footer>
<script src="/ayar.js"></script><script src="/assets/sayac.js?v=1"></script><script src="/assets/rehber.js?v=1"></script>
</body>
</html>
'''
def yaz(p, s):
    os.makedirs(os.path.dirname(p) or '.', exist_ok=True); open(p, 'w', encoding='utf-8').write(s)
def ekmek(*l): return {'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'name': a, 'item': u} for i, (a, u) in enumerate(l)]}
CTA = '<aside class="cagri"><div><h2>Takipçiniz varsa ürünler hazır</h2><p>Başvuru ücretsizdir. Formu inceleyip size dönüş yaparız.</p></div><a class="dugme" href="/#/basvuru">Bayilik başvurusu yap</a></aside>'
for yol, grup, h1, sekme, acik, ozet, govde, ilgili in SAYFALAR:
    assert len(acik) <= 170, (yol, len(acik)); assert all(i in S for i in ilgili), yol
    for l in re.findall(r'href="/([^"#]+)/"', govde): assert l in S, (yol, l)
    u = f'{SITE}/{yol}/'
    ic = f'''<nav class="ekmek" aria-label="Konum"><a href="/">Ana sayfa</a><a href="/rehber/">Rehber</a></nav><article><h1>{h1}</h1><p class="ozet-soz">{ozet}</p>{govde}<p class="kucuk">Son güncelleme: <time datetime="{TARIH}">{TARIH_YAZI}</time>. Hazırlayan: Elyapa Kozmetik.</p></article>{CTA}<section class="ilgili"><h2>Bunlara da bakın</h2><ul>{''.join(f'<li><a href="/{i}/"><b>{S[i][2]}</b><span>{S[i][4]}</span></a></li>' for i in ilgili)}</ul></section>'''
    veri = {'@context': 'https://schema.org', '@graph': [{'@type': 'Article', 'headline': h1, 'description': acik, 'inLanguage': 'tr', 'mainEntityOfPage': u, 'image': SITE + '/assets/paylasim.png', 'datePublished': TARIH, 'dateModified': TARIH, 'author': {'@id': SITE + '/#firma'}, 'publisher': {'@id': SITE + '/#firma'}}, ekmek(('Ana sayfa', SITE + '/'), ('Rehber', SITE + '/rehber/'), (h1, u)), FIRMA]}
    yaz(f'{yol}/index.html', kalip(yol, sekme, acik, ic, veri))
liste = ''.join(f'<section><h2>{g}</h2><ul>' + ''.join(f'<li><a href="/{s[0]}/"><b>{s[2]}</b><span>{s[4]}</span></a></li>' for s in SAYFALAR if s[1] == g) + '</ul></section>' for g in GRUP)
assert liste.count('<li>') == len(SAYFALAR)
yaz('rehber/index.html', kalip('rehber', 'Kozmetik Bayilik ve Satış Rehberi | Elyapa', 'Kore kozmetik bayiliği, stoksuz satış, sosyal medyadan satış, kazanç hesabı, vergi ve reklam kuralları üzerine sade anlatımlı rehber.', f'<div class="ilgili rehber-liste"><h1>Kozmetik satışı rehberi</h1><p class="ozet-soz">Kore kozmetiğini sosyal medyadan satmak isteyenler için sistem, kazanç, içerik ve kurallar.</p>{liste}</div>{CTA}', {'@context': 'https://schema.org', '@graph': [{'@type': 'CollectionPage', 'name': 'Kozmetik satışı rehberi', 'url': SITE + '/rehber/', 'inLanguage': 'tr'}, ekmek(('Ana sayfa', SITE + '/'), ('Rehber', SITE + '/rehber/')), FIRMA]}))
yaz('404.html', kalip('', 'Sayfa bulunamadı | Elyapa', 'Aradığınız sayfa bulunamadı.', '<article><h1>Bu sayfa bulunamadı</h1><p>Adres değişmiş ya da yanlış yazılmış olabilir.</p><p><a class="dugme" href="/">Ana sayfaya dön</a> <a class="dugme" href="/rehber/">Rehbere bak</a></p></article>', None, True))
adresler = ['', *(s[0] + '/' for s in SAYFALAR), 'rehber/']
yaz('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'<url><loc>{SITE}/{a}</loc><lastmod>{TARIH}</lastmod></url>\n' for a in adresler) + '</urlset>\n')
yaz('robots.txt', f'User-agent: *\nAllow: /\nDisallow: /araclar/\nDisallow: /supabase/\n\nSitemap: {SITE}/sitemap.xml\n')
i = open('index.html', encoding='utf-8').read()
i = re.sub(r'<script type="application/ld\+json">.*?</script>\n', '', i, flags=re.S)
i = i.replace('</head>', ld({'@context': 'https://schema.org', '@graph': [FIRMA, {'@type': 'WebSite', 'name': 'Elyapa Bayi', 'url': SITE + '/', 'inLanguage': 'tr', 'publisher': {'@id': SITE + '/#firma'}}]}) + '\n</head>')
i = re.sub(r'<noscript>.*?</noscript>', '<noscript><p>Paneli kullanmak için tarayıcınızda JavaScript açık olmalı.</p><ul>' + ''.join(f'<li><a href="/{s[0]}/">{s[2]}</a></li>' for s in SAYFALAR) + '</ul></noscript>', i, flags=re.S)
yaz('index.html', i); print(len(SAYFALAR), 'sayfa;', {s[0]: len(re.sub('<[^>]+>', ' ', s[6]).split()) for s in SAYFALAR})
