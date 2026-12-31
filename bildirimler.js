'use strict';
/* Yöneticinin üyelere kendisinin gönderebileceği hazır bildirimler. Üyenin durumuna göre kendiliğinden gidenler sunucudadır (fitplan-studio/sunucu/bildirim.ts, SOZ). Seçilince gönderme ekranına yazılır; göndermeden önce değiştirilebilir.
   Başlık en çok 60, mesaj en çok 400 harf olabilir. Mesajlar herkese gidebildiği için cinsiyet ve kilo yorumu içermez.
   Grubun sonundaki ad, bildirime dokununca açılacak ekrandır (app.js, ekranaGit); mesajın kendi üçüncü değeri varsa o geçerlidir. */
const BILDIRIM_EKRANI = [['', 'Uygulama'], ['antrenman', 'Bugünkü antrenman'], ['program', 'Haftalık program'], ['kalori', 'Kalori ve öğünler'], ['rapor', 'Haftalık rapor']];
const HAZIR_BILDIRIM = [
  ['Motivasyon', '#d91a55', [
    ['Bugün senin günün', 'Başlamak için kendini hazır hissetmeyi bekleme. İlk hareketi yap, gerisi kendiliğinden gelir.'],
    ['Küçük adımlar büyük fark yaratır', 'Her gün mükemmel olman gerekmiyor. Devam etmen yeterli.'],
    ['Dünkü hâlinle yarış', 'Başkasına bakma. Geçen haftadan bir tekrar fazla yaptıysan kazanan sensin.'],
    ['Vazgeçmek yok', 'Zor gelen gün, en çok güçlendiğin gündür. Biraz daha dayan.'],
    ['Kendine söz verdin', 'Neden başladığını hatırla. O sebep hâlâ orada, sen de hâlâ yapabilirsin.'],
    ['Sonuç sabırla gelir', 'Değişim aynada hemen görünmez ama bedenin her antrenmanı hatırlar. Devam et.'],
    ['Güçlü bir gün olsun', 'Bugün kendin için bir şey yap. Yarım saat bile gününü değiştirir.'],
    ['Alışkanlık kazandırır', 'İstek her gün gelmez, alışkanlık gelir. Bugün de programına sadık kal.'],
  ], 'antrenman'],
  ['Antrenmana çağrı', '#c2410c', [
    ['Antrenman zamanı', 'Çantanı hazırla, suyunu al. Bugünkü programın uygulamada seni bekliyor.'],
    ['Bugün programında ne var?', 'Uygulamayı aç, bugünkü hareketlerine göz at ve güne planlı başla.'],
    ['Yarım saatin var mı?', 'Uzun bir antrenmana vaktin yoksa kısasını yap. Az, hiç yapmamaktan iyidir.'],
    ['İş çıkışı salonda görüşelim', 'Günün yorgunluğunu ağırlıkların başında bırak. Çıkarken daha dinç hissedeceksin.'],
    ['Isınmayı unutma', 'Antrenmandan önce 5 ile 10 dakika ısın. Hareketlerin daha rahat ve güvenli olur.'],
    ['Bugün bir set fazlası', 'Kendini iyi hissediyorsan sevdiğin bir harekete bir set ekle. Formunu bozmadan, acele etmeden.'],
    ['Antrenmanını işaretle', 'Bugün çalıştıysan “Gittim” demeyi unutma. Serin büyüsün, emeğin görünsün.'],
  ], 'antrenman'],
  ['Haftanın günleri', '#7c2fe0', [
    ['Yeni hafta, yeni başlangıç', 'Haftaya hareketle başla. Pazartesi yapılan antrenman bütün haftanın havasını belirler.'],
    ['Haftanın ortasındayız', 'Yarısını geride bıraktın. Kalan günler için programına bir göz at.'],
    ['Haftayı güçlü bitir', 'Hafta sonuna girmeden bir antrenman daha. Sonra gönül rahatlığıyla dinlen.'],
    ['Hafta sonu da hareket', 'Bugün salona gelemiyorsan açık havada yürü. 30 dakika yeter.'],
    ['Haftanı planla', 'Yeni haftada hangi günler çalışacağına şimdiden karar ver. Planlı olan daha kolay devam eder.'],
    ['Haftalık raporuna baktın mı?', 'Bu hafta kaç gün çalıştığını ve ne kadar kalori yaktığını raporunda görebilirsin.', 'rapor'],
  ], 'antrenman'],
  ['Özledik', '#2456f5', [
    ['Seni özledik', 'Bir süredir görüşemedik. Kaldığın yerden devam etmek için bugün güzel bir gün.'],
    ['Ara vermek bırakmak değildir', 'Herkes ara verir. Önemli olan geri dönmek. Hafif bir antrenmanla başla.'],
    ['Yerin hazır', 'Programın duruyor, salon burada. Sadece sen eksiksin.'],
    ['Yavaş yavaş dönelim', 'Uzun aradan sonra ağırlıkları biraz düşür. Bir iki haftada eski gücüne yaklaşırsın.'],
    ['Programın sana uymuyor mu?', 'Zor ya da sıkıcı geldiyse söyle, birlikte değiştirelim.'],
    ['Bir yerden başla', 'Kaçırdığın günleri düşünme. Bugünkü antrenman yeter.'],
  ], 'antrenman'],
  ['Beslenme ve su', '#08804f', [
    ['Suyunu içtin mi?', 'Bir bardak su al, sonra devam et. Antrenman günlerinde biraz daha fazla iç.'],
    ['Protein zamanı', 'Bugünkü öğünlerinde yumurta, yoğurt, et ya da baklagil var mı? Kasların bunlarla toparlanır.'],
    ['Yediklerini yaz', 'Öğünlerini uygulamaya eklemek bir dakikanı alır. Gün sonunda nerede olduğunu görürsün.'],
    ['Aç kalma, dengeli beslen', 'Hedefin ne olursa olsun öğün atlamak çözüm değil. Yeterince ye, düzenli çalış.'],
    ['Tabağına renk kat', 'Bugün öğününe bir porsiyon sebze ekle. Hem doyurur hem iyi gelir.'],
    ['Kaçamak yaptıysan dert etme', 'Bir öğün her şeyi bozmaz. Sıradaki öğünde düzenine dön, yeter.'],
  ], 'kalori'],
  ['Hareket ve dinlenme', '#0e7490', [
    ['Bugün kaç adım attın?', 'Kısa bir yürüyüşe çık, adımını uygulamaya yaz. Yaktığın kaloriyi gör.'],
    ['Biraz kalkıp hareket et', 'Uzun süredir oturuyorsan ayağa kalk, omuzlarını çevir, iki dakika yürü.'],
    ['Asansör yerine merdiven', 'Bugün küçük bir değişiklik yap. Bacakların teşekkür edecek.'],
    ['Dinlenmek de programın parçası', 'Kaslar dinlenirken güçlenir. Bugün mola günüyse gönül rahatlığıyla dinlen.'],
    ['Erken yat, güçlü kalk', 'İyi bir uyku en az antrenman kadar önemli. Bu gece telefonu biraz erken bırak.'],
    ['Esnemeye beş dakika ayır', 'Antrenman sonrası kısa bir esneme bedenini rahatlatır.'],
  ]],
  ['Pilates', '#a3216f', [
    ['Matını ser', 'Bugün 30 dakikanı kendine ayır. Pilates dersin uygulamada hazır.'],
    ['Nefesini unutma', 'Harekette zorlanırken ver, dönerken al. Doğru nefes hareketi kolaylaştırır.'],
    ['Duruşuna bak', 'Şu an nasıl oturuyorsun? Omuzlarını geriye al, boynunu uzat, karnını hafifçe topla.'],
    ['Yavaş yap, doğru yap', 'Pilateste hız değil kontrol önemlidir. Az tekrar, temiz hareket.'],
    ['Merkezin güçlensin', 'Karın ve sırt kasların günlük hayatta da seni taşır. Bugün onlara biraz vakit ayır.'],
  ], 'antrenman'],
  ['Tebrik', '#b45309', [
    ['Harika gidiyorsun', 'Emeğini görüyoruz. Aynı düzenle devam et.'],
    ['Bu hafta çok iyiydin', 'Programına sadık kaldın. Şimdi iyi bir dinlenmeyi hak ettin.'],
    ['Farkı görüyoruz', 'Hareketlerin her geçen gün daha düzgün. Tebrikler, böyle devam.'],
    ['Hepinizle gurur duyuyoruz', 'Salonda bu enerjiyi görmek çok güzel. Emeğinize sağlık.'],
    ['Aramıza hoş geldin', 'İlk adım en zoruydu, onu attın. Aklına takılan her şeyi bize sorabilirsin.'],
    ['İyi ki doğdun', 'Yeni yaşın sağlıkla, güçle ve bol hareketle geçsin.'],
  ]],
];
