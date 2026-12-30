# Rehber sayfalarının metinleri. Değiştirince: python3 araclar/rehber.py
Y = '<b data-ayar="kazanc_yuzde">25</b>'      # panel ayarı değişince sayfada da değişir
YD = '%<span data-ayar="kazanc_yuzde">25</span>'
DD = '%<span data-ayar="davet_yuzde">3</span>'
UNVAN_KISA = 'Elyapa E-Ticaret Hizmetleri Limited Şirketi'
def L(u, m): return f'<a href="/{u}/">{m}</a>'
def K(u, m): return f'<a href="/#/kurumsal/{u}">{m}</a>'
def tablo(bas, sat): return '<div class="tablo-kap"><table><thead><tr>' + ''.join(f'<th scope="col">{b}</th>' for b in bas) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join((f'<th scope="row">{h}</th>' if i == 0 else f'<td>{h}</td>') for i, h in enumerate(s)) + '</tr>' for s in sat) + '</tbody></table></div>'
def ul(*l): return '<ul>' + ''.join(f'<li>{x}</li>' for x in l) + '</ul>'
def ol(*l): return '<ol>' + ''.join(f'<li>{x}</li>' for x in l) + '</ol>'
def sss(*l): return '<div class="sorular">' + ''.join(f'<details><summary>{a}</summary><p>{b}</p></details>' for a, b in l) + '</div>'

# (adres, grup, başlık h1, sekme başlığı, açıklama, özet, gövde, ilgili sayfalar)
SAYFALAR = []
def sayfa(*a): SAYFALAR.append(a)

sayfa('kore-kozmetik-bayilik', 'Bayilik', 'Kore kozmetik bayilik sistemi nasıl çalışır?', 'Kore Kozmetik Bayilik: Stoksuz, Panelden Satış | Elyapa',
'Kore kozmetik ürünlerini stok tutmadan satın. Siparişi panele yazın, Elyapa paketleyip müşterinize göndersin. Kazanç, şartlar ve başvuru adımları.',
f'Elyapa bayisi, Kore kozmetik ürünlerini kendi takipçisine satar. Ürün Elyapa’nın deposundan çıkar, doğrudan müşteriye gider. Bayi, satış fiyatının {YD}’ini net kâr olarak alır.',
f'''<h2>Sistem kimin için?</h2>
<p>Instagram’da, TikTok’ta, YouTube’da ya da başka bir yerde kendi takipçisi olan kişiler için. Mağaza açmanız, internet sitesi kurmanız ya da toplu ürün almanız gerekmez. Takipçi sayısı için ilan ettiğimiz bir alt sınır yoktur; başvuruları tek tek inceleriz.</p>
<h2>Bir satış baştan sona</h2>
{ol('Ürünü takipçilerinize kendi sözlerinizle anlatırsınız.', 'Müşteriniz size yazar, ödemeyi size yapar. Fiyat, elyapa.com’daki satış fiyatıdır.', 'Bayi panelinde ürünü sepete ekler, müşterinin adını, telefonunu ve adresini yazarsınız.', 'Ürünün bayi tutarı panelinizdeki bakiyeden düşer. Kazancınızı siparişi onaylamadan önce görürsünüz.', 'Elyapa paketi hazırlar, kargoya verir. Takip bağlantısı panelinize gelir, müşterinize tek dokunuşla iletirsiniz.')}
<h2>İş bölümü</h2>
{tablo(['Konu', 'Bayi', 'Elyapa'], [['Tanıtım ve satış', 'Yapar', ''], ['Müşteriden ödeme almak', 'Yapar', ''], ['Ürün tedariki ve depo', '', 'Yapar'], ['Paketleme ve kargo', '', 'Yapar'], ['Müşteriye fatura', '', 'Keser'], ['Kargo takibi', 'Müşteriye iletir', 'Panele getirir'], ['İade ve hasarlı ürün', 'Talebi iletir', 'Sonuçlandırır']])}
<h2>Bakiye neden var?</h2>
<p>Müşteri parayı size öder, ürünü ise biz göndeririz. Aradaki hesabı bakiye tutar. Önce hesabınıza bakiye yüklersiniz, her siparişte ürünün bayi tutarı buradan düşer. Kullanmadığınız bakiyenin iadesini isteyebilirsiniz. Ayrıntılar {K('bayilik-kosullari', 'bayilik koşullarında')} yazar.</p>
<h2>Başlamadan önce bilmeniz gerekenler</h2>
{ul('Başvuru ücretsizdir ve 18 yaşını doldurmuş olmanız gerekir.', 'Bir siparişin en düşük tutarı vardır, panelde yazar. Ucuz ürünleri tek başına değil, birlikte sipariş edersiniz.', f'Müşterinin faturasını ve satışın KDV’sini Elyapa üstlenir. Kendi komisyon gelirinizin durumunu {L("rehber/influencer-vergi", "vergi sayfamızda")} anlattık.', f'Paylaşımlarınızda reklam olduğunu belirtmeniz gerekir. {L("rehber/reklam-kurallari", "Reklam kurallarına")} göz atın.', 'Satış garantisi vermiyoruz. Kazancınız, takipçinizin size güvenine ve ne kadar düzenli anlattığınıza bağlıdır.')}
<h2>Nasıl başvurulur?</h2>
<p>Başvuru formunda ad soyad, telefon, e-posta, il ve sosyal medya hesabınız sorulur. Başvurunuzu inceler, uygun bulursak hesabınızı açarız. Bayi fiyatlarını giriş yaptıktan sonra görürsünüz.</p>''',
['rehber/bayilik-kazanc-hesabi', 'rehber/kozmetik-dropshipping', 'rehber/bayilik-sorulari'])

sayfa('rehber/kozmetik-dropshipping', 'Bayilik', 'Kozmetikte dropshipping: stoksuz satış nasıl işler?', 'Kozmetik Dropshipping: Stoksuz Satış Rehberi | Elyapa',
'Kozmetikte dropshipping nedir, yurt dışından göndermekle Türkiye’deki depodan göndermek arasında ne fark var, tedarikçi seçerken nelere bakılır?',
'Dropshipping, ürünü önceden satın almadan satmaktır. Siz siparişi alırsınız, tedarikçi ürünü kendi deposundan müşteriye gönderir. Kozmetikte işin zor yanı, ürünün güvenilir olması ve hızlı ulaşmasıdır.',
f'''<h2>Klasik satıştan farkı</h2>
{tablo(['', 'Stoklu satış', 'Dropshipping'], [['Başlangıç masrafı', 'Ürünleri önceden alırsınız', 'Ürün almazsınız'], ['Satılmayan ürün', 'Elinizde kalır', 'Tedarikçide kalır'], ['Son kullanma tarihi', 'Siz takip edersiniz', 'Tedarikçi takip eder'], ['Paket ve kargo', 'Siz yaparsınız', 'Tedarikçi yapar'], ['Birim kâr', 'Genelde daha yüksek', 'Genelde daha düşük'], ['Teslimata hâkimiyet', 'Tamamen sizde', 'Tedarikçiye bağlı']])}
<h2>Yurt dışından mı, Türkiye’den mi?</h2>
<p>Dropshipping denince akla çoğu zaman yurt dışındaki bir satıcıdan doğrudan müşteriye gönderim gelir. Kozmetikte bu yolun üç sorunu olur: paket geç gelir, gümrükte takılabilir ve iade çok zorlaşır. Ürün Türkiye’deki bir depodan çıktığında müşteriniz normal bir yurt içi kargo bekler, iade de aynı yoldan yapılır.</p>
<p>Elyapa’da ürünler Türkiye’deki depomuzdan gönderilir. Siparişi panele yazdığınızda paketi biz hazırlarız.</p>
<h2>Kozmetik tedarikçisi seçerken sorulacak sorular</h2>
{ul('Ürün Türkiye’de satılmak üzere mevzuata uygun biçimde ithal edilmiş mi? Türkçe etiket bilgisi var mı?', 'Depo nerede? Sipariş ne zaman kargoya veriliyor?', 'Hasarlı ya da yanlış ürün gelirse kargoyu kim ödüyor?', 'Açılmış ürünün iadesi nasıl işliyor?', 'Stok bittiğinde bunu nereden görüyorsunuz?', 'Firmanın açık unvanı, adresi ve telefonu sitesinde yazıyor mu?')}
<h2>Sık yapılan hatalar</h2>
{ul('<b>Stoğu sormadan satmak.</b> Müşteriden parayı alıp ürünü bulamamak güveni bitirir. Satmadan önce panelden bakın.', '<b>Sadece fiyata bakmak.</b> Alışılmadık ölçüde ucuz kozmetik, sahte ya da tarihi geçmek üzere olabilir.', '<b>Her ürünü satmaya çalışmak.</b> Beş ürünü iyi tanımak, elli ürünü listelemekten çok satar.', '<b>İade kuralını söylememek.</b> Mührü açılmış kozmetik ürünün iadesi alınamaz. Bunu satıştan önce yazın.')}
<h2>İnternet sitesi şart mı?</h2>
<p>Hayır. XML ile çalışan sistemlerde siteniz olması gerekir, çünkü ürünler sitenize aktarılır. Panelden çalışan sistemlerde siparişi mesajla alıp panele yazarsınız. İkisini {L('rehber/xml-bayilik-mi-panel-mi', 'ayrı bir sayfada')} karşılaştırdık.</p>''',
['rehber/xml-bayilik-mi-panel-mi', 'rehber/kargo-ve-iade', 'kore-kozmetik-bayilik'])

sayfa('rehber/xml-bayilik-mi-panel-mi', 'Bayilik', 'XML bayilik mi, panelden bayilik mi?', 'XML Bayilik mi, Panelden Bayilik mi? Karşılaştırma | Elyapa',
'XML bayilik, panel üzerinden bayilik, toptan alım ve satış ortaklığı arasındaki farklar. Hangi model kime uygun?',
'XML bayilik internet sitesi olanlar içindir: ürünler sitenize otomatik aktarılır. Panelden bayilik ise sitesi olmayan, satışı mesajla yapan kişilere uyar. Elyapa panelden bayilik verir, XML vermez.',
f'''<h2>Dört yol yan yana</h2>
{tablo(['Model', 'Size gereken', 'Müşteri kime öder?', 'Kime uygun?'], [['XML bayilik', 'E-ticaret sitesi ve entegrasyon', 'Sitenize', 'Mağazasını büyütmek isteyene'], ['Panelden bayilik', 'Takipçi ve telefon', 'Size', 'Sosyal medyadan satana'], ['Toptan alım', 'Sermaye ve depo', 'Size', 'Fiziksel dükkânı olana'], ['Satış ortaklığı', 'Paylaşacağınız bağlantı', 'Firmaya', 'Müşteriyle uğraşmak istemeyene']])}
<h2>XML bayilik nasıl işler?</h2>
<p>Tedarikçi; ürün adı, fiyat, stok ve fotoğrafları içeren bir dosya verir. E-ticaret siteniz bu dosyayı belirli aralıklarla okur, yeni ürünleri ekler, biten ürünü kapatır. İyi kurulduğunda binlerce ürünü elle girmeden satarsınız.</p>
<p>Zor yanı şudur: önce sitenizi kurmanız, sanal POS almanız ve siteye ziyaretçi getirmeniz gerekir. Aynı ürünleri aynı dosyadan alan çok sayıda site olduğundan fiyat rekabeti sertleşir. Dosya geç güncellenirse biten bir ürünü satmış olursunuz.</p>
<h2>Panelden bayilik nasıl işler?</h2>
<p>Ürünler sizin sitenize değil, giriş yaptığınız panele gelir. Müşteriniz Instagram’dan ya da WhatsApp’tan yazar, siz siparişi panele girersiniz. Fotoğraf yüklemek, stok güncellemek, kargo anlaşması yapmak size düşmez.</p>
<p>Zor yanı da var: siparişleri tek tek siz girersiniz. Günde yüzlerce siparişe çıkarsanız bir siteye geçmek daha doğru olur.</p>
<h2>Karar verirken</h2>
{ul('<b>Siteniz ve reklam bütçeniz varsa</b> XML bayilik veren firmalara bakın.', '<b>Takipçiniz var ama siteniz yoksa</b> panelden bayilikle başlayın.', '<b>Yalnız bağlantı paylaşmak istiyorsanız</b> ' + L('rehber/influencer-satis-ortakligi', 'satış ortaklığını') + ' inceleyin.', '<b>Dükkânınız varsa</b> toptan alımda birim maliyetiniz düşer, ama satılmayan ürün sizde kalır.')}''',
['rehber/kozmetik-dropshipping', 'rehber/influencer-satis-ortakligi', 'rehber/bayilik-kazanc-hesabi'])

sayfa('rehber/bayilik-kazanc-hesabi', 'Kazanç', 'Bayilik kazancı nasıl hesaplanır?', 'Kozmetik Bayilik Kazanç Hesabı ve Örnekler | Elyapa',
'Kozmetik bayiliğinde net kâr nasıl hesaplanır? Hazır örnekler, kendi satışınız için hesaplayıcı ve gözden kaçan giderler.',
f'Elyapa bayisi, satış fiyatının {YD}’ini kazanır. 1.000 ₺’lik satışta <span data-hesap="1000">250 ₺</span> size kalır, geri kalanı bakiyenizden düşer.',
f'''<h2>Kendi satışınızı hesaplayın</h2>
<form class="hesap" id="hesap"><label for="h-fiyat">Ortalama sipariş tutarı <output id="h-fiyat-y">1.200 ₺</output></label><input type="range" id="h-fiyat" min="800" max="5000" step="100" value="1200"><label for="h-adet">Ayda sipariş sayısı <output id="h-adet-y">20</output></label><input type="range" id="h-adet" min="1" max="200" value="20"><p>Aylık kazanç: <strong id="h-sonuc">6.000 ₺</strong></p></form>
<p class="kucuk">Bu bir hesaplama aracıdır, gelir vaadi değildir. Vergi ve kendi giderleriniz düşülmemiştir.</p>
<h2>Örnekler</h2>
{tablo(['Müşterinin ödediği', 'Bakiyenizden düşen', 'Size kalan'], [[f'{t:,} ₺'.replace(',', '.'), f'<span data-kalan="{t}">{t*3//4:,} ₺</span>'.replace(',', '.'), f'<span data-hesap="{t}">{t//4:,} ₺</span>'.replace(',', '.')] for t in (1000, 1400, 2000, 3600)])}
<h2>Arkadaş daveti</h2>
<p>Davet bağlantınızla bir arkadaşınız bayi olursa, onun sattığı ürünlerin satış fiyatı üzerinden {DD} ekstra kazanç sağlarsınız. Arkadaşınızın kârı azalmaz. Kazanç yalnız doğrudan davet ettiğiniz kişinin ürün satışından doğar; üye getirmek tek başına para kazandırmaz. Sipariş teslim edilince kesinleşir ve <span data-ayar="davet_esik" data-tur="tl">1.000 ₺</span>’ye her ulaştığında bakiyenize eklenir.</p>
<h2>Gözden kaçan giderler</h2>
{ul('<b>Vergi:</b> Ürün satışının vergisi Elyapa’nın işidir. Kendi komisyon geliriniz ise vergiye tabi olabilir.', '<b>Numune ve çekim:</b> Tanıtmak için aldığınız ürünler de bir giderdir.', '<b>Reklam:</b> Gönderi öne çıkarıyorsanız harcamayı kazançtan düşün.', '<b>İadeler:</b> İade edilen siparişin kazancı da geri gider.')}
<h2>Kazancı artıran üç alışkanlık</h2>
{ol('Birlikte kullanılan ürünleri set olarak önerin. Temizleyici alan birine nemlendiriciyi de anlatın.', 'Ürünü bitme zamanına göre hatırlatın. 30 ml’lik bir serum düzenli kullanımda çoğu zaman bir iki ayda biter.', 'Memnun müşteriden izin isteyip yorumunu paylaşın. Yorumu değiştirmeyin, uydurma yorum kullanmayın.')}''',
['kore-kozmetik-bayilik', 'rehber/influencer-vergi', 'rehber/evden-kozmetik-satisi'])

sayfa('rehber/evden-kozmetik-satisi', 'Satış', 'Evden kozmetik satışına nasıl başlanır?', 'Evden Kozmetik Satışı: Adım Adım Başlangıç | Elyapa',
'Evden kozmetik satmak isteyenler için ilk ay planı: ürün seçimi, içerik, müşteri mesajları ve dikkat edilmesi gereken dolandırıcılıklar.',
'Evden satış için depo ya da dükkân gerekmez; bir telefon, düzenli paylaşım ve güvenilir bir tedarikçi yeter. İlk ayın hedefi çok satmak değil, birkaç ürünü iyi anlatmayı öğrenmek olmalı.',
f'''<h2>İlk dört hafta</h2>
{tablo(['Hafta', 'Ne yapmalı?', 'Neden?'], [['1', 'Üç ürün seçin, kendiniz deneyin', 'Kullanmadığınız ürünü inandırıcı anlatamazsınız'], ['2', 'Her ürün için iki kısa video çekin', 'Aynı ürünü farklı açıdan görmek karar verdirir'], ['3', 'Gelen soruları not edin, cevapları paylaşın', 'Bir kişinin sorusu çoğu kişinin sorusudur'], ['4', 'En çok sorulan ürüne ağırlık verin', 'Talebi tahmin etmek yerine görürsünüz']])}
<h2>Kime satacaksınız?</h2>
<p>İlk müşterileriniz sizi zaten tanıyanlardır. Tanımadığınız kişilere toplu mesaj atmayın; hem rahatsız eder hem hesabınızın kısıtlanmasına yol açar. Bunun yerine hikâyelerinizde soru kutusu açın, cilt tipini soranlara tek tek yazın.</p>
<h2>Çalışma düzeni</h2>
{ul('Mesajlara cevap vereceğiniz saatleri belirleyip profilinize yazın.', 'Siparişleri gün içinde biriktirmeden panele girin, paket daha erken çıkar.', 'Her müşteriye takip bağlantısını gönderin. “Kargom nerede?” mesajlarının çoğu böyle biter.', 'Gelir ve giderinizi ilk günden bir tabloya yazın.')}
<h2>“Evden iş” ilanlarında tuzaklar</h2>
<p>Evden kazanç vaat eden her ilan dürüst değildir. Şunları görürseniz uzak durun:</p>
{ul('Ürün satmadan, yalnız kişi getirerek kazanç vaat edilmesi', 'Belirli bir gelirin garanti edilmesi', 'Başvuru ya da “dosya masrafı” adı altında geri alınamayan ücret istenmesi', 'Firmanın unvanının, adresinin ve telefonunun yazmaması', 'Banka şifresi, kart bilgisi ya da gelen onay kodunun istenmesi')}
<p>Elyapa’nın {K('iletisim', 'unvanı, adresi ve telefonu')} sitede yazar, {K('bayilik-kosullari', 'koşulları')} başvurmadan önce okuyabilirsiniz.</p>''',
['rehber/instagramda-kozmetik-satisi', 'rehber/mesajdan-siparise', 'rehber/bayilik-kazanc-hesabi'])

sayfa('rehber/influencer-satis-ortakligi', 'Satış', 'Influencer satış ortaklığı ile bayilik arasındaki fark', 'Influencer Satış Ortaklığı mı, Bayilik mi? | Elyapa',
'Komisyonlu bağlantı paylaşmak, sabit ücretli iş birliği ve bayilik: üç gelir modelinin farkı, artıları ve eksileri.',
'Satış ortaklığında bağlantı paylaşır, satış olursa komisyon alırsınız. Bayilikte ise müşteri sizindir: siparişi ve ödemeyi siz alırsınız, firma ürünü gönderir. Bayilikte iş biraz artar, müşteriyle ilişki sizde kalır.',
f'''<h2>Üç model</h2>
{tablo(['', 'Sabit ücretli iş birliği', 'Satış ortaklığı', 'Bayilik'], [['Ne zaman kazanırsınız?', 'Paylaşım yapınca', 'Bağlantıdan satış olunca', 'Kendi satışınızda'], ['Ödemeyi kim alır?', 'Marka size öder', 'Firma alır, komisyon öder', 'Siz alırsınız'], ['Müşteri bilgisi', 'Sizde olmaz', 'Sizde olmaz', 'Sizde olur'], ['Müşteri soruları', 'Markaya gider', 'Firmaya gider', 'Size gelir'], ['Kaç takipçi gerekir?', 'Marka belirler', 'Program belirler', 'Güvenen küçük bir kitle yeter']])}
<h2>Küçük hesaplar için neden bayilik?</h2>
<p>Markalar sabit ücretli iş birliğinde çoğunlukla erişime bakar. Oysa birkaç bin takipçisi olan, sorulara tek tek cevap veren bir hesap, büyük bir hesaptan daha yakın ilişki kurabilir. Bayilikte paylaşım başına değil, satış başına kazandığınız için takipçi sayısından çok bu güven önemlidir.</p>
<h2>Hangisi size uygun?</h2>
{ul('Mesajlarla uğraşmak istemiyorsanız <b>satış ortaklığı</b>.', 'Çekim yapıp işi bitirmek istiyorsanız <b>sabit ücretli iş birliği</b>.', 'Kendi müşteri çevrenizi kurmak istiyorsanız <b>bayilik</b>.')}
<p>Bunlar birbirini engellemez. Aynı hesapla hem bir markayla iş birliği yapabilir hem bayilik yürütebilirsiniz. Yalnız her birinde paylaşımın reklam olduğunu belirtmeniz gerekir.</p>
<h2>Anlaşmadan önce sorun</h2>
{ol('Kazanç hangi tutar üzerinden hesaplanıyor: satış fiyatı mı, vergisiz tutar mı?', 'İade olursa kazanç ne oluyor?', 'Ödeme ne zaman, nasıl yapılıyor?', 'Videonuzu firma reklamda kullanabilir mi? Ne kadar süreyle?', 'Rakip ürün paylaşmanız yasaklanıyor mu?')}
<p>Elyapa’da kazanç, satış fiyatının {YD}’idir ve sipariş vermeden önce ekranda yazar.</p>''',
['kore-kozmetik-bayilik', 'rehber/reklam-kurallari', 'rehber/influencer-vergi'])

sayfa('rehber/instagramda-kozmetik-satisi', 'Satış', 'Instagram’da kozmetik nasıl satılır?', 'Instagram’da Kozmetik Satışı: Profil, Reels, Hikâye | Elyapa',
'Instagram’da kozmetik satmak için profil düzeni, Reels fikirleri, hikâye akışı ve öne çıkanlar. Küçük hesaplar için uygulanabilir öneriler.',
'Instagram’da satış çoğunlukla üç adımda olur: Reels tanıtır, profil güven verir, hikâye sipariş aldırır. Üçünden biri eksikse izlenme satışa dönmez.',
f'''<h2>Profil: ilk beş saniye</h2>
{ul('Ad alanına ne sattığınızı yazın: “Ayşe | Kore cilt bakımı” gibi. Bu alan aramada da çıkar.', 'Biyografide üç şey olsun: ne anlattığınız, nasıl sipariş verildiği, cevap saatleriniz.', 'Öne çıkanlarda “Sipariş”, “Kargo”, “Yorumlar” ve “Sorular” başlıklarını açın.')}
<h2>Reels için altı fikir</h2>
{ol('<b>Doku yakın çekim:</b> Serumu elinizin üzerine damlatın, emilişini gösterin.', '<b>Sabah sırası:</b> Kullandığınız ürünleri sırayla, konuşmadan gösterin.', '<b>Kime uygun, kime değil:</b> “Yağlı ciltsen bunu değil, şunu seç.” Dürüstlük güven kazandırır.', '<b>Paket açılışı:</b> Kutudan çıkanı kesintisiz çekin.', '<b>Yanlış bilinenler:</b> “Güneş kremi yalnız yazın sürülmez.”', '<b>Bir ay sonra:</b> Bitmek üzere olan şişeyi gösterip ne düşündüğünüzü söyleyin.')}
<h2>Hikâyede sipariş akışı</h2>
<p>Aynı gün içinde dört kare yeter: önce bir soru (“Cildiniz kışın kuruyor mu?”), sonra ürünü kullanırken kısa bir video, ardından fiyat ve kargo bilgisi, en sonda “Sipariş için SERUM yaz” gibi tek kelimelik bir çağrı. Kelimeyle yazan kişiye hemen adres formunuzu gönderirsiniz.</p>
<h2>Işık ve çekim</h2>
{ul('Pencereye yüzünüzü dönün, ışığı arkanıza almayın.', 'Ön kamerayı silin. Bulanık görüntünün en yaygın nedeni kirli lenstir.', 'Cilt ürününde filtre kullanmayın. Kullanırsanız bunu yazmanız gerekir.')}
<h2>Ne sıklıkta?</h2>
<p>Her gün paylaşıp iki haftada bırakmaktansa, haftada üç Reels ve çoğu gün birkaç hikâyeyi aylarca sürdürmek daha iyi sonuç verir. Hangi videonun sipariş getirdiğini not alın; izlenmesi düşük bir video daha çok satmış olabilir.</p>
<p>Paylaşımlarınıza #reklam ya da #işbirliği ibaresini eklemeyi unutmayın. Nereye yazılacağını {L('rehber/reklam-kurallari', 'reklam kuralları sayfasında')} anlattık.</p>''',
['rehber/tiktokta-kozmetik-satisi', 'rehber/mesajdan-siparise', 'rehber/reklam-kurallari'])

sayfa('rehber/tiktokta-kozmetik-satisi', 'Satış', 'TikTok’ta Kore kozmetiği nasıl tanıtılır?', 'TikTok’ta Kore Kozmetiği Tanıtımı ve Satışı | Elyapa',
'TikTok’ta cilt bakımı videosu çekenler için giriş cümleleri, video planları ve izleyiciyi siparişe yönlendirme yolları.',
'TikTok’ta videonuzu sizi takip etmeyenler de görür. Bu yüzden ilk iki saniyede neyi gösterdiğinizi söylemeniz, videonun sonunda da sizi nereden bulacaklarını belirtmeniz gerekir.',
f'''<h2>İlk iki saniye</h2>
<p>Selam vererek başlamayın. Ürünün en ilginç anıyla ya da izleyicinin derdiyle başlayın:</p>
{ul('“Bu kremin dokusuna bakın.”', '“Makyajım neden topaklanıyor diyorsanız sıranız yanlış olabilir.”', '“Bir aydır her akşam bunu kullanıyorum, dürüstçe anlatacağım.”', '“Kore’de bunu yağdan önce mi sonra mı sürüyorlar?”')}
<h2>Üç hazır plan</h2>
{tablo(['Süre', 'Plan', 'Son cümle'], [['15 saniye', 'Doku, sürme, cilt üzerindeki görüntü', '“Adını yorumlara yazdım.”'], ['30 saniye', 'Dert, ürün, nasıl kullanılır, kime uygun değil', '“Sorunu yorumlara yaz.”'], ['60 saniye', 'Akşam bakımının tamamı, her ürün için bir cümle', '“Tam liste profilimde.”']])}
<h2>Yorumları videoya çevirin</h2>
<p>TikTok’ta bir yoruma videoyla cevap verebilirsiniz. “Hassas cilt kullanır mı?” sorusuna çekilen 20 saniyelik bir cevap hem soran kişiyi memnun eder hem aynı soruyu taşıyan başkalarına ulaşır.</p>
<h2>Sipariş nereden gelsin?</h2>
<p>TikTok’ta tanımadığınız kişiyle mesajlaşmak sınırlı olabilir. Profilinize Instagram hesabınızı ya da iş için ayırdığınız WhatsApp numarasını ekleyin. Ev adresinizi ve özel numaranızı yazmayın.</p>
<h2>Yapmayın</h2>
{ul('“Lekeyi üç günde siler” gibi kesin sonuç sözü vermeyin. Kozmetik ürün tedavi etmez.', 'Başkasının videosunu ya da öncesi-sonrası fotoğrafını izinsiz kullanmayın.', 'Sahte öncesi-sonrası yapmayın. Işık değişikliği bile izleyiciyi yanıltır.', 'Popüler bir şarkıyı ticari videoda kullanmadan önce ticari kullanıma açık olup olmadığına bakın.')}''',
['rehber/instagramda-kozmetik-satisi', 'rehber/yapay-zeka-ile-icerik', 'rehber/reklam-kurallari'])

sayfa('rehber/mesajdan-siparise', 'Satış', 'Gelen mesajı siparişe çevirmek', 'WhatsApp ve DM’den Kozmetik Siparişi Almak: Hazır Mesajlar | Elyapa',
'Instagram mesajı ve WhatsApp’tan sipariş alırken kullanabileceğiniz hazır mesajlar, adres formu ve ödeme güvenliği önerileri.',
'Satışların çoğu, soruya geç ya da eksik cevap verildiği için kaçar. Fiyatı, kargoyu ve sipariş yolunu tek mesajda verirseniz müşteri yeniden sormak zorunda kalmaz.',
f'''<h2>“Fiyat ne kadar?” sorusuna</h2>
<blockquote>Merhaba Elif Hanım, ürün 1.150 ₺. Orijinal ve kapalı kutu, kargoyla adresinize gelir. Cildiniz kuru mu, yağlı mı? Size uygun olup olmadığını söyleyeyim.</blockquote>
<p>Fiyatı saklayıp “DM’den bilgi” yazmayın. Cevap beklemekten vazgeçen çok olur, fiyatı görmek güven verir.</p>
<h2>Adres formu</h2>
<p>Kopyalayıp bir nota kaydedin:</p>
<blockquote>Siparişiniz için şunları yazar mısınız?<br>1. Ad soyad<br>2. Telefon<br>3. İl ve ilçe<br>4. Mahalle, sokak, bina ve daire no<br>Bilgilerinizi yalnız teslimat için kargoya hazırlayan firmayla paylaşacağım.</blockquote>
<p>Son cümle önemlidir: müşterinizin bilgisini bizimle paylaştığınızı ona söylemeniz gerekir.</p>
<h2>Siparişten önce söyleyin</h2>
{ul('Toplam tutar ve varsa kargo ücreti', 'Tahmini teslim süresi', 'Mührü açılmış kozmetik ürünün iade alınamadığı', 'Kapalı üründe 14 gün iade hakkı olduğu')}
<h2>Sonrasında</h2>
{tablo(['Ne zaman?', 'Mesaj'], [['Kargoya verilince', '“Paketiniz yola çıktı, takip bağlantınız burada.”'], ['Teslim edilince', '“Elinize ulaştı mı? Kutusunda bir sorun var mı?”'], ['İki hafta sonra', '“Nasıl gidiyor, aklınıza takılan bir şey oldu mu?”']])}
<h2>Ödeme güvenliği</h2>
{ul('Dekont görüntüsüne güvenmeyin, parayı banka uygulamanızda görün.', 'Müşteriden kart numarası, güvenlik kodu ya da telefonuna gelen şifreyi istemeyin.', 'Yanlışlıkla fazla gönderdiğini söyleyip iade isteyenlere dikkat edin. Parayı yalnız geldiği hesaba geri gönderin.')}''',
['rehber/kargo-ve-iade', 'rehber/evden-kozmetik-satisi', 'rehber/instagramda-kozmetik-satisi'])

sayfa('rehber/yapay-zeka-ile-icerik', 'Yapay zekâ', 'Kozmetik satışında yapay zekâdan nasıl yararlanılır?', 'Kozmetik Satışında Yapay Zekâ: İçerik ve Altyapı | Elyapa',
'Yapay zekâ ile video fikri, senaryo, açıklama ve müşteri cevabı hazırlamak. Hazır istek örnekleri ve etiketleme kuralları.',
'Yapay zekâ size fikir, taslak ve düzen kazandırır; ürünü denemenin ve güven vermenin yerini tutmaz. En iyi sonuç, taslağı ona yazdırıp son hâlini kendi ağzınızla söylediğinizde çıkar.',
f'''<h2>İşe yaradığı yerler</h2>
{tablo(['İş', 'Yapay zekâ', 'Siz'], [['Video fikri', 'On fikir çıkarır', 'Size uyan ikisini seçersiniz'], ['Senaryo', 'Taslağı yazar', 'Kendi sözlerinize çevirirsiniz'], ['Açıklama metni', 'Kısa ve uzun hâlini yazar', 'Ürün bilgisini kutudan kontrol edersiniz'], ['Müşteri cevabı', 'Kibar bir taslak hazırlar', 'Kişiye göre düzeltirsiniz'], ['İçerik takvimi', 'Aylık plan çıkarır', 'Gerçekçi olana indirirsiniz']])}
<h2>Kopyalayabileceğiniz istekler</h2>
<blockquote>Kore cilt bakımı satan küçük bir Instagram hesabım var. Takipçilerim 20-35 yaş kadınlar. Nemlendirici krem için 20 saniyelik 5 Reels fikri yaz. Her birinin ilk cümlesini de ver. Tedavi iddiası kullanma.</blockquote>
<blockquote>Aşağıdaki açıklamayı daha samimi ve kısa yaz. Abartılı söz, “mucize” ve kesin sonuç vaadi kullanma. Sonuna #işbirliği ekle: [metniniz]</blockquote>
<blockquote>Müşterim kargosunun geciktiğini yazdı, biraz kızgın. Özür dileyen ama bahane üretmeyen üç cümlelik bir cevap yaz.</blockquote>
<h2>Dikkat edilecekler</h2>
{ul('<b>Ürün bilgisini ona sormayın.</b> İçerik oranı, kullanım şekli gibi bilgileri uydurabilir. Kutuya ve ürün sayfasına bakın.', '<b>Yapay zekâyla üretilmiş yüzü gerçek müşteri gibi göstermeyin.</b> Uydurma yorum ve sahte öncesi-sonrası yanıltıcı reklamdır.', '<b>Etiketleyin.</b> Instagram ve TikTok’ta gerçekçi yapay zekâ görüntüsü ve sesi için etiket seçeneği vardır.', '<b>Müşteri bilgisi yapıştırmayın.</b> Ad, telefon ve adresi sohbet uygulamalarına yazmayın.')}
<h2>Elyapa altyapısında yapay zekânın yeri</h2>
<p>Bayi panelimizi ve bu rehberi yapay zekâ desteğiyle geliştirdik. Panelin günlük işleyişi ise açık kurallara dayanır: stok, bakiye, kazanç ve kargo takibi yapay zekânın tahminiyle değil, kayıtlı verilerle hesaplanır. Bayilik başvurularını ve iade taleplerini insanlar değerlendirir.</p>''',
['rehber/instagramda-kozmetik-satisi', 'rehber/tiktokta-kozmetik-satisi', 'rehber/reklam-kurallari'])

sayfa('rehber/reklam-kurallari', 'Kurallar', 'Kozmetik paylaşımında reklam kuralları', 'Influencer Reklam Kuralları: #reklam ve Kozmetik İddiaları | Elyapa',
'Kozmetik tanıtan influencerlar için reklam etiketi nereye yazılır, hangi iddialar yasaktır? Resmî kılavuza göre özet.',
'Bir ürünü satmak ya da karşılığında kazanç sağlamak için paylaşıyorsanız bu bir reklamdır ve ilk bakışta anlaşılacak biçimde belirtilmelidir. Kozmetikte ayrıca tedavi iddiası kullanılamaz.',
f'''<p class="kucuk">Bu sayfa, Ticaret Bakanlığı’nın 2021’de yayımladığı sosyal medya etkileyicileri kılavuzunun özetidir, hukuki görüş değildir. Kural değişebilir; <a href="https://ticaret.gov.tr/haberler/ticaret-bakanligi-sosyal-medya-etkileyicileri-icin-kilavuz-yayimladi" target="_blank" rel="noopener">Bakanlığın duyurusuna</a> bakın.</p>
<h2>Hangi ibareler kullanılır?</h2>
<p>#Reklam, #Reklam/Tanıtım, #Sponsor, #İşbirliği, #Ortaklık ya da “@firma ile işbirliği” gibi bir ifade. Yanında reklam verenin adı da yer almalıdır.</p>
<h2>Nereye yazılır?</h2>
{tablo(['Paylaşım', 'Yeri'], [['Gönderi ve fotoğraf', 'Görselin üzerinde ya da açıklamada, “devamını gör”e basmadan görünecek yerde'], ['Hikâye', 'Hikâye ekranda kaldığı sürece görünür biçimde'], ['Video', 'Yazılı ve sözlü olarak; video boyunca, başlıkta ya da açıklamada veya reklam bölümünün başında'], ['Podcast', 'Başta, ortada ve sonda']])}
<p>Etiketi onlarca etiketin arasına saklamak ya da arka planla aynı renkte yazmak, belirtmemekle aynı sonucu doğurur.</p>
<h2>Yapılmaması gerekenler</h2>
{ul('Denemediğiniz ürünü denemiş gibi anlatmak', 'Hediye gelen ürünü kendiniz almış gibi göstermek', 'Kazanç sağladığınız hâlde sıradan bir müşteri gibi konuşmak', 'Filtre kullanıp bunu yazmamak', 'Kanıtı olmayan bilimsel iddia ve test sonucu kullanmak', 'Sahte hesaplardan yorum yazdırmak')}
<h2>Kozmetikte hangi sözler sorunlu?</h2>
{tablo(['Kullanmayın', 'Bunun yerine'], [['“Akneyi tedavi eder”', '“Yağlı ciltler için hafif bir nemlendirici”'], ['“Lekeyi yok eder”', '“Cilt tonunun daha eşit görünmesine yardımcı olur” (ürünün kendi etiketinde yazıyorsa)'], ['“Botoks etkisi”', '“Cilde dolgun bir görünüm verir” (ürünün kendi etiketinde yazıyorsa)'], ['“Sağlık Bakanlığı onaylı”', 'Hiç kullanmayın; bildirim, onay demek değildir'], ['“Hiç yan etkisi yok”', '“Önce küçük bir bölgede deneyin”']])}
<p>Kural basittir: kozmetik ürün temizler, nemlendirir, korur ve görünümü güzelleştirir. Hastalık iyileştirdiğini söylemek onu ilaç gibi tanıtmaktır.</p>
<h2>Sorumluluk kimde?</h2>
<p>Hem paylaşımı yapanda hem reklam verende. Bu nedenle {K('bayilik-kosullari', 'bayilik koşullarımızda')} bayilerimizden bu kurallara uymalarını istiyoruz.</p>''',
['rehber/influencer-vergi', 'rehber/instagramda-kozmetik-satisi', 'rehber/yapay-zeka-ile-icerik'])

sayfa('rehber/influencer-vergi', 'Kurallar', 'Influencer satışında fatura ve vergi', 'Influencer Satışında Fatura ve Vergi: Kim, Ne Yapar? | Elyapa',
'Elyapa bayisinde müşterinin faturasını kim keser, KDV’yi kim öder, influencerın komisyon geliri nasıl vergilenir? 20/B istisnası ve sık sorulanlar.',
'Müşterinin faturasını Elyapa keser, ürün satışının KDV’sini Elyapa beyan eder. Siz fatura, stok kaydı ve iade belgesiyle uğraşmazsınız. Size kalan komisyon ise kendi gelirinizdir ve ayrı değerlendirilir.',
f'''<p class="kucuk">Bu sayfa genel bilgi verir, vergi danışmanlığı değildir. Durumunuzu bir mali müşavire ya da vergi dairenize sorun. Son kontrol: Aralık 2026.</p>
<h2>Kim, ne yapar?</h2>
{tablo(['İşlem', 'Elyapa', 'Bayi'], [['Müşteriye satış faturası', 'Keser', ''], ['Satışın KDV’si', 'Beyan eder, öder', ''], ['Ürün alış ve stok kayıtları', 'Tutar', ''], ['İade ve iptal belgesi', 'Düzenler', ''], ['Komisyonun belgesi', 'Kayda alır, gereken kesintiyi yapar', 'Vergi kaydı varsa fatura düzenler'], ['Kendi gelirinin takibi', '', 'Yapar']])}
<p>Satıcı, {UNVAN_KISA}’dir. Resmî metin {K('fatura-vergi', 'Fatura ve vergi')} sayfasındadır.</p>
<h2>1.000 ₺’lik satışta</h2>
<p>Müşteriniz 1.000 ₺ öder, faturası Elyapa’dan 1.000 ₺ üzerinden gelir. Size kalan <span data-hesap="1000">250 ₺</span> satış komisyonunuzdur. Satışın KDV’si bu komisyondan ayrıca istenmez.</p>
<h2>Komisyon gelirinin vergisi</h2>
{tablo(['Durumunuz', 'Genel çerçeve'], [['Arada bir satış yapıyorsunuz', 'Süreklilik yoksa gelir arızi kazanç sayılabilir'], ['Düzenli satış yapıyorsunuz', 'Ticari faaliyet sayılabilir, vergi kaydı gerekebilir'], ['Şahıs şirketiniz var', 'Komisyonunuz için Elyapa’ya fatura kesersiniz'], ['20/B istisna belgeniz var', 'Tanıtım karşılığı komisyon istisnaya girebilir, şartlarına bakılır']])}
<p>Düzenli kazanç için “hiçbir vergi yükümlülüğünüz olmaz” diyen teklifler doğru bilgi vermez. Vergi dairesi, işin adına değil nasıl yapıldığına bakar.</p>
<h2>20/B istisnası kısaca</h2>
<p>Gelir Vergisi Kanunu’nun mükerrer 20/B maddesi, sosyal içerik üreticilerinin içerik ve tanıtım gelirleri için bir istisna tanır.</p>
{ol('Vergi dairesinden istisna belgesi alınır.', 'Türkiye’deki bir bankada bu işe özel hesap açılır. Kapsamdaki gelirin tamamı bu hesaba gelmelidir.', 'Banka, gelen tutardan %15 gelir vergisi keser.', 'Kazanç yıllık sınırı aşarsa beyanname verilir. Sınır her yıl değişir; 2026 için 5.300.000 ₺’dir.')}
<p>Ürün alıp satmak bu istisnaya girmez. İçerik üretmeden yalnız aracılık yapmak da kapsam dışında kalabilir.</p>
<h2>Mali müşavirinize sorun</h2>
{ul('Komisyonum arızi kazanç mı, ticari kazanç mı sayılır?', 'Şahıs şirketi kurmam gerekir mi, genç girişimci desteğinden yararlanabilir miyim?', '20/B belgem varsa komisyonu hangi hesaba almalıyım?', 'Hangi giderleri düşebilirim?', 'Hediye gelen ürünler gelir sayılır mı?')}
<h2>Şimdiden yapabilecekleriniz</h2>
<p>Bayilik için ayrı bir banka hesabı kullanın. Elyapa panelinde siparişleriniz, komisyonunuz ve bakiye hareketleriniz kayıtlı durur; müşaviriniz istediğinde buradan gösterirsiniz. Resmî bilgi için <a href="https://www.gib.gov.tr" target="_blank" rel="noopener">Gelir İdaresi Başkanlığı</a>’nın sitesine bakın.</p>''',
['rehber/bayilik-kazanc-hesabi', 'rehber/reklam-kurallari', 'rehber/influencer-satis-ortakligi'])

sayfa('rehber/kargo-ve-iade', 'Bayilik', 'Stoksuz satışta kargo ve iade nasıl yürür?', 'Stoksuz Satışta Kargo ve İade: Kim, Ne Yapar? | Elyapa',
'Bayi satışında kargoyu kim gönderir, takip nasıl yapılır, iade kargosunu kim öder, açılmış kozmetik iade edilir mi?',
'Paketi Elyapa hazırlar ve müşterinizin adresine gönderir. Takip bağlantısı panelinize gelir. Kapalı ürünlerde 14 gün iade hakkı vardır; mührü açılmış kozmetik geri alınamaz.',
f'''<h2>Siparişten teslimata</h2>
{ol('Siparişi panele girersiniz, tutar bakiyenizden düşer.', 'Depomuz paketi hazırlar. Kargo oluşturulana kadar siparişi panelden iptal edebilirsiniz, tutar bakiyenize döner.', 'Kargo oluşturulunca takip bağlantısı siparişin sayfasında görünür.', 'Bağlantıyı WhatsApp’tan müşterinize gönderirsiniz.', 'Teslim edildiğinde siparişin durumu değişir.')}
<h2>Pakette fiyat yazar mı?</h2>
<p>Hayır. Pakete konan fişte yalnız ürün ve teslimat bilgisi bulunur, bayi tutarınız yer almaz.</p>
<h2>İade kuralları</h2>
{tablo(['Durum', 'İade olur mu?', 'Kargoyu kim öder?'], [['Kapalı ürün, 14 gün içinde', 'Evet, gerekçe gerekmez', 'Elyapa'], ['Mührü açılmış ürün', 'Hayır, hijyen nedeniyle', ''], ['Hasarlı, eksik ya da yanlış ürün', 'Evet, açılmış olsa da', 'Elyapa']])}
<p>İade edilen siparişte bakiyenizden düşen tutar bakiyenize döner. Müşterinizden aldığınız bedeli siz geri ödersiniz. Tam metin {K('iptal-iade', 'İptal ve iade')} sayfasındadır.</p>
<h2>Sorun çıkmasını önleyen küçük şeyler</h2>
{ul('Adreste bina ve daire numarasını mutlaka isteyin.', 'Telefonu bir kez daha okuyup kontrol edin; kurye bu numarayı arar.', 'Müşterinize paketi teslim alırken dışına bakmasını söyleyin. Ezik ya da açıksa kuryeye tutanak tutturmalı.', 'Hasar varsa ürünün ve kutunun fotoğrafını hemen isteyin.')}
<h2>Paket geri dönerse</h2>
<p>Alıcı adreste bulunamazsa paket şubede bekler, alınmazsa bize döner. Bu durumda sizinle iletişime geçer, yeniden gönderir ya da siparişi iptal ederiz.</p>''',
['rehber/mesajdan-siparise', 'rehber/kozmetik-dropshipping', 'rehber/bayilik-sorulari'])

sayfa('rehber/kore-cilt-bakimi-sirasi', 'Ürün bilgisi', 'Kore cilt bakımı sırası: hangi ürün ne zaman?', 'Kore Cilt Bakımı Sırası: Sabah ve Akşam Adımları | Elyapa',
'Kore cilt bakımında ürünler hangi sırayla kullanılır? Sabah ve akşam adımları, cilt tipine göre sade öneriler ve dikkat edilecekler.',
'Genel kural incedan kalına doğru gitmektir: temizleyici, tonik ya da esans, serum, nemlendirici. Sabah en son güneş kremi sürülür. On adım şart değildir, çoğu kişiye üç dört ürün yeter.',
f'''<h2>Sabah ve akşam</h2>
{tablo(['Sıra', 'Sabah', 'Akşam'], [['1', 'Nazik temizleme ya da su', 'Yağ bazlı temizleyici (makyaj ve güneş kremi için)'], ['2', 'Tonik ya da esans', 'Su bazlı temizleyici'], ['3', 'Serum', 'Tonik ya da esans'], ['4', 'Nemlendirici', 'Serum ve göz kremi'], ['5', 'Güneş kremi', 'Nemlendirici']])}
<h2>Sade başlamak isteyenlere</h2>
<p>Temizleyici, nemlendirici ve gündüz güneş kremi. Bu üçü oturduktan sonra tek bir serum ekleyin. Hepsine birden başlarsanız cildiniz tepki verdiğinde hangisinden olduğunu anlayamazsınız.</p>
<h2>Müşteriniz sorarsa</h2>
{tablo(['Cilt', 'Genelde rahat eden doku', 'Not'], [['Kuru', 'Krem, yağlı serum', 'Sıcak suyla yıkamaktan kaçınmalı'], ['Yağlı', 'Jel, su bazlı krem', 'Nemlendiriciyi atlamamalı'], ['Karma', 'Hafif krem, bölgeye göre ayrı ürün', 'Yanaklara daha yoğun ürün sürebilir'], ['Hassas', 'Kısa içerikli, parfümsüz ürün', 'Önce kolun iç yüzünde denemeli']])}
<h2>Sık geçen içerikler</h2>
{ul('<b>Centella:</b> Kore ürünlerinde yatıştırıcı bakım için sık kullanılan bir bitki özü.', '<b>Niacinamide:</b> Cilt tonunun daha eşit görünmesi için kullanılan bir B3 vitamini türü.', '<b>Salyangoz özü:</b> Nem veren, kayganca bir içerik. Vegan değildir.', '<b>Retinol ve retinal:</b> A vitamini türevleri. Akşam kullanılır, haftada bir iki kezle başlanır, gündüz güneş kremi gerekir.', '<b>PDRN:</b> Son dönemde Kore serumlarında sık görülen, çoğunlukla somon kaynaklı bir içerik. Balık alerjisi olan önce doktoruna sormalı.')}
<h2>Doktora yönlendirin</h2>
<p>Hamilelik ve emzirme döneminde retinol içeren ürünler için önce doktora danışılmalıdır. Yara, yaygın sivilce, geçmeyen kızarıklık ya da kaşıntı varsa ürün önermeyin, cilt doktoruna yönlendirin. Bu sayfa genel bilgidir, tıbbi öneri değildir. Kullanım için her zaman ürünün kendi etiketine bakılır.</p>''',
['rehber/kore-kozmetik-markalari', 'rehber/reklam-kurallari', 'kore-kozmetik-bayilik'])

sayfa('rehber/bayilik-sorulari', 'Bayilik', 'Kozmetik bayiliği hakkında sık sorulanlar', 'Kozmetik Bayilik: Sık Sorulan Sorular | Elyapa',
'Bayilik ücreti var mı, kaç takipçi gerekir, stok tutulur mu, para ne zaman kazanılır, fiyatı kim belirler? Kısa cevaplar.',
'Başvurmadan önce en çok sorulan soruları tek sayfada topladık. Burada bulamadığınızı bize telefonla ya da WhatsApp’tan sorabilirsiniz.',
f'''<h2>Başvuru</h2>
{sss(('Bayilik ücretli mi?', 'Hayır, başvuru ücretsizdir. Sipariş verebilmek için hesabınıza bakiye yüklersiniz; bu bir ücret değil, kendi alışverişinizde kullandığınız paradır.'), ('Kaç takipçim olmalı?', 'İlan ettiğimiz bir alt sınır yok. Hesabınızın gerçek olması ve takipçinizle ilginizin sürmesi daha önemlidir.'), ('Hesabım gizli, başvurabilir miyim?', 'Başvurabilirsiniz, ama profilinizi görebilmemiz değerlendirmeyi kolaylaştırır. İnceleme sürerken herkese açık yapmanızı öneririz.'), ('Şirketim olması gerekir mi?', f'Başvuru için gerekmez. Müşterinin faturasını Elyapa keser. Düzenli komisyon kazancınız varsa vergi kaydı gerekebilir; {L("rehber/influencer-vergi", "vergi sayfamıza")} bakıp bir mali müşavire danışın.'), ('Yurt dışından başvurabilir miyim?', 'Gönderimler Türkiye içine yapılır. Yurt dışında yaşıyor ama Türkiye’deki takipçinize satacaksanız önce bize yazın.'))}
<h2>Satış</h2>
{sss(('Fiyatı kendim belirleyebilir miyim?', 'Ürünler elyapa.com’da ilan edilen satış fiyatından satılır. Böylece bayiler birbirinin fiyatını kırmaz.'), ('Müşteri bana nasıl öder?', 'Aranızda anlaştığınız yolla, örneğin havale ile. Ödemenin hesabınıza geçtiğini gördükten sonra siparişi girin.'), ('Bakiyem bittiğinde ne olur?', 'Sipariş veremezsiniz. Panelden ödeme bildirimi gönderirsiniz, onaylanınca bakiyeniz yüklenir.'), ('Aynı ürünü başka bayi de satabilir mi?', 'Evet, ürün ya da bölge ayrıcalığı yoktur. Farkı, takipçinizle kurduğunuz ilişki yaratır.'), ('Kaç ürün var?', f'Güncel sayı ana sayfada yazar. Markaları {L("rehber/kore-kozmetik-markalari", "markalar sayfasında")} listeledik.'))}
<h2>Kazanç</h2>
{sss(('Kazancımı ne zaman alırım?', 'Müşteri parayı size ödediği için kâr zaten sizde kalır. Bakiyenizden yalnız ürünün bayi tutarı düşer.'), ('Ne kadar kazanırım?', f'Satış fiyatının {YD}’ini. Örnekler ve hesaplayıcı {L("rehber/bayilik-kazanc-hesabi", "kazanç sayfasında")}.'), ('Bu bir saadet zinciri mi?', f'Hayır. Kazanç ürün satışından doğar. Arkadaş davetinde yalnız doğrudan davet ettiğiniz kişinin satışından {DD} ekstra kazanç vardır, alt alta uzayan bir yapı yoktur. Üye getirmek tek başına para kazandırmaz.'), ('Gelir garantisi var mı?', 'Yok. Size gelir garantisi veren bir bayilik teklifine de temkinli yaklaşın.'))}
<h2>Kargo ve iade</h2>
{sss(('Siparişi kim gönderir?', 'Elyapa. Ürünler depomuzdan müşterinizin adresine gider.'), ('Pakette fiyat yazar mı?', 'Hayır.'), ('Açılmış ürün iade edilir mi?', f'Mührü açılmış kozmetik hijyen nedeniyle geri alınamaz. Hasarlı ya da yanlış ürün bunun dışındadır. Ayrıntı {L("rehber/kargo-ve-iade", "kargo ve iade sayfasında")}.'))}''',
['kore-kozmetik-bayilik', 'rehber/bayilik-kazanc-hesabi', 'rehber/kargo-ve-iade'])

MARKALAR = {
 'Medicube': ['Collagen Jelly Cream', 'PDRN Pink Peptide Serum', 'PDRN Pink Collagen Gel Mask', 'AGE-R Glutathione Glow Capsule yüz kremi', 'AGE-R Booster Pro Black cihaz'],
 'Celimax': ['Noni II Ampoule', 'Dual Barrier Boosting Serum', 'Retinol Shot Tightening Serum', 'Retinal Shot Tightening Booster', 'Pore + Dark Spot Brightening Cream'],
 'Dr. Althea': ['345 Relief Cream', 'Aqua Marine Watery Cream'], 'Numbuzin': ['No.5 Vitamin Concentrated Serum', 'No.9 NAD+ Retinol Volumetox Eye Cream'],
 'Beauty of Joseon': ['Matte Sun Stick SPF 50', 'Revive Eye Serum Ginseng + Retinal'], 'SKIN1004': ['Hyalu-Cica Water-Fit Sun Serum', 'Probio-Cica Bakuchiol Eye Cream'],
 'AXIS-Y': ['Dark Spot Correcting Glow Serum', 'Vegan Collagen Eye Serum'], 'K-SECRET': ['Seoul 1988 Essence (salyangoz özü ve pirinç)', 'Seoul 1988 Eye Cream'],
 'Arencia': ['Retinal Booster Shot', 'Vitamin C Booster Shot'], 'EQQUALBERRY': ['Bakuchiol Plumping Serum', 'NAD+ Peptide Boosting Serum'],
 'Anua': ['Rice Enzyme Brightening Cleansing Powder'], 'Round Lab': ['Birch Juice Moisturizing Tone Up Sunscreen'], 'TOCOBO': ['Cotton Soft Sun Stick SPF50+'],
 'Some By Mi': ['Retinol Intense Reactivating Serum'], 'VT Cosmetics': ['Collagen Reedle Shot 300'],
}
sayfa('rehber/kore-kozmetik-markalari', 'Ürün bilgisi', 'Elyapa’da satılan Kore kozmetik markaları', 'Kore Kozmetik Markaları: Medicube, Celimax, Anua… | Elyapa',
'Elyapa bayilerinin satabildiği Kore kozmetik markaları ve ürün örnekleri. Hangi ürün hangi ihtiyaç için sorulur?',
'Bayilerimiz elyapa.com’daki ürünleri satar. Aşağıda markaları ve örnek ürünleri bulursunuz. Stok ve ürün listesi değişir; güncel hâli bayi panelinde ve elyapa.com’dadır.',
'<h2>Markalar ve örnek ürünler</h2>' + tablo(['Marka', 'Örnek ürünler'], [[m, ', '.join(u)] for m, u in MARKALAR.items()]) + f'''
<p>Seçkide bunların yanında Fino saç bakımı, P.H.C. tırnak bakım yağı ve Sheglam makyaj ürünü de yer alıyor.</p>
<h2>Müşteri ne arıyor, neyi göstermeli?</h2>
{tablo(['Müşterinin sözü', 'Bakılacak ürün türü', 'Sorulacak soru'], [['“Cildim çok kuru”', 'Nemlendirici krem, bariyer serumu', 'Yüzünü neyle yıkıyor?'], ['“Güneş kremi beyaz bırakıyor”', 'Stick ya da su bazlı güneş ürünü', 'Makyajın altına mı sürecek?'], ['“Cildim mat görünüyor”', 'C vitamini ya da niacinamide içeren serum', 'Şu an başka aktif içerik kullanıyor mu?'], ['“Göz çevrem için bir şey”', 'Göz kremi ya da göz serumu', 'Hamile ya da emziriyor mu? (retinal içerenler için)'], ['“Hediye alacağım”', 'Set ya da maske', 'Alıcının cilt tipi biliniyor mu?']])}
<h2>Orijinal ürün nasıl anlaşılır?</h2>
{ul('Kutu ve ürün üzerindeki parti numarası aynı olmalı.', 'Türkçe bilgi etiketinde ithalatçı ya da sorumlu firma yazmalı.', 'Koruyucu bant ya da folyo açılmamış olmalı.', 'Piyasanın çok altındaki fiyat bir uyarı işaretidir.')}
<p>Marka adları sahiplerine aittir. Elyapa bu markaların Türkiye temsilcisi olduğunu öne sürmez; ürünlerini satar.</p>
<p><a href="https://elyapa.com" target="_blank" rel="noopener">Ürünleri elyapa.com’da inceleyin</a></p>''',
['rehber/kore-cilt-bakimi-sirasi', 'kore-kozmetik-bayilik', 'rehber/kozmetik-dropshipping'])
