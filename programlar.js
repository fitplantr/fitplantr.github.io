'use strict';
/* Hazır programlar: hedefe göre seçilen haftalık planlar.
   Hareketler kütüphanedeki İngilizce adlarıyla yazılır (hepsinin videosu vardır).
   Üye kendi programı için, yönetici de panelden üye için aynı ekranı kullanır. */
const HAZIR = (() => {
  const A = (title, minutes, ...h) => ({ title, type: 'strength', minutes, exercises: h.map(ex) });
  const K = (minutes, title = 'Kardiyo') => ({ title, type: 'cardio', minutes, exercises: [] });
  // bel fıtığı olanlar için: her hareket 2 tur, 8 tekrar
  const B = (title, ...h) => { const g = A(title, 20, ...h); g.exercises.forEach(e => { e.sets = 2; e.reps = 8; e.o = 1; }); return g; };
  const D = () => ({ title: 'Dinlenme', type: 'rest', minutes: 0, exercises: [] });
  // [kimlik, görünen ad, renk]
  const TURLER = [['hepsi', 'Tümü', '#d91a55'], ['yeni', 'Yeni başlayan', '#2456f5'], ['ver', 'Kilo verme', '#c2410c'], ['al', 'Kilo alma', '#7c2fe0'], ['form', 'Formda kalma', '#08804f'], ['ev', 'Evde', '#0e7490'], ['pilates', 'Pilates', '#6d2c63']];

  // gunler: Pazartesiden Pazara. hedef: profildeki kalori hedefi (cut: kilo verme, bulk: kilo alma)
  const LISTE = [
    { id: 'yeni-full', ad: 'Yeni Başlayan Full Body', tur: ['yeni'], seviye: 'Başlangıç', aciklama: 'Her gün bütün vücut çalışır. Hareketlerin çoğu makinede olduğu için öğrenmesi kolaydır.',
      not: 'İlk iki hafta hafif ağırlık seç, önce hareketi doğru yapmayı öğren.',
      gunler: [A('Full Body A', 50, '45 Degree Leg Press', 'Machine Chest Press', 'Wide Grip Lat Pulldown', 'Seated Leg Curl', 'Machine Shoulder Press', 'Crunches'), D(),
        A('Full Body B', 50, 'Goblet Squat', 'Chest Supported Machine Row', 'Incline Machine Chest Press', 'Glute Bridge', 'Machine Lateral Raise', 'Biceps Curl: Dumbbell'), D(),
        A('Full Body C', 50, 'Leg Extension', 'Dumbbell Romanian Deadlift', 'Machine Fly (Pec Deck)', 'Close Grip Seated Cable Row', 'Triceps Pushdown', 'Machine Crunch'), D(), D()] },
    { id: 'iki-gun', ad: 'Haftada 2 Gün Full Body', tur: ['yeni', 'form'], seviye: 'Başlangıç', aciklama: 'Vakti az olanlar için. İki antrenmanda bütün kas grupları çalışır.',
      not: 'İki antrenman arasında en az iki gün dinlen.',
      gunler: [A('Full Body A', 60, '45 Degree Leg Press', 'Machine Chest Press', 'Wide Grip Lat Pulldown', 'Seated Leg Curl', 'Machine Shoulder Press', 'Biceps Curl: Dumbbell', 'Crunches'), D(), D(),
        A('Full Body B', 60, 'Goblet Squat', 'Incline Dumbbell Press', 'Close Grip Seated Cable Row', 'Dumbbell Romanian Deadlift', 'Dumbbell Lateral Raise', 'Triceps Pushdown', 'Machine Calf Raise'), D(), D(), D()] },
    { id: 'ver-full', ad: 'Kilo Verme: Full Body + Kardiyo', tur: ['ver', 'yeni'], hedef: 'cut', seviye: 'Başlangıç', aciklama: 'Üç gün bütün vücut ağırlık, iki gün kardiyo. Yağ yakarken kasını korursun.',
      not: 'Kilo vermeyi asıl belirleyen beslenmedir. Günlük kalori hedefini Kalori ekranından takip et.',
      gunler: [A('Full Body A', 50, '45 Degree Leg Press', 'Machine Chest Press', 'Wide Grip Lat Pulldown', 'Seated Leg Curl', 'Machine Shoulder Press', 'Machine Crunch'), K(35),
        A('Full Body B', 50, 'Goblet Squat', 'Close Grip Seated Cable Row', 'Incline Dumbbell Press', 'Glute Bridge', 'Dumbbell Lateral Raise', 'Triceps Pushdown'), D(),
        A('Full Body C', 50, 'Lunges: Dumbbell', 'Dumbbell Romanian Deadlift', 'Machine Fly (Pec Deck)', 'Chest Supported Machine Row', 'Cable Biceps Curl', 'Crunches'), K(40), D()] },
    { id: 'ver-yogun', ad: 'Kilo Verme: 6 Gün', tur: ['ver'], hedef: 'cut', seviye: 'Orta', aciklama: 'Dört gün ağırlık (üst ve alt vücut), iki gün kardiyo. Düzenli spor yapanlar için.',
      not: 'Yorgun hissettiğin hafta bir kardiyo gününü dinlenmeye çevir.',
      gunler: [A('Üst Vücut A', 55, 'Bench Press: Dumbbell', 'Wide Grip Lat Pulldown', 'Machine Shoulder Press', 'Close Grip Seated Cable Row', 'Dumbbell Lateral Raise', 'Triceps Pushdown', 'Cable Biceps Curl'),
        A('Alt Vücut A', 55, 'Hack Squat', 'Romanian Dead Lift', 'Leg Extension', 'Seated Leg Curl', 'Machine Calf Raise', 'Machine Crunch'), K(45),
        A('Üst Vücut B', 55, 'Incline Machine Chest Press', 'Chest Supported Machine Row', 'Machine Fly (Pec Deck)', 'Pull Down: Underhand', 'Face Pull', 'Overhead Cable Triceps Extension', 'Alternating Dumbbell Biceps Curl'),
        A('Alt Vücut B', 55, '45 Degree Leg Press', 'Barbell Hip Thrust', 'Lunges: Dumbbell', 'Lying Leg Curl Machine', 'Seated Calf Raise using Machine', 'Hanging Leg Raise'), K(45), D()] },
    { id: 'al-full', ad: 'Kilo Alma: Full Body', tur: ['al'], hedef: 'bulk', seviye: 'Başlangıç ve orta', aciklama: 'Haftada üç gün büyük temel hareketler. Kas yapmaya yeni başlayanlar için yeterlidir.',
      not: 'Bütün setleri rahat tamamladığında bir sonraki antrenmanda ağırlığı biraz artır.',
      gunler: [A('Full Body A', 65, 'Barbell Squat', 'Bench Press: Barbell', 'Wide Grip Seated Cable Row', 'Seated Leg Curl', 'Dumbbell Lateral Raise', 'Biceps Curl: Barbell'), D(),
        A('Full Body B', 65, 'Deadlift', 'Seated Dumbbell Shoulder Press', 'Wide Grip Lat Pulldown', 'Leg Extension', 'Machine Fly (Pec Deck)', 'Triceps Pushdown'), D(),
        A('Full Body C', 65, '45 Degree Leg Press', 'Incline Dumbbell Press', 'Chest Supported Machine Row', 'Barbell Hip Thrust', 'Face Pull', 'Machine Calf Raise'), D(), D()] },
    { id: 'al-ustalt', ad: 'Kilo Alma: Üst ve Alt Vücut', tur: ['al'], hedef: 'bulk', seviye: 'Orta', aciklama: 'Haftada dört gün. Her kas grubu iki kez çalışır, araya dinlenme günleri girer.',
      not: 'Bütün setleri rahat tamamladığında bir sonraki antrenmanda ağırlığı biraz artır.',
      gunler: [A('Üst Vücut A', 65, 'Bench Press: Barbell', 'Wide Grip Seated Cable Row', 'Seated Dumbbell Shoulder Press', 'Wide Grip Lat Pulldown', 'Dumbbell Lateral Raise', 'Triceps Pushdown', 'Biceps Curl: Barbell'),
        A('Alt Vücut A', 60, 'Barbell Squat', 'Romanian Dead Lift', '45 Degree Leg Press', 'Seated Leg Curl', 'Machine Calf Raise', 'Hanging Leg Raise'), D(),
        A('Üst Vücut B', 65, 'Incline Dumbbell Press', 'T-Bar Rows', 'Machine Fly (Pec Deck)', 'Pull Down: Underhand', 'Face Pull', 'Overhead Cable Triceps Extension', 'Biceps Curl: Dumbbell (Hammer)'),
        A('Alt Vücut B', 60, 'Hack Squat', 'Barbell Hip Thrust', 'Leg Extension', 'Lying Leg Curl Machine', 'Seated Calf Raise using Machine', 'Machine Crunch'), D(), D()] },
    { id: 'al-icb', ad: 'Kilo Alma: İtiş, Çekiş, Bacak', tur: ['al'], hedef: 'bulk', seviye: 'İleri', aciklama: 'Haftada altı gün. En az bir yıldır düzenli çalışanlar için yoğun bir program.',
      not: 'Yeni başladıysan bunun yerine Full Body programlarından birini seç.',
      gunler: [A('İtiş A: Göğüs, Omuz, Triceps', 65, 'Bench Press: Barbell', 'Machine Shoulder Press', 'Incline Dumbbell Press', 'Dumbbell Lateral Raise', 'Triceps Pushdown', 'Overhead Cable Triceps Extension'),
        A('Çekiş A: Sırt, Biceps', 65, 'Wide Grip Lat Pulldown', 'T-Bar Rows', 'Close Grip Seated Cable Row', 'Face Pull', 'Biceps Curl: Barbell', 'Biceps Curl: Dumbbell (Hammer)'),
        A('Bacak A', 65, 'Barbell Squat', 'Romanian Dead Lift', '45 Degree Leg Press', 'Seated Leg Curl', 'Machine Calf Raise', 'Hanging Leg Raise'),
        A('İtiş B: Omuz, Göğüs, Triceps', 65, 'Standing Barbell Overhead Press', 'Incline Machine Chest Press', 'Machine Fly (Pec Deck)', 'Machine Lateral Raise', 'Dips (Parallel Bar)', 'Triceps Pushdown: Cable (Rope)'),
        A('Çekiş B: Sırt, Biceps', 65, 'Pull Ups', 'Chest Supported Machine Row', 'Straight Arm Cable Pulldown', 'Reverse Pec Deck Fly', 'Preacher Curl: Barbell', 'Cable Biceps Curl'),
        A('Bacak B', 65, 'Hack Squat', 'Barbell Hip Thrust', 'Leg Extension', 'Lying Leg Curl Machine', 'Seated Calf Raise using Machine', 'Machine Crunch'), D()] },
    { id: 'form-full', ad: 'Formda Kal: Full Body', tur: ['form'], hedef: 'maintain', seviye: 'Orta', aciklama: 'Üç gün bütün vücut, bir gün kardiyo. Kilosunu koruyup dinç kalmak isteyenler için.',
      not: 'Ağırlıkları son tekrarda zorlanacağın kadar seç.',
      gunler: [A('Full Body A', 55, 'Barbell Squat', 'Bench Press: Dumbbell', 'Close Grip Seated Cable Row', 'Dumbbell Lateral Raise', 'Cable Biceps Curl', 'Machine Crunch'), D(),
        A('Full Body B', 55, 'Dumbbell Romanian Deadlift', 'Machine Shoulder Press', 'Wide Grip Lat Pulldown', 'Leg Extension', 'Triceps Pushdown', 'Machine Calf Raise'), D(),
        A('Full Body C', 55, 'Lunges: Dumbbell', 'Incline Dumbbell Press', 'Chest Supported Machine Row', 'Seated Leg Curl', 'Face Pull', 'Hanging Leg Raise'), K(40), D()] },
    { id: 'kalca-bacak', ad: 'Kalça ve Bacak Ağırlıklı', tur: ['form'], seviye: 'Orta', aciklama: 'İki gün kalça ve bacak, bir gün üst vücut, bir gün bütün vücut.',
      not: 'Hip Thrust hareketinde yukarıda bir saniye bekleyip kalçanı sık.',
      gunler: [A('Kalça ve Arka Bacak', 60, 'Barbell Hip Thrust', 'Romanian Dead Lift', 'Bulgarian Split Squat', 'Seated Leg Curl', 'Cable Glute Kickback', 'Thigh Abductor'),
        A('Üst Vücut', 55, 'Machine Chest Press', 'Wide Grip Lat Pulldown', 'Machine Shoulder Press', 'Close Grip Seated Cable Row', 'Dumbbell Lateral Raise', 'Triceps Pushdown', 'Cable Biceps Curl'), D(),
        A('Kalça ve Ön Bacak', 60, '45 Degree Leg Press', 'Dumbbell Sumo Squat', 'Leg Extension', 'Glute Bridge', 'Thigh Adductor', 'Machine Calf Raise'), D(),
        A('Full Body', 55, 'Goblet Squat', 'Dumbbell Romanian Deadlift', 'Incline Dumbbell Press', 'Chest Supported Machine Row', 'Cable Glute Kickback', 'Crunches'), D()] },
    { id: 'bes-bolge', ad: 'Beş Günde Beş Bölge', tur: ['form', 'al'], seviye: 'Orta ve ileri', aciklama: 'Her gün bir bölgeye odaklanır. Haftada beş gün salona gidebilenler için.',
      not: 'Bir bölge hâlâ ağrıyorsa o günü bir gün sonraya kaydır.',
      gunler: [A('Göğüs', 55, 'Bench Press: Barbell', 'Incline Dumbbell Press', 'Machine Fly (Pec Deck)', 'Low To High Cable Fly', 'Push Up: Body Weight'),
        A('Sırt', 55, 'Wide Grip Lat Pulldown', 'T-Bar Rows', 'Close Grip Seated Cable Row', 'Straight Arm Cable Pulldown', 'Hyperextensions'),
        A('Bacak', 60, 'Barbell Squat', 'Romanian Dead Lift', 'Leg Extension', 'Seated Leg Curl', 'Machine Calf Raise'),
        A('Omuz ve Karın', 50, 'Seated Dumbbell Shoulder Press', 'Dumbbell Lateral Raise', 'Reverse Pec Deck Fly', 'Hanging Leg Raise', 'Plank'),
        A('Kol', 50, 'Biceps Curl: Barbell', 'Triceps Pushdown', 'Biceps Curl: Dumbbell (Hammer)', 'Overhead Cable Triceps Extension', 'Cable Biceps Curl'), D(), D()] },
    { id: 'ev-aletsiz', ad: 'Evde Aletsiz Başlangıç', tur: ['ev', 'yeni', 'form'], seviye: 'Başlangıç', aciklama: 'Hiçbir alet gerekmez. Üç kısa antrenman ve bir yürüyüş, yer minderi yeterli.',
      not: 'Hareketleri yavaş ve kontrollü yap. Zorlanırsan tekrar sayısını azalt.',
      gunler: [A('Bütün Vücut A', 30, 'Bodyweight Squat', 'Knee Push Up', 'Glute Bridge', 'Dead Bug', 'Plank'), D(),
        A('Bütün Vücut B', 30, 'Side Lunge', 'Knee Push Up', 'Glute Bridge', 'Crunches', 'Side Plank'), K(30, 'Tempolu Yürüyüş'),
        A('Bütün Vücut C', 30, 'Bodyweight Squat', 'Bench Dips', 'Side Lunge', 'Bent Knee Hip Raise', 'Plank'), D(), D()] },
    { id: 'ev-yag', ad: 'Evde Yağ Yakma', tur: ['ev', 'ver'], hedef: 'cut', seviye: 'Başlangıç ve orta', aciklama: 'Aletsiz ve tempolu. Dört gün evde antrenman, bir gün uzun yürüyüş.',
      not: 'Hareketler arasında kısa dinlen, nabzın yüksek kalsın.',
      gunler: [A('Tempolu Bütün Vücut', 35, 'Jumping Jack', 'Bodyweight Squat', 'Knee Push Up', 'Mountain Climber', 'Crunches'), A('Kalça ve Karın', 35, 'Glute Bridge', 'Side Lunge', 'Flutter Kick', 'Russian Twist', 'Plank'), D(),
        A('Tempolu Bacak', 35, 'Jumping Jack', 'Bodyweight Squat', 'Side Lunge', 'Glute Bridge', 'Mountain Climber'), A('Üst Vücut ve Karın', 35, 'Knee Push Up', 'Bench Dips', 'Mountain Climber', 'Bent Knee Hip Raise', 'Side Plank'), K(45, 'Tempolu Yürüyüş'), D()] },
    { id: 'ev-dambil', ad: 'Evde Dambılla', tur: ['ev', 'yeni'], seviye: 'Başlangıç', aciklama: 'Bir çift dambıl yeter. Üç gün bütün vücut, iki gün tempolu yürüyüş.',
      not: 'Dambılın hafif geliyorsa hareketi yavaşlat, inerken üçe kadar say.',
      gunler: [A('Full Body A', 40, 'Goblet Squat', 'Knee Push Up', 'Bent Over Dumbbell Row', 'Glute Bridge', 'Dumbbell Lateral Raise', 'Crunches'), K(30, 'Tempolu Yürüyüş'),
        A('Full Body B', 40, 'Dumbbell Romanian Deadlift', 'Lunges: Dumbbell', 'Knee Push Up', 'Biceps Curl: Dumbbell', 'Triceps Extension: Dumbbell (Standing)', 'Russian Twist'), D(),
        A('Full Body C', 40, 'Dumbbell Sumo Squat', 'Bent Over Dumbbell Row', 'Bent Over Dumbbell Reverse Fly', 'Glute Bridge', 'Standing Dumbbell Calf Raise', 'Bent Knee Hip Raise'), K(30, 'Tempolu Yürüyüş'), D()] },
    { id: 'pil-bas', ad: 'Pilates Başlangıç', tur: ['pilates', 'yeni'], seviye: 'Başlangıç', aciklama: 'Yalnız bir yer minderi yeter. Üç kısa ders, temel hareketler ve doğru nefes.',
      not: 'Tekrar sayısından çok yavaş ve kontrollü çalışmak önemlidir. Belin mindere yapışık kalsın.',
      gunler: [A('Pilates: Temel Karın', 30, 'Pilates Cat Cow Stretch', 'Pilates Chest Lift', 'Pilates Toe Taps', 'Pilates Single Leg Circle', 'Pilates Single Leg Stretch', 'Pilates Spine Stretch Forward', 'Pilates Mermaid'), D(),
        A('Pilates: Kalça ve Sırt', 30, 'Pilates Cat Cow Stretch', 'Pilates Pelvic Curl', 'Pilates Clamshell', 'Pilates Side Leg Lift', 'Pilates Donkey Kick', 'Pilates Bird Dog', 'Pilates Swan'), D(),
        A('Pilates: Bütün Vücut', 30, 'Pilates Standing Roll Down', 'Pilates Hundred', 'Pilates Toe Taps', 'Pilates Clamshell', 'Pilates Bird Dog', 'Pilates Spine Twist', 'Pilates Mermaid'), D(), D()] },
    // bel: yalnız app.js'deki BEL hareketleri; ayrıntısında bel uyarısı çıkar, yeni üyeye kendiliğinden önerilmez
    { id: 'pil-bel', ad: 'Pilates: Bel Fıtığı Olanlar', bel: true, tur: ['pilates', 'yeni'], seviye: 'Başlangıç', aciklama: 'Üç kısa ders ve iki rahat yürüyüş. Belini düz tutan hareketlerle karnını, kalçanı ve sırtını güçlendirir.',
      not: 'İlk iki hafta bir tur yeter. Ertesi gün ağrın artmıyorsa iki tura çık. Yürüyüşü düz yolda, rahat konuşabildiğin hızda yap.',
      gunler: [B('Pilates: Bel Dostu A', 'Pilates Toe Taps', 'Pilates Clamshell', 'Glute Bridge', 'Pilates Side Leg Lift', 'Pilates Bird Dog'), K(20, 'Rahat Yürüyüş'),
        B('Pilates: Bel Dostu B', 'Pilates Toe Taps', 'Glute Bridge', 'Pilates Clamshell', 'Pilates Fire Hydrant', 'Pilates Bird Dog'), D(),
        B('Pilates: Bel Dostu C', 'Glute Bridge', 'Pilates Side Leg Lift', 'Pilates Side Kick', 'Pilates Donkey Kick', 'Dead Bug'), K(20, 'Rahat Yürüyüş'), D()] },
    { id: 'pil-durus', ad: 'Pilates: Duruş ve Esneklik', tur: ['pilates', 'yeni', 'form'], seviye: 'Başlangıç', aciklama: 'Haftada iki sakin ders ve iki yürüyüş. Bütün gün oturanlar için omurgayı açan hareketler.',
      not: 'Hiçbir hareket ağrı vermemeli. Gerildiğini hissettiğin yerde dur, zorlama.',
      gunler: [A('Pilates: Omurga', 25, 'Pilates Standing Roll Down', 'Pilates Cat Cow Stretch', 'Pilates Spine Stretch Forward', 'Pilates Spine Twist', 'Pilates Swan', 'Pilates Mermaid'), K(30, 'Tempolu Yürüyüş'), D(),
        A('Pilates: Duruş', 25, 'Pilates Cat Cow Stretch', 'Pilates Bird Dog', 'Pilates Swimming', 'Pilates Toe Taps', 'Pilates Saw', 'Pilates Mermaid'), D(), K(40, 'Tempolu Yürüyüş'), D()] },
    { id: 'pil-ver', ad: 'Pilates ve Yürüyüş: Kilo Verme', tur: ['pilates', 'ver'], hedef: 'cut', seviye: 'Başlangıç ve orta', aciklama: 'Üç gün pilates, üç gün tempolu yürüyüş. Yürüyüş kalori yaktırır, pilates vücudunu sıkılaştırır.',
      not: 'Kilo vermeyi asıl belirleyen beslenmedir. Günlük kalori hedefini Kalori ekranından takip et.',
      gunler: [A('Pilates: Karın', 35, 'Pilates Hundred', 'Pilates Roll Up', 'Pilates Single Leg Stretch', 'Pilates Double Leg Stretch', 'Pilates Criss Cross', 'Pilates Toe Taps', 'Pilates Spine Stretch Forward'), K(40, 'Tempolu Yürüyüş'),
        A('Pilates: Kalça ve Bacak', 35, 'Pilates Pelvic Curl', 'Pilates Shoulder Bridge', 'Pilates Side Kick', 'Pilates Side Leg Lift', 'Pilates Clamshell', 'Pilates Donkey Kick', 'Pilates Fire Hydrant'), K(40, 'Tempolu Yürüyüş'),
        A('Pilates: Bütün Vücut', 35, 'Pilates Hundred', 'Pilates Single Leg Circle', 'Pilates Single Leg Stretch', 'Pilates Bird Dog', 'Pilates Swimming', 'Pilates Shoulder Bridge', 'Pilates Mermaid'), K(50, 'Tempolu Yürüyüş'), D()] },
    { id: 'pil-siki', ad: 'Pilates: Karın ve Kalça', tur: ['pilates', 'form'], seviye: 'Orta', aciklama: 'Haftada dört ders. İkisi karın, ikisi kalça ve bacak ağırlıklı.',
      not: 'Hareketleri art arda, arada uzun durmadan yap. Bir ders ortalama 40 dakika sürer.',
      gunler: [A('Pilates: Karın', 40, 'Pilates Hundred', 'Pilates Roll Up', 'Pilates Rolling Like a Ball', 'Pilates Single Leg Stretch', 'Pilates Double Leg Stretch', 'Pilates Scissors', 'Pilates Criss Cross', 'Pilates Spine Stretch Forward'),
        A('Pilates: Kalça ve Bacak', 40, 'Pilates Pelvic Curl', 'Pilates Shoulder Bridge', 'Pilates Side Kick', 'Pilates Side Leg Lift', 'Pilates Clamshell', 'Pilates Donkey Kick', 'Pilates Single Leg Kick', 'Pilates Mermaid'), D(),
        A('Pilates: Karın ve Bel', 40, 'Pilates Hundred', 'Pilates Double Leg Lower Lift', 'Pilates Corkscrew', 'Pilates Single Leg Circle', 'Pilates Swan', 'Pilates Swimming', 'Pilates Saw', 'Pilates Seal'),
        A('Pilates: Kalça ve Denge', 40, 'Pilates Bird Dog', 'Pilates Shoulder Bridge', 'Pilates Thigh Stretch', 'Pilates Kneeling Side Kick', 'Pilates Fire Hydrant', 'Pilates Leg Pull Front', 'Pilates Side Bend', 'Pilates Mermaid'), D(), D()] },
    { id: 'pil-kalca', ad: 'Pilates: Kalça ve Bacak', tur: ['pilates', 'form'], seviye: 'Orta', aciklama: 'Üç gün pilates, bir gün yürüyüş. Derslerin çoğu kalça, yan kalça ve bacak için.',
      not: 'Hareketi hızla değil kasını sıkarak yap. İki bacağı da aynı sayıda çalıştır.',
      gunler: [A('Pilates: Yan Kalça', 40, 'Pilates Pelvic Curl', 'Pilates Clamshell', 'Pilates Side Leg Lift', 'Pilates Side Kick', 'Pilates Kneeling Side Kick', 'Pilates Fire Hydrant', 'Pilates Side Bend', 'Pilates Mermaid'), D(),
        A('Pilates: Kalça ve Arka Bacak', 40, 'Pilates Cat Cow Stretch', 'Pilates Pelvic Curl', 'Pilates Shoulder Bridge', 'Pilates Donkey Kick', 'Pilates Single Leg Kick', 'Pilates Double Leg Kick', 'Pilates Leg Pull Back', 'Pilates Spine Stretch Forward'), D(),
        A('Pilates: Bacak ve Karın', 40, 'Pilates Hundred', 'Pilates Chest Lift', 'Pilates Criss Cross', 'Pilates Single Leg Circle', 'Pilates Thigh Stretch', 'Pilates Shoulder Bridge', 'Pilates Bird Dog', 'Pilates Swan'), K(40, 'Tempolu Yürüyüş'), D()] },
    { id: 'pil-ileri', ad: 'Pilates İleri Seviye', tur: ['pilates', 'form'], seviye: 'İleri', aciklama: 'Haftada beş ders, zor hareketler ve akıcı geçişler. Düzenli pilates yapanlar için.',
      not: 'Yeni başladıysan önce Pilates Başlangıç programını dört hafta uygula. Boynunda ya da belinde ağrı varsa Geriye Katlanma, Çakı, Havada Makas ve Havada Bisiklet hareketlerini atla.',
      gunler: [A('Pilates: Klasik Akış', 50, 'Pilates Hundred', 'Pilates Roll Up', 'Pilates Roll Over', 'Pilates Single Leg Circle', 'Pilates Rolling Like a Ball', 'Pilates Single Leg Stretch', 'Pilates Double Leg Stretch', 'Pilates Scissors', 'Pilates Open Leg Rocker', 'Pilates Spine Stretch Forward'),
        A('Pilates: Kalça ve Bacak', 45, 'Pilates Pelvic Curl', 'Pilates Scissors In Air', 'Pilates Bicycle In Air', 'Pilates Shoulder Bridge', 'Pilates Side Kick', 'Pilates Kneeling Side Kick', 'Pilates Thigh Stretch', 'Pilates Leg Pull Back'),
        A('Pilates: Güçlü Karın', 45, 'Pilates Hundred', 'Pilates Neck Pull', 'Pilates Criss Cross', 'Pilates Corkscrew', 'Pilates Teaser', 'Pilates Hip Twist', 'Pilates Jackknife', 'Pilates Saw', 'Pilates Spine Twist'), D(),
        A('Pilates: Sırt ve Denge', 45, 'Pilates Cat Cow Stretch', 'Pilates Swan', 'Pilates Single Leg Kick', 'Pilates Double Leg Kick', 'Pilates Swimming', 'Pilates Rocking', 'Pilates Leg Pull Front', 'Pilates Side Bend', 'Pilates Mermaid'),
        A('Pilates: Tam Ders', 60, 'Pilates Standing Roll Down', 'Pilates Hundred', 'Pilates Roll Up', 'Pilates Double Leg Stretch', 'Pilates Double Leg Lower Lift', 'Pilates Teaser', 'Pilates Side Kick', 'Pilates Swimming', 'Pilates Leg Pull Front', 'Pilates Push Up', 'Pilates Seal', 'Pilates Mermaid'), D()] },
    { id: 'pil-salon', ad: 'Salon ve Pilates', tur: ['pilates', 'form'], hedef: 'maintain', seviye: 'Başlangıç ve orta', aciklama: 'İki gün salonda ağırlık, iki gün pilates. Hem güçlenmek hem esnek kalmak isteyenler için.',
      not: 'Pilates günlerini evde de yapabilirsin, yalnız yer minderi gerekir.',
      gunler: [A('Salon: Bacak ve Kalça', 50, '45 Degree Leg Press', 'Barbell Hip Thrust', 'Seated Leg Curl', 'Cable Glute Kickback', 'Thigh Abductor', 'Machine Calf Raise'),
        A('Pilates: Karın', 35, 'Pilates Hundred', 'Pilates Roll Up', 'Pilates Single Leg Stretch', 'Pilates Criss Cross', 'Pilates Toe Taps', 'Pilates Spine Twist', 'Pilates Mermaid'), D(),
        A('Salon: Üst Vücut', 50, 'Wide Grip Lat Pulldown', 'Machine Chest Press', 'Close Grip Seated Cable Row', 'Machine Shoulder Press', 'Dumbbell Lateral Raise', 'Triceps Pushdown'),
        A('Pilates: Kalça ve Esneme', 35, 'Pilates Pelvic Curl', 'Pilates Shoulder Bridge', 'Pilates Clamshell', 'Pilates Side Kick', 'Pilates Bird Dog', 'Pilates Swan', 'Pilates Cat Cow Stretch'), D(), D()] },
  ];
  const kopya = x => JSON.parse(JSON.stringify(x));
  const haftasi = p => [{ days: Object.fromEntries(p.gunler.map((g, j) => [(j + 1) % 7, kopya(g)])) }];
  const renk = p => TURLER.find(t => t[0] === p.tur[0])[2];
  const ayni = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // haftaların yalnız içeriğini karşılaştırır (alanların sırası sunucudan farklı gelebilir)
  const oz = weeks => weeks.map(w => [0, 1, 2, 3, 4, 5, 6].map(i => { const g = w.days[i] || REST; return [g.title, g.type, g.minutes, (g.exercises || []).map(e => e.o ? [e.name, e.sets, e.reps] : e.name)]; }));
  const suanki = weeks => LISTE.find(p => ayni(oz(haftasi(p)), oz(weeks)));

  /* Programı toptan değiştirir. Eskisi, son kullanıldığı günle birlikte S.gecmis'e girer; böylece
     raporlar eski günleri o günkü programla gösterir. Bugün işaretlendiyse yeni program yarın başlar. */
  function gec(weeks, rotStart) {
    const son = S.log[todayKey()]?.status ? todayKey() : keyOf(addDays(new Date(), -1)), g = S.gecmis || [];
    if (!g.some(x => x.son >= son)) S.gecmis = [...g, { son, weeks: S.weeks, rotStart: S.rotStart }].slice(-12);
    S.weeks = kopya(weeks); S.rotStart = rotStart || keyOf(startOfWeek(new Date()));
  }
  const onceki = () => { const g = (S.gecmis || []).at(-1); return g && !ayni(oz(g.weeks), oz(S.weeks)) ? g : null; };

  /* ---------- ekranlar ----------
     k: { kisi, veri, uygula(f), geri } yönetici bir üye için açtıysa; yoksa üye kendi programını seçiyordur.
     veri: üyenin kayıtları (yalnız okunur). uygula: f'yi üyenin kayıtları üzerinde çalıştırıp sunucuya yazar. */
  let k = null, tur = 'hepsi', secili = null, ilk = null; // ilk: yeni üyenin kurulumunda seçilen programı alan işlev (basla.js)
  const veri = () => k ? k.veri() : S;
  const ustte = f => { const ben = S; S = veri(); try { return f(); } finally { S = ben; } };
  const gunSayisi = (p, t) => p.gunler.filter(g => g.type === t).length;
  const pilGun = p => p.gunler.filter(pilatesMi).length;
  const ozet = p => [gunSayisi(p, 'strength') - pilGun(p) ? `${gunSayisi(p, 'strength') - pilGun(p)} gün ağırlık` : '', pilGun(p) ? `${pilGun(p)} gün pilates` : '', gunSayisi(p, 'cardio') ? `${gunSayisi(p, 'cardio')} gün kardiyo` : '', p.seviye].filter(Boolean).join(' · ');
  const serit = p => `<div class="hserit" aria-hidden="true">${p.gunler.map((g, j) => `<i class="${g.type}">${DAY_SHORT[(j + 1) % 7]}</i>`).join('')}</div>`;

  function ac(kim) {
    ilk = null; k = kim || null; const g = veri().profile.goal;
    tur = g === 'cut' ? 'ver' : g === 'bulk' ? 'al' : 'hepsi'; liste();
  }
  // kurulumdan açılır: id verilirse o programın ayrıntısı, verilmezse bütün liste
  function incele(id, f) { ac(); ilk = f; if (id) detay(id); else { tur = 'hepsi'; liste(); } }
  const kartCiz = (p, etiket = '', islem = 'hsec') => `<button class="hkart" style="--c:${renk(p)}" data-act="${islem}" data-id="${p.id}">
        <span class="hbas"><b>${esc(p.ad)}</b>${etiket ? `<em>${etiket}</em>` : ''}</span><small>${ozet(p)}</small><span class="hac">${esc(p.aciklama)}</span>${serit(p)}</button>`;
  function liste() {
    const su = suanki(veri().weeks), on = ustte(onceki);
    openSheet(`<div class="grab"></div>${k ? `<p class="muted small" style="margin:0">${esc(k.kisi)}</p>` : ''}
      <div class="row between" style="margin-bottom:12px"><h2 style="margin:0">Hazır programlar</h2><button class="btn sm" data-act="${k ? 'ugeri' : 'close'}">${k ? '‹ Geri' : 'Kapat'}</button></div>
      <div class="chips" style="margin-bottom:14px">${TURLER.map(([id, ad, c]) => `<button class="chip ${tur === id ? 'on' : ''}" style="--c:${c}" aria-pressed="${tur === id}" data-act="htur" data-v="${id}">${ad}</button>`).join('')}</div>
      ${on && !ilk ? `<button class="btn block" style="margin-bottom:12px" data-act="honceki">Önceki programa dön</button>` : ''}
      <div class="hliste">${LISTE.filter(p => tur === 'hepsi' || p.tur.includes(tur)).map(p => kartCiz(p, su === p && !ilk ? 'Kullanılıyor' : '')).join('')}</div>`, k?.geri);
  }
  function detay(id) {
    const p = secili = LISTE.find(x => x.id === id), v = veri(), su = suanki(v.weeks) === p && !ilk, farkli = !ilk && p.hedef && v.profile.goal !== p.hedef;
    const kcal = () => ustte(() => { const eski = S.profile; S.profile = { ...eski, goal: p.hedef }; try { return targetKcal(); } finally { S.profile = eski; } });
    openSheet(`<div class="grab"></div>${k ? `<p class="muted small" style="margin:0">${esc(k.kisi)}</p>` : ''}
      <div class="row between" style="margin-bottom:4px"><h2 style="margin:0">${esc(p.ad)}</h2><button class="btn sm" data-act="hliste">‹ Geri</button></div>
      <p class="muted small" style="margin:0 0 10px">${ozet(p)}</p><p style="margin:0 0 10px">${esc(p.aciklama)}</p>
      <p class="note" style="margin:0 0 14px">${esc(p.not)}</p>${p.bel ? BEL_NOT : ''}
      ${haftaKartlari(0, '', { weeks: haftasi(p) })}
      <p class="muted small">${setNotu(p.gunler)} Uyguladıktan sonra her günü değiştirebilirsin. Genel bir öneridir; sağlık sorunun, sakatlığın ya da hamileliğin varsa önce doktoruna danış.</p>
      ${farkli ? k ? '<p class="note" style="margin:0 0 12px">Üyenin kalori hedefi bununla değişmez. Üye hedefini Ayarlar’daki profilinden seçer.</p>'
        : `<label class="hkal"><input type="checkbox" id="hKalori" checked><span>Günlük kalori hedefimi de buna göre ayarla: <b>${fmt(kcal())} kcal</b></span></label>` : ''}
      <div class="pickfoot"><button class="btn block primary" data-act="huygula" ${su ? 'disabled' : ''}>${su ? 'Bu program kullanılıyor' : ilk ? 'Bu programı seç' : 'Bu programı uygula'}</button></div>`, liste, k ? 2 : 1);
  }
  async function uygula(t, f, ad) {
    if (!confirm(`${ad} uygulansın mı? ${k ? 'Üyenin şu anki' : 'Şu anki'} programının yerine geçer. Geçmiş kayıtlar silinmez.`)) return;
    if (!k) { f(); progWeek = null; save(); closeSheet(); render(); toast(S.log[todayKey()]?.status ? 'Yeni programın yarın başlıyor' : 'Yeni programın hazır'); return; }
    const kim = k; t.disabled = true;
    const oldu = await kim.uygula(f);
    if (!t.isConnected) return;
    if (oldu) kim.geri(); else t.disabled = false;
  }
  function tikla(a, t) {
    switch (a) {
      case 'hazir': ac(); return true;
      case 'htur': tur = t.dataset.v; liste(); return true;
      case 'hbel': ac(); tur = 'pilates'; detay('pil-bel'); return true; // kütüphanedeki bel fıtığı bölümünden
      case 'hsec': detay(t.dataset.id); return true;
      case 'hliste': liste(); return true;
      case 'huygula': if (ilk) { const f = ilk; ilk = null; f(secili); return true; } else { const p = secili, kal = !k && $('#hKalori')?.checked; uygula(t, () => { gec(haftasi(p)); if (kal) S.profile = { ...S.profile, goal: p.hedef }; }, `“${p.ad}”`); return true; }
      case 'honceki': { const o = ustte(onceki); uygula(t, () => gec(o.weeks, o.rotStart), 'Önceki program'); return true; }
    }
    return false;
  }
  return { LISTE, ac, gec, tikla, haftasi, suanki, incele, kartCiz };
})();
