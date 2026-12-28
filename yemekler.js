'use strict';
/* Besin listesi: Türk mutfağı ve günlük yiyecekler.
   Satır: Ad | ölçüler (ad:gram, "x5" ilk açılıştaki adet) | 100 gramda kcal protein karbonhidrat yağ | ek arama kelimeleri
   Değerler ortalama tarife göre yaklaşıktır. İçeceklerde gram yerine mililitre yazar. "*" ile biten satır alkollüdür (kalorisinin çoğu alkolden gelir). */
const YEMEK_TUR = [
  ['kahvalti', 'Kahvaltı', '#c2410c'], ['corba', 'Çorba', '#b45309'], ['et', 'Et ve tavuk', '#b3261e'], ['kebap', 'Kebap ve köfte', '#d91a55'],
  ['sebze', 'Sebze yemekleri', '#08804f'], ['zeytin', 'Zeytinyağlı', '#5b7a12'], ['bakla', 'Baklagil', '#96600a'], ['pilav', 'Pilav ve makarna', '#7c2fe0'],
  ['hamur', 'Börek ve pide', '#c2410c'], ['balik', 'Balık', '#0e7490'], ['meze', 'Salata ve meze', '#08804f'], ['tatli', 'Tatlı', '#a3216f'],
  ['sut', 'Süt ve peynir', '#2456f5'], ['ekmek', 'Ekmek', '#96600a'], ['meyve', 'Meyve ve sebze', '#08804f'], ['kuru', 'Atıştırmalık', '#b45309'],
  ['sokak', 'Fast food', '#d91a55'], ['icecek', 'İçecek', '#0e7490'], ['sos', 'Yağ ve sos', '#5b7a12'], ['spor', 'Sporcu gıdası', '#2456f5'],
];
const YEMEK_HAM = {
kahvalti: `
Haşlanmış yumurta|adet:50x1|155 12.6 1.1 10.6|rafadan katı
Yumurta beyazı|adet:33x1|50 10.9 0.7 0.2|
Sahanda yumurta|yumurta:50x2|196 13.6 0.8 14.8|yağda göz yumurta
Omlet|porsiyon:120|170 11.5 1 13.3|sade
Peynirli omlet|porsiyon:150|200 13.5 1.3 15.7|kaşarlı
Mantarlı omlet|porsiyon:170|140 9.5 2 10.5|
Ispanaklı yumurta|porsiyon:200|105 7 3.5 7|
Menemen|porsiyon:200|105 5 4.5 7.5|domatesli yumurta
Peynirli menemen|porsiyon:220|130 7.5 4.3 9.2|kaşarlı
Sucuklu yumurta|porsiyon:150|270 16 1.2 22.4|
Pastırmalı yumurta|porsiyon:150|215 19 1 15|
Kavurmalı yumurta|porsiyon:160|255 19 0.8 19.5|
Kıymalı yumurta|porsiyon:170|200 14 3 14.7|
Çılbır|porsiyon:250|125 7.5 3.5 9|yoğurtlu yumurta
Kuymak (mıhlama)|porsiyon:150|330 11 17 24.5|muhlama karadeniz
Kahvaltı tabağı|tabak:300|215 9.5 14 13.5|serpme kahvaltı peynir zeytin yumurta
Yumurtalı ekmek|dilim:55x2|240 8.5 22 13|ekmek balığı fransız tostu
Kaşarlı tost|adet:130|300 13 31 13.5|
Sucuklu tost|adet:150|305 13.5 28 15.5|
Karışık tost|adet:160|295 14 27 14.5|
Ayvalık tostu|adet:260|270 11 25 14|
Pişi|adet:45x2|330 7 45 13.5|hamur kızartması bişi
Krep|adet:60x1|210 6.5 27 8.5|akıtma
Pankek|adet:40x2|225 6.5 29 9|pancake
Izgara sucuk|dilim:8x5|430 22 2 37|
Pastırma|dilim:8x4|220 30 2 10|
Dana salam|dilim:12x3|255 14 3 20.5|
Dana sosis|adet:40x2|280 12 3 24.5|
Hindi füme|dilim:15x3|105 19 2 2.3|
Siyah zeytin|adet:4x5|210 1.5 4 21|
Yeşil zeytin|adet:5x5|145 1 3.5 14|
Bal|tatlı kaşığı:10,yemek kaşığı:21|315 0.3 80 0|
Reçel|tatlı kaşığı:10,yemek kaşığı:20|260 0.4 64 0.1|çilek vişne kayısı marmelat
Üzüm pekmezi|yemek kaşığı:20|290 1 72 0|dut keçiboynuzu
Tahin pekmez|yemek kaşığı:20x2|430 9 45 24|
Tahin|yemek kaşığı:15|610 18 19 53|
Fındık kreması|yemek kaşığı:15|535 6 57 31|çikolata kakaolu sürülebilir
Fıstık ezmesi|yemek kaşığı:16|600 25 20 50|
Yulaf ezmesi (kuru)|yemek kaşığı:10x5|365 13 60 7|
Yulaf lapası (sütlü)|kase:250|100 4 14.5 2.9|
Granola|yemek kaşığı:12x4|450 10 62 18|
Müsli|yemek kaşığı:12x4|362 10 64 7|
Mısır gevreği|kase:30|375 7 84 0.9|corn flakes`,
corba: `
Mercimek çorbası|kase:250|65 3.4 9.3 1.6|süzme kırmızı mercimek
Ezogelin çorbası|kase:250|62 2.8 9.5 1.5|
Tarhana çorbası|kase:250|58 2.2 9 1.5|
Yayla çorbası|kase:250|60 2.5 7.5 2.2|yoğurt çorbası
Domates çorbası|kase:250|55 1.4 7.5 2.2|
Tavuk suyu çorbası|kase:250|45 4 4.5 1.2|
Tavuklu şehriye çorbası|kase:250|50 4 5.5 1.3|
Şehriye çorbası|kase:250|42 1.5 6.5 1.1|
Kremalı tavuk çorbası|kase:250|75 4.5 5 4|
Düğün çorbası|kase:250|85 6 4.5 4.8|
İşkembe çorbası|kase:250|65 6.5 3 3|
Kelle paça çorbası|kase:250|90 9 2 5.2|
Beyran çorbası|kase:350|130 9 8 7|gaziantep
Mantar çorbası|kase:250|60 1.8 5.5 3.5|kremalı
Brokoli çorbası|kase:250|50 2 5 2.4|
Sebze çorbası|kase:250|42 1.3 6 1.5|
Ispanak çorbası|kase:250|45 1.9 4.5 2.2|
Balkabağı çorbası|kase:250|48 1.1 6.5 2|
Patates çorbası|kase:250|52 1.3 7.5 1.9|
Havuç çorbası|kase:250|45 1 6 1.9|
Un çorbası|kase:250|50 1.3 6 2.3|
Yeşil mercimek çorbası (erişteli)|kase:250|70 3.7 10.5 1.5|
Toyga çorbası|kase:250|68 3 8 2.6|
Tutmaç çorbası|kase:250|75 3.5 9 2.8|
Yüksük çorbası|kase:250|85 4.5 10 3|adana mantılı
Analı kızlı|kase:300|110 6 13 3.8|
Lebeniye çorbası|kase:250|80 4.5 7 3.8|
Mahluta çorbası|kase:250|65 3.5 10 1.3|
Arabaşı çorbası|kase:250|70 5 7 2.4|
Bamya çorbası|kase:250|60 3.5 4 3.3|konya
Karalahana çorbası|kase:250|50 2 7 1.5|karadeniz
Ayran aşı çorbası|kase:250|50 2.4 6 1.9|soğuk yoğurtlu buğday
Balık çorbası|kase:250|55 5 3.5 2.3|`,
et: `
Tavuk göğsü (ızgara)|porsiyon:150|162 31 0 3.6|
Tavuk göğsü (haşlama)|porsiyon:150|147 29 0 3.2|haşlanmış
Tavuk but (fırın, derisiz)|adet:110|190 25 0 9.8|
Tavuk but (fırın, derili)|adet:130|235 23.5 0 15.5|baget
Tavuk kanat (ızgara)|adet:35x6|265 24 0 18.5|
Tavuk pirzola|porsiyon:180|200 24 0.5 11.3|
Tavuk sote|porsiyon:200|125 15 4 5.5|
Mantarlı tavuk sote|porsiyon:220|115 13.5 3 5.4|
Kremalı mantarlı tavuk|porsiyon:250|150 15 3.5 8.5|
Köri soslu tavuk|porsiyon:250|145 15 4.5 7.5|
Fırında tavuk (patatesli)|porsiyon:300|145 12 9 6.8|
Tavuk haşlama (sebzeli)|porsiyon:300|95 10.5 4.5 3.8|
Tavuk güveç|porsiyon:300|105 10 5 5|
Tavuk kapama|porsiyon:350|160 11 16 5.8|pilavlı
Tavuk şinitzel|adet:130|255 20 15 12.8|schnitzel pane
Piliç topkapı|porsiyon:250|185 13 14 8.6|tavuk
Tavuk ciğeri sote|porsiyon:150|165 22 3 7|
Hindi göğsü (ızgara)|porsiyon:150|147 30 0 2.8|
Kaz eti (fırın)|porsiyon:150|300 25 0 22|kars
Dana bonfile (ızgara)|porsiyon:150|190 29 0 8|biftek
Biftek (ızgara)|porsiyon:150|208 29 0 10|
Dana antrikot (ızgara)|porsiyon:180|270 26 0 18.5|entrikot
Dana rosto|porsiyon:150|200 27 2 9.2|
Kuzu pirzola|adet:45x4|290 24.5 0 21.5|
Kuzu tandır|porsiyon:150|275 26 0 19|
Kuzu incik|porsiyon:250|195 19 3 12|
Kuzu kapama|porsiyon:250|165 12 4 11|
Et kavurma|porsiyon:100|370 26 0 29.5|kurban
Sac kavurma|porsiyon:200|200 19 3 12.5|saç tava
Çoban kavurma|porsiyon:200|180 17 3.5 10.8|
Et sote|porsiyon:200|160 16 4 8.8|kırmızı et
Et haşlama (sebzeli)|porsiyon:300|115 10 4.5 6.3|
Etli sebze güveç|porsiyon:300|110 7.5 5.5 6.5|
Tas kebabı|porsiyon:250|150 12.5 4 9.3|
Orman kebabı|porsiyon:250|130 9.5 6 7.5|
Hünkar beğendi|porsiyon:300|150 9 6 10|
İslim kebabı|porsiyon:280|155 9.5 5 10.8|patlıcan
Elbasan tava|porsiyon:300|145 10 5 9.5|
Keşkek|porsiyon:250|150 8.5 17 5.3|
Arnavut ciğeri|porsiyon:150|240 20 10 13.5|
Ciğer tava|porsiyon:150|230 21 10 12|edirne
Ciğer (ızgara)|porsiyon:150|170 26 4 5.5|
Kelle söğüş|porsiyon:150|220 20 0 15.5|
Dil söğüş|porsiyon:100|265 19 1 20.5|`,
kebap: `
Adana kebap|porsiyon:180|260 18 2 20|acılı
Urfa kebap|porsiyon:180|255 18 2 19.5|acısız
Adana dürüm|adet:250|245 12 23 11.7|
Urfa dürüm|adet:250|242 12 23 11.4|
Beyti sarma|porsiyon:350|225 11 17 12.5|
İskender|porsiyon:400|190 11 11 11.3|bursa kebabı
Et döner (sade)|porsiyon:150|255 22 2 17.7|
Tavuk döner (sade)|porsiyon:150|195 23 2 10.5|
Et döner dürüm|adet:250|250 13 25 11|
Tavuk döner dürüm|adet:250|220 12.5 25 7.8|
Et döner (ekmek arası)|yarım ekmek:230,çeyrek ekmek:120|260 13.5 29 10|
Tavuk döner (ekmek arası)|yarım ekmek:230,çeyrek ekmek:120|235 13 29 7.4|
Pilav üstü et döner|porsiyon:350|200 11.5 17 9.5|
Pilav üstü tavuk döner|porsiyon:350|175 11.5 17 6.8|
Tavuk şiş|porsiyon:180|170 26 2 6.4|
Tavuk şiş dürüm|adet:240|200 14 23 5.8|
Kuzu şiş|porsiyon:180|225 25 1 13.5|
Dana şiş|porsiyon:180|195 27 1 9.3|
Çöp şiş|porsiyon:150|235 24 1 15|
Ciğer şiş|porsiyon:150|170 24 3 6.8|
Cağ kebabı|şiş:70x2|260 23 0 18.5|erzurum
Ali Nazik|porsiyon:300|165 10 5 11.7|
Patlıcan kebabı|porsiyon:300|165 9 5 12.2|
Testi kebabı|porsiyon:300|140 11 4 8.8|
Kağıt kebabı|porsiyon:250|165 14 4 10.3|
Fırın kebabı|porsiyon:200|285 24 0 21|konya
Büryan kebabı|porsiyon:200|280 23 0 21|siirt bitlis
Balaban kebabı|porsiyon:350|175 10 12 9.7|eskişehir
Çökertme kebabı|porsiyon:300|200 10 13 12|bodrum
Tantuni dürüm|adet:180|225 12.5 22 9.6|mersin
Tantuni (ekmek arası)|yarım ekmek:230|230 12.5 26 8.5|
Izgara köfte|adet:30x5|240 18 6 16|
İnegöl köfte|adet:25x6|250 18 5 17.5|
Akçaabat köfte|adet:35x5|245 18 6 16.6|
Tekirdağ köfte|adet:25x6|245 17.5 6 16.7|
Kaşarlı köfte|adet:45x4|265 18.5 5 19|
Kuru köfte|adet:20x5|265 16 12 17|anne köftesi kızartma
Kadınbudu köfte|adet:70x2|245 13.5 12 16|
Dalyan köfte|dilim:90x2|215 14 8 14|rosto köfte
İzmir köfte|porsiyon:300|135 7.5 9 7.6|patatesli
Ekşili köfte|porsiyon:300|105 6 8 5.4|terbiyeli sulu köfte
Tavuk köfte|adet:30x5|190 20 6 9.5|
İçli köfte (kızartma)|adet:80x2|265 9 27 13.5|oruk
İçli köfte (haşlama)|adet:90x2|205 9 27 6.8|
Çiğ köfte (etsiz)|adet:20x6|180 4.5 29 5|
Çiğ köfte (etli)|adet:20x6|188 10 20 7.5|
Çiğ köfte dürüm|adet:200|190 5 31 5|`,
sebze: `
Karnıyarık|adet:250|135 5 6.5 9.8|patlıcan kıymalı
Patlıcan musakka|porsiyon:300|125 5.5 7 8.3|oturtma
Patates oturtma|porsiyon:300|115 5 11 5.7|kıymalı patates musakka
Türlü|porsiyon:300|70 1.8 8 3.5|
Etli türlü|porsiyon:300|95 5.5 7.5 4.8|
Etli taze fasulye|porsiyon:300|80 5 5.5 4.3|yeşil fasulye
Etli bezelye|porsiyon:300|100 6 9 4.4|
Etli patates|porsiyon:300|105 5.5 11 4.3|patates yemeği
Etli bamya|porsiyon:300|80 5 5 4.5|
Kapuska|porsiyon:300|75 3.8 5.5 4.2|etli kıymalı lahana
Ispanak yemeği|porsiyon:300|65 2.5 5 4|pirinçli
Kıymalı ıspanak|porsiyon:300|80 4.8 4 5|
Kıymalı pırasa|porsiyon:300|90 4.5 7 4.9|
Kıymalı karnabahar|porsiyon:300|80 4.5 5 4.8|
Kıymalı kabak|porsiyon:300|75 4 4.5 4.5|
Kıymalı semizotu|porsiyon:300|70 4 4 4.3|
Ebegümeci yemeği|porsiyon:250|60 2 4.5 3.8|
Pazı kavurma|porsiyon:200|65 2 4.5 4.3|
Biber dolması (etli)|adet:120x2|110 5 10 5.5|
Kabak dolması (etli)|adet:120x2|95 4.5 8 5|
Patlıcan dolması (etli)|adet:100x2|115 5 10 6|kuru patlıcan
Domates dolması (etli)|adet:130x2|95 4.3 8.5 4.8|
Yaprak sarma (etli)|adet:20x10|165 6.5 14 9|yaprak dolması kıymalı
Lahana sarması (etli)|adet:45x5|120 5.5 10 6.4|lahana dolması
Karalahana sarması|adet:30x6|135 5.5 11 7.7|karadeniz
Pazı sarması (etli)|adet:30x6|130 5.5 10 7.5|
Kabak mücver|adet:50x3|165 5.5 11 11|
Fellah köftesi|porsiyon:200|165 4 27 4.6|sarımsaklı bulgur köftesi
Turşu kavurma|porsiyon:150|80 1.5 6 5.5|fasulye karadeniz
Mantar sote|porsiyon:150|75 3 4 5.3|
Izgara sebze|porsiyon:200|65 1.5 7 3.5|
Haşlanmış sebze|porsiyon:200|40 2 7 0.3|buharda
Haşlanmış brokoli|porsiyon:200|36 2.5 6 0.4|
Haşlanmış patates|orta boy:150|87 1.9 20 0.1|patates haşlama
Haşlanmış mısır|adet:150|98 3.4 18 1.5|
Fırında patates|porsiyon:200|130 2.4 21 4|
Patates püresi|porsiyon:200|110 2 15.5 4.4|
Patates kızartması|porsiyon:150|290 3.5 37 14|cips
Patlıcan kızartması|porsiyon:150|190 1.5 8 17|
Kabak kızartması|porsiyon:150|140 1.5 7 12|
Biber kızartması|porsiyon:100|140 1.3 7 12|
Karnabahar kızartması|porsiyon:150|170 4 11 12.2|
Karışık kızartma (yoğurtlu)|porsiyon:200|165 2.5 13 11.5|patates patlıcan biber`,
zeytin: `
Zeytinyağlı yaprak sarma|adet:18x8|170 2.5 23 7.5|yalancı dolma yaprak dolması
Zeytinyağlı biber dolması|adet:110x2|130 2 19 5|
Zeytinyağlı lahana sarması|adet:35x5|130 2 18 5.6|
Zeytinyağlı patlıcan dolması|adet:100x2|135 2.2 19 5.6|
İmam bayıldı|adet:250|115 1.5 8 8.6|patlıcan
Zeytinyağlı taze fasulye|porsiyon:200|80 1.7 7 5|yeşil fasulye
Barbunya pilaki|porsiyon:200|125 5.5 15 4.8|zeytinyağlı barbunya
Fasulye pilaki|porsiyon:200|125 5.5 15 4.8|
Zeytinyağlı enginar|adet:150|85 2 9 4.7|
Zeytinyağlı pırasa|porsiyon:200|85 1.3 9 4.9|
Zeytinyağlı kereviz|porsiyon:200|80 1.2 8 4.9|
Zeytinyağlı bakla|porsiyon:200|90 3.5 8 5|iç bakla taze
Zeytinyağlı bezelye|porsiyon:200|100 3.8 11 4.7|
Zeytinyağlı bamya|porsiyon:200|70 1.6 6 4.5|
Zeytinyağlı kabak|porsiyon:200|65 1.2 5 4.5|
Zeytinyağlı semizotu|porsiyon:200|55 1.5 4 3.7|
Zeytinyağlı börülce|porsiyon:200|85 2.8 8 4.7|
Zeytinyağlı brokoli|porsiyon:200|70 2.6 5 4.5|`,
bakla: `
Kuru fasulye|porsiyon:250|115 6 15 3.5|
Kuru fasulye (etli)|porsiyon:250|135 8.5 13.5 5.2|
Kuru fasulye (pastırmalı)|porsiyon:250|140 9 13.5 5.5|
Nohut yemeği|porsiyon:250|130 6 17 4.2|
Nohut yemeği (etli)|porsiyon:250|145 8.5 15 5.6|
Yeşil mercimek yemeği|porsiyon:250|105 6 14 2.8|
Yeşil mercimek yemeği (kıymalı)|porsiyon:250|120 7.5 13 4.2|
Börülce yemeği|porsiyon:250|100 5.5 13 3|
Barbunya yemeği|porsiyon:250|110 5.5 15 3.1|
Mercimek köftesi|adet:25x5|165 5.5 24 5.3|
Piyaz|porsiyon:200|135 6 14 6.2|fasulye salatası antalya
Falafel|adet:20x5|322 12 31 17|nohut köftesi
Haşlanmış nohut|kase:160|165 8.9 27 2.6|
Haşlanmış kuru fasulye|kase:160|130 8.5 23 0.5|
Haşlanmış yeşil mercimek|kase:160|118 9 20 0.4|
Haşlanmış barbunya|kase:160|127 8.7 22 0.5|`,
pilav: `
Pirinç pilavı|porsiyon:180,yemek kaşığı:25x4|165 2.8 28 4.6|tereyağlı şehriyeli
Bulgur pilavı|porsiyon:180,yemek kaşığı:25x4|130 3.7 21.5 3.3|domatesli meyhane
Nohutlu pilav|porsiyon:200|165 4.3 27 4.4|
Tavuklu pilav|porsiyon:250|165 9 21 5|tavuk pilav
Etli pilav|porsiyon:250|185 8.5 20 7.7|
İç pilav|porsiyon:180|195 4.5 27 7.7|
Özbek pilavı|porsiyon:300|180 8 21 7|
Perde pilavı|porsiyon:300|215 9.5 24 9|siirt
Ankara tava|porsiyon:300|180 9.5 18 7.7|
Mercimekli bulgur pilavı|porsiyon:200|140 5.2 22 3.5|
Etli bulgur pilavı|porsiyon:250|155 7.5 18 5.9|
Firik pilavı|porsiyon:200|150 5.5 23 4|
Kuskus|porsiyon:180|160 4.8 27 3.6|
Arpa şehriye pilavı|porsiyon:180|180 5 30 4.4|
Haşlanmış pirinç|porsiyon:180|130 2.7 28 0.3|yağsız basmati
Haşlanmış esmer pirinç|porsiyon:180|112 2.6 23.5 0.9|
Haşlanmış bulgur|porsiyon:180|86 3.1 18.6 0.2|
Haşlanmış kinoa|porsiyon:180|120 4.4 21.3 1.9|
Haşlanmış makarna|porsiyon:200|157 5.8 31 0.9|sade
Haşlanmış tam buğday makarna|porsiyon:200|150 6 28 1.7|kepekli
Domates soslu makarna|porsiyon:250|140 4.4 23 3.4|salçalı spagetti
Kıymalı makarna|porsiyon:300|165 7.5 21 5.7|bolonez
Peynirli makarna|porsiyon:250|190 7 25 7|
Yoğurtlu makarna|porsiyon:300|145 5.2 21 4.4|
Kremalı mantarlı makarna|porsiyon:300|190 5.5 22 8.9|
Tavuklu makarna|porsiyon:300|170 9.5 20 5.8|
Ton balıklı makarna|porsiyon:300|165 9 21 5|
Fırın makarna|dilim:200|195 8 22 8.3|beşamel
Erişte|porsiyon:200|190 6 27 6.5|
Cevizli erişte|porsiyon:200|230 7 27 10.5|
Lazanya|porsiyon:300|150 8 14 6.8|
Mantı (yoğurtlu)|porsiyon:300|165 7.5 19 6.6|kayseri
Cevizli mantı|porsiyon:300|220 8 24 10.2|sinop
Boşnak mantısı|porsiyon:250|260 9.5 28 12|
Hıngel|porsiyon:250|185 5.5 28 5.6|
Hazır noodle|paket:350|95 2 13 3.9|`,
hamur: `
Su böreği|dilim:150|270 10 26 14|
Peynirli börek|dilim:120|285 9.5 29 14.5|tepsi yufka
Kıymalı börek|dilim:120|290 10.5 28 15|tepsi
Ispanaklı börek|dilim:130|245 7 28 11.7|
Patatesli börek|dilim:120|260 5.5 33 11.8|
Kol böreği|dilim:120|290 9 29 15.3|
Sigara böreği|adet:35x3|320 10 28 18.7|kalem
Paçanga böreği|adet:80x1|320 13 23 19.5|pastırmalı
Çiğ börek|adet:120|310 9.5 30 17|çi börek eskişehir
Boşnak böreği|dilim:150|295 9 30 15.5|
Kürt böreği|porsiyon:150|370 7 46 17.5|küt sade börek
Talaş böreği|adet:120|330 11 25 20.7|
Peynirli gözleme|adet:200|250 9 32 9.5|
Patatesli gözleme|adet:200|225 5.5 35 7|
Ispanaklı gözleme|adet:200|215 7 30 7.5|
Kıymalı gözleme|adet:200|250 10.5 30 9.8|
Katmer (sade)|adet:120|360 7.5 45 16.5|
Lahmacun|adet:130x1|215 9 28 7.4|
Kıymalı pide|adet:300|240 10 30 9|
Kaşarlı pide|adet:300|275 12 32 11|peynirli
Kuşbaşılı pide|adet:320|235 11.5 28 8.5|etli
Sucuklu kaşarlı pide|adet:320|285 12.5 30 12.8|
Karışık pide|adet:350|265 12 29 11.2|
Kapalı pide|adet:350|265 11 32 10.3|karadeniz
Etli ekmek|porsiyon:300|235 10.5 30 8.2|konya
Simit|adet:110|290 9 54 4.5|gevrek
Açma|adet:90|360 8 48 15|
Sade poğaça|adet:70|360 8 43 17.5|
Peynirli poğaça|adet:80|340 9.5 38 16.8|
Zeytinli poğaça|adet:80|345 7.5 40 17.3|
Patatesli poğaça|adet:85|300 6.5 40 12.8|
Boyoz|adet:60|400 7 44 21.8|izmir
Çatal|adet:50|450 8 52 23.3|
Kandil simidi|adet:25x3|460 9 52 24|
Tahinli çörek|adet:120|400 8.5 52 17.5|tahinli pide
Haşhaşlı çörek|adet:100|370 9 45 17|
Ay çöreği|adet:90|380 6.5 50 17|
Kruvasan|adet:60|405 8 46 21|croissant`,
balik: `
Hamsi tava|porsiyon:150|250 20 9 15|kızartma
Hamsi (fırın)|porsiyon:150|190 23 0 10.8|ızgara
Hamsi buğulama|porsiyon:200|140 16 2 7.5|
Hamsili pilav|porsiyon:250|185 9 19 8|karadeniz
Levrek (ızgara)|porsiyon:200|135 23.5 0 4.5|
Çipura (ızgara)|porsiyon:200|150 23 0 6.4|çupra
Somon (ızgara)|porsiyon:150|205 22 0 13|fırın
Uskumru (ızgara)|porsiyon:150|235 23 0 15.8|
Palamut (ızgara)|porsiyon:200|190 25 0 9.8|
Lüfer (ızgara)|porsiyon:200|160 24 0 7|çinekop
Sardalya (ızgara)|porsiyon:150|200 24 0 11.5|
Alabalık|porsiyon:200|165 23 0 8|
İstavrit tava|porsiyon:150|235 20 8 13.5|
Mezgit tava|porsiyon:150|205 18 9 10.7|
Barbun tava|porsiyon:150|225 19 8 13|barbunya balığı
Kalkan tava|porsiyon:200|190 18 6 10.5|
Balık buğulama|porsiyon:250|110 15 3 4.2|
Balık köftesi|adet:40x4|190 15 11 9.6|
Balık ekmek|yarım ekmek:250|215 13 24 7.4|
Ton balığı (yağlı, süzülmüş)|kutu:100|185 27 0 8.5|konserve
Ton balığı (suda)|kutu:100|110 25 0 1|light konserve
Somon füme|dilim:20x3|160 22 0 8|
Lakerda|dilim:30x3|230 22 0 15.7|
Karides (haşlama)|porsiyon:150|100 22 0.5 1|ızgara
Karides güveç|porsiyon:250|110 10 4 6|
Kalamar tava|porsiyon:150|230 14 15 12.7|
Ahtapot salatası|porsiyon:150|145 15 3 8|
Midye dolma|adet:25x5|165 5.5 23 5.7|
Midye tava|adet:15x6|235 10 19 13.2|`,
meze: `
Çoban salata|porsiyon:200|65 1.1 4.5 4.8|domates salatalık
Mevsim salata|porsiyon:200|60 1.1 4 4.4|yeşil salata yağlı
Salata (yağsız)|porsiyon:200|20 1.1 3.6 0.2|
Gavurdağı salatası|porsiyon:200|122 2.5 6 10|cevizli
Roka salatası|porsiyon:150|65 1.8 3.5 4.9|
Tavuklu salata|porsiyon:300|95 10 3.5 4.5|
Ton balıklı salata|porsiyon:300|100 9 4 5.3|
Sezar salata|porsiyon:300|160 10 8 9.8|
Nohut salatası|porsiyon:200|140 5.5 17 5.5|
Mercimek salatası|porsiyon:200|130 6.5 16 4.5|
Kinoa salatası|porsiyon:200|140 4 19 5.3|
Kısır|porsiyon:200|165 4 22 7|
Patates salatası|porsiyon:200|120 2 16 5.4|
Rus salatası|yemek kaşığı:30x3|200 2.5 10 16.7|amerikan
Cacık|kase:200|45 2.3 3.8 2.3|
Haydari|yemek kaşığı:25x2|130 6 5 9.6|
Humus|yemek kaşığı:25x2|240 7.5 17 16|
Acılı ezme|yemek kaşığı:25x2|75 1.5 6 5|antep
Muhammara|yemek kaşığı:20x2|352 6.5 19 28|acuka cevizli
Şakşuka|porsiyon:150|110 1.5 8 8|
Patlıcan salatası|porsiyon:150|85 1.3 5.5 6.4|közlenmiş
Babagannuş|porsiyon:150|95 2 6 7|yoğurtlu közlenmiş patlıcan
Köpoğlu|porsiyon:150|130 2.5 8 9.8|
Atom|porsiyon:100|135 5 5.5 10.3|yoğurtlu acı biber
Havuç tarator|yemek kaşığı:25x3|110 2.5 7.5 7.8|yoğurtlu havuç
Tarator|yemek kaşığı:25x2|250 5 12 20.5|
Yoğurtlu semizotu|porsiyon:150|60 2.7 4.5 3.4|
Fava|porsiyon:120|140 6 17 5.3|bakla ezmesi
Çerkez tavuğu|porsiyon:100|230 14 8 15.8|
Girit ezmesi|yemek kaşığı:20x2|290 10 5 25.5|peynir
Zeytin salatası|porsiyon:100|190 1.5 7 17.3|
Deniz börülcesi|porsiyon:100|80 1.5 4 6.4|
Közlenmiş biber|porsiyon:100|60 1 6 3.6|kapya
Karışık turşu|porsiyon:100|18 0.8 3 0.2|salatalık lahana
Pancar turşusu|porsiyon:100|48 1.4 9 0.8|`,
tatli: `
Fıstıklı baklava|dilim:40x3|450 7 48 26|antep
Cevizli baklava|dilim:45x3|422 6 50 22.5|ev
Soğuk baklava|dilim:60x2|382 6.5 44 20|
Şöbiyet|dilim:60x2|405 6.5 45 22.5|
Burma kadayıf|dilim:60x2|430 7 50 22.5|
Tel kadayıf|dilim:120|350 5 48 15.5|cevizli
Ekmek kadayıfı (kaymaklı)|dilim:150|270 3.5 47 7.8|
Künefe|porsiyon:180|330 8 40 15.5|hatay
Katmer (fıstıklı)|porsiyon:200|400 8 40 23|antep
Revani|dilim:120|290 4.5 48 9|
Şekerpare|adet:50x3|360 4.5 52 15|
Tulumba tatlısı|adet:25x4|360 3 50 16.5|
Halka tatlı|adet:80|370 4 52 16|
Lokma|adet:20x5|350 4 52 14|izmir
Kalburabastı|adet:50x2|370 5 50 16.7|hurma tatlısı
Kemalpaşa tatlısı|adet:35x4|250 5 46 5|peynir tatlısı
Laz böreği|dilim:150|265 5 33 12.6|
Sütlaç|kase:200|125 3.5 22 2.6|fırın
Muhallebi|kase:200|115 3 19 3|
Kazandibi|dilim:150|150 4 25 3.8|
Tavukgöğsü tatlısı|dilim:150|145 4.5 24 3.4|
Keşkül|kase:180|155 4.3 21 6|
Güllaç|dilim:180|150 4 24 4.3|
Supangle|kase:180|175 3.7 26 6.3|çikolatalı
Puding|kase:150|120 3 20 3|
Krem karamel|adet:120|130 4 21 3.4|
Profiterol|porsiyon:180|260 5.5 28 14|
Magnolia|kase:180|220 4 28 10.3|
Trileçe|dilim:150|230 5.5 32 9|
Aşure|kase:200|150 3 30 2|
Zerde|kase:180|115 0.8 27 0.3|
İrmik helvası|porsiyon:100|370 5 48 17.5|
Un helvası|porsiyon:100|440 5 50 24.5|
Tahin helvası|dilim:40|530 12 52 31|
Höşmerim|porsiyon:120|330 9 38 15.8|
Kabak tatlısı|dilim:150|165 1 35 2.5|
Ayva tatlısı|yarım ayva:180|170 0.5 37 2.3|
Lokum|adet:12x2|340 0.3 84 0.3|sade
Fıstıklı lokum|adet:15x2|375 3 78 6|
Pişmaniye|porsiyon:50|480 4.5 68 21|
Cezerye|dilim:25x2|390 4 68 11.5|
Cevizli sucuk|dilim:20x2|400 5 65 13.5|köme
Pestil|yaprak:20|330 2 78 1|
Dondurma|top:60x2|200 3.7 24 10|
Maraş dondurması|porsiyon:120|210 4.5 28 9|
Sade kek|dilim:70|370 6 50 16|
Havuçlu kek|dilim:80|365 5.5 46 17.5|cevizli
Islak kek|dilim:90|370 5 48 17.5|brovni brownie
Yaş pasta|dilim:120|300 4 36 15.5|doğum günü
Mozaik pasta|dilim:80|430 5 52 22.5|bisküvili
Ekler|adet:40x2|300 5.5 30 17.5|
Cheesecake|dilim:125|320 5.5 26 21.7|peynirli kek
San Sebastian cheesecake|dilim:130|340 6.5 24 24.3|
Tiramisu|dilim:130|285 5 31 15.7|
Waffle|adet:300|290 5.5 38 13|
Un kurabiyesi|adet:25x2|500 6 58 27|
Elmalı kurabiye|adet:45x2|400 4.5 55 18|
Acıbadem kurabiyesi|adet:35|432 8 60 18|
Sütlü çikolata|kare:5x4|540 7.5 58 30.5|
Bitter çikolata|kare:5x4|562 8 43 40|`,
sut: `
Yoğurt (tam yağlı)|kase:200,yemek kaşığı:30x3|61 3.5 4.7 3.3|ev yoğurdu
Yoğurt (yarım yağlı)|kase:200,yemek kaşığı:30x3|50 3.8 5 1.6|light
Süzme yoğurt|kase:150,yemek kaşığı:40x2|100 8 4.5 5.5|
Proteinli yoğurt|kase:200|58 10 4 0.2|skyr yüksek protein
Meyveli yoğurt|kase:125|95 3.5 15 2.3|
Süt (tam yağlı)|bardak:200|62 3.2 4.7 3.3|
Süt (yarım yağlı)|bardak:200|47 3.3 4.8 1.6|laktozsuz
Süt (yağsız)|bardak:200|35 3.4 5 0.1|light
Kefir|bardak:200|60 3.3 4.7 3.2|
Beyaz peynir (tam yağlı)|dilim:30|275 16.5 2 22.5|inek
Beyaz peynir (yarım yağlı)|dilim:30|200 18 2.5 13|light
Ezine peyniri|dilim:30|310 18 2 25.5|koyun
Kaşar peyniri|dilim:20|355 25 2 27.5|taze
Eski kaşar|dilim:20|410 28 2 32|kars
Tulum peyniri|yemek kaşığı:20|360 22 2 29.5|
Lor peyniri|yemek kaşığı:25x2|95 13 3 3.5|
Çökelek|yemek kaşığı:20x2|130 24 3 2.5|
Hellim|dilim:30x2|320 22 2 25|
Örgü peyniri|dilim:25|300 22 2 22.5|diyarbakır
Dil peyniri|dilim:25|300 23 2 22|
Otlu peynir|dilim:30|290 20 2 22.5|van
Çeçil peyniri|porsiyon:30|190 33 3 5|civil
Labne|yemek kaşığı:20|190 6 5 16.2|
Krem peynir|yemek kaşığı:20|250 6 5 23|
Üçgen peynir|adet:15x1|230 10 6 18.5|
Kaymak|yemek kaşığı:20|450 3 4 47|`,
ekmek: `
Beyaz ekmek|dilim:30,çeyrek ekmek:60|262 8.5 52 2|somun francala
Tam buğday ekmeği|dilim:30|245 11 43 3.2|
Çavdar ekmeği|dilim:30|255 8.5 48 3.2|
Kepekli ekmek|dilim:30|245 10 45 2.8|
Köy ekmeği (ekşi mayalı)|dilim:50|245 8.5 49 1.5|trabzon
Mısır ekmeği|dilim:60|230 5 42 4.5|karadeniz
Bazlama|adet:120|265 8 52 2.5|
Lavaş|adet:60|285 8.5 57 2.2|yufka dürüm
Ramazan pidesi|dilim:50|270 8.5 52 3|
Tost ekmeği|dilim:28x2|264 8.5 48 4|
Hamburger ekmeği|adet:60|278 9 49 5|sandviç
Glutensiz ekmek|dilim:30|245 4 46 5|
Etimek|adet:8x3|388 12 74 4|kızarmış
Galeta|adet:10x3|407 12 70 8.5|
Grissini|adet:6x5|408 12 69 9|
Pirinç patlağı|adet:8x3|385 8 81 3|`,
meyve: `
Elma|orta boy:180|55 0.3 14 0.2|
Armut|orta boy:175|58 0.4 14.5 0.1|
Muz|orta boy:118|92 1.1 22 0.3|
Portakal|orta boy:140|49 0.9 11.5 0.1|
Mandalina|adet:80x2|54 0.8 12.8 0.3|
Greyfurt|yarım:125|44 0.8 10.5 0.1|
Üzüm|kase:150|71 0.7 17.5 0.2|
Çilek|adet:15x8|33 0.7 7.4 0.3|
Kiraz|adet:8x15|65 1.1 15.5 0.2|
Vişne|kase:120|52 1 12 0.3|
Kayısı|adet:35x3|50 1.4 10.8 0.4|
Şeftali|adet:150|41 0.9 9.3 0.3|
Nektarin|adet:140|45 1.1 10 0.3|
Erik|adet:65x2|47 0.7 11 0.3|mürdüm
Yeşil erik|adet:15x8|45 0.8 10.3 0.2|can eriği
Karpuz|dilim:280|31 0.6 7.4 0.2|
Kavun|dilim:200|36 0.8 8 0.2|
İncir (taze)|adet:50x2|77 0.8 18 0.3|
Nar|kase:150|85 1.7 17.5 1.2|
Kivi|adet:75|64 1.1 14 0.5|
Ananas|dilim:85x2|52 0.5 12.7 0.1|
Ayva|orta boy:200|59 0.4 14.4 0.1|
Trabzon hurması|adet:170|74 0.6 17.8 0.2|cennet hurması
Yenidünya|adet:20x5|49 0.4 11.6 0.2|malta eriği
Dut|kase:120|45 1.4 9.6 0.4|
Ahududu|kase:120|54 1.2 11 0.6|
Böğürtlen|kase:120|45 1.4 9 0.5|
Yaban mersini|kase:120|60 0.7 13.8 0.3|
Avokado|yarım:75|165 2 8.5 14.7|
Mango|adet:200|64 0.8 14.6 0.4|
Hurma|adet:10x3|285 2.5 68 0.4|kuru
Kuru kayısı|adet:8x4|243 3.4 57 0.5|gün kurusu
Kuru incir|adet:20x2|251 3.3 57 0.9|
Kuru üzüm|avuç:30|305 3.1 73 0.5|
Kuru erik|adet:9x4|243 2.2 58 0.4|
Dut kurusu|avuç:30|312 8 67 1.5|
Domates|orta boy:120|20 0.9 3.8 0.2|
Salatalık|adet:120|16 0.7 3.2 0.1|hıyar
Havuç|adet:70|43 0.9 9.5 0.2|
Yeşil biber|adet:20x3|28 1.2 5.2 0.3|sivri çarliston
Kırmızı biber|adet:120|31 1 6 0.3|kapya
Marul|porsiyon:100|17 1.3 2.7 0.2|kıvırcık yeşillik göbek
Kuru soğan|orta boy:100|42 1.1 9.3 0.1|`,
kuru: `
Badem|adet:1.2x15,avuç:30|600 21 19 50|çiğ
Ceviz içi|tam ceviz:6x4,avuç:30|670 15 11 65|
Fındık|adet:1.2x20,avuç:30|645 15 15 60|
Antep fıstığı|avuç:30|575 21 24 45|
Kaju|avuç:30|580 18 30 44|
Yer fıstığı|avuç:30|600 25 18 49|
Ay çekirdeği (iç)|avuç:30|600 21 18 51|çiğdem çekirdek
Kabak çekirdeği (iç)|avuç:30|575 29 13 47|çekirdek
Leblebi|avuç:30|370 20 58 6|
Karışık kuruyemiş|avuç:30|600 19 22 49|
Patlamış mısır|kase:20|468 9 58 22|popcorn
Patates cipsi|küçük paket:45|533 6.5 52 33|
Mısır cipsi|küçük paket:45|494 7 60 25|
Çubuk kraker|paket:40|398 10 72 7.5|
Bisküvi|adet:7x4|440 7 75 12.5|pötibör
Kremalı bisküvi|adet:12x3|478 6 68 20|kakaolu
Çikolatalı gofret|adet:35|518 6 60 28|
Paket kek|adet:40|418 5 52 21|
Chia tohumu|yemek kaşığı:12|500 17 42 31|
Keten tohumu|yemek kaşığı:10|550 18 29 42|`,
sokak: `
Hamburger|adet:200|255 13 22 12.7|
Cheeseburger|adet:215|266 14 21 14|peynirli hamburger
Tavuk burger|adet:200|256 12 25 12|
Islak hamburger|adet:130|234 10 28 9|taksim
Kumru|adet:250|285 12 28 13.8|izmir çeşme
Kokoreç|yarım ekmek:230,çeyrek ekmek:120|285 13 25 14.8|
Köfte ekmek|yarım ekmek:250|240 12.5 28 8.7|
Sucuk ekmek|yarım ekmek:200|320 13 30 16.5|
Kumpir|adet:400|185 5 21 9|
Karışık pizza|dilim:110x2|264 11 30 11|
Margarita pizza|dilim:100x2|255 10.5 32 9.5|peynirli
Tavuk nugget|adet:18x6|286 15 16 18|
Çıtır tavuk|parça:90x2|268 19 12 16|kızarmış kova
Soğan halkası|adet:20x5|328 4.5 36 18.5|
Sosisli sandviç|adet:150|275 10 26 14.5|hot dog
Peynirli sandviç|adet:160|260 10 29 11.5|
Tavuklu sandviç|adet:200|215 13 25 7|
Bardakta mısır|bardak:170|125 3.2 20 3.6|
Suşi|adet:30x6|145 5 26 2.3|sushi`,
icecek: `
Çay (şekersiz)|bardak:120|1 0 0.3 0|
Çay (1 şekerli)|bardak:120|10 0 2.5 0|
Türk kahvesi (şekersiz)|fincan:70|3 0.2 0.5 0|sade
Türk kahvesi (orta)|fincan:70|25 0.2 6 0|şekerli
Filtre kahve (sade)|fincan:240|2 0.2 0.2 0|americano nescafe
Sütlü kahve (latte)|bardak:300|45 2.6 3.9 2.1|
Cappuccino|fincan:240|38 2.2 3.2 1.8|kapuçino
Hazır kahve (3'ü 1 arada)|fincan:150|50 0.5 8.5 1.6|
Ayran|bardak:200|36 1.8 2.6 2|
Şalgam suyu|bardak:250|9 0.4 1.8 0|
Salep|bardak:200|90 3 14.5 2.3|
Boza|bardak:200|95 1.2 22 0.2|
Sıcak çikolata|bardak:250|85 3.4 12 2.6|
Muzlu süt|bardak:300|77 2.7 11.5 2.2|
Milkshake|bardak:300|115 3.3 17 3.8|
Badem sütü (şekersiz)|bardak:200|15 0.5 0.5 1.2|
Yulaf sütü|bardak:200|45 1 7 1.5|
Portakal suyu (taze)|bardak:200|46 0.7 10.4 0.2|
Nar suyu|bardak:200|56 0.2 13.5 0.1|
Elma suyu|bardak:200|47 0.1 11.3 0.1|
Vişne suyu|bardak:200|50 0.2 12.3 0|nektar
Şeftali nektarı|bardak:200|52 0.3 12.7 0|
Limonata|bardak:250|45 0.1 11 0|
Komposto|kase:200|70 0.3 17 0.1|hoşaf
Kola|kutu:330,bardak:200|42 0 10.6 0|gazlı içecek
Şekersiz kola|kutu:330|0 0 0 0|zero light
Gazoz|şişe:250|40 0 10 0|
Meyveli soda|şişe:200|30 0 7.5 0|
Maden suyu|şişe:200|0 0 0 0|sade soda
Soğuk çay|kutu:330|30 0 7.3 0|ice tea
Enerji içeceği|kutu:250|45 0 11 0|
Bira*|şişe:500|43 0.5 3.5 0|
Şarap*|kadeh:150|83 0.1 2.6 0|
Rakı*|tek:40|240 0 0 0|`,
sos: `
Zeytinyağı|yemek kaşığı:13,tatlı kaşığı:5|890 0 0 100|
Ayçiçek yağı|yemek kaşığı:13|890 0 0 100|sıvı yağ
Tereyağı|tatlı kaşığı:8,yemek kaşığı:14|725 0.9 0.1 81|
Mayonez|yemek kaşığı:14|685 1 2 75|
Ketçap|yemek kaşığı:17|107 1 26 0.2|
Hardal|tatlı kaşığı:7|75 4 6 4|
Nar ekşisi|yemek kaşığı:17|250 0.5 62 0|
Barbekü sos|yemek kaşığı:17|170 0.8 41 0.5|
Ranch sos|yemek kaşığı:15|430 1.5 7 44|
Beşamel sos|yemek kaşığı:25x2|140 3.8 10 9.5|
Krema|yemek kaşığı:15|205 2.5 4 20|
Domates salçası|yemek kaşığı:20|85 4 16 0.5|biber
Toz şeker|çay kaşığı:4,küp şeker:3|392 0 99 0|kesme`,
spor: `
Protein tozu (whey)|ölçek:30|392 78 8 5.5|
Kazein protein|ölçek:30|372 78 6 4|
Kilo aldırıcı toz|ölçek:75|387 22 68 3|gainer karbonhidrat
Protein bar|adet:50|371 33 35 11|
Proteinli süt|şişe:330|60 7.5 6 0.6|
Kreatin|ölçek:5|0 0 0 0|`,
};
