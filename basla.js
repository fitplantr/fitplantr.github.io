'use strict';
/* Yeni üyenin ilk açılışı: adım adım bilgiler, hedef, çalışma düzeni ve hazır program seçimi.
   S.tanit doğruysa (yeni hesap) ya da Ayarlar'dan “Programı baştan seç” denince açılır. Yöneticinin programını önceden hazırladığı üyeye program sorulmaz. */
const BASLA = (() => {
  const TASLAK = 'fitplan.tanit';
  let elle = false, adim = 0, d = null; // elle: Ayarlar'dan açıldı; d: henüz kaydedilmemiş yanıtlar
  const acik = () => UYE.acikMi() && (elle || S.tanit) && TAB !== 'admin' && TAB !== 'settings';
  const hazirProgram = () => d.hazir; // yönetici programı önceden hazırlamış
  const adimlar = () => hazirProgram() ? ['kisi', 'hedef', 'son'] : ['kisi', 'hedef', 'duzen', 'program', 'son'];
  const sakla = () => { try { sessionStorage.setItem(TASLAK, JSON.stringify({ adim, d })); } catch (e) { /* taslak yalnız kolaylık içindir */ } };
  function baslat() {
    let t = null; if (!elle) try { t = JSON.parse(sessionStorage.getItem(TASLAK) || 'null'); } catch (e) { /* bozuk taslak yok sayılır */ }
    const p = S.profile; d = t?.d || (elle ? { sex: p.sex, age: p.age, height: p.height, weight: p.weight, goal: p.goal, activity: p.activity, yer: '', seviye: '', gun: 0 } : { sex: '', age: '', height: '', weight: '', goal: '', activity: 0, yer: '', seviye: '', gun: 0 });
    d.hazir ??= !elle && !programsiz(S.weeks); adim = t ? Math.min(t.adim, adimlar().length - 1) : 0;
  }

  // ---------- seçenekler ----------
  const secim = (alan, l, sinif = '') => `<div class="tsec ${sinif}" role="group">${l.map(([v, ad, alt]) => `<button type="button" class="${String(d[alan]) === String(v) ? 'on' : ''}" aria-pressed="${String(d[alan]) === String(v)}" data-act="tsec" data-alan="${alan}" data-v="${v}"><b>${ad}</b>${alt ? `<small>${alt}</small>` : ''}</button>`).join('')}</div>`;
  const sayi = (alan, ad, ek) => `<label class="f">${ad}<input data-tanit="${alan}" inputmode="decimal" autocomplete="off" value="${esc(d[alan])}" placeholder="${ek}"></label>`;
  const HAREKET = [[1.2, 'Çoğunlukla oturuyorum', 'Masa başı iş, az yürüyüş'], [1.375, 'Ara sıra hareketliyim', 'Gün içinde biraz yürürüm'], [1.55, 'Günün çoğunda ayaktayım', 'Öğretmen, garson, mağaza çalışanı gibi'], [1.725, 'Bedenen çalışıyorum', 'İnşaat, taşıma, tarla işi gibi']];
  const yerler = () => [['salon', 'Spor salonunda', 'Makineler ve ağırlıklar'], ['ev', 'Evde', 'Dambılla ya da aletsiz'], ...(HAZIR.LISTE.some(p => p.tur.includes('pilates')) ? [['pilates', 'Pilates yapmak istiyorum', 'Matta, evde ya da salonda']] : [])];
  const SAYFA = {
    kisi: () => `<h1>Seni tanıyalım</h1><p>Kalori ve program önerilerini buna göre hesaplıyoruz.</p>${secim('sex', [['f', 'Kadın'], ['m', 'Erkek']], 'iki')}
      <div class="grid3" style="margin-top:16px">${sayi('age', 'Yaş', '30')}${sayi('height', 'Boy (cm)', '170')}${sayi('weight', 'Kilo (kg)', '70')}</div>`,
    hedef: () => `<h1>Hedefin ne?</h1><p>İstediğin zaman Ayarlar’dan değiştirebilirsin.</p>${secim('goal', [['cut', 'Kilo vermek', 'Yağ yakıp kasını korumak'], ['maintain', 'Formda kalmak', 'Kilonu koruyup dinç olmak'], ['bulk', 'Kilo almak', 'Kas yapıp güçlenmek']])}
      <h2>Spor dışında günün nasıl geçiyor?</h2>${secim('activity', HAREKET)}`,
    duzen: () => `<h1>Nasıl çalışmak istersin?</h1><p>Sana uyan programları buna göre seçeceğiz.</p>${secim('yer', yerler())}
      <h2>Spor geçmişin</h2>${secim('seviye', [['Başlangıç', 'Yeni başlıyorum'], ['Orta', 'Bir süredir yapıyorum'], ['İleri', 'Düzenli yapıyorum, en az bir yıl']])}
      <h2>Haftada kaç gün ayırabilirsin?</h2>${secim('gun', [[2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']], 'bes')}`,
    program: () => { const l = oneri(); return `<h1>Sana uygun programlar</h1><p>Birine dokun, günlerini incele, beğenirsen seç.</p><div class="hliste">${l.map((p, i) => HAZIR.kartCiz(p, i ? '' : 'Önerimiz', 'tprogram')).join('')}</div>
      ${d.yer === 'pilates' ? '<button class="btn block" style="margin-top:14px" data-act="tprogram" data-id="pil-bel">Bel fıtığım var</button>' : ''}<button class="btn block" style="margin-top:${d.yer === 'pilates' ? 8 : 14}px" data-act="ttum">Bütün hazır programları gör</button><button class="btn block ghost" style="margin-top:4px" data-act="tkendim">Programımı kendim hazırlayacağım</button>`; },
    son: () => { const n = [0, 1, 2, 3, 4, 5, 6].map(i => addDays(new Date(), i)).find(x => planFor(x).type !== 'rest'), bos = programsiz(S.weeks);
      return `<div class="kutla"><span class="ksimge">${I.check}</span><h1>Hazırsın!</h1><p>${bos ? 'Bilgilerin kaydedildi. Program sekmesinden günlerini kendin doldurabilir ya da hazır bir program seçebilirsin.' : hazirProgram() ? 'Antrenörün programını senin için hazırlamış.' : 'Programın kuruldu. Her gününü sonradan değiştirebilirsin.'}</p></div>
      <div class="ubilgi" style="margin-bottom:18px"><span>Günlük kalori hedefin</span><b>${fmt(targetKcal())} kcal</b><span>Dinlenirken yaktığın</span><b>${fmt(bmr())} kcal</b>${n && !bos ? `<span>İlk antrenmanın</span><b>${keyOf(n) === todayKey() ? 'Bugün' : DAY_NAMES[n.getDay()]}, ${esc(planFor(n).title)}</b>` : ''}</div>
      ${S.profile.goal === 'cut' && !acikUygun() ? `<p class="note">${ACIK_YOK}</p>` : ''}<p class="muted small">Bunlar genel tahminlerdir, tıbbi öneri değildir. Sağlık sorunun, sakatlığın ya da hamileliğin varsa başlamadan önce doktoruna danış.</p>`; },
  };
  // hedefe, yere, deneyime ve gün sayısına en yakın üç program
  function oneri() {
    const SV = ['Başlangıç', 'Orta', 'İleri'], ben = SV.indexOf(d.seviye), hedef = { cut: 'ver', bulk: 'al', maintain: 'form' }[d.goal];
    const uyar = p => d.yer === 'ev' ? p.tur.includes('ev') : d.yer === 'pilates' ? p.tur.includes('pilates') : !p.tur.includes('ev') && !p.tur.includes('pilates');
    const puan = p => { const sv = SV.map((x, i) => p.seviye.toLocaleLowerCase('tr').includes(x.toLocaleLowerCase('tr')) ? i : -1).filter(i => i >= 0), fark = Math.min(...sv.map(i => Math.abs(i - ben))), zor = Math.min(...sv) > ben;
      return (p.tur.includes(hedef) ? 4 : p.hedef && p.hedef !== d.goal ? -3 : 0) - fark * 2 - (zor ? 2 : 0) - Math.abs(p.gunler.filter(g => g.type !== 'rest').length - d.gun) * 1.2 + (!ben && p.tur.includes('yeni') ? 1.5 : 0); };
    return HAZIR.LISTE.filter(p => !p.bel && uyar(p)).map(p => [puan(p), p]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]);
  }

  // ---------- çizim ve geçişler ----------
  function ciz(v) {
    if (!d) baslat();
    const l = adimlar(), ad = l[adim], n = l.length - 1;
    v.innerHTML = `<div class="tanit">${ad === 'son' ? '' : `<div class="tust">${adim || elle ? `<button class="btn sm" data-act="tgeri">‹ ${adim ? 'Geri' : 'Vazgeç'}</button>` : '<span></span>'}<span class="muted small">${adim + 1}. adım, toplam ${n}</span></div>
      <div class="tcubuk" role="progressbar" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${adim + 1}" aria-label="Kurulum">${Array.from({ length: n }, (_, i) => `<i class="${i <= adim ? 'on' : ''}"></i>`).join('')}</div>`}
      ${SAYFA[ad]()}<p class="thata" id="tHata" role="alert"></p>
      ${ad === 'program' ? '' : `<button class="btn block primary tdevam" data-act="${ad === 'son' ? 'tbitir' : 'tdevam'}">${ad === 'son' ? 'Başla' : 'Devam'}</button>`}</div>`;
    $$('[data-tanit]', v).forEach(e => e.addEventListener('input', () => { d[e.dataset.tanit] = e.value.trim(); $('#tHata').textContent = ''; sakla(); }));
  }
  const aralik = (alan, ad, en, cok) => { const n = num(d[alan]); return n >= en && n <= cok ? '' : `${ad} ${en} ile ${cok} arasında olmalı.`; };
  function eksik() {
    switch (adimlar()[adim]) {
      case 'kisi': return !d.sex ? 'Cinsiyetini seç.' : aralik('age', 'Yaş', 14, 95) || aralik('height', 'Boy', 120, 220) || aralik('weight', 'Kilo', 30, 250);
      case 'hedef': return !d.goal ? 'Bir hedef seç.' : !num(d.activity) ? 'Gününün nasıl geçtiğini seç.' : '';
      case 'duzen': return !d.yer ? 'Nerede çalışacağını seç.' : !d.seviye ? 'Spor geçmişini seç.' : !num(d.gun) ? 'Gün sayısını seç.' : '';
    }
    return '';
  }
  function git(n) { adim = n; sakla(); render(); scrollTo(0, 0); gecmis(); }
  function profilYaz() { S.profile = { ...S.profile, sex: d.sex, age: Math.round(num(d.age)), height: num(d.height), weight: num(d.weight), goal: d.goal, activity: num(d.activity) }; save(); }
  function programSec(p) { profilYaz(); if (p) HAZIR.gec(HAZIR.haftasi(p)); else if (elle) { kapat(); go('program'); return; } progWeek = null; save(); closeSheet(); git(adimlar().indexOf('son')); }
  function kapat() { elle = false; d = null; adim = 0; if (S.tanit) { S.tanit = false; save(); } sessionStorage.removeItem(TASLAK); }
  function geri() { if (adim) { git(adim - 1); return; } if (elle) { kapat(); render(); } gecmis(); }
  function tikla(a, t) {
    switch (a) {
      case 'tsec': { d[t.dataset.alan] = t.dataset.v; sakla(); $$(`[data-alan="${t.dataset.alan}"]`).forEach(b => { const v = b === t; b.classList.toggle('on', v); b.setAttribute('aria-pressed', v); }); $('#tHata').textContent = ''; return true; }
      case 'tdevam': { const h = eksik(); if (h) { const e = $('#tHata'); e.textContent = h; e.scrollIntoView({ block: 'center', behavior: 'smooth' }); return true; } if (adimlar()[adim] === 'hedef') profilYaz(); git(adim + 1); return true; }
      case 'tgeri': geri(); return true;
      case 'tprogram': HAZIR.incele(t.dataset.id, programSec); return true;
      case 'ttum': HAZIR.incele(null, programSec); return true;
      case 'tkendim': programSec(null); return true;
      case 'tbitir': kapat(); go('today'); return true;
      case 'tanitac': closeSheet(); elle = true; d = null; adim = 0; go('today'); return true;
    }
    return false;
  }
  const sifirla = () => { elle = false; d = null; adim = 0; };
  return { acik, ciz, geri, tikla, sifirla, derinlik: () => acik() ? adim + (elle ? 1 : 0) : 0, oneri: x => { const e = d; d = x; try { return oneri(); } finally { d = e; } } };
})();
