'use strict';
/* FitPlan — kişisel antrenman, devam takibi, kalori ve rapor uygulaması.
   Kayıtlar önce telefona yazılır, uyelik.js bunları üyenin hesabına gönderir. */

// ---------- sabitler ----------
const DAY_NAMES = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const DAY_SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const ICS_DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const MET = { strength: 3.5, pilates: 3.0, cardio: 5.5, rahat: 2.8 }; // set araları dahil bütün antrenmanın ortalaması
const TYPE_COLOR = { cardio: '#0e7490', rest: '#6a6787' };
const STRENGTH_COLORS = ['#d91a55', '#2456f5', '#08804f', '#c2410c', '#7c2fe0', '#0e7490', '#a3216f'];
// her kas grubunun kendi rengi (kütüphane, etiketler, hareket sayfası)
const GROUP_COLOR = { 'Göğüs': '#d91a55', 'Omuz': '#c2410c', 'Sırt': '#2456f5', 'Biceps': '#7c2fe0', 'Triceps': '#a3216f', 'Bacak': '#08804f', 'Karın': '#96600a', 'Pilates': '#6d2c63', 'Kardiyo': '#0e7490' };
const gc = g => GROUP_COLOR[g] || '#d91a55';
const parlak = r => `oklch(from ${r} var(--yl) c h)`; // yazı için aynı rengin temaya uygun tonu

const ex = (name) => ({ name, sets: 3, reps: 8, lastFailure: true });
// yeni hesap boş haftayla başlar; programını üye (basla.js) ya da yönetici seçer
const bosHafta = () => ({ days: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(i => [i, { title: 'Dinlenme', type: 'rest', minutes: 0, exercises: [] }])) });
const programsiz = weeks => weeks.every(w => Object.values(w.days).every(g => g.type === 'rest'));

// ---------- simgeler ----------
const I = {
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3.1 4.5 6.7 4.5c2.1 0 3.7 1.2 5.3 3 1.6-1.8 3.2-3 5.3-3 3.6 0 5.8 3.7 4.3 7.2C19.5 16.4 12 21 12 21z"/></svg>',
  yt: '<svg viewBox="0 0 24 24"><rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.5v5l4.5-2.5z" fill="currentColor"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 3v12M7 8l5-5 5 5M5 14v5h14v-5"/></svg>',
  cal: '<svg viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/></svg>',
  bell: '<svg viewBox="0 0 24 24"><path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9zM10 20a2 2 0 0 0 4 0"/></svg>',
};

// ---------- durum ----------
const defaultState = () => ({
  tanit: true, // ilk açılıştaki adım adım kurulum henüz bitmedi
  profile: { sex: 'm', age: 30, height: 178, weight: 80, activity: 1.375, goal: 'maintain' },
  weeks: [bosHafta()],
  rotStart: null, // döngünün 1. haftasının pazartesi tarihi
  log: {},
  settings: { notify: false, remindTime: '18:00', lastNotified: '' },
});
let S = defaultState();
// kayıtlı veriyi eksiksiz hale getirir (eski tek haftalık kayıtları da taşır)
function hazirla(d) {
  const def = defaultState(); if (!d || typeof d !== 'object') d = {};
  const weeks = Array.isArray(d.weeks) && d.weeks.length ? d.weeks : [{ days: d.program || def.weeks[0].days }];
  const out = { ...def, ...d, profile: { ...def.profile, ...d.profile }, settings: { ...def.settings, ...d.settings }, weeks, log: d.log || {} };
  delete out.program;
  if (!('tanit' in d)) out.tanit = !d.profile; // eski hesaplar kurulumu görmez; yalnız programı hazırlanmış yeni üye görür
  if (!out.rotStart) out.rotStart = keyOf(startOfWeek(new Date()));
  return out;
}
function save() { UYE.degisti(); }

// ---------- yardımcılar ----------
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const todayKey = () => keyOf(new Date());
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const startOfWeek = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); return addDays(x, -((x.getDay() + 6) % 7)); };
const fmt = n => Math.round(n).toLocaleString('tr-TR');
const fmtDate = d => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };

function dayLog(k, create = false) {
  if (!S.log[k] && create) S.log[k] = { status: null, cardioMin: 0, burned: null, food: [], minutes: null };
  return S.log[k];
}
// ---------- haftalık döngü ----------
const weekName = w => `${w + 1}. Hafta`;
// program toptan değişince eskisi S.gecmis'te kalır: [{ son: 'son kullanıldığı gün', weeks, rotStart }] (programlar.js yazar)
const programi = d => (S.gecmis || []).find(g => keyOf(d) <= g.son) || S;
function weekIdx(d, pr = S) { // bu tarih döngünün kaçıncı haftasına düşüyor
  const n = pr.weeks.length; if (n < 2) return 0;
  const diff = Math.round((startOfWeek(d) - fromKey(pr.rotStart)) / (7 * 864e5));
  return ((diff % n) + n) % n;
}
const REST = { type: 'rest', title: 'Dinlenme', minutes: 0, exercises: [] };
const planOf = (w, i, pr = S) => pr.weeks[w]?.days[i] || REST;
const planFor = d => { const pr = programi(d); return planOf(weekIdx(d, pr), d.getDay(), pr); };
function dayColor(i, w = weekIdx(new Date()), pr = S) {
  const p = planOf(w, i, pr);
  if (p.type !== 'strength') return TYPE_COLOR[p.type];
  const order = [1, 2, 3, 4, 5, 6, 0].filter(j => planOf(w, j, pr).type === 'strength');
  return STRENGTH_COLORS[order.indexOf(i) % STRENGTH_COLORS.length];
}
const colorFor = d => { const pr = programi(d); return dayColor(d.getDay(), weekIdx(d, pr), pr); };
function setCurrentWeek(w) { // bu haftayı w. hafta yapacak şekilde döngü başlangıcını kaydır
  S.rotStart = keyOf(addDays(startOfWeek(new Date()), -7 * w));
}
const typeName = t => t === 'strength' ? 'Ağırlık' : t === 'cardio' ? 'Kardiyo' : 'Dinlenme';
// pilates günü kayıtta ağırlık günüyle aynı türdür; hareketlerinin hepsi pilatesse öyle adlandırılır
const pilatesMi = p => { const l = p.type === 'strength' ? p.exercises.map(e => ANIM.find(e.name)) : []; return l.some(d => d?.group === 'Pilates') && l.every(d => d?.group === 'Pilates' || BEL[d?.id]); };
// Bel fıtığı olanlar için pilates grubu: omurga baştan sona düz kalır; öne bükülme, dönme ve geriye fazla açılma yoktur. Sıra kolaydan zora.
// Köprü ile Dead Bug başka gruptadır ama minderde yapılır. Yanındaki söz hareketin "Dikkat" kutusunda görünür.
const BEL = {
  pilParmak: 'Belinin doğal boşluğunu koru. Boşluk değişiyorsa ayağını daha az indir.',
  pilIstiridye: 'Karnını hafifçe sık, belin geriye dönmesin.',
  gluteBridge: 'Kalçanı tek parça kaldır, tepede belini çukurlaştırma.',
  pilYanKaldir: 'Bacağını az kaldır, belin yana bükülmesin.',
  pilKusKopek: 'Önce yalnız bacağını uzat. Sırtın kıpırdamıyorsa kolunu da ekle.',
  pilYanAcis: 'Bacağını az aç, leğen kemiğin dönmesin.',
  pilEsek: 'Uyluğunu sırt hizandan yukarı kaldırma, belin çukurlaşmasın.',
  pilYanTekme: 'Bacağını öne az götür, belin yuvarlanmasın. Bacağında çekme ya da karıncalanma olursa bırak.',
  deadBug: 'Bacağını yüksekte tut. Belin oynuyorsa kolunu sabit bırakıp yalnız bacağınla yap.',
};
const yakimTuru = p => pilatesMi(p) ? 'pilates' : p.type === 'cardio' && p.title === 'Rahat Yürüyüş' ? 'rahat' : p.type; // MET değerinin adı
const gunAdi = p => pilatesMi(p) ? 'Pilates' : typeName(p.type);
// ---------- set ve tekrar ----------
// Hareketin kaydında `o` varsa sayıları üye ya da yönetici seçmiştir; yoksa hareketin türüne göre önerilen kullanılır.
const SURELI = new Set(['Plank', 'Side Plank', 'Jump Rope', 'Jumping Jack', 'Mountain Climber', 'High Knees', 'Battle Ropes', 'Heavy Bag Boxing', 'Wall Sit', 'Hollow Hold']); // tekrarla değil saniyeyle yapılanlar
// kardiyo aletleri dakikayla yapılır: önerilen süre
const DAKIKALI = { 'Kardiyo': 30, 'Stationary Bike': 20, 'Elliptical Trainer': 20, 'Rowing Machine': 10, 'Treadmill Running': 20, 'Incline Treadmill Walk': 30, 'Stair Climber': 15, 'Stepper Machine': 15, 'Recumbent Bike': 20, 'Spin Bike': 20, 'Assault Air Bike': 10, 'Ski Erg': 10 };
const birimAdi = en => DAKIKALI[en] ? 'dk' : SURELI.has(en) ? 'sn' : 'tekrar';
function onerilen(ad) {
  const d = ANIM.find(ad), pil = d?.group === 'Pilates', rAd = birimAdi(d?.en), dk = rAd === 'dk';
  return { s: dk ? 1 : pil ? 2 : 3, r: dk ? DAKIKALI[d.en] : d?.en === 'Pilates Hundred' ? 100 : rAd === 'sn' ? 30 : pil ? 10 : 8, sAd: pil ? 'tur' : 'set', rAd };
}
const setBilgi = e => ({ ...onerilen(e.name), ...(e.o ? { s: num(e.sets), r: num(e.reps) } : {}) });
const setYaz = (e, pil) => { const b = setBilgi(e); return `${b.s} ${pil ? 'tur' : b.sAd} × ${b.r} ${b.rAd}`; };
function setKoy(e, s, r) { const b = onerilen(e.name); if (s === b.s && r === b.r) { delete e.o; e.sets = 3; e.reps = 8; } else { e.sets = s; e.reps = r; e.o = 1; } }
const SETLER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], TEKRARLAR = [...Array(30)].map((_, i) => i + 1).concat(35, 40, 45, 50, 60, 75, 90, 100), DAKIKALAR = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 75, 90], SANIYELER = [10, 15, 20, 25, 30, 40, 45, 50, 60, 75, 90, 120, 150, 180, 240, 300];
const secenek = (l, v, ad) => (v && !l.includes(v) ? [...l, v].sort((a, b) => a - b) : l).map(n => `<option value="${n}" ${n === v ? 'selected' : ''}>${n} ${ad}</option>`).join('');
// b: { s, r, sAd, rAd }; oz: kutulara eklenecek özellik (x yerine s ya da r gelir); bos: “Önerilen” seçeneği de olsun
const setSecici = (b, oz, bos) => `<div class="setsec"><select ${oz('s')} aria-label="Set sayısı">${bos ? '<option value="">Set: önerilen</option>' : ''}${secenek(SETLER, b.s, b.sAd)}</select><span>×</span><select ${oz('r')} aria-label="${b.rAd === 'sn' ? 'Süre, saniye' : b.rAd === 'dk' ? 'Süre, dakika' : 'Tekrar sayısı'}">${bos ? `<option value="">${b.rAd === 'tekrar' ? 'Tekrar' : 'Süre'}: önerilen</option>` : ''}${secenek(b.rAd === 'sn' ? SANIYELER : b.rAd === 'dk' ? DAKIKALAR : TEKRARLAR, b.r, b.rAd)}</select></div>`;
// günün özeti: hepsi aynıysa o sayı, değilse toplam set
const setMetni = p => { const pil = pilatesMi(p), l = [...new Set(p.exercises.map(e => setYaz(e, pil)))]; return l.length === 1 ? l[0] : `toplam ${p.exercises.reduce((t, e) => t + setBilgi(e).s, 0)} ${pil ? 'tur' : 'set'}`; };
const setNotu = l => { const g = l.filter(p => p.type === 'strength'), n = g.filter(pilatesMi).length; return [n < g.length ? 'Set ve tekrar sayısı her hareketin altında yazar. Ağırlık hareketlerinde son setinde zorlanana kadar devam et.' : '', n ? 'Pilates hareketlerini yavaş yap: hepsini sırayla bir kez yapınca bir tur olur, kısa bir moladan sonra yeniden başla.' : ''].filter(Boolean).join(' '); };
const agirlikAdi = weeks => { const g = weeks.flatMap(w => Object.values(w.days)).filter(p => p.type === 'strength'), n = g.filter(pilatesMi).length; return !n ? 'Ağırlık' : n === g.length ? 'Pilates' : 'Ağırlık ve pilates'; };

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200);
}
function vibrate(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }

// ---------- kalori ----------
const bmr = () => { const p = S.profile; return 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'm' ? 5 : -161); };
// hareketlilik: [kayıttaki değer, ad, bazalın katı]. Katın içinde yürüyüş YOKTUR: adımlar girildikçe ilk adımdan başlayarak ayrıca eklenir (egzersiz.js adimKcal).
// Yaygın katsayıların (1,375, 1,55 …) içinde spor da vardır. Spor burada ayrıca eklendiği için kat ondan düşüktür; kayıttaki değer eski üyeler bozulmasın diye aynı kaldı.
const HAREKETLILIK = [[1.2, 'Çoğunlukla oturuyorum', 1.15], [1.375, 'Ara sıra hareketliyim', 1.2], [1.55, 'Günün çoğunda ayaktayım', 1.27], [1.725, 'Bedenen çalışıyorum', 1.35], [1.9, 'Çok ağır bedensel iş', 1.45]];
const hareketlilik = () => HAREKETLILIK.find(h => h[0] === num(S.profile.activity)) || HAREKETLILIK[1];
// spor ve adım dışındaki bütün gün: bazal metabolizma + günlük hareket
const tdee = () => bmr() * hareketlilik()[2];
// 18 yaşından küçükte ve kilosu boyuna göre zaten düşük olanda kalori açığı verilmez; hedef hiçbir zaman güvenli alt sınırın altına inmez
const acikUygun = () => { const p = S.profile; return p.age >= 18 && p.weight / (p.height / 100) ** 2 >= 18.5; };
const ACIK_YOK = 'Yaşın ya da kilon nedeniyle kalori açığı hesaplanmadı, hedefin kilonu koruyacak kadar. Kilo vermek istiyorsan bir uzmana danış.';
const targetKcal = () => {
  const p = S.profile, t = tdee() + (p.goal === 'cut' ? (acikUygun() ? -500 : 0) : p.goal === 'bulk' ? 300 : 0);
  return Math.max(t, p.sex === 'f' ? 1200 : 1500);
};
const proteinTarget = () => S.profile.weight * (S.profile.goal === 'cut' ? 2.0 : 1.8);
// spor yapılan dakikalarda günlük yaşam payı zaten sayılıyor, bu yüzden yalnız onun üstüne eklenen kısım
const netKcal = (met, dk) => Math.max(0, met * S.profile.weight - tdee() / 24) * dk / 60;
const estimateBurn = (type, minutes) => (!minutes || type === 'rest') ? 0 : netKcal(MET[type], minutes);
function keytelPerMin(hr) { // Keytel ve ark. (2005)
  const p = S.profile;
  const v = p.sex === 'm' ? (-55.0969 + 0.6309 * hr + 0.1988 * p.weight + 0.2017 * p.age) / 4.184 : (-20.4022 + 0.4472 * hr - 0.1263 * p.weight + 0.074 * p.age) / 4.184;
  return Math.max(0, v);
}
function minutesFor(k) {
  const l = S.log[k] || {}, plan = planFor(fromKey(k));
  if (l.minutes != null && l.minutes !== '') return num(l.minutes);
  return plan.type === 'cardio' ? (l.cardioMin || plan.minutes) : plan.minutes;
}
// aynı antrenman hem “Gittim” hem egzersiz kaydı olarak girildiyse iki kez sayılmaz: kaydedilen dakika programdakinden düşülür
const AYNISI = { strength: ['agirlik'], pilates: ['pilates'], cardio: ['kosu', 'bant', 'bisiklet', 'sabit', 'eliptik', 'kurek', 'merdiven', 'ip'] };
function antrenmanDk(k) {
  const plan = planFor(fromKey(k)), ayni = AYNISI[pilatesMi(plan) ? 'pilates' : plan.type] || [];
  return Math.max(0, minutesFor(k) - EGZ.liste(k).reduce((a, e) => a + (ayni.includes(e.t) ? num(e.dk) : 0), 0));
}
// programdaki antrenmanın kalorisi
function antrenmanKcal(k) {
  const l = S.log[k]; if (!l || l.status !== 'done') return 0;
  if (l.burned != null && l.burned !== '') return num(l.burned);
  const plan = planFor(fromKey(k));
  return estimateBurn(plan.type === 'rest' ? 'cardio' : yakimTuru(plan), antrenmanDk(k));
}
// günlük yaşamın üstüne eklenenler: antrenman, egzersizler ve adımlar (bazal ve günlük hareket hariç)
const burnedFor = k => antrenmanKcal(k) + EGZ.kcal(k) + EGZ.adimKcal(k);
const intakeFor = k => (S.log[k]?.food || []).reduce((a, f) => a + num(f.kcal), 0);
const proteinFor = k => (S.log[k]?.food || []).reduce((a, f) => a + num(f.p), 0);
const carbFor = k => (S.log[k]?.food || []).reduce((a, f) => a + num(f.c), 0);
// karbonhidrat hedefi: günlük kalorinin yaklaşık %45'i (1 g = 4 kcal)
const carbTarget = (burned = 0) => (targetKcal() + burned) * 0.45 / 4;

// ---------- yönlendirme ----------
let TAB = 'today';
let calMonth = new Date(); calMonth.setDate(1);
let repMode = 'week', repAnchor = new Date();
let foodDay = todayKey();

function go(tab) {
  TAB = tab;
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  render(); window.scrollTo(0, 0); gecmis();
}
function render() {
  if (!UYE.acikMi()) return; // giriş yapılmadan hiçbir ekran çizilmez
  const kurulum = BASLA.acik(); document.body.classList.toggle('kurulumda', kurulum);
  const d = new Date();
  $('#topDate').textContent = `${DAY_NAMES[d.getDay()]}, ${fmtDate(d)}`;
  document.documentElement.style.setProperty('--day', dayColor(d.getDay()));
  if (kurulum) { BASLA.ciz($('#view')); return; }
  ({ today: renderToday, track: renderTrack, food: renderFood, program: renderProgram, library: renderLibrary, settings: renderSettings, admin: UYE.panel }[TAB])($('#view'));
}
// Takip sekmesi: takvim + haftalık/aylık rapor
let trackMode = 'cal';
function renderTrack(v) {
  const seg = `<div class="seg">${[['cal', 'Takvim'], ['week', 'Haftalık'], ['month', 'Aylık']].map(([k, t]) => `<button class="${trackMode === k ? 'on' : ''}" data-act="track" data-v="${k}">${t}</button>`).join('')}</div>`;
  if (trackMode === 'cal') { renderCalendar(v); } else { repMode = trackMode; renderReport(v); }
  v.insertAdjacentHTML('afterbegin', seg);
}

// ---------- BUGÜN ----------
let cardioTimer = null;

function moveRow(name, i, color, e, yer = '', pil = false) {
  const d = ANIM.find(name);
  return `<button class="move" data-act="move" data-name="${esc(name)}" data-yer="${yer}" style="--day:${color}">
    <div class="thumb">${ANIM.thumb(d)}<span class="n">${i + 1}</span></div>
    <div class="grow"><div class="mt">${esc(d ? d.name : name)}</div><div class="ms">${esc(d ? d.muscles : name)}</div>${e ? `<div class="mset">${setYaz(e, pil)}</div>` : ''}</div>
    <span class="play">${I.play}</span></button>`;
}

// bu haftanın yedi günü: renk = günün programı, işaret = gidildi
function weekStrip(d) {
  const s = startOfWeek(d), tk = todayKey();
  return `<div class="week">${[0, 1, 2, 3, 4, 5, 6].map(n => {
    const x = addDays(s, n), k = keyOf(x), st = S.log[k]?.status;
    return `<button class="${k === tk ? 'on' : ''} ${st || ''}" style="--c:${colorFor(x)}" data-act="day" data-k="${k}" aria-label="${DAY_NAMES[x.getDay()]}, ${esc(planFor(x).title)}${st === 'done' ? ', gidildi' : st === 'missed' ? ', gidilmedi' : ''}">${DAY_SHORT[x.getDay()]}<b>${st === 'done' ? I.check : st === 'missed' ? I.x : x.getDate()}</b></button>`;
  }).join('')}</div>`;
}

function renderToday(v) {
  const k = todayKey(), d = new Date(), plan = planFor(d), l = dayLog(k) || {}, status = l.status;
  const color = dayColor(d.getDay());
  const tomorrow = planFor(addDays(d, 1));
  const [hh, mm] = (S.settings.remindTime || '18:00').split(':').map(Number);
  const late = d.getHours() * 60 + d.getMinutes() >= hh * 60 + mm;
  let html = '';
  html += UYE.bildirimDaveti();
  if (plan.type !== 'rest' && !status && late) html += `<div class="banner">Bugün ${esc(plan.title)} günü ve henüz işaretlenmedi.</div>`;

  const ilk = plan.type === 'rest' ? null : ANIM.find(plan.type === 'cardio' ? 'Kardiyo' : plan.exercises[0]?.name);
  const bos = programsiz(S.weeks);
  html += weekStrip(d) + EGZ.ozetKarti(k) + EGZ.hizli(k) + (bos ? `<section class="hero rest"><div class="eyebrow">Programın henüz boş</div><div class="title">Kendine bir program seç</div><div class="meta">Hedefine ve ayırabildiğin güne göre hazır programlardan birini uygula ya da kendin hazırla.</div>
    <div class="grid2" style="margin-top:16px"><button class="btn" data-act="hazir">Hazır program</button><button class="btn" data-act="gotab" data-tab="program">Kendim yapayım</button></div></section>` : `<section class="hero${plan.type === 'rest' ? ' rest' : ''}">${ilk && ilk.video ? `<img src="${ANIM.kapak(ilk)}" alt="">` : ''}
    ${status === 'done' ? '<span class="status" style="color:var(--ok)">Tamamlandı</span>' : status === 'missed' ? '<span class="status" style="color:var(--bad)">Gidilmedi</span>' : ''}
    <div class="eyebrow">Bugün, ${plan.type === 'rest' ? 'mola' : gunAdi(plan).toLocaleLowerCase('tr') + ' günü'}</div>
    <div class="title">${esc(plan.title)}</div>
    <div class="meta">${plan.type === 'strength' ? `${plan.exercises.length} hareket, ${setMetni(plan)}` : plan.type === 'cardio' ? `${plan.minutes} dakika` : 'Bugün dinlen, kasların toparlansın.'}</div>
  </section>`);

  if (plan.type === 'strength') {
    html += `<div class="sec-title"><h2>Bugünkü hareketler</h2><div class="muted small">Nasıl yapıldığını görmek, set ve tekrarı değiştirmek için harekete dokun</div></div>
      <div class="moves">${plan.exercises.map((e, i) => moveRow(e.name, i, color, e, programi(d) === S ? `${weekIdx(d)},${d.getDay()},${i}` : '', pilatesMi(plan))).join('')}</div>`;
  }
  if (plan.type === 'cardio') {
    const goal = plan.minutes || 45, el = cardioElapsed();
    html += `<div class="moves">${moveRow('Kardiyo', 0, color)}</div>
    <section class="card"><h3>Kardiyo sayacı</h3>
      <div class="timer" id="cardioT">${mmss(el)}</div>
      <div class="bar"><i id="cardioBar" style="width:${Math.min(100, el / (goal * 60) * 100)}%"></i></div>
      <div class="muted small" style="margin:8px 0 14px;text-align:center">Hedef ${goal} dakika</div>
      <div class="grid2"><button class="btn primary" data-act="cardio">${cardioTimer ? 'Durdur' : 'Başlat'}</button><button class="btn" data-act="cardiosave">Bitir ve kaydet</button></div>
    </section>`;
  }
  if (plan.type !== 'rest') {
    html += `<div class="attend">
      <button class="btn ${status === 'done' ? 'sel-ok' : ''}" data-act="mark" data-v="done">${I.check} Gittim</button>
      <button class="btn ${status === 'missed' ? 'sel-bad' : ''}" data-act="mark" data-v="missed">${I.x} Gitmedim</button></div>`;
  }

  html += EGZ.ikililer(k, bos ? null : tomorrow);

  if (plan.type !== 'rest') {
    html += `<section class="card"><h3>Antrenmanın kalorisi</h3>
      <label class="f" for="burned">Saatinin gösterdiği aktif kalori</label>
      <div class="kalgir"><input id="burned" inputmode="numeric" enterkeyhint="done" autocomplete="off" value="${esc(l.burned ?? '')}" placeholder="Tahmini: ${fmt(estimateBurn(yakimTuru(plan), antrenmanDk(k)))} kcal" data-act="burned" data-onay="burnedok"><button class="btn primary" data-act="burnedok">Kaydet</button></div>
      <p class="muted small" style="margin:8px 0 14px">${status !== 'done' ? 'Kaydedince antrenmanın “Gittim” olarak da işaretlenir.' : l.burned ? `${fmt(num(l.burned))} kcal bugün yakılana eklendi. Tahmine dönmek için kutuyu boşaltıp kaydet.` : `Tahmini ${fmt(antrenmanKcal(k))} kcal sayılıyor. Saatin farklı gösteriyorsa “aktif” kaloriyi yaz, “toplam” kaloriyi değil.`}</p>
      <button class="btn block" data-act="hr">${I.heart} Nabız cihazı bağla</button>
      <div id="hrBox"></div></section>`;
  }
  v.innerHTML = html;
  if (HR.device) renderHR();
}

// Bugünkü antrenmanın kalorisini elle ya da nabızdan yazar. Kalori yalnız yapılmış antrenmanda sayıldığı için gün “Gittim” olur.
function kaloriYaz(n) {
  const k = todayKey(), l = dayLog(k, true), yapildi = l.status === 'done';
  l.burned = n; l.status = 'done'; save(); render();
  if (yapildi) toast(`Kaydedildi: ${fmt(n)} kcal`); else EGZ.antrenmanBitti(k);
}
const kaloriOku = v => Math.min(9999, Math.round(num(String(v).replace(/\.(?=\d{3}(\D|$))/g, '')))); // “1.250” de yazılabilir

function mmss(sec) { sec = Math.max(0, Math.round(sec)); return `${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`; }
function cardioElapsed() {
  const c = JSON.parse(sessionStorage.getItem('cardio') || 'null');
  if (!c || c.day !== todayKey()) return 0;
  return c.acc + (c.start ? (Date.now() - c.start) / 1000 : 0);
}
function toggleCardio() {
  let c = JSON.parse(sessionStorage.getItem('cardio') || 'null');
  if (!c || c.day !== todayKey()) c = { day: todayKey(), acc: 0, start: null };
  if (c.start) { c.acc += (Date.now() - c.start) / 1000; c.start = null; clearInterval(cardioTimer); cardioTimer = null; }
  else { c.start = Date.now(); startCardioTick(); }
  sessionStorage.setItem('cardio', JSON.stringify(c));
  render();
}
function startCardioTick() {
  clearInterval(cardioTimer);
  cardioTimer = setInterval(() => {
    const plan = planFor(new Date()), e = cardioElapsed(), goal = (plan.minutes || 45) * 60;
    const el = $('#cardioT'); if (el) { el.textContent = mmss(e); const b = $('#cardioBar'); if (b) b.style.width = Math.min(100, e / goal * 100) + '%'; }
    if (!cardioTimer._done && e >= goal) { cardioTimer._done = true; vibrate([300, 150, 300]); notify('Kardiyo hedefi tamamlandı', `${plan.minutes} dakikayı doldurdun.`); }
  }, 1000);
}
(function resumeCardio() { const c = JSON.parse(sessionStorage.getItem('cardio') || 'null'); if (c && c.start && c.day === todayKey()) startCardioTick(); })();

// ---------- hareket detayı (animasyon) ----------
// yer: “hafta,gün,sıra”; hareket kendi programından açıldıysa set ve tekrarı buradan değiştirilir
function openMove(name, byId, yer) {
  const [hw, hg, hj] = (yer || '').split(',').map(Number), kayit = yer ? S.weeks[hw]?.days[hg]?.exercises[hj] : null;
  const setler = kayit && kayit.name === name ? `<div class="setkutu" style="margin-bottom:14px"><h3>Set ve tekrar</h3>${setSecici(setBilgi(kayit), x => `data-set="${x}" data-yer="${yer}"`)}
    ${S.weeks[hw].days[hg].exercises.length > 1 ? `<button class="btn sm block" data-act="sethepsi" data-yer="${yer}">Bu günün bütün hareketlerine uygula</button>` : ''}</div>` : '';
  const d = byId ? ANIM.D[byId] : ANIM.find(name);
  if (byId && d) name = d.en || d.name;
  const yt = 'https://www.youtube.com/results?search_query=' + encodeURIComponent((d ? name.replace(/\(.*?\)/g, '') : name) + ' nasıl yapılır');
  if (!d) {
    openSheet(`<div class="grab"></div><h2>${esc(name)}</h2>${setler}<p class="muted">Bu hareket için hazır animasyon yok. Videolu anlatımı YouTube'da izleyebilirsin.</p>
      <a class="btn block primary" href="${yt}" target="_blank" rel="noopener">${I.yt} YouTube'da izle</a><button class="btn block ghost" data-act="close" style="margin-top:8px">Kapat</button>`);
    return;
  }
  openSheet(`<div class="grab"></div>
    <div class="stage" id="stage">${ANIM.stage(d)}${ANIM.anim(d) ? '<span class="hint">Durdurmak için dokun</span>' : ''}</div>
    <div class="row between" style="margin:14px 0 6px"><h2 style="margin:0">${esc(d.name)}</h2>${ANIM.anim(d) ? '<button class="btn sm" data-act="slow">Yavaş</button>' : ''}</div>
    <div class="muted small" style="margin-bottom:10px">${esc(name)}</div>${setler}
    <div style="margin-bottom:10px">${d.muscles.split(',').map(m => `<span class="tag">${esc(m.trim())}</span>`).join('')}</div>
    <h3 style="margin-top:6px">Nasıl yapılır</h3>
    <ol class="steps">${d.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
    <div class="tips"><b>Dikkat</b><ul>${d.tips.map(t => `<li>${esc(t)}</li>`).join('')}${BEL[d.id] ? `<li><strong>Bel fıtığın varsa:</strong> ${BEL[d.id]}</li>` : d.group === 'Pilates' ? '<li><strong>Bel fıtığın varsa:</strong> Bu hareketi fizyoterapistine danışmadan yapma. Beli koruyan hareketler Kütüphane, Pilates, “Bel fıtığı olanlar” bölümünde.</li>' : ''}</ul></div>
    ${d.id === 'cardio' ? '' : `<button class="btn block primary" style="margin-top:14px" data-act="addone" data-id="${d.id}">+ Programa ekle</button>`}
    <a class="btn block" style="margin-top:8px" href="${yt}" target="_blank" rel="noopener">${I.yt} Videolu anlatımı YouTube'da ara</a>
    <button class="btn block ghost" data-act="close" style="margin-top:4px">Kapat</button>`);
  $('#sheet').style.setProperty('--day', gc(d.group));
}

// ---------- Bluetooth nabız ----------
const HR = { device: null, bpm: 0, samples: [], kcal: 0, lastT: 0, avg: 0, max: 0 };
const nabizYardimi = (baslik, aciklama) => openSheet(`<div class="grab"></div><h2>${baslik}</h2><p class="muted">${aciklama}</p>
    <h3>Saat listede çıkmıyorsa</h3>
    <ol class="steps"><li>Telefonda Bluetooth’u ve konumu aç. Chrome “yakındaki cihazlar” izni isterse ver.</li>
      <li>Saatte <b>nabız yayınını</b> aç. Ayarlarda “Nabız yayını”, “Nabız verisi yayını” ya da “Broadcast heart rate” diye geçer. Yayın kapalıyken saat nabzını başka uygulamaya göstermez.</li>
      <li>Saat başka bir uygulamaya ya da spor aletine nabız gönderiyorsa oradan ayır.</li></ol>
    <div class="tips"><b>Hangi cihazlar olur?</b><ul><li>Göğüs ve kol bantları doğrudan bağlanır.</li><li>Garmin, Huawei, Amazfit ve Xiaomi’nin birçok modelinde yayın ayarı vardır; menü adı modele göre değişir.</li><li>Apple Watch’ta ve çoğu Samsung Galaxy Watch’ta hazır yayın ayarı yoktur. Bunlarda saatin gösterdiği kaloriyi elle yaz.</li></ul></div>
    <button class="btn block primary" style="margin-top:14px" data-act="hr">Yeniden ara</button>
    <button class="btn block" style="margin-top:8px" data-act="hrtum">Çevredeki bütün cihazları göster</button>
    <button class="btn block ghost" data-act="close" style="margin-top:4px">Kapat</button>`);
const bluetoothYok = () => openSheet(`<div class="grab"></div><h2>Bu tarayıcı saate bağlanamıyor</h2><p class="muted">Nabız cihazına bağlanmak için uygulamayı Android telefonda <b>Chrome</b> ile aç. iPhone buna izin vermiyor.</p>
  <p class="muted">Antrenman bitince saatinin gösterdiği aktif kaloriyi “Saatinin gösterdiği aktif kalori” alanına yazabilirsin.</p><button class="btn block primary" data-act="close">Tamam</button>`);
// nabız verisini dinlemeye başlar; bağlantı koparsa aynı cihaz için yeniden çağrılır
async function nabizDinle(device) {
  const sunucu = await device.gatt.connect();
  const ch = await (await sunucu.getPrimaryService('heart_rate')).getCharacteristic('heart_rate_measurement');
  ch.addEventListener('characteristicvaluechanged', ev => {
    if (HR.device !== device) return;
    const dv = ev.target.value, bpm = dv.getUint8(0) & 1 ? dv.getUint16(1, true) : dv.getUint8(1);
    const now = Date.now(), dtMin = (now - HR.lastT) / 60000; HR.lastT = now;
    if (bpm > 0) { HR.bpm = bpm; HR.samples.push(bpm); HR.max = Math.max(HR.max, bpm); if (dtMin < 0.5) HR.kcal += Math.max(0, keytelPerMin(bpm) - tdee() / 1440) * dtMin; }
    HR.avg = HR.samples.length ? HR.samples.reduce((a, b) => a + b, 0) / HR.samples.length : 0;
    renderHR();
  });
  await ch.startNotifications();
}
async function nabizKoptu(device) {
  if (HR.device !== device) return;
  renderHR(true); toast('Saat bağlantısı koptu, yeniden deneniyor…');
  for (const sn of [2, 5, 10, 20]) {
    await new Promise(r => setTimeout(r, sn * 1000));
    if (HR.device !== device || device.gatt.connected) return;
    try { await nabizDinle(device); toast('Saat yeniden bağlandı'); renderHR(); return; } catch (e) { /* sıradaki denemeye geç */ }
  }
  toast('Saate bağlanılamadı. “Nabız cihazı bağla” ile tekrar dene.');
}
// tumu: nabız duyurusu yapmayan cihazlar da listelensin (bazı saatler bunu duyurmaz ama bağlanınca verir)
async function connectHR(tumu) {
  if (!navigator.bluetooth) { bluetoothYok(); return; }
  let device;
  try {
    device = await navigator.bluetooth.requestDevice(tumu ? { acceptAllDevices: true, optionalServices: ['heart_rate'] } : { filters: [{ services: ['heart_rate'] }] });
  } catch (e) {
    const kapali = navigator.bluetooth.getAvailability ? !(await navigator.bluetooth.getAvailability().catch(() => true)) : false;
    if (kapali) nabizYardimi('Bluetooth kapalı', 'Telefonun Bluetooth’unu açıp yeniden ara.');
    else if (e.name === 'NotFoundError') nabizYardimi('Saat seçilmedi', 'Listede saatin çıkmadıysa büyük olasılıkla nabız yayını kapalıdır.');
    else nabizYardimi('Arama başlatılamadı', 'Chrome’un Bluetooth ya da konum izni kapalı olabilir. Telefon ayarlarından Chrome’a izin verip yeniden ara.');
    return;
  }
  const ad = esc(device.name || 'Cihaz'); closeSheet(); toast(`${device.name || 'Cihaz'} bağlanıyor…`);
  for (let i = 0; i < 3; i++) {
    try {
      Object.assign(HR, { device, bpm: 0, samples: [], kcal: 0, lastT: Date.now(), max: 0, avg: 0 });
      await nabizDinle(device);
      if (!device.fpDinleniyor) { device.fpDinleniyor = true; device.addEventListener('gattserverdisconnected', () => nabizKoptu(device)); }
      toast(`${device.name || 'Cihaz'} bağlandı`); renderHR(); return;
    } catch (e) {
      HR.device = null; try { device.gatt.disconnect(); } catch (_) {}
      if (e.name === 'NotFoundError' || e.name === 'NotSupportedError') { nabizYardimi(`${ad} nabız paylaşmıyor`, 'Cihaza bağlanıldı ama nabız verisi vermedi. Saatinde nabız yayınını açıp yeniden dene.'); return; }
      await new Promise(r => setTimeout(r, 800)); // ilk denemede kopma sık olur
    }
  }
  nabizYardimi(`${ad} bağlanmadı`, 'Saati telefona yaklaştır, ekranını aç ve yeniden dene.');
}
function renderHR(off) {
  const box = $('#hrBox'); if (!box || !HR.device) return;
  box.innerHTML = `<div class="note" style="margin-top:12px"><div class="hr"><span class="heart" style="${off ? 'animation:none;opacity:.4' : ''}">${I.heart}</span><span class="bpm">${HR.bpm || '--'}</span><span class="muted">bpm</span>
    <span class="grow"></span><div style="text-align:right"><div style="font-weight:800;font-size:20px;color:var(--text)">${fmt(HR.kcal)} kcal</div><div class="tiny">ort ${fmt(HR.avg)} · max ${HR.max}</div></div></div>
    <button class="btn block sm primary" style="margin-top:10px" data-act="hrsave">Bu kaloriyi kaydet</button></div>`;
}

// ---------- TAKVİM ----------
function renderCalendar(v) {
  const y = calMonth.getFullYear(), m = calMonth.getMonth();
  const days = new Date(y, m + 1, 0).getDate(), offset = (new Date(y, m, 1).getDay() + 6) % 7, tk = todayKey();
  let cells = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map(d => `<div class="wd">${d}</div>`).join('');
  for (let i = 0; i < offset; i++) cells += '<div class="d out"></div>';
  let done = 0, missed = 0, planned = 0;
  for (let dd = 1; dd <= days; dd++) {
    const date = new Date(y, m, dd), k = keyOf(date), l = S.log[k], plan = planFor(date), cls = ['d'];
    if (k === tk) cls.push('today');
    if (k > tk) cls.push('future');
    if (plan.type !== 'rest') { cls.push('planned'); if (k <= tk) planned++; }
    if (l?.status === 'done') { cls.push('done'); done++; }
    if (l?.status === 'missed') { cls.push('missed'); missed++; }
    cells += `<button class="${cls.join(' ')}" style="--dc:${colorFor(date)}" data-act="day" data-k="${k}">${dd}</button>`;
  }
  v.innerHTML = `<section class="card">
    <div class="row between" style="margin-bottom:14px">
      <button class="btn sm" data-act="calnav" data-n="-1" aria-label="Önceki ay">‹</button><h2 style="margin:0">${MONTHS[m]} ${y}</h2><button class="btn sm" data-act="calnav" data-n="1" aria-label="Sonraki ay">›</button></div>
    <div class="cal">${cells}</div>
    <div class="legend"><span><i style="background:var(--ok)"></i>Gittim</span><span><i style="background:var(--bad)"></i>Gitmedim</span><span><i style="background:var(--soft);border-radius:50%;width:7px;height:7px"></i>Antrenman günü</span></div>
  </section>
  <section class="grid3">
    <div class="stat" style="--c:var(--okd)"><div class="v">${done}</div><div class="l">Gidilen</div></div>
    <div class="stat" style="--c:var(--badd)"><div class="v">${missed}</div><div class="l">Gidilmeyen</div></div>
    <div class="stat" style="--c:var(--brandd)"><div class="v">${planned ? Math.round(done / planned * 100) : 0}<small>%</small></div><div class="l">Devam oranı</div></div>
  </section>
  <p class="muted small" style="margin:14px 4px">Bir güne dokunarak gittim / gitmedim olarak işaretleyebilirsin.</p>`;
}
function openDay(k) {
  const d = fromKey(k), plan = planFor(d), l = S.log[k] || {}, isFuture = k > todayKey();
  openSheet(`<div class="grab"></div><h2 style="margin-bottom:2px">${DAY_NAMES[d.getDay()]}, ${fmtDate(d)}</h2>
    <div style="color:${parlak(colorFor(d))};font-weight:700;margin-bottom:14px">${esc(plan.title)}</div>
    ${isFuture ? '<div class="note">Gelecek bir gün. İşaretleme o gün geldiğinde yapılabilir.</div>' : `
    <div class="attend">
      <button class="btn ${l.status === 'done' ? 'sel-ok' : ''}" data-act="markday" data-k="${k}" data-v="done">${I.check} Gittim</button>
      <button class="btn ${l.status === 'missed' ? 'sel-bad' : ''}" data-act="markday" data-k="${k}" data-v="missed">${I.x} Gitmedim</button></div>
    ${l.status ? `<button class="btn block ghost sm" data-act="markday" data-k="${k}" data-v="">İşareti kaldır</button>` : ''}
    <div class="grid2" style="margin-top:10px">
      <div class="stat" style="--c:#d9480f"><div class="v">${fmt(EGZ.toplam(k))}</div><div class="l">Yakılan kcal${burnedFor(k) ? `, ${fmt(burnedFor(k))} egzersizle` : ''}</div></div>
      <div class="stat" style="--c:#2456f5"><div class="v">${fmt(intakeFor(k))}</div><div class="l">Alınan kcal</div></div></div>
    ${EGZ.gunAcigi(k)}
    ${EGZ.ozet(k)}
    <div class="grid2" style="margin-top:12px"><button class="btn" data-act="egekle" data-k="${k}">Egzersiz ekle</button><button class="btn" data-act="adimac" data-k="${k}">Adım gir</button></div>
    <button class="btn block" style="margin-top:10px" data-act="editfood" data-k="${k}">Bu günün beslenmesini düzenle</button>`}
    <button class="btn block ghost" style="margin-top:6px" data-act="close">Kapat</button>`);
}

// ---------- KALORİ ----------
function renderFood(v) {
  const k = foodDay, d = fromKey(k);
  const burned = burnedFor(k);
  const isToday = k === todayKey();
  v.innerHTML = `<section class="card" id="yakKart" data-k="${k}">
    <div class="row between" style="margin-bottom:14px">
      <button class="btn sm" data-act="foodnav" data-n="-1" aria-label="Önceki gün">‹</button>
      <div style="text-align:center"><div style="font-weight:800">${isToday ? 'Bugün' : DAY_NAMES[d.getDay()]}</div><div class="muted tiny">${fmtDate(d)}</div></div>
      <button class="btn sm" data-act="foodnav" data-n="1" ${isToday ? 'disabled' : ''} aria-label="Sonraki gün">›</button></div>
    ${EGZ.denge(k)}
  </section>
  <section class="grid2" style="margin-bottom:14px">
    ${macroBox('Protein', proteinFor(k), proteinTarget(), '#a3216f')}
    ${macroBox('Karbonhidrat', carbFor(k), carbTarget(burned), '#b45309')}
  </section>
  ${BESIN.ogunler(k)}
  <section class="card"><h3 style="margin:0 0 12px">Egzersiz ve adım</h3>${EGZ.hareket(k)}</section>`;
}
const fmt1 = n => (Math.round(num(n) * 10) / 10).toLocaleString('tr-TR');
function macroBox(label, val, target, color) {
  const pct = target ? Math.min(100, val / target * 100) : 0;
  return `<div class="stat" style="--c:${color}"><div class="l" style="margin:0 0 2px">${label}</div>
    <div class="v">${fmt(val)} <small>/ ${fmt(target)} g</small></div>
    <div class="bar" style="margin-top:8px;--day:${color}"><i style="width:${pct}%"></i></div></div>`;
}

// ---------- RAPOR ----------
function rangeFor(mode, a) {
  if (mode === 'week') { const s = startOfWeek(a); return { start: s, end: addDays(s, 6), label: `${fmtDate(s)} – ${fmtDate(addDays(s, 6))}` }; }
  const s = new Date(a.getFullYear(), a.getMonth(), 1);
  return { start: s, end: new Date(a.getFullYear(), a.getMonth() + 1, 0), label: `${MONTHS[s.getMonth()]} ${s.getFullYear()}` };
}
function stats(start, end) {
  const tk = todayKey(), r = { planned: 0, done: 0, missed: 0, unmarked: 0, strength: 0, cardio: 0, burned: 0, intake: 0, foodDays: 0, cardioMin: 0, eg: 0, egDk: 0, adim: 0, adimGun: 0, days: [] };
  const ilk = Object.keys(S.log).sort()[0] || tk; // ilk kayıttan önceki günlere bazal yazılmaz
  for (let d = new Date(start); d <= end; d = addDays(d, 1)) {
    const k = keyOf(d), l = S.log[k], plan = planFor(d);
    const day = { k, d: new Date(d), plan, status: l?.status || null, burned: burnedFor(k), toplam: k < ilk || k > tk ? 0 : EGZ.toplam(k), intake: intakeFor(k) };
    r.days.push(day);
    if (k > tk) continue;
    if (plan.type !== 'rest') { r.planned++; if (!l?.status) r.unmarked++; }
    if (l?.status === 'done') { r.done++; if (plan.type === 'cardio') { r.cardio++; r.cardioMin += minutesFor(k); } else r.strength++; }
    if (l?.status === 'missed') r.missed++;
    r.burned += day.burned; r.eg += EGZ.liste(k).length; r.egDk += EGZ.dakika(k); if (EGZ.adim(k)) { r.adim += EGZ.adim(k); r.adimGun++; }
    if (day.intake > 0) { r.intake += day.intake; r.foodDays++; }
  }
  r.rate = r.planned ? Math.min(100, Math.round(r.done / r.planned * 100)) : 0; // dinlenme gününde de gidilmişse yüzü aşmasın
  return r;
}
function streak() {
  let n = 0, d = new Date();
  if (!S.log[keyOf(d)]?.status) d = addDays(d, -1);
  for (let i = 0; i < 400; i++, d = addDays(d, -1)) {
    const st = S.log[keyOf(d)]?.status;
    if (planFor(d).type === 'rest' && st !== 'done') continue;
    if (st === 'done') n++; else break;
  }
  return n;
}
function renderReport(v) {
  const { start, end, label } = rangeFor(repMode, repAnchor), r = stats(start, end);
  const pa = repMode === 'week' ? addDays(repAnchor, -7) : new Date(repAnchor.getFullYear(), repAnchor.getMonth() - 1, 15);
  const pr = rangeFor(repMode, pa), p = stats(pr.start, pr.end);
  const delta = (a, b) => b ? `<span class="tiny" style="font-weight:700;color:${a >= b ? 'var(--ok)' : 'var(--bad)'}">${a >= b ? '▲' : '▼'} ${fmt(Math.abs(a - b))}</span>` : '';
  const avgIntake = r.foodDays ? r.intake / r.foodDays : 0;
  v.innerHTML = `
  <section class="card"><div class="row between"><button class="btn sm" data-act="repnav" data-n="-1" aria-label="Önceki">‹</button><h2 style="margin:0">${label}</h2><button class="btn sm" data-act="repnav" data-n="1" aria-label="Sonraki">›</button></div></section>
  <section class="grid2" style="margin-bottom:14px">
    <div class="stat" style="--c:var(--brandd)"><div class="v">${r.rate}<small>%</small> ${delta(r.rate, p.rate)}</div><div class="l">Devam oranı · ${r.done}/${r.planned} gün</div></div>
    <div class="stat" style="--c:#7c2fe0"><div class="v">${streak()} <small>gün</small></div><div class="l">Kesintisiz seri</div></div>
    <div class="stat" style="--c:var(--okd)"><div class="v">${r.strength} <small>${agirlikAdi(S.weeks).toLocaleLowerCase('tr')}</small> ${r.cardio} <small>kardiyo</small></div><div class="l">Yapılan antrenman</div></div>
    <div class="stat" style="--c:var(--badd)"><div class="v">${r.missed}</div><div class="l">Gidilmeyen${r.unmarked ? ` · ${r.unmarked} işaretsiz` : ''}</div></div>
    <div class="stat" style="--c:#d9480f"><div class="v">${fmt(r.burned)} ${delta(r.burned, p.burned)}</div><div class="l">Egzersizle yakılan kcal</div></div>
    <div class="stat" style="--c:#0e7490"><div class="v">${fmt(avgIntake)}</div><div class="l">Günlük ort. alınan kcal</div></div>
    <div class="stat" style="--c:#c2410c"><div class="v">${r.eg} <small>kez</small> ${fmt(r.egDk)} <small>dk</small></div><div class="l">Eklenen egzersiz</div></div>
    <div class="stat" style="--c:#08804f"><div class="v">${r.adimGun ? fmt(r.adim / r.adimGun) : 0}</div><div class="l">Günlük ort. adım</div></div>
  </section>
  <section class="card"><h3>Kalori</h3>${chartKcal(r.days)}
    <div class="legend"><span><i style="background:#4d7dff"></i>Alınan</span><span><i style="background:#ff6b2c"></i>Yakılan (bütün gün)</span><span><i style="background:var(--soft);height:2px"></i>Hedef</span></div>${EGZ.donemAcigi(r.days)}</section>
  <section class="card"><h3>Devam</h3>${attendanceStrip(r.days)}</section>
  <button class="btn block primary" data-act="share">${I.share} Raporu paylaş</button>`;
  v._summary = { label, r, avgIntake };
}
function chartKcal(days) {
  const W = 320, H = 150, pb = 18, pt = 8, n = days.length, target = targetKcal();
  const max = Math.max(target * 1.15, ...days.map(d => Math.max(d.intake, d.toplam))) || 1;
  const bw = W / n, y = v => H - pb - (v / max) * (H - pb - pt);
  let bars = '';
  days.forEach((d, i) => {
    const x = i * bw, w = Math.max(1.5, bw * 0.34);
    if (d.intake) bars += `<rect x="${x + bw * 0.14}" y="${y(d.intake)}" width="${w}" height="${H - pb - y(d.intake)}" rx="2" fill="#4d7dff"><title>${fmtDate(d.d)}: ${fmt(d.intake)} kcal alındı</title></rect>`;
    if (d.toplam) bars += `<rect x="${x + bw * 0.14 + w + 1}" y="${y(d.toplam)}" width="${w}" height="${H - pb - y(d.toplam)}" rx="2" fill="#ff6b2c"><title>${fmtDate(d.d)}: ${fmt(d.toplam)} kcal yakıldı</title></rect>`;
    if (n <= 7 || i % 5 === 0) bars += `<text x="${x + bw / 2}" y="${H - 4}" text-anchor="middle">${n <= 7 ? DAY_SHORT[d.d.getDay()] : d.d.getDate()}</text>`;
  });
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Kalori grafiği"><line x1="0" x2="${W}" y1="${y(target)}" y2="${y(target)}" stroke="#6b6382" stroke-dasharray="4 4"/><text x="${W - 2}" y="${y(target) - 4}" text-anchor="end">${fmt(target)}</text>${bars}</svg>`;
}
function attendanceStrip(days, islem = 'day') {
  const tk = todayKey();
  return `<div class="cal">${days.map(d => {
    const cls = ['d']; if (d.k === tk) cls.push('today'); if (d.k > tk) cls.push('future');
    if (d.plan.type !== 'rest') cls.push('planned'); if (d.status) cls.push(d.status);
    return `<button class="${cls.join(' ')}" style="--dc:${colorFor(d.d)};font-size:12px" data-act="${islem}" data-k="${d.k}"><span>${d.d.getDate()}</span><span class="tiny" style="opacity:.7;font-size:10px">${DAY_SHORT[d.d.getDay()]}</span></button>`;
  }).join('')}</div>`;
}
async function shareReport() {
  const s = $('#view')._summary; if (!s) return;
  const r = s.r;
  const txt = `FitPlan raporu: ${s.label}\nDevam: %${r.rate} (${r.done}/${r.planned} gün)\n${agirlikAdi(S.weeks)}: ${r.strength}, kardiyo: ${r.cardio} (${fmt(r.cardioMin)} dk)\nGidilmeyen: ${r.missed}\nEklenen egzersiz: ${r.eg} kez, ${fmt(r.egDk)} dk${r.adimGun ? `\nGünlük ort. adım: ${fmt(r.adim / r.adimGun)}` : ''}\nEgzersizle yakılan: ${fmt(r.burned)} kcal\nGünlük ort. alınan: ${fmt(s.avgIntake)} kcal${EGZ.ortAcik(r.days) == null ? '' : `\nGünlük ort. kalori ${EGZ.ortAcik(r.days) < 0 ? 'fazlası' : 'açığı'}: ${fmt(Math.abs(EGZ.ortAcik(r.days)))} kcal`}\nSeri: ${streak()} gün`;
  try { if (navigator.share) { await navigator.share({ title: 'FitPlan raporu', text: txt }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(txt); toast('Rapor panoya kopyalandı'); } catch (e) { openSheet(`<div class="grab"></div><h2>Rapor</h2><textarea rows="9">${esc(txt)}</textarea><button class="btn block" data-act="close" style="margin-top:10px">Kapat</button>`); }
}

// ---------- PROGRAM ----------
let progWeek = null;
function renderProgram(v) {
  const cur = weekIdx(new Date()), n = S.weeks.length;
  if (progWeek == null || progWeek >= n) progWeek = cur;
  const w = progWeek, isCur = w === cur;
  v.innerHTML = `<section class="card">
      <div class="row between" style="margin-bottom:10px"><h2 style="margin:0">Haftalık döngü</h2><span class="muted small">${n} haftalık</span></div>
      <div class="wtabs">${S.weeks.map((_, i) => `<button class="${i === w ? 'on' : ''}" data-act="pweek" data-w="${i}">${weekName(i)}${i === cur ? '<i>bu hafta</i>' : ''}</button>`).join('')}<button data-act="weekadd" aria-label="Hafta ekle">+ Hafta</button></div>
      <p class="muted small" style="margin:10px 0">${n > 1 ? `Haftalar sırayla döner: ${S.weeks.map((_, i) => weekName(i)).join(' → ')} → tekrar başa. Bugün ${weekName(cur)} uygulanıyor.` : 'Tek haftalık program her hafta tekrar eder. Farklı bölgeler çalıştığın haftalar için “+ Hafta” ile yeni hafta ekle.'}</p>
      <button class="btn block primary" style="margin-bottom:10px" data-act="hazir">Hazır program seç</button>
      <div class="row" style="flex-wrap:wrap;gap:8px">
        ${isCur ? '' : `<button class="btn sm primary" data-act="weekcur">${weekName(w)} bu hafta olsun</button>`}
        <button class="btn sm" data-act="weekcopy">Bu haftayı kopyala</button>
        ${n > 1 ? '<button class="btn sm danger" data-act="weekdel">Haftayı sil</button>' : ''}</div>
    </section>` +
    haftaKartlari(w, 'editday') + `${setNotu(Object.values(S.weeks[w].days)) ? `<div class="note">${setNotu(Object.values(S.weeks[w].days))} Sayıları değiştirmek için harekete dokun.</div>` : ''}`;
}
// bir haftanın yedi günü; islem: "Düzenle" düğmesinin işi (kendi programında editday, yönetici üyeninkine bakarken ugunduz)
// islem boşsa yalnız gösterilir (hazır program önizlemesi: pr, S yerine bakılacak program)
function haftaKartlari(w, islem, pr = S) {
  const duzenle = islem === 'editday';
  const today = new Date().getDay(), isCur = islem && w === weekIdx(new Date());
  return [1, 2, 3, 4, 5, 6, 0].map(i => {
      const p = planOf(w, i, pr), c = dayColor(i, w, pr);
      const satir = (ad, metin, e, j) => { const ic = `<span class="thumb">${ANIM.thumb(ANIM.find(ad))}</span><span class="grow">${esc(metin)}${e ? `<small>${setYaz(e, pilatesMi(p))}</small>` : ''}</span>`; return `<li>${duzenle ? `<button data-act="move" data-name="${esc(ad)}" data-yer="${e ? `${w},${i},${j}` : ''}">${ic}</button>` : `<div class="oku">${ic}</div>`}</li>`; };
      return `<section class="card pcard" style="--c:${c};--day:${c}"><div class="phead"><div class="grow"><div class="pd">${DAY_NAMES[i]}${i === today && isCur ? ' (bugün)' : ''}</div><div class="pt">${esc(p.title)}</div></div>
          ${islem ? `<button class="btn sm" data-act="${islem}" data-i="${i}" aria-label="${DAY_NAMES[i]} gününü düzenle">Düzenle</button>` : ''}</div>
        ${p.type === 'strength' ? `<ul class="plist">${p.exercises.map((e, j) => { const d = ANIM.find(e.name); return satir(e.name, d ? d.name : e.name, e, j); }).join('')}</ul>`
          : p.type === 'cardio' ? `<ul class="plist">${satir('Kardiyo', p.minutes + ' dakika kardiyo')}</ul>` : `<div class="prest">${duzenle ? 'Bugün antrenman yok, kasların toparlansın.' : 'Antrenman yok.'}</div>`}</section>`;
    }).join('');
}
// uye verilirse yönetici bir üyenin gününü düzenler: { kisi, w, plan, kaydet(p), geri() }
function editDay(i, uye) {
  const w = uye ? uye.w : progWeek ?? weekIdx(new Date());
  const p = JSON.parse(JSON.stringify(uye ? uye.plan : planOf(w, i)));
  const draw = () => openSheet(`<div class="grab"></div>${uye ? `<p class="muted small" style="margin:0">${esc(uye.kisi)}</p>` : ''}<h2>${weekName(w)} · ${DAY_NAMES[i]}</h2>
    <label class="f">Başlık<input id="pdTitle" value="${esc(p.title)}"></label>
    <div class="grid2"><label class="f">Gün türü<select id="pdType">
      <option value="strength" ${p.type === 'strength' ? 'selected' : ''}>Ağırlık ya da pilates</option>
      <option value="cardio" ${p.type === 'cardio' ? 'selected' : ''}>Kardiyo</option>
      <option value="rest" ${p.type === 'rest' ? 'selected' : ''}>Dinlenme</option></select></label>
    <label class="f">Süre (dk)<input id="pdMin" inputmode="numeric" value="${p.minutes || ''}"></label></div>
    ${p.type === 'strength' ? `<h3>Hareketler</h3>` + p.exercises.map((e, j) => { const d = ANIM.find(e.name); return `<div class="exrow"><div class="thumb sm">${ANIM.thumb(d)}</div>
        <div class="grow">${d ? `<div style="font-weight:650">${esc(d.name)}</div><input type="hidden" value="${esc(e.name)}" data-pe="name" data-j="${j}">` : `<input value="${esc(e.name)}" data-pe="name" data-j="${j}" placeholder="Hareket adı">`}${setSecici(setBilgi(e), x => `data-pe="${x}" data-j="${j}"`)}</div>
        <button class="btn sm" data-act="exup" data-j="${j}" aria-label="Yukarı taşı">↑</button><button class="btn sm danger" data-act="exdel" data-j="${j}" aria-label="Sil">×</button></div>`; }).join('') +
      `<div class="grid2"><button class="btn primary" data-act="expick">+ Kütüphaneden ekle</button><button class="btn" data-act="exadd">+ Elle yaz</button></div>` : ''}
    <div class="grid2" style="margin-top:16px"><button class="btn" data-act="${uye ? 'ugeri' : 'close'}">Vazgeç</button><button class="btn primary" data-act="pdsave">Kaydet</button></div>`, uye?.geri);
  const sync = () => {
    p.title = $('#pdTitle').value.trim() || p.title; p.minutes = num($('#pdMin').value);
    p.exercises.forEach((e, j) => {
      const al = x => $(`[data-pe=${x}][data-j="${j}"]`)?.value, b = setBilgi(e), s = al('s'), r = al('r'), ad = al('name');
      if (s != null && (+s !== b.s || +r !== b.r)) setKoy(e, +s, +r);
      if (ad != null) e.name = ad;
    });
  };
  editDay.ctx = {
    exadd: () => { sync(); p.exercises.push(ex('')); draw(); },
    pick: () => { sync(); openPicker(ds => { for (const d of ds) p.exercises.push(ex(d.en || d.name)); draw(); }, draw, uye ? 2 : 1); },
    exdel: j => { sync(); p.exercises.splice(j, 1); draw(); },
    exup: j => { sync(); if (j > 0) [p.exercises[j - 1], p.exercises[j]] = [p.exercises[j], p.exercises[j - 1]]; draw(); },
    type: () => { sync(); p.type = $('#pdType').value; if (p.type === 'strength' && !p.exercises.length) p.exercises.push(ex('')); if (p.type === 'cardio' && !p.minutes) p.minutes = 45; draw(); },
    save: async () => {
      sync(); const dolu = { ...p, exercises: p.exercises.filter(e => e.name.trim()) };
      if (!uye) { S.weeks[w].days[i] = dolu; save(); closeSheet(); render(); toast('Program kaydedildi'); return; }
      const d = $('[data-act=pdsave]'); d.disabled = true; d.textContent = 'Kaydediliyor…';
      const oldu = await uye.kaydet(dolu);
      if (!d.isConnected) return; // bu arada sayfa kapatılmış ya da yenilenmiş
      if (oldu) uye.geri(); else { d.disabled = false; d.textContent = 'Kaydet'; }
    },
  };
  draw();
}

// ---------- KÜTÜPHANE ----------
let libGroup = 'Tümü', libQuery = '';
const libSel = new Set();                       // programa eklenmek üzere işaretlenen hareketler (kimlik)
// arama: Türkçe harf ve ek farkına takılmaz, kelimelerin sırası önemsizdir ("makine göğüs fly" bulur)
const sadeles = t => t.toLocaleLowerCase('tr').replace(/[ığüşöçâîû]/g, c => 'igusocaiu'['ığüşöçâîû'.indexOf(c)]);
const ES = [[/\b(flys|flye|flyes)\b/g, 'fly'], [/\bmachine\b/g, 'makine'], [/\b(dumbell|dumbel|dumbbell)\b/g, 'dambil'], [/\b(cable|kabble|cabble|kable|cabel)\b/g, 'kablo'], [/\bomuzlar\b/g, 'omuz'], [/\bmakina/g, 'makine'], [/\b(kelebek|butterfly)\b/g, 'pec deck']];
const aranan = t => ES.reduce((m, [a, b]) => m.replace(a, b), sadeles(t));
function libItems(group, q) {
  const kelime = aranan(q).split(/[^a-z0-9]+/).filter(Boolean).map(k => k.length > 5 ? k.replace(/(lari|leri|lar|ler|de|da|si|i)$/, '') : k);
  const uyar = m => kelime.every(k => m.includes(k)), ad = d => aranan(d.name + ' ' + (d.en || '') + ' ' + (d.ara || '') + (BEL[d.id] ? ' bel fıtığı bel dostu' : ''));
  const l = (group === 'Bel' ? Object.keys(BEL).map(id => ANIM.D[id]) : ANIM.list()).filter(d => (group === 'Tümü' || group === 'Bel' || d.group === group) && uyar(ad(d) + ' ' + aranan(d.group + ' ' + d.muscles)));
  return kelime.length ? [...l.filter(d => uyar(ad(d))), ...l.filter(d => !uyar(ad(d)))] : l; // adı uyanlar önce
}
function libGrid(items, act, sel = libSel) {
  return items.length ? `<div class="lib">${items.map(d => `<div class="libw ${sel.has(d.id) ? 'sel' : ''}" data-w="${d.id}" style="--c:${gc(d.group)}"><button class="libcard" data-act="${act}" data-id="${d.id}">
      <div class="lthumb">${ANIM.thumb(d, true)}</div>
      <div class="lt">${esc(d.name)}</div><div class="ls">${esc(d.group)}</div></button>${d.id === 'cardio' ? '' : `<button class="lsel" data-act="${act === 'libopen' ? 'libsel' : act}" data-id="${d.id}" aria-pressed="${sel.has(d.id)}" aria-label="${esc(d.name)} seç">${sel.has(d.id) ? '✓' : '+'}</button>`}</div>`).join('')}</div>`
    : '<p class="muted small" style="text-align:center;margin:24px 0">Bu aramada hareket bulunamadı.</p>';
}
const BEL_NOT = `<div class="tips" style="margin-bottom:14px"><b>Belin düz kalarak yapılan hareketler</b><ul>
      <li>Başlamadan önce doktoruna ya da fizyoterapistine danış. Ağrının şiddetli olduğu günlerde yapma.</li>
      <li>Ağrı artar ya da bacağına yayılırsa hareketi bırak.</li>
      <li>Bu listede olmayan pilates hareketlerini ona sormadan yapma.</li>
      <li>Bacağında güç kaybı, kasıklarında uyuşma olursa ya da idrarını veya dışkını tutamazsan hemen acile git.</li></ul></div>`;
function libFilters(prefix) {
  return `<input id="${prefix}Q" placeholder="Hareket ara…" value="${esc(libQuery)}" autocomplete="off" style="margin-bottom:10px">
    <div class="chips gchips">${['Tümü', ...ANIM.GROUPS].map(g => `<button class="chip ${g === libGroup || (g === 'Pilates' && libGroup === 'Bel') ? 'on' : ''}" style="--c:${gc(g)}" data-act="${prefix}grp" data-g="${g}">${g}</button>`).join('')}</div>
    ${libGroup === 'Pilates' || libGroup === 'Bel' ? `<div class="seg">${[['Pilates', 'Tüm pilates'], ['Bel', 'Bel fıtığı olanlar']].map(([g, ad]) => `<button class="${g === libGroup ? 'on' : ''}" aria-pressed="${g === libGroup}" data-act="${prefix}grp" data-g="${g}">${ad}</button>`).join('')}</div>` : ''}
    ${libGroup === 'Bel' ? BEL_NOT + (prefix === 'lib' ? '<button class="btn block" style="margin-bottom:14px" data-act="hbel">Hazır haftalık programı gör</button>' : '') : ''}`;
}
// yana kayan kas grubu şeridinde seçili olanı görünür tut
function showGroup() { $$('.gchips').forEach(g => { const o = $('.on', g); if (o) g.scrollLeft = o.offsetLeft - (g.clientWidth - o.offsetWidth) / 2; }); }
function renderLibrary(v) {
  const items = libItems(libGroup, libQuery);
  v.innerHTML = `<div class="sec-title" style="margin-top:4px"><h2>Hareket kütüphanesi</h2><div class="muted small">${ANIM.list().length} hareket · resme dokun, nasıl yapıldığını izle. Programına eklemek istediklerini <b>+</b> ile seç.</div></div>
    ${libFilters('lib')}<div id="libOut">${libGrid(items, 'libopen')}</div><div id="selBar"></div>`;
  drawSelBar(); showGroup();
  $('#libQ').addEventListener('input', e => { libQuery = e.target.value; $('#libOut').innerHTML = libGrid(libItems(libGroup, libQuery), 'libopen'); });
}
// seçim çubuğu: en az bir hareket seçilince altta görünür
function drawSelBar() {
  const b = $('#selBar'); if (!b) return;
  b.innerHTML = libSel.size ? `<div class="selbar"><button class="btn sm ghost" data-act="selclear">Temizle</button><div class="grow"><b>${libSel.size}</b> hareket seçildi</div><button class="btn sm primary" data-act="seladd">Programa ekle</button></div>` : '';
}
function markCard(id, on) {
  $$(`.libw[data-w="${id}"]`).forEach(w => { w.classList.toggle('sel', on); const b = $('.lsel', w); if (b) { b.textContent = on ? '✓' : '+'; b.setAttribute('aria-pressed', on); } });
}
// seçilen hareketleri hangi güne/günlere ekleyeceğini sorar
function openAddTo(ids, onDone, ust) {
  const list = [...ids], days = new Set(); let set = 0, tekrar = 0, w = progWeek != null && progWeek < S.weeks.length ? progWeek : weekIdx(new Date());
  const birim = () => { const b = [...new Set(list.map(id => birimAdi(ANIM.D[id].en)))]; return b.length === 1 ? b[0] : 'tekrar'; };
  const draw = () => {
    openSheet(`<div class="grab"></div><h2>Programa ekle</h2>
      <div class="selist">${list.map(id => `<span class="chip">${esc(ANIM.D[id].name)}${list.length > 1 ? `<button data-act="addrm" data-id="${id}" aria-label="Çıkar">×</button>` : ''}</span>`).join('')}</div>
      ${S.weeks.length > 1 ? `<h3>Hangi hafta?</h3><div class="wtabs">${S.weeks.map((_, i) => `<button class="${i === w ? 'on' : ''}" data-act="addweek" data-w="${i}">${weekName(i)}</button>`).join('')}</div>` : ''}
      <h3>Hangi gün?</h3><p class="muted small" style="margin:0 0 8px">Birden fazla gün seçebilirsin.</p>
      <div class="daypick">${[1, 2, 3, 4, 5, 6, 0].map(i => { const p = planOf(w, i), on = days.has(i); return `<button class="${on ? 'on' : ''}" style="--c:${dayColor(i, w)}" data-act="addday" data-i="${i}" aria-pressed="${on}"><b>${DAY_NAMES[i]}</b><span>${esc(p.title)}${p.type === 'strength' ? ' · ' + p.exercises.length + ' hareket' : ''}</span><i>${on ? '✓' : ''}</i></button>`; }).join('')}</div>
      ${[...days].some(i => planOf(w, i).type !== 'strength') ? '<div class="note">Seçtiğin günlerden biri dinlenme ya da kardiyo günü. Eklersen bu hareketlerin gününe dönüşür.</div>' : ''}
      <h3 style="margin-top:16px">Set ve tekrar</h3>${setSecici({ ...onerilen(ANIM.D[list[0]].en || ANIM.D[list[0]].name), s: set, r: tekrar, rAd: birim() }, x => `data-ekset="${x}"`, true)}
      <div class="grid2" style="margin-top:16px"><button class="btn" data-act="close">Vazgeç</button><button class="btn primary" data-act="addok" ${days.size ? '' : 'disabled'}>Ekle</button></div>`, ust);
  };
  openAddTo.ctx = {
    set: (x, n) => { if (x === 's') set = n; else tekrar = n; },
    rm: id => { list.splice(list.indexOf(id), 1); draw(); },
    week: i => { w = i; days.clear(); draw(); },
    day: i => { const y = $('#sheet').scrollTop; days.has(i) ? days.delete(i) : days.add(i); draw(); $('#sheet').scrollTop = y; },
    ok: () => {
      let n = 0, var_ = 0;
      for (const i of days) {
        const p = JSON.parse(JSON.stringify(planOf(w, i)));
        if (p.type !== 'strength') { p.type = 'strength'; p.exercises = []; p.title = list.every(id => BEL[id]) && list.some(id => ANIM.D[id].group === 'Pilates') ? 'Pilates: Bel Dostu' : [...new Set(list.map(id => ANIM.D[id].group))].slice(0, 3).join(' + '); }
        for (const id of list) {
          const d = ANIM.D[id];
          if (p.exercises.some(e => { const f = ANIM.find(e.name); return f && f.id === id; })) { var_++; continue; }
          const e = ex(d.en || d.name), o = onerilen(e.name); const ayni = o.rAd === birim(); setKoy(e, set && (ayni || o.rAd !== 'dk') ? set : o.s, tekrar && ayni ? tekrar : o.r);
          p.exercises.push(e); n++;
        }
        S.weeks[w].days[i] = p;
      }
      save(); closeSheet(); if (onDone) onDone(); progWeek = w; render();
      toast(n ? `${n} hareket eklendi${var_ ? `, ${var_} tanesi zaten vardı` : ''}` : 'Bu hareketler o günde zaten var');
    },
  };
  draw();
}
function openPicker(onPick, onBack, derin) {
  const sel = new Set();
  const btn = () => { const b = $('#pickOk'); if (b) { b.disabled = !sel.size; b.textContent = sel.size ? `${sel.size} hareketi ekle` : 'Hareket seç'; } };
  const draw = () => {
    openSheet(`<div class="grab"></div><div class="row between" style="margin-bottom:10px"><h2 style="margin:0">Kütüphaneden seç</h2><button class="btn sm" data-act="pickback">‹ Geri</button></div>
      ${libFilters('pick')}<div id="pickOut">${libGrid(libItems(libGroup, libQuery), 'pickone', sel)}</div><div class="pickfoot"><button class="btn block primary" id="pickOk" data-act="pickok"></button></div>`, onBack, derin); btn();
    showGroup();
    $('#pickQ').addEventListener('input', e => { libQuery = e.target.value; $('#pickOut').innerHTML = libGrid(libItems(libGroup, libQuery), 'pickone', sel); });
  };
  openPicker.ctx = {
    onPick: id => { sel.has(id) ? sel.delete(id) : sel.add(id); markCard(id, sel.has(id)); btn(); },
    onOk: () => { const n = sel.size; onPick([...sel].map(id => ANIM.D[id])); toast(`${n} hareket eklendi; Kaydet'e basmayı unutma`); },
    onBack, redraw: draw };
  draw();
}

// ---------- AYARLAR ----------
function renderSettings(v) {
  const p = S.profile, st = S.settings;
  const izin = UYE.bildirimDurumu();
  v.innerHTML = UYE.hesapKarti() + `<section class="card"><h2>Görünüm</h2><div class="seg" style="margin:0">${[['koyu', 'Karanlık'], ['acik', 'Açık'], ['oto', 'Otomatik']].map(([t, ad]) => `<button class="${TEMA.sec() === t ? 'on' : ''}" aria-pressed="${TEMA.sec() === t}" data-act="tema" data-v="${t}">${ad}</button>`).join('')}</div><p class="muted small" style="margin:10px 0 0">Otomatik, telefonunun kendi temasına uyar.</p></section>` + INDIR.kart() + `<section class="card"><h2>Profil</h2>
    <div class="grid2">
      <label class="f">Cinsiyet<select data-prof="sex"><option value="m" ${p.sex === 'm' ? 'selected' : ''}>Erkek</option><option value="f" ${p.sex === 'f' ? 'selected' : ''}>Kadın</option></select></label>
      <label class="f">Yaş<input inputmode="numeric" data-prof="age" value="${p.age}"></label>
      <label class="f">Boy (cm)<input inputmode="numeric" data-prof="height" value="${p.height}"></label>
      <label class="f">Kilo (kg)<input inputmode="decimal" data-prof="weight" value="${p.weight}"></label></div>
    <label class="f">Spor dışında günün nasıl geçiyor?<select data-prof="activity">
      ${HAREKETLILIK.map(([a, t]) => `<option value="${a}" ${hareketlilik()[0] === a ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label class="f">Hedef<select data-prof="goal"><option value="cut" ${p.goal === 'cut' ? 'selected' : ''}>Yağ yakmak (−500 kcal)</option><option value="maintain" ${p.goal === 'maintain' ? 'selected' : ''}>Kilomu korumak</option><option value="bulk" ${p.goal === 'bulk' ? 'selected' : ''}>Kas kazanmak (+300 kcal)</option></select></label>
    <div class="grid3"><div class="stat" style="--c:#94a3b8"><div class="v" style="font-size:18px">${fmt(bmr())}</div><div class="l">Bazal</div></div><div class="stat" style="--c:#0e7490"><div class="v" style="font-size:18px">${fmt(tdee())}</div><div class="l">Günlük yaşamla</div></div><div class="stat" style="--c:var(--okd)"><div class="v" style="font-size:18px">${fmt(targetKcal())}</div><div class="l">Hedef kcal</div></div></div>
    ${p.goal === 'cut' && !acikUygun() ? `<p class="note" style="margin:12px 0 0">${ACIK_YOK}</p>` : ''}
    <p class="muted tiny" style="margin:12px 0 0">Hedef kadınlarda 1.200, erkeklerde 1.500 kcal altına inmez. Antrenman ve egzersizlerin buna ayrıca eklenir, burada sayma. Mifflin-St Jeor formülüyle hesaplanan bir tahmindir; tıbbi öneri değildir.</p>
  </section>
  <section class="card"><h2>Bildirimler</h2>
    <p class="muted small" style="margin-top:0">${izin === 'kur' ? 'iPhone’da bildirim almak için önce uygulamayı ana ekrana ekle ve oradan aç.' : izin === 'denied' ? 'Bildirimler engellenmiş. Telefonunun ayarlarından FitPlan ya da Chrome bildirimlerine izin ver.' : izin === 'yok' ? 'Bu tarayıcı bildirim almıyor.' : 'Salondan gelen duyurular ve antrenman hatırlatmaları, uygulama kapalıyken de telefonuna düşer.'}</p>
    ${izin === 'kur' ? '<button class="btn block primary" data-act="ukur">Nasıl eklenir?</button>' : ''}
    ${izin === 'default' || izin === 'granted' ? `<button class="btn block ${izin === 'default' ? 'primary' : ''}" data-act="perm">${I.bell} ${izin === 'granted' ? 'Bildirimler açık (dene)' : 'Bildirimleri aç'}</button>` : ''}
    ${izin === 'granted' ? `<div style="font-weight:700;margin:16px 0 8px">Antrenman hatırlatmaları</div><div class="seg" style="margin:0">${[[1, 'Açık'], [0, 'Kapalı']].map(([d, t]) => `<button class="${(st.hatirlat !== false) === !!d ? 'on' : ''}" aria-pressed="${(st.hatirlat !== false) === !!d}" data-act="hatirlat" data-v="${d}">${t}</button>`).join('')}</div><p class="muted small" style="margin:8px 0 0">Durumuna göre günde en çok bir hatırlatma gelir. Kapatırsan yalnız salon duyuruları gelir.</p>` : ''}
    <hr>
    <label class="f">Antrenman saati<input type="time" id="remindTime" value="${esc(st.remindTime)}"></label>
    <div style="font-weight:700;margin-bottom:4px">Telefon takvimine ekle (önerilen)</div>
    <p class="muted small" style="margin-top:0">Programın tekrarlayan takvim etkinliği olarak eklenir. Uygulama kapalıyken bile telefonun takvimi her antrenman günü hatırlatır.</p>
    <label class="f">Hatırlatma zamanı<select id="icsAlarm"><option value="0">Tam saatinde</option><option value="15">15 dk önce</option><option value="30" selected>30 dk önce</option><option value="60">1 saat önce</option></select></label>
    <button class="btn block" data-act="ics">${I.cal} Takvim dosyasını indir</button>
  </section>
  <section class="card"><h2>Akıllı saat ve adım</h2>
    <p class="muted small" style="margin-top:0">FitPlan bir web uygulaması olduğu için telefonun Sağlık verilerini kendiliğinden okuyamaz ve arka planda adım sayamaz. Şunları yapabilirsin:</p>
    <ol class="small muted" style="padding-left:18px;margin:0"><li style="margin-bottom:6px"><b>Canlı nabız:</b> Bugün ekranında “Nabız cihazı bağla” ile saatine bağlan (Android + Chrome). Saatte “nabız yayını” ayarı açık olmalı.</li>
    <li style="margin-bottom:6px"><b>Elle giriş:</b> Antrenman sonunda saatin gösterdiği aktif kaloriyi yaz; raporlar bu değeri kullanır.</li>
    <li><b>Adım:</b> Bugün ekranındaki “Adım” düğmesiyle günlük adımını yaz ya da yürürken sayacı başlat.</li></ol>
  </section>
  <section class="card"><h2>Veriler</h2>
    <p class="muted small" style="margin-top:0">Kayıtların hesabında saklanır; başka telefonda giriş yapınca programın gelir. İstersen ayrıca yedek dosyası da indirebilirsin.</p>
    <div class="grid2"><button class="btn" data-act="export">Yedek indir</button><label class="btn">Yedek yükle<input type="file" accept="application/json" id="importFile" hidden></label></div>
    <button class="btn block" style="margin-top:10px" data-act="tanitac">Programı adım adım yeniden seç</button>
  </section>
  <div class="credit">${ANIM.CREDIT}</div>
  <button class="btn block ghost" data-act="gotab" data-tab="today">‹ Geri</button>`;
  $$('[data-prof]', v).forEach(el => el.addEventListener('change', () => { const f = el.dataset.prof; S.profile[f] = (f === 'sex' || f === 'goal') ? el.value : num(el.value); save(); render(); }));
  $('#remindTime').addEventListener('change', e => { S.settings.remindTime = e.target.value; save(); scheduleReminder(); toast('Hatırlatma saati kaydedildi'); });
  $('#importFile').addEventListener('change', importData); INDIR.ciz();
}
function exportData() { download(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }), `fitplan-yedek-${todayKey()}.json`); }
function importData(e) {
  const f = e.target.files[0]; if (!f) return;
  const rd = new FileReader();
  rd.onload = () => {
    try { const d = JSON.parse(rd.result); if (!(d.weeks || d.program) || !d.log) throw new Error('format'); S = hazirla(d); save(); render(); toast('Yedek yüklendi'); }
    catch (err) { toast('Bu dosya geçerli bir FitPlan yedeği değil'); }
  };
  rd.readAsText(f);
}
function download(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function buildICS(alarmMin) {
  const [hh, mm] = (S.settings.remindTime || '18:00').split(':').map(Number);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const fold = s => s.replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FitPlan//TR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:FitPlan Antrenman'];
  const nW = S.weeks.length;
  for (let w = 0; w < nW; w++) for (let i = 0; i < 7; i++) {
    const p = planOf(w, i); if (p.type === 'rest') continue;
    // bu günün bu haftaya düşen ilk tarihi; çok haftalı döngüde her nW haftada bir tekrarlar
    let d = new Date(); while (d.getDay() !== i || weekIdx(d) !== w) d = addDays(d, 1);
    const ds = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(hh)}${pad(mm)}00`;
    const desc = p.type === 'strength' ? p.exercises.map((e, j) => `${j + 1}. ${e.name}, ${setYaz(e)}`).join('\n') : `${p.minutes} dakika kardiyo`;
    out.push('BEGIN:VEVENT', `UID:fitplan-${w}-${i}-${stamp}@fitplan.local`, `DTSTAMP:${stamp}`, `DTSTART:${ds}`, `DURATION:PT${Math.max(30, p.minutes || 60)}M`,
      `RRULE:FREQ=WEEKLY;INTERVAL=${nW};BYDAY=${ICS_DAYS[i]}`, `SUMMARY:${fold('Antrenman: ' + p.title)}`, `DESCRIPTION:${fold(desc)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${fold(p.title + ' zamanı')}`, `TRIGGER:-PT${alarmMin}M`, 'END:VALARM', 'END:VEVENT');
  }
  out.push('END:VCALENDAR');
  return out.join('\r\n');
}

// ---------- bildirimler ----------
let SWREG = null;
async function notify(title, body, ekran = '') {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const opts = { body, icon: 'icon-192.png', badge: 'badge.png', tag: 'fitplan', vibrate: [200, 100, 200], data: { ekran } };
  try { if (SWREG) await SWREG.showNotification(title, opts); else new Notification(title, opts); } catch (e) { try { new Notification(title, opts); } catch (_) {} }
}
// Dokunulan bildirimin ekranını açar. Ekranı sw.js "fitplan-hedef" kutusuna yazar; adlar sunucu/bildirim.ts içindeki EKRAN ile aynıdır.
function ekranaGit(ekran) {
  if ($('#sheet').classList.contains('open')) closeSheet();
  if (ekran === 'antrenman' && planFor(new Date()).type === 'rest' && !programsiz(S.weeks)) ekran = 'program'; // bugün dinlenme günüyse haftanın programı
  if (ekran === 'kalori') { foodDay = todayKey(); go('food'); return; }
  if (ekran === 'rapor') { trackMode = 'week'; repAnchor = new Date(); go('track'); return; }
  if (ekran === 'program') { progWeek = null; go('program'); return; }
  go('today');
  if (ekran !== 'antrenman') return;
  // günün programı ve altındaki hareketler; sekme değişince tarayıcı eski kaydırma yerine dönebildiği için kısa süre sonra yeniden bakılır
  const kaydir = () => { const h = TAB === 'today' && !$('#sheet').classList.contains('open') && $('#view .hero'); if (h) window.scrollTo(0, h.getBoundingClientRect().top + scrollY - $('.top').offsetHeight - 10); };
  kaydir(); for (const t of [120, 400]) setTimeout(() => { if (scrollY < 5) kaydir(); }, t);
}
async function hedefOku() {
  if (!UYE.acikMi() || !('caches' in window)) return; // giriş yapılmadıysa girişten sonra okunur
  try {
    const c = await caches.open('fitplan-hedef'), r = await c.match('hedef'); if (!r) return;
    const h = await r.json(); if (!await c.delete('hedef')) return; // aynı anda iki kez okunursa biri açar
    if (Date.now() - h.zaman < 6e5) ekranaGit(h.ekran);
  } catch (e) { /* ekran açılamazsa uygulama olduğu gibi kalır */ }
}
let remindTO = null;
function scheduleReminder() {
  clearTimeout(remindTO);
  const now = new Date(), plan = planFor(now), k = todayKey();
  if (plan.type === 'rest' || S.log[k]?.status || S.settings.lastNotified === k) return;
  const [hh, mm] = (S.settings.remindTime || '18:00').split(':').map(Number);
  const ms = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm) - now;
  const fire = () => {
    if (S.log[todayKey()]?.status) return;
    S.settings.lastNotified = todayKey(); save();
    notify(`Bugün: ${plan.title}`, plan.type === 'strength' ? plan.exercises.slice(0, 3).map(e => e.name).join(', ') + '…' : `${plan.minutes} dakika kardiyo seni bekliyor.`, 'antrenman');
  };
  if (ms <= 0) fire(); else if (ms < 2 ** 31) remindTO = setTimeout(fire, ms);
}

// ---------- alt sayfa ----------
let ustSayfa = null; // iç içe açılan sayfada geri gidince çağrılır (bir önceki sayfayı yeniden açar)
let derinlik = 0;    // sayfanın kaç sayfa içeride olduğu
function openSheet(html, ust, derin = 1) { const s = $('#sheet'); s.style.removeProperty('--day'); s.innerHTML = html; s.scrollTop = 0; s.classList.add('open'); $('#sheetBg').classList.add('open'); ustSayfa = ust || null; derinlik = ust ? derin : 0; gecmis(); }
function closeSheet() { $('#sheet').classList.remove('open'); $('#sheetBg').classList.remove('open'); ustSayfa = null; gecmis(); setTimeout(() => { if (!$('#sheet').classList.contains('open')) $('#sheet').innerHTML = ''; }, 300); }

// ---------- telefonun geri tuşu ----------
// Açık her ekran tarayıcı geçmişinde bir basamaktır: Bugün 0, diğer sekmeler +1, açık sayfa +1, onun içinden açılan +1.
// Geri tuşu bir basamak iner; düğmeyle kapatılan ekranın basamağı da geçmişten silinir.
let basamak = history.state?.fp || 0, geriAlinan = false, gecmisSaat = 0;
const olmasiGereken = () => (UYE.acikMi() && TAB !== 'today' ? 1 : 0) + BASLA.derinlik() + ($('#sheet').classList.contains('open') ? 1 + (ustSayfa ? derinlik : 0) : 0);
function gecmis() { clearTimeout(gecmisSaat); gecmisSaat = setTimeout(gecmisEsitle, 0); }
function gecmisEsitle() {
  if (geriAlinan) return; // önceki geri alma bitince popstate yeniden çağırır
  const n = olmasiGereken();
  while (basamak < n) history.pushState({ fp: ++basamak }, '');
  if (basamak > n) { geriAlinan = true; history.go(n - basamak); }
}
window.addEventListener('popstate', e => {
  basamak = e.state?.fp || 0;
  if (geriAlinan) geriAlinan = false;
  else while (olmasiGereken() > basamak) {
    if (ustSayfa) { const f = ustSayfa; ustSayfa = null; f(); }
    else if ($('#sheet').classList.contains('open')) closeSheet();
    else if (BASLA.derinlik()) BASLA.geri();
    else go('today');
  }
  gecmis();
});
window.addEventListener('load', gecmis);
$('#sheetBg').addEventListener('click', closeSheet);

// ---------- olaylar ----------
document.addEventListener('click', async e => {
  const stage = e.target.closest('#stage');
  if (stage && ($('.f2', stage) || $('video', stage))) {
    const paused = stage.classList.toggle('is-paused');
    const v = $('video', stage); if (v) { paused ? v.pause() : v.play(); }
    stage.querySelector('.paused')?.remove();
    if (paused) stage.insertAdjacentHTML('beforeend', `<div class="paused"><span>${I.play}</span></div>`);
    $('.hint', stage).textContent = paused ? 'Oynatmak için dokun' : 'Durdurmak için dokun';
    return;
  }
  const t = e.target.closest('[data-act], [data-tab]'); if (!t) return;
  if (t.closest('#tabs')) { go(t.dataset.tab); return; }
  const a = t.dataset.act, k = todayKey();
  switch (a) {
    case 'gotab': closeSheet(); go(t.dataset.tab); break;
    case 'close': closeSheet(); break;
    case 'move': openMove(t.dataset.name, null, t.dataset.yer); break;
    case 'sethepsi': { // süreyle yapılanlarda yalnız set sayısı değişir
      const [w, g, j] = t.dataset.yer.split(',').map(Number), l = S.weeks[w].days[g].exercises, b = setBilgi(l[j]);
      for (const e of l) { const o = onerilen(e.name); if ((o.rAd === 'dk') !== (b.rAd === 'dk')) continue; setKoy(e, b.s, o.rAd === b.rAd ? b.r : setBilgi(e).r); }
      save(); render(); toast(`Bütün hareketler ${setYaz(l[j])} oldu`); break;
    }
    case 'medya': INDIR.basla(true); break;
    case 'slow': { const st = $('#stage'); if (!st) break; const slow = st.classList.toggle('is-slow'); const v = $('video', st); if (v) v.playbackRate = slow ? 0.5 : 1; t.textContent = slow ? 'Normal hız' : 'Yavaş'; t.classList.toggle('primary', slow); break; }
    case 'mark': { const l = dayLog(k, true); l.status = l.status === t.dataset.v ? null : t.dataset.v; save(); render(); if (l.status === 'done') EGZ.antrenmanBitti(k); break; }
    case 'markday': { const l = dayLog(t.dataset.k, true); l.status = t.dataset.v || null; save(); closeSheet(); render(); break; }
    case 'cardio': toggleCardio(); break;
    case 'cardiosave': {
      const l = dayLog(k, true), m = Math.round(cardioElapsed() / 60);
      if (m < 1) { toast('Önce sayacı başlat'); break; }
      l.cardioMin = m; l.status = 'done';
      let c = JSON.parse(sessionStorage.getItem('cardio') || 'null'); if (c?.start) toggleCardio();
      save(); render(); EGZ.antrenmanBitti(k); break;
    }
    case 'hr': connectHR(); break;
    case 'hrtum': connectHR(true); break;
    case 'hrsave': { const n = Math.round(HR.kcal); if (n < 1) toast('Henüz ölçülen kalori yok'); else kaloriYaz(n); break; }
    case 'burnedok': {
      const g = $('#burned'), n = kaloriOku(g.value);
      if (n > 0) { g.blur(); kaloriYaz(n); break; }
      if (S.log[k]?.status !== 'done') { toast('Önce kaloriyi yaz'); g.focus(); break; }
      S.log[k].burned = null; save(); render(); toast('Tahmini kalori kullanılıyor'); break;
    }
    case 'day': openDay(t.dataset.k); break;
    case 'calnav': calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + +t.dataset.n, 1); render(); break;
    case 'editfood': foodDay = t.dataset.k; closeSheet(); go('food'); break;
    case 'foodnav': { const d = addDays(fromKey(foodDay), +t.dataset.n); if (keyOf(d) <= todayKey()) { foodDay = keyOf(d); render(); } break; }
    case 'delfood': S.log[foodDay].food.splice(+t.dataset.i, 1); save(); render(); break;
    case 'repmode': repMode = t.dataset.v; render(); break;
    case 'repnav': repAnchor = repMode === 'week' ? addDays(repAnchor, 7 * t.dataset.n) : new Date(repAnchor.getFullYear(), repAnchor.getMonth() + +t.dataset.n, 15); render(); break;
    case 'share': shareReport(); break;
    case 'editday': editDay(+t.dataset.i); break;
    case 'pweek': progWeek = +t.dataset.w; render(); break;
    case 'weekadd': { const n = S.weeks.length; S.weeks.push({ days: JSON.parse(JSON.stringify(S.weeks[progWeek ?? 0].days)) }); progWeek = n; save(); render(); toast(`${weekName(n)} eklendi; günleri düzenleyebilirsin`); break; }
    case 'weekcopy': { const n = S.weeks.length; S.weeks.push({ days: JSON.parse(JSON.stringify(S.weeks[progWeek].days)) }); progWeek = n; save(); render(); toast(`${weekName(n)} olarak kopyalandı`); break; }
    case 'weekdel': {
      if (S.weeks.length < 2 || !confirm(`${weekName(progWeek)} silinsin mi? (Geçmiş kayıtlar silinmez)`)) break;
      const cur = weekIdx(new Date()); S.weeks.splice(progWeek, 1);
      setCurrentWeek(Math.min(cur > progWeek ? cur - 1 : cur, S.weeks.length - 1)); progWeek = null; save(); render(); break;
    }
    case 'weekcur': setCurrentWeek(progWeek); save(); render(); toast(`Bu hafta artık ${weekName(progWeek)}`); break;
    case 'expick': editDay.ctx.pick(); break;
    case 'pickone': openPicker.ctx.onPick(t.dataset.id); break;
    case 'pickok': openPicker.ctx.onOk(); break;
    case 'libsel': { const id = t.dataset.id; libSel.has(id) ? libSel.delete(id) : libSel.add(id); markCard(id, libSel.has(id)); drawSelBar(); break; }
    case 'selclear': libSel.clear(); render(); break;
    case 'seladd': openAddTo(libSel, () => libSel.clear()); break;
    case 'addone': { const id = t.dataset.id; openAddTo([id], () => libSel.delete(id), () => openMove(null, id)); break; }
    case 'addrm': openAddTo.ctx.rm(t.dataset.id); break;
    case 'addweek': openAddTo.ctx.week(+t.dataset.w); break;
    case 'addday': openAddTo.ctx.day(+t.dataset.i); break;
    case 'addok': openAddTo.ctx.ok(); break;
    case 'pickback': openPicker.ctx.onBack(); break;
    case 'pickgrp': libGroup = t.dataset.g; openPicker.ctx.redraw(); break;
    case 'libgrp': libGroup = t.dataset.g; render(); break;
    case 'libopen': openMove(null, t.dataset.id); break;
    case 'track': trackMode = t.dataset.v; render(); break;
    case 'hatirlat': S.settings.hatirlat = t.dataset.v === '1'; save(); render(); toast(S.settings.hatirlat ? 'Hatırlatmalar açık' : 'Hatırlatmalar kapalı'); break;
    case 'tema': try { localStorage.setItem('fitplan.tema', t.dataset.v); } catch (e) {} TEMA.uygula(); render(); break;
    case 'haftarapor': trackMode = 'week'; repAnchor = new Date(); go('track'); break;
    case 'exadd': editDay.ctx.exadd(); break;
    case 'exdel': editDay.ctx.exdel(+t.dataset.j); break;
    case 'exup': editDay.ctx.exup(+t.dataset.j); break;
    case 'pdsave': editDay.ctx.save(); break;
    case 'perm': {
      if (!('Notification' in window)) break;
      const r = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
      if (r === 'granted') {
        S.settings.notify = true; save(); scheduleReminder(); render(); toast('Bildirimler açılıyor…');
        if (await UYE.bildirimAc()) notify('Bildirimler açık', 'Salondan gelen duyurular buraya düşecek.');
        else toast('İzin verildi ama kayıt tamamlanamadı. Uygulamayı internet varken yeniden açınca denenecek.');
      }
      if (TAB === 'settings') render(); break;
    }
    case 'ics': download(new Blob([buildICS(+$('#icsAlarm').value)], { type: 'text/calendar' }), 'fitplan-antrenman.ics'); toast('Dosyayı açıp takvimine ekle'); break;
    case 'export': exportData(); break;
    default: if (a && !HAZIR.tikla(a, t) && !BESIN.tikla(a, t) && !EGZ.tikla(a, t) && !BASLA.tikla(a, t)) UYE.tikla(a, t);
  }
});
document.addEventListener('change', e => {
  const t = e.target, a = t.dataset.act, k = todayKey();
  if (t.id === 'pdType') { editDay.ctx.type(); return; }
  // ekran burada yeniden çizilmez: çizilirse o sırada basılan düğme (Kaydet, Gittim) boşa gider
  if (a === 'burned') { dayLog(k, true).burned = kaloriOku(t.value) || null; save(); return; }
  if (t.dataset.ekset) { openAddTo.ctx.set(t.dataset.ekset, +t.value); return; }
  if (t.dataset.set) {
    const [w, g, j] = t.dataset.yer.split(',').map(Number), e = S.weeks[w].days[g].exercises[j], b = setBilgi(e);
    b[t.dataset.set] = +t.value; setKoy(e, b.s, b.r); save(); render(); toast(`Kaydedildi: ${setYaz(e)}`);
  }
});
// klavyenin onay tuşu, kutunun yanındaki düğmeye basmış sayılır
document.addEventListener('keydown', e => {
  const a = e.key === 'Enter' && e.target.dataset?.onay; if (!a) return;
  e.preventDefault(); e.target.blur(); $(`[data-act="${a}"]`)?.click();
});
// Klavye açılınca alt pencere onun üstüne çıkar; yoksa Kaydet düğmesi klavyenin arkasında kalır.
if (window.visualViewport) {
  const vv = window.visualViewport;
  const yerlestir = () => {
    const fark = Math.round(window.innerHeight - vv.height - vv.offsetTop), acik = vv.scale < 1.05 && fark > 80, kok = document.documentElement.style;
    if (!acik) { kok.removeProperty('--klavye'); kok.removeProperty('--gorunen'); return; }
    kok.setProperty('--klavye', fark + 'px'); kok.setProperty('--gorunen', Math.round(vv.height) + 'px');
    const el = document.activeElement; if (el?.closest('#sheet') && /^(INPUT|TEXTAREA)$/.test(el.tagName)) el.scrollIntoView({ block: 'center' });
  };
  vv.addEventListener('resize', yerlestir); vv.addEventListener('scroll', () => { if (document.documentElement.style.getPropertyValue('--klavye')) document.documentElement.style.setProperty('--klavye', Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) + 'px'); });
}
$('#btnSettings').addEventListener('click', () => go('settings'));
$('#btnYonetici').addEventListener('click', () => go('admin'));
document.addEventListener('visibilitychange', () => { if (!document.hidden && UYE.acikMi()) { scheduleReminder(); if (!$('#sheet').classList.contains('open') && TAB !== 'admin' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) render(); hedefOku(); } });

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').then(r => { SWREG = r; }).catch(() => {});
  navigator.serviceWorker.ready.then(r => { SWREG = r; if (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches) r.active?.postMessage({ uygulama: true }); });
  navigator.serviceWorker.addEventListener('message', e => { if (e.data?.hedef) hedefOku(); });
}
// açılış uyelik.js içinde: önce giriş denetlenir
