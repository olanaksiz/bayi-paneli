-- Sitenin altındaki kurumsal bilgiler. Boş olanlar sitede görünmez, Ayarlar sayfasında eksik olarak işaretlenir.
insert into public.ayarlar (k, v, acik) values
  ('unvan', 'Elyapa E-Ticaret Hizmetleri Limited Şirketi', true),
  ('adres', 'Yakuplu Mah. Hürriyet Blv. Skyport Residence No: 1 İç Kapı No: 151 Beylikdüzü / İstanbul', true),
  ('eposta', 'info@elyapa.com', true),
  ('vergi_dairesi', '', true), ('vergi_no', '', true), ('mersis', '', true), ('ticaret_sicil', '', true), ('kep', '', true);
update public.ayarlar set v = '05458506838' where k = 'telefon' and v = '';
