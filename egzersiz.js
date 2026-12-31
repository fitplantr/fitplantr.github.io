'use strict';
/* Günlük hareket: egzersiz kaydı, adım, canlı yakılan kalori ve motive edici geri bildirim.
   Kayıt: S.log[gün].eg = [{ t: tür kimliği, n: görünen ad, dk, z: tempo (0 hafif, 1 orta, 2 yoğun), kcal, e: 1 (kalori elle yazıldıysa) }], S.log[gün].adim = sayı.
   Bazal metabolizma 24 saate bölünür; hareketlilik durumundan gelen günlük hareket yalnız 09.00 ile 19.00 arasında eklenir. Bunlar ayrıca sayıldığı için egzersizin kalorisi yalnız onun ÜSTÜNE eklenen kısımdır (app.js netKcal). Elle yazılmayan kalori her seferinde yeniden hesaplanır. */
const EGZ = (() => {
  // [kimlik, ad, renk, [hafif, orta, yoğun] MET, arama sözleri, dakikadaki adım]; MET değerleri: Fiziksel Aktivite Derlemesi (2011)
  const TUR = [
    ['yuruyus', 'Yürüyüş', '#08804f', [2.8, 3.5, 5], 'yurume tempolu gezinti', [80, 100, 120]],
    ['kosu', 'Koşu', '#d91a55', [7, 9.8, 11.8], 'kosma jogging kosu bandi', [150, 160, 170]],
    ['bant', 'Eğimli yürüyüş bandı', '#0e7490', [5.3, 6.5, 8], 'kosu bandi yokus', [90, 100, 110]],
    ['bisiklet', 'Bisiklet', '#2456f5', [4, 5.8, 8], 'pedal'],
    ['sabit', 'Kondisyon bisikleti', '#2456f5', [3.5, 4.8, 6.8], 'spinning salon bisiklet'],
    ['eliptik', 'Eliptik bisiklet', '#0e7490', [4, 5, 6.5], 'cross trainer', [100, 120, 130]],
    ['kurek', 'Kürek makinesi', '#0e7490', [3.5, 4.8, 7], 'rowing'],
    ['merdiven', 'Merdiven çıkma', '#96600a', [4, 6, 8.8], 'stair basamak', [70, 90, 110]],
    ['ip', 'İp atlama', '#c2410c', [8.8, 11.8, 12.3], 'atlama ipi', [100, 120, 140]],
    ['yuzme', 'Yüzme', '#0e7490', [4.5, 5.8, 8.3], 'havuz deniz'],
    ['pilates', 'Pilates', '#a3216f', [2.5, 3, 3.8], 'mat reformer'],
    ['yoga', 'Yoga', '#7c2fe0', [2.5, 3, 4], 'meditasyon'],
    ['esneme', 'Esneme', '#7c2fe0', [2, 2.3, 2.8], 'stretching germe'],
    ['agirlik', 'Ağırlık çalışması', '#d91a55', [3, 3.5, 5], 'fitness halter dambil vucut gelistirme', [20, 25, 30]],
    ['hiit', 'HIIT ve fonksiyonel', '#c2410c', [4.3, 6, 8], 'crossfit tabata interval', [50, 60, 70]],
    ['aerobik', 'Aerobik ve zumba', '#d91a55', [5, 6.5, 7.3], 'step grup dersi', [90, 110, 120]],
    ['dans', 'Dans', '#a3216f', [3, 5, 7.8], 'halay', [80, 100, 120]],
    ['boks', 'Boks ve kickboks', '#b3261e', [5.5, 7.8, 10.3], 'dovus muay thai karate', [50, 60, 70]],
    ['futbol', 'Futbol', '#08804f', [6, 7, 10], 'hali saha mac', [80, 100, 120]],
    ['basket', 'Basketbol', '#c2410c', [4.5, 6.5, 8], 'mac', [70, 90, 100]],
    ['voleybol', 'Voleybol', '#2456f5', [3, 4, 6], 'mac plaj', [40, 50, 60]],
    ['tenis', 'Tenis ve badminton', '#96600a', [5, 7.3, 8], 'raket', [60, 70, 80]],
    ['masa', 'Masa tenisi', '#96600a', [3.5, 4, 5], 'pinpon', [30, 40, 50]],
    ['doga', 'Doğa yürüyüşü', '#08804f', [5.3, 6, 7.8], 'dag trekking', [90, 100, 110]],
    ['ev', 'Ev işi', '#6a6787', [2.5, 3.3, 3.8], 'temizlik supurme', [30, 40, 50]],
    ['bahce', 'Bahçe işi', '#08804f', [3, 3.8, 5], 'toprak', [30, 40, 50]],
    ['diger', 'Başka bir egzersiz', '#6a6787', [3, 5, 7], 'diger ozel', [30, 50, 70]],
  ].map(([id, ad, renk, met, ara, adim]) => ({ id, ad, renk, met, ara, adim }));
  const TEMPO = ['Hafif', 'Orta', 'Yoğun'], HAFTALIK = 150; // Dünya Sağlık Örgütü önerisi: haftada en az 150 dakika
  const bulTur = id => TUR.find(t => t.id === id) || TUR.at(-1);
  const hesap = (t, z, dk) => Math.round(netKcal(t.met[z], dk));
  const kk = e => e.e ? num(e.kcal) : hesap(bulTur(e.t), e.z ?? 1, num(e.dk)); // kaydın kalorisi
  const liste = k => S.log[k]?.eg || [];

  // ---------- hesaplar ----------
  const kcal = k => liste(k).reduce((a, e) => a + kk(e), 0);
  const dakika = k => liste(k).reduce((a, e) => a + num(e.dk), 0);
  const adim = k => num(S.log[k]?.adim);
  const adimHedef = () => num(S.settings.adimHedef) || 8000;
  const km = n => n * S.profile.height * 0.414 / 100000;
  const yuruKcal = n => km(n) * S.profile.weight * 0.5; // dinlenmenin üstüne: her km'de kilo başına yaklaşık yarım kcal
  // adım kalorisi ilk adımdan başlar; kaydedilen egzersizin ve antrenmanın içindeki adımlar iki kez sayılmaz
  function adimKcal(k) {
    const l = S.log[k]; if (!adim(k)) return 0;
    let sayilan = liste(k).reduce((a, e) => a + (bulTur(e.t).adim?.[e.z ?? 1] || 0) * num(e.dk), 0);
    if (l.status === 'done') { const p = planFor(fromKey(k)); sayilan += (p.type === 'cardio' ? 110 : pilatesMi(p) ? 0 : 25) * antrenmanDk(k); }
    return yuruKcal(Math.max(0, adim(k) - sayilan));
  }
  const gecenDk = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60; };
  const gecen = k => k > todayKey() ? 0 : k < todayKey() ? 1 : gecenDk() / 1440; // günün geçen kısmı
  const bazal = k => bmr() * gecen(k);
  // spor dışındaki günlük hareket gece uyurken değil gündüz yakılır: tamamı bu saatlerin arasına yayılır
  const GUNDUZ = [9, 19];
  const gunduz = k => Math.min(1, Math.max(0, (gecen(k) * 24 - GUNDUZ[0]) / (GUNDUZ[1] - GUNDUZ[0])));
  const gunluk = k => (tdee() - bmr()) * gunduz(k);
  const toplam = k => bazal(k) + gunluk(k) + burnedFor(k);
  const acik = k => toplam(k) - intakeFor(k); // kalori açığı: yakılan − alınan (eksiyse fazla)
  const hareketDk = k => dakika(k) + (S.log[k]?.status === 'done' ? antrenmanDk(k) : 0);
  const haftaDk = (d = new Date()) => { const s = startOfWeek(d); return [0, 1, 2, 3, 4, 5, 6].reduce((a, n) => a + hareketDk(keyOf(addDays(s, n))), 0); };
  const hareketli = k => hareketDk(k) > 0 || adim(k) >= adimHedef();
  function ustUste() { let n = 0, d = new Date(); if (!hareketli(keyOf(d))) d = addDays(d, -1); while (n < 400 && hareketli(keyOf(d))) { n++; d = addDays(d, -1); } return n; }

  // ---------- kartlar ----------
  const SIM = {
    alev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.500c-4 0-6.800-2.700-6.800-6.500 0-4.400 3.700-6.200 4.300-12 3.600 1.900 5.300 4.800 5 7.600.9-.4 1.500-1.200 1.700-2.200 1.700 1.700 2.600 4 2.600 6.300 0 4.100-2.800 6.800-6.800 6.800z"/></svg>',
    adim: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.500 3.500c2 0 3 2 3 4.500 0 2-.7 3.300-.9 5H5.300C5 11 4.200 9.800 4.200 7.600c0-2.400 1.400-4.100 3.300-4.100zM5.500 15.500h4c.2 2-.6 3.500-2 3.500s-2.200-1.500-2-3.500zM16.500 6c1.900 0 3.300 1.700 3.300 4.100 0 2.200-.8 3.400-1.100 5.400h-4.300c-.2-1.700-.9-3-.9-5C13.500 8 14.500 6 16.500 6zM14.500 18h4c.2 2-.6 3.500-2 3.500s-2.200-1.500-2-3.500z"/></svg>',
  };
  const satir = (e, i, k) => { const t = bulTur(e.t); return `<div class="yk"><button class="grow" data-act="egduzenle" data-k="${k}" data-i="${i}" aria-label="${esc(e.n)} kaydını değiştir"><span class="ysad">${esc(e.n)}</span><small>${fmt(e.dk)} dakika${e.e ? '' : `, ${TEMPO[e.z ?? 1].toLocaleLowerCase('tr')} tempo`}</small></button><b style="color:${parlak(t.renk)}">+${fmt(kk(e))}</b><button class="ysil" data-act="egsil" data-k="${k}" data-i="${i}" aria-label="${esc(e.n)} sil">×</button></div>`; };
  const pay = (ad, deger, renk) => `<div style="--c:${renk}"><i></i>${ad}<b>${deger}</b></div>`;
  const kac = n => `${fmt(Math.abs(n))} kcal ${n < 0 ? 'fazla' : 'açık'}`;
  const COK_ACIK = () => acikUygun() ? 1000 : 300; // bundan büyük açık övülmez, yeterince yemesi hatırlatılır
  function acikRengi(k) {
    const a = acik(k), asti = intakeFor(k) > targetKcal() + burnedFor(k);
    return asti && a < 0 && S.profile.goal !== 'bulk' ? 'var(--bad)' : a >= 0 && !asti && acikUygun() && a <= COK_ACIK() ? 'var(--ok)' : 'var(--text)';
  }
  // büyük sayı ile yakılan ve alınan; bugünse dakikada bir kendiliğinden yenilenir
  function dengeUst(k) {
    const al = intakeFor(k), a = acik(k);
    return `${al ? `<div class="yaksayi" style="--r:${acikRengi(k)}"><b id="acikSayi">${fmt(Math.abs(a))}</b> kcal ${a < 0 ? 'fazla' : 'açık'}</div>` : ''}
      <div class="denge"><div style="--c:#d9480f"><span>Yakılan</span><b id="yakSayi">${fmt(toplam(k))}</b></div><i aria-hidden="true">−</i><div style="--c:#2456f5"><span>Alınan</span><b>${fmt(al)}</b></div></div>`;
  }
  function dengeSozu(k) {
    const al = intakeFor(k), hedef = targetKcal() + burnedFor(k), kalan = hedef - al, plan = tdee() - targetKcal(), son = tdee() + burnedFor(k) - al;
    if (!al) return k === todayKey() ? 'Yediklerini yazınca kalori açığın burada görünür.' : 'Bu güne yemek yazılmadığı için kalori açığı hesaplanamıyor.';
    if (k !== todayKey()) return acik(k) > COK_ACIK() ? 'Açık çok büyük görünüyor. Yazmadığın bir öğün varsa ekle; yeterince yemek kaslarını korur.' : '';
    if (kalan < 0) return `Bugünkü yeme hedefini ${fmt(-kalan)} kcal geçtin. Günü yaklaşık ${kac(son)}${son < 0 ? '' : 'la'} kapatırsın.`.replace('fazla kapatırsın', 'fazlayla kapatırsın');
    return `Bugün <b>${fmt(kalan)} kcal</b> daha yiyebilirsin. Hepsini yersen günü ${plan >= 10 ? `yaklaşık ${fmt(plan)} kcal açıkla` : plan <= -10 ? `yaklaşık ${fmt(-plan)} kcal fazlayla` : 'dengede'} kapatırsın.`;
  }
  function dokum(k) {
    const bugun = k === todayKey(), a = antrenmanKcal(k), e = kcal(k), ad = adimKcal(k), n = adim(k), ek = burnedFor(k);
    return `<details class="dokum" id="yakDokum" ${$('#yakDokum')?.open ? 'open' : ''}><summary>Yakılan nasıl hesaplandı?</summary>
        <div class="klist">${pay('Bazal metabolizma', `<span id="yakBazal">${fmt(bazal(k))}</span>`, '#7c2fe0')}${pay('Günlük hareket', `<span id="yakGunluk">+${fmt(gunluk(k))}</span>`, '#2456f5')}${a ? pay('Antrenman', '+' + fmt(a), '#d91a55') : ''}${pay('Egzersiz', e ? '+' + fmt(e) : '0', '#ff6b2c')}${pay(`Adım${n ? ` (${fmt(n)})` : ''}`, ad ? '+' + fmt(ad) : '0', '#08804f')}</div>
        <p class="muted small" style="margin:12px 0">${bugun ? `Dinlenirken bile saatte yaklaşık ${fmt(bmr() / 24)} kcal yakarsın. Hareketliliğin buna ${pad(GUNDUZ[0])}.00 ile ${GUNDUZ[1]}.00 arasında saatte ${fmt((tdee() - bmr()) / (GUNDUZ[1] - GUNDUZ[0]))} kcal ekler. Gün sonunda toplam <b id="yakSon">${fmt(tdee() + a + e + ad)}</b> kcal olur.` : 'Bütün günün toplamı.'}${ek ? ` Yeme hedefin, günlük ${fmt(targetKcal())} kcal ile hareketle yaktığın ${fmt(ek)} kcal toplamıdır.` : ''}${n && !ad ? ' Adımların, kaydettiğin egzersizin içinde sayıldı.' : ''}${!n && bugun ? ' Adımını yazarsan onun kalorisi de eklenir.' : ''}${S.log[k]?.status === 'done' && !S.log[k].burned && antrenmanDk(k) < minutesFor(k) ? ' Eklediğin egzersiz programdaki antrenmanla aynı olduğu için bir kez sayıldı.' : ''}</p>
        <button class="hdurum" data-act="gotab" data-tab="settings"><span>Hareketliliğin: <b>${hareketlilik()[1]}</b></span><em>Değiştir</em></button></details>`;
  }
  // kalori dengesi: yakılan − alınan = açık, yeme hedefi ve yakılanın dökümü
  function denge(k) {
    const bugun = k === todayKey(), al = intakeFor(k), hedef = targetKcal() + burnedFor(k), soz = dengeSozu(k);
    return `<div class="row between"><h3 style="margin:0">${al && acik(k) < 0 ? 'Kalori fazlası' : 'Kalori açığı'}</h3>${bugun ? '<span class="canli">Canlı</span>' : ''}</div>
      <div id="dengeUst">${dengeUst(k)}</div>
      <div class="row between small" style="margin-bottom:6px"><b>Yeme hedefi ${fmt(hedef)} kcal</b><span class="muted">${al > hedef ? `${fmt(al - hedef)} kcal geçildi` : `${fmt(hedef - al)} kcal ${bugun ? 'kaldı' : 'altında'}`}</span></div>
      <div class="bar" style="--day:${al > hedef && S.profile.goal !== 'bulk' ? 'var(--bad)' : '#2456f5'}"><i style="width:${Math.min(100, al / hedef * 100)}%"></i></div>
      ${soz ? `<p class="muted small" style="margin:10px 0 0">${soz}</p>` : ''}
      ${dokum(k)}`;
  }
  // o günün egzersizleri ve adımı
  function hareket(k) {
    const n = adim(k), h = adimHedef();
    return `${liste(k).map((x, i) => satir(x, i, k)).join('')}
      <div class="grid2" style="margin-top:${liste(k).length ? 10 : 0}px"><button class="btn primary" data-act="egekle" data-k="${k}">Egzersiz ekle</button><button class="btn" data-act="adimac" data-k="${k}">${n ? 'Adımı güncelle' : 'Adım gir'}</button></div>
      ${n ? `<div class="bar" style="margin-top:14px;--day:#08804f"><i style="width:${Math.min(100, n / h * 100)}%"></i></div><p class="muted small" style="margin:6px 0 0">${n >= h ? `Günlük ${fmt(h)} adım hedefini tamamladın.` : `Günlük ${fmt(h)} adım hedefine ${fmt(h - n)} adım kaldı.`}</p>` : ''}`;
  }
  // ---------- bugün ekranı ----------
  const GUNLUK_DK = 30; // günde yarım saat: haftalık 150 dakika önerisinin beş güne bölünmüşü
  const YOL = r => { const d = r * Math.SQRT1_2; return `M${(120 - d).toFixed(1)} ${(118 + d).toFixed(1)}A${r} ${r} 0 1 1 ${(120 + d).toFixed(1)} ${(118 + d).toFixed(1)}`; }; // altı açık halka
  const RENK = { al: ['#2f6bff', '#22d3ff'], dk: ['#ff2d6b', '#ff9a2e'], ad: ['#12c98a', '#b6f23c'], asti: ['#ff3b30', '#ff7a5c'] };
  const halka = (r, ad, oran) => { const p = Math.max(0, Math.min(1, oran || 0)) * 100; return `<path class="iz" pathLength="100" stroke="url(#h${ad})" d="${YOL(r)}"/>${p > 0 ? `<path class="dol" pathLength="100" stroke="url(#h${ad})" stroke-dasharray="${p.toFixed(1)} 200" d="${YOL(r)}"/>` : ''}`; };
  // halkaların ortası: yemek yazıldıysa kalori açığı, yazılmadıysa yakılan
  const orta = k => { const al = intakeFor(k), a = acik(k); return al ? `<b id="acikSayi" style="--r:${acikRengi(k)}">${fmt(Math.abs(a))}</b>kcal ${a < 0 ? 'fazla' : 'açık'}` : `<b>${fmt(toplam(k))}</b>kcal yakıldı`; };
  function ozetKarti(k) {
    const al = intakeFor(k), hedef = targetKcal() + burnedFor(k), dk = hareketDk(k), n = adim(k), h = adimHedef(), soz = dengeSozu(k), asti = al > hedef && S.profile.goal !== 'bulk';
    const sporKcal = Math.round(antrenmanKcal(k) + kcal(k)), adKcal = Math.round(adimKcal(k)), arti = n => n ? `<em>+${fmt(n)} kcal</em>` : '';
    const uc = (renk, ad, deger, alt, is) => `<button style="--c:${renk}" ${is}><span><i></i>${ad}</span><b>${deger}</b><small>${alt}</small></button>`;
    return `<section class="card gozet" id="yakKart" data-k="${k}"><div class="row between"><h3 style="margin:0">Günün özeti</h3><span class="canli">Canlı</span></div>
      <div class="halka"><svg viewBox="0 0 240 204" aria-hidden="true"><defs>${Object.entries(RENK).map(([ad, [a, b]]) => `<linearGradient id="h${ad}" x1="0" x2="1" y1="1" y2="0"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}</defs>${halka(104, asti ? 'asti' : 'al', al / hedef)}${halka(85, 'dk', dk / GUNLUK_DK)}${halka(66, 'ad', n / h)}</svg><div class="hic" id="ortaSayi">${orta(k)}</div></div>
      <div class="uclu">${uc(asti ? '#ff5a4a' : '#3d8bff', 'Alınan', fmt(al), `/ ${fmt(hedef)} kcal`, 'data-act="gotab" data-tab="food"')}${uc('#ff5f4d', 'Egzersiz', fmt(dk), `/ ${GUNLUK_DK} dk${arti(sporKcal)}`, `data-act="egekle" data-k="${k}"`)}${uc('#4fdc7a', 'Adım', fmt(n), `/ ${fmt(h)}${arti(adKcal)}`, `data-act="adimac" data-k="${k}"`)}</div>
      <div class="denge cip" style="margin:0"><div style="--c:#ff6b2c"><span>Yakılan</span><b id="yakSayi">${fmt(toplam(k))}</b></div><i aria-hidden="true">−</i><div style="--c:#2f6bff"><span>Alınan</span><b>${fmt(al)}</b></div></div>
      ${soz ? `<p class="muted small" style="margin:12px 0 0">${soz}</p>` : ''}
      ${dokum(k)}${liste(k).map((x, i) => satir(x, i, k)).join('')}</section>`;
  }
  const HIZLI = [
    ['Yemek', '#1f5fff', '#19b9ff', '<path d="M7 3v7a2.500 2.500 0 0 0 5 0V3M9.500 3v18M17 3c-2 1.500-3 4-3 7 0 2 1 3 3 3zM17 13v8"/>', () => 'data-act="ybugun"'],
    ['Egzersiz', '#d91a55', '#ff7a2c', '<path d="M6.500 6.500v11M17.500 6.500v11M3 9.500v5M21 9.500v5M6.500 12h11"/>', k => `data-act="egekle" data-k="${k}"`],
    ['Adım', '#08804f', '#4fbf2e', SIM.adim.replace(/<\/?svg[^>]*>/g, ''), k => `data-act="adimac" data-k="${k}"`],
    ['Hareket', '#6a26d9', '#c43bd0', '<path d="M8 5l11 7-11 7z"/>', () => 'data-act="gotab" data-tab="library"'],
    ['Program', '#b45309', '#e8940c', '<rect x="4" y="4.500" width="16" height="16" rx="3"/><path d="M8 10h8M8 15h5M8 2.500v4M16 2.500v4"/>', () => 'data-act="hazir"'],
  ];
  const hizli = k => `<section class="card hizli">${HIZLI.map(([ad, a, b, cizim, is]) => `<button ${is(k)}><i style="--c:${a};--c2:${b}"><svg viewBox="0 0 24 24" aria-hidden="true">${cizim}</svg></i>${ad}</button>`).join('')}</section>`;
  // ikili kartlar: haftalık hareket, son yedi günün açığı, protein ve yarın
  function ikililer(k, yarin) {
    const hb = startOfWeek(new Date()), hafta = [0, 1, 2, 3, 4, 5, 6].map(n => hareketDk(keyOf(addDays(hb, n)))), hd = haftaDk(), enc = Math.max(30, ...hafta), s = ustUste();
    const son = [7, 6, 5, 4, 3, 2, 1].map(n => { const g = keyOf(addDays(new Date(), -n)); return { k: g, intake: intakeFor(g) }; }), o = ortAcik(son), ac7 = son.map(x => x.intake ? acik(x.k) : null), enb = Math.max(300, ...ac7.map(x => Math.abs(x || 0)));
    const p = proteinFor(k), ph = proteinTarget(), sut = (v, m) => `<i class="${v ? '' : 'bos'}" style="height:${Math.round(Math.max(.1, Math.abs(v || 0) / m) * 36)}px"></i>`;
    return `<div class="ikili">
      <button class="ikart" style="--c:#d91a55" data-act="haftarapor"><span>Bu haftaki hareket</span><b>${fmt(hd)} <small>/ ${HAFTALIK} dk</small></b><div class="mini" aria-hidden="true">${hafta.map(x => sut(x, enc)).join('')}</div><em>${hd >= HAFTALIK ? 'Haftalık hedef tamam' : s > 1 ? `Üst üste ${s} gün` : `${fmt(HAFTALIK - hd)} dakika kaldı`}</em></button>
      <button class="ikart" style="--c:#e2562c" data-act="haftarapor"><span>${o != null && o < 0 ? 'Kalori fazlası' : 'Kalori açığı'}, 7 gün</span><b>${o == null ? '–' : fmt(Math.abs(o))} <small>${o == null ? '' : 'kcal / gün'}</small></b><div class="mini" aria-hidden="true">${ac7.map(x => sut(x, enb)).join('')}</div><em>${o == null ? 'Yemek yazdıkça dolar' : `Yemek yazılan ${son.filter(x => x.intake).length} günün ortalaması`}</em></button>
      <button class="ikart" style="--c:#7c2fe0" data-act="gotab" data-tab="food"><span>Protein</span><b>${fmt(p)} <small>/ ${fmt(ph)} g</small></b><div class="bar" style="--day:#7c2fe0"><i style="width:${Math.min(100, p / ph * 100)}%"></i></div><em>${p >= ph ? 'Bugünkü hedef tamam' : `${fmt(ph - p)} gram kaldı`}</em></button>
      ${yarin ? `<button class="ikart" style="--c:#0e7490" data-act="gotab" data-tab="program"><span>Yarın</span><b class="yazi">${esc(yarin.title)}</b><em>${yarin.type === 'strength' ? `${yarin.exercises.length} hareket` : yarin.type === 'cardio' ? `${yarin.minutes} dakika kardiyo` : 'Kasların toparlansın'}</em></button>` : `<button class="ikart" style="--c:#0e7490" data-act="hazir"><span>Yarın</span><b class="yazi">Program seç</b><em>Sana uygun hazır programlara bak</em></button>`}</div>`;
  }
  // takvimde bir günün, raporda ve yönetici ekranında bir dönemin açığı. Yemek yazılmayan günler ve bitmemiş bugün ortalamaya girmez.
  const gunAcigi = k => intakeFor(k) ? `<p class="acikozet">${k === todayKey() ? 'Şu ana kadar' : 'Günün sonucu'}: <b>${kac(acik(k))}</b></p>` : '';
  const acikGunleri = gunler => gunler.filter(x => x.k < todayKey() && x.intake > 0);
  const ortAcik = gunler => { const g = acikGunleri(gunler); return g.length ? g.reduce((t, x) => t + acik(x.k), 0) / g.length : null; };
  function donemAcigi(gunler) {
    const n = acikGunleri(gunler).length, o = ortAcik(gunler);
    return o == null ? '<p class="muted small" style="margin:12px 0 0">Yemek yazılan günler bitince ortalama kalori açığı burada görünür.</p>' : `<p class="acikozet">Günde ortalama <b>${kac(o)}</b><small>Yemek yazılan ${n} günün toplamı: ${kac(o * n)}</small></p>`;
  }
  // takvimde ve yönetici ekranında o günün egzersizleri (yalnız okunur)
  const ozet = (k, baslik) => liste(k).length ? `${baslik ? '<h3>Eklediği egzersizler</h3>' : ''}<div style="margin:${baslik ? '0 0 16px' : '12px 0 0'}">${liste(k).map(e => `<div class="li"><div class="grow" style="font-weight:600;overflow-wrap:anywhere">${esc(e.n)}<div class="muted small" style="font-weight:400">${fmt(e.dk)} dakika</div></div><b>+${fmt(kk(e))} kcal</b></div>`).join('')}</div>` : '';
  // canlı sayı: sayfayı yeniden çizmeden yalnız rakamları yeniler
  let sonGun = todayKey();
  setInterval(() => {
    if (document.hidden || !UYE.acikMi()) return;
    if (sonGun !== todayKey()) { sonGun = todayKey(); if (!$('#sheet').classList.contains('open') && TAB !== 'admin') render(); return; } // gece yarısı yeni güne geç
    const c = $('#yakKart'); if (!c || c.dataset.k !== todayKey()) return;
    const k = c.dataset.k; if ($('#yakSayi').textContent === fmt(toplam(k))) return;
    if ($('#dengeUst')) $('#dengeUst').innerHTML = dengeUst(k); else { $('#yakSayi').textContent = fmt(toplam(k)); $('#ortaSayi').innerHTML = orta(k); } $('#yakBazal').textContent = fmt(bazal(k)); $('#yakGunluk').textContent = '+' + fmt(gunluk(k));
  }, 5000);

  // ---------- egzersiz ekleme ----------
  let gun = null, sec = null, q = ''; // sec: { t, dk, z, elle, ad, i (düzenlenen sıra) }
  function son() { // en son kullanılan türler önde
    const g = []; for (const k of Object.keys(S.log).sort().reverse()) { for (const e of [...liste(k)].reverse()) if (!g.includes(e.t)) g.push(e.t); if (g.length > 3) break; }
    return g.slice(0, 4);
  }
  function turListesi() {
    const ara = sadeles(q).trim(), s = son();
    const l = ara ? TUR.filter(t => sadeles(`${t.ad} ${t.ara}`).includes(ara)) : [...s.map(bulTur), ...TUR.filter(t => !s.includes(t.id))];
    return (l.length ? l : [TUR.at(-1)]).map((t, i) => `<button class="egtur" style="--c:${t.renk}" data-act="egsec" data-id="${t.id}"><b>${t.ad}</b><small>${!ara && i < s.length ? 'Son yaptığın' : `30 dakikada yaklaşık ${fmt(hesap(t, 1, 30))} kcal`}</small></button>`).join('');
  }
  function ac(k) {
    gun = k || todayKey(); q = '';
    openSheet(`<div class="grab"></div><div class="ysayfa"><div class="row between" style="margin-bottom:4px"><h2 style="margin:0">Ne yaptın?</h2><button class="btn sm" data-act="close">Kapat</button></div>
      <p class="muted small" style="margin:0 0 12px">${gun === todayKey() ? 'Bugün' : fmtDate(fromKey(gun))} için egzersizini seç</p>
      <input id="egAra" type="search" placeholder="Egzersiz ara" aria-label="Egzersiz ara" autocomplete="off" style="margin-bottom:12px"><div class="egliste" id="egListe">${turListesi()}</div></div>`);
    $('#egAra').addEventListener('input', e => { q = e.target.value; $('#egListe').innerHTML = turListesi(); });
  }
  const secKcal = () => sec.elle !== '' && sec.elle != null ? num(sec.elle) : hesap(bulTur(sec.t), sec.z, num(sec.dk));
  function detay() {
    const t = bulTur(sec.t), yeni = sec.i == null;
    openSheet(`<div class="grab"></div><div class="row between" style="margin-bottom:14px"><h2 style="margin:0">${esc(t.id === 'diger' ? 'Egzersizini yaz' : t.ad)}</h2><button class="btn sm" data-act="${yeni ? 'eggeri' : 'close'}">${yeni ? '‹ Geri' : 'Kapat'}</button></div>
      ${t.id === 'diger' ? `<label class="f">Adı<input id="egAd" maxlength="40" value="${esc(sec.ad || '')}" placeholder="Örneğin: Kaya tırmanışı"></label>` : ''}
      <h3>Ne kadar sürdü?</h3>
      <div class="yadet"><button class="btn" data-act="egdk" data-n="-5" aria-label="5 dakika azalt">−</button><label><input id="egDk" inputmode="numeric" value="${sec.dk}" aria-label="Süre, dakika">dk</label><button class="btn" data-act="egdk" data-n="5" aria-label="5 dakika artır">+</button></div>
      <div class="chips" style="margin-bottom:18px">${[15, 30, 45, 60, 90].map(n => `<button class="chip" data-act="egdk" data-v="${n}">${n} dk</button>`).join('')}</div>
      <h3>Tempon nasıldı?</h3>
      <div class="seg" id="egTempo">${TEMPO.map((ad, z) => `<button class="${z === sec.z ? 'on' : ''}" aria-pressed="${z === sec.z}" data-act="egtempo" data-z="${z}">${ad}</button>`).join('')}</div>
      <div class="egkcal" style="--c:${t.renk}"><b id="egKcal">${fmt(secKcal())}</b> kcal<small id="egNot"></small></div>
      <details class="elle" ${sec.elle ? 'open' : ''}><summary>Saatin kalori gösterdiyse “aktif” olanı yaz</summary><label class="f">Saatteki aktif kalori<input id="egElle" data-onay="egkaydet" enterkeyhint="done" inputmode="numeric" value="${esc(sec.elle ?? '')}" placeholder="Boş bırakırsan tahmin kullanılır"></label></details>
      <div class="pickfoot"><button class="btn block primary" data-act="egkaydet">${yeni ? 'Kaydet' : 'Değişikliği kaydet'}</button>${yeni ? '' : `<button class="btn block ghost" style="margin-top:6px;color:var(--bad)" data-act="egsil" data-k="${gun}" data-i="${sec.i}">Bu kaydı sil</button>`}</div>`, yeni ? () => ac(gun) : null);
    $('#egDk').addEventListener('input', e => { sec.dk = Math.min(1440, num(e.target.value)); yenile(); });
    $('#egElle').addEventListener('input', e => { sec.elle = e.target.value.trim(); yenile(); });
    $('#egAd')?.addEventListener('input', e => { sec.ad = e.target.value; });
    yenile();
  }
  function yenile() { $('#egKcal').textContent = fmt(secKcal()); $('#egNot').textContent = sec.elle ? 'Saatindeki değer kullanılıyor' : `${fmt1(S.profile.weight)} kiloya göre tahmin, bazal metabolizmanın üstüne eklenir`; }

  // ---------- motive edici geri bildirim ----------
  const SOZ = {
    yuruyus: ['Her adım sayılır, güzel yürüyüştü.', 'Temiz hava ve hareket, bugün kendine iyi baktın.'], kosu: ['Kalbin bu koşu için sana teşekkür ediyor.', 'Güçlü bir koşuydu, nefesini toparla ve su iç.'],
    yuzme: ['Bütün vücudunu çalıştırdın, harika.'], pilates: ['Merkezin güçleniyor, duruşun da.', 'Kontrollü ve sakin, tam da olması gerektiği gibi.'], yoga: ['Hem bedenine hem zihnine iyi geldi.'], esneme: ['Esnemek de antrenmanın parçasıdır, iyi yaptın.'],
    agirlik: ['Kasların bu emeği unutmaz.', 'Bugün dünden biraz daha güçlüsün.'], hiit: ['Kısa ama sağlam bir çalışmaydı.'], ev: ['Ev işi de harekettir, saymayı unutmaman güzel.'], dans: ['Eğlenirken kalori yaktın, en güzeli bu.'],
    genel: ['Bugün kendin için bir şey yaptın.', 'Düzenli küçük adımlar büyük fark yaratır.', 'Başlamak en zor kısmıydı, sen onu geçtin.', 'Devam ettikçe daha kolay gelecek.', 'Emeğine sağlık, bu iş sende.'],
  };
  const rast = l => l[Math.floor(Math.random() * l.length)];
  // Duruma en uygun övgüyü seçer. once: kayıttan önceki haftalık dakika; e: yeni kayıt
  function ovgu(k, e, once) {
    const hepsi = Object.entries(S.log).flatMap(([g, l]) => (l?.eg || []).map(x => ({ ...x, g }))), onceki = hepsi.filter(x => x.t === e.t && x.n === e.n), hafta = haftaDk(fromKey(k)), seri = ustUste();
    const sonGun_ = Object.keys(S.log).filter(g => g < k && hareketli(g)).sort().at(-1), ara = sonGun_ ? Math.round((fromKey(k) - fromKey(sonGun_)) / 864e5) : 0;
    if (hepsi.length === 1) return ['İlk kaydın tamam!', 'Bundan sonrası düzen işi. Yarın kısa da olsa bir şey ekle.'];
    if (once < HAFTALIK && hafta >= HAFTALIK) return ['Haftalık hedef tamam!', `Bu hafta ${fmt(hafta)} dakika hareket ettin. Sağlık için önerilen 150 dakikayı geçtin.`];
    if (onceki.length > 1 && onceki.every(x => x === e || num(x.dk) <= num(e.dk)) && onceki.filter(x => num(x.dk) === num(e.dk)).length === 1) return ['Yeni rekor!', `${e.n} için şimdiye kadarki en uzun süren: ${fmt(e.dk)} dakika.`];
    if (ara >= 5) return ['Tekrar hoş geldin!', `${ara} gün aradan sonra geri dönmek en zor kısmıydı, onu yaptın.`];
    if (seri >= 3 && k === todayKey()) return [`Üst üste ${seri} gün!`, 'Alışkanlık böyle kurulur. Yarın kısa bir yürüyüş bile seriyi korur.'];
    if (liste(k).length > 1) return ['Bir tane daha!', `Bugün ${fmt(dakika(k))} dakika egzersiz yaptın.`];
    const s = new Date().getHours(); if (k === todayKey() && s < 10 && s > 3) return ['Güne hareketle başladın!', rast(SOZ[e.t] || SOZ.genel)];
    return [rast(['Eline sağlık!', 'Harika iş!', 'Aferin sana!', 'Çok iyi gidiyorsun!']), rast([...(SOZ[e.t] || []), ...SOZ.genel])];
  }
  const kutuC = (d, ad, renk) => `<div style="--c:${renk}"><b>${d}</b><span>${ad}</span></div>`;
  function kutla([baslik, soz], kutular, simge = SIM.alev) {
    const t = haftaDk(), p = Math.min(100, t / HAFTALIK * 100);
    openSheet(`<div class="grab"></div><div class="kutla" role="status"><span class="ksimge">${simge}</span><h2>${baslik}</h2><p>${esc(soz)}</p></div>
      <div class="ykutu" style="grid-template-columns:repeat(${kutular.length},1fr)">${kutular.map(x => kutuC(...x)).join('')}</div>
      <div class="row between small" style="margin-bottom:6px"><b>Bu hafta</b><span class="muted">${fmt(t)} / ${HAFTALIK} dakika</span></div><div class="bar" style="--day:var(--ok)"><i style="width:${p}%"></i></div>
      <button class="btn block primary" style="margin-top:18px" data-act="close">Tamam</button>`);
    vibrate([60, 60, 120]);
  }
  function kaydet() {
    const t = bulTur(sec.t), dk = Math.round(num(sec.dk)), k = gun;
    if (dk < 1) { toast('Süreyi yaz'); $('#egDk').focus(); return; }
    const ad = t.id === 'diger' ? (sec.ad || '').trim() : t.ad; if (!ad) { toast('Egzersizin adını yaz'); $('#egAd').focus(); return; }
    const e = { t: t.id, n: ad, dk, z: sec.z, kcal: Math.round(secKcal()), ...(sec.elle ? { e: 1 } : {}) }, l = dayLog(k, true), once = haftaDk(fromKey(k));
    if (sec.i != null) { l.eg[sec.i] = e; save(); closeSheet(); render(); toast('Kayıt güncellendi'); return; }
    (l.eg ||= []).push(e); save(); render();
    kutla(ovgu(k, e, once), [[fmt(e.kcal), 'kcal yaktın', '#d9480f'], [fmt(e.dk), 'dakika', '#2456f5'], [fmt(toplam(k)), k === todayKey() ? 'bugün toplam' : 'gün toplamı', '#7c2fe0']]);
  }
  // programdaki antrenman “Gittim” diye işaretlenince
  function antrenmanBitti(k) {
    const n = streak(), hafta = haftaDk(), once = hafta - minutesFor(k);
    kutla(once < HAFTALIK && hafta >= HAFTALIK ? ['Haftalık hedef tamam!', `Bu hafta ${fmt(hafta)} dakika hareket ettin.`] : n > 0 && n % 5 === 0 ? [`${n} antrenman üst üste!`, 'Planını kaçırmadan sürdürüyorsun. Bu düzen sonuç getirir.'] : [rast(['Antrenman tamam!', 'Bugünü de bitirdin!', 'Plana sadık kaldın!']), rast([...SOZ.agirlik, ...SOZ.genel])],
      [[fmt(antrenmanKcal(k)), 'kcal yaktın', '#d9480f'], [fmt(minutesFor(k)), 'dakika', '#2456f5'], [n, 'antrenman serisi', '#7c2fe0']]);
  }

  // ---------- adım ----------
  function adimAc(k) {
    gun = k || todayKey(); const n = adim(gun), bugun = gun === todayKey();
    openSheet(`<div class="grab"></div><div class="row between" style="margin-bottom:10px"><h2 style="margin:0">Adımların</h2><button class="btn sm" data-act="close">Kapat</button></div>
      <p class="muted small" style="margin:0 0 12px">Telefonunun Sağlık ya da Google Fit ekranındaki ${bugun ? 'bugünkü' : 'o günkü'} toplam adımı yaz.</p>
      <label class="f">Toplam adım<input id="adimSayi" data-onay="adimkaydet" enterkeyhint="done" inputmode="numeric" value="${n || ''}" placeholder="Örneğin 6500"></label>
      <p class="note" id="adimNot" style="margin:0 0 12px"></p>
      <label class="f">Günlük adım hedefin<select id="adimHedef">${[4000, 5000, 6000, 7000, 8000, 10000, 12000, 15000].map(h => `<option value="${h}" ${h === adimHedef() ? 'selected' : ''}>${fmt(h)} adım</option>`).join('')}</select></label>
      <button class="btn block primary" data-act="adimkaydet">Kaydet</button>
      ${bugun && 'DeviceMotionEvent' in window ? `<hr><h3>Yürüyüşe mi çıkıyorsun?</h3><p class="muted small" style="margin:0 0 12px">Sayaç adımlarını telefonun hareketinden sayar. Uygulama açık kaldığı sürece çalışır; ekranı kapatırsan durur.</p><button class="btn block" data-act="adimsay">Yürüyüş sayacını başlat</button>` : ''}`);
    const yaz = () => { const x = sayiOku($('#adimSayi').value); $('#adimNot').textContent = x ? `Yaklaşık ${fmt1(km(x))} km, ${fmt(yuruKcal(x))} kcal. Yakılan kalorine eklenir; kaydettiğin yürüyüş ve antrenmanın adımları iki kez sayılmaz.` : 'Attığın her adımın kalorisi yakılana eklenir.'; };
    $('#adimSayi').addEventListener('input', yaz); yaz();
    $('#adimHedef').addEventListener('change', e => { S.settings.adimHedef = +e.target.value; save(); });
  }
  const sayiOku = v => Math.min(100000, parseInt(String(v).replace(/\D/g, ''), 10) || 0); // “6.500” da yazılabilir
  function adimYaz(k, n, sessiz) {
    const once = adim(k), l = dayLog(k, true), h = adimHedef(); l.adim = n || null; save(); if (sessiz) return; render();
    if (n >= h && once < h) kutla(['Adım hedefin tamam!', `${fmt(n)} adımla günlük ${fmt(h)} adım hedefini geçtin.`], [[fmt(n), 'adım', '#08804f'], [fmt1(km(n)), 'km', '#2456f5'], [fmt(yuruKcal(n)), 'kcal', '#d9480f']], SIM.adim);
    else { closeSheet(); toast(n > once ? rast([`${fmt(n)} adım. Hedefine ${fmt(Math.max(0, h - n))} kaldı`, `Güzel, ${fmt1(km(n))} km yürüdün`]) : 'Adım kaydedildi'); }
  }
  /* Adım algılama: ivmenin büyüklüğünden yerçekimi süzülür, yürüyüşteki inip çıkmalar sayılır.
     Yalnız düzenli gelen (0,28 ile 1,4 saniye arası) sallantılar sayılır; ilk altısı doğrulanınca eklenir. */
  function algilayici(say) {
    let yer = null, duz = 0, tepe = 0, dip = 0, cikis = false, sonT = 0, bekleyen = 0, sayiyor = false;
    return (x, y, z, t) => {
      const b = Math.hypot(x, y, z); if (!isFinite(b)) return; if (yer == null) { yer = b; return; }
      yer += (b - yer) * 0.04; duz += (b - yer - duz) * 0.35;
      if (cikis) { if (duz > tepe) tepe = duz; else if (tepe - duz > 0.9) { cikis = false; dip = duz; if (tepe > 0.45) vurus(t); } }
      else if (duz < dip) dip = duz; else if (duz - dip > 0.9) { cikis = true; tepe = duz; }
    };
    function vurus(t) {
      const f = t - sonT; if (f < 280) return; sonT = t;
      if (f > 1400) { bekleyen = 1; sayiyor = false; return; }
      if (sayiyor) say(1); else if (++bekleyen >= 6) { sayiyor = true; say(bekleyen); }
    }
  }
  let sayac = null; // { taban, n, bas, dinle, kilit }
  async function sayacBaslat() {
    try { if (DeviceMotionEvent.requestPermission && await DeviceMotionEvent.requestPermission() !== 'granted') { toast('Hareket izni verilmedi'); return; } } catch (e) { toast('Hareket izni alınamadı'); return; }
    const taban = adim(todayKey()), k = todayKey(); let veri = false, yazilan = 0;
    sayac = { k, taban, n: 0, bas: Date.now() };
    const say = algilayici(a => { sayac.n += a; ekran(); if (sayac.n - yazilan >= 50) { yazilan = sayac.n; adimYaz(k, taban + sayac.n, true); } });
    sayac.dinle = e => { const i = e.accelerationIncludingGravity; if (!i || i.x == null) return; veri = true; say(i.x, i.y, i.z, e.timeStamp || performance.now()); };
    closeSheet(); document.body.insertAdjacentHTML('beforeend', `<div id="sayacEkran" role="dialog" aria-label="Yürüyüş sayacı"><p>Yürüyüş sayacı</p><b id="syAdim">0</b><span>adım</span><div id="syAlt"></div><p class="syNot" id="syNot">Telefonu cebine koyabilirsin. Ekran açık kalır ama kararır.</p><button class="btn" data-act="adimbitir">Bitir ve kaydet</button></div>`);
    addEventListener('devicemotion', sayac.dinle); uyanik(); sayac.saat = setInterval(ekran, 1000);
    setTimeout(() => { if (sayac && !veri) $('#syNot').textContent = 'Bu telefon ya da tarayıcı hareket bilgisini vermiyor. Adımını elle yazabilirsin.'; }, 3000);
  }
  async function uyanik() { try { sayac.kilit = await navigator.wakeLock?.request('screen'); } catch (e) { /* ekran açık tutulamadı; sayaç yine çalışır */ } }
  function ekran() { if (!sayac || !$('#syAdim')) return; $('#syAdim').textContent = fmt(sayac.n); $('#syAlt').textContent = `${mmss((Date.now() - sayac.bas) / 1000)}, ${fmt1(km(sayac.n))} km`; }
  function sayacBitir() {
    const s = sayac; if (!s) return; removeEventListener('devicemotion', s.dinle); clearInterval(s.saat); s.kilit?.release?.().catch(() => {}); sayac = null; $('#sayacEkran')?.remove();
    if (!s.n) { toast('Adım sayılmadı'); return; }
    const h = adimHedef(), t = s.taban + s.n; adimYaz(s.k, t, true); render();
    kutla(t >= h && s.taban < h ? ['Adım hedefin tamam!', `Bugün ${fmt(t)} adıma ulaştın.`] : ['Güzel yürüyüştü!', rast(SOZ.yuruyus)], [[fmt(s.n), 'adım', '#08804f'], [fmt1(km(s.n)), 'km', '#2456f5'], [fmt(t), 'bugün toplam', '#7c2fe0']], SIM.adim);
  }
  document.addEventListener('visibilitychange', () => { if (sayac && !document.hidden) uyanik(); }); // arka plandan dönünce ekranı yeniden açık tut

  // ---------- dokunmalar ----------
  function tikla(a, t) {
    switch (a) {
      case 'egekle': ac(t.dataset.k); return true;
      case 'eggeri': ac(gun); return true;
      case 'egsec': sec = { t: t.dataset.id, dk: 30, z: 1, elle: '', ad: t.dataset.id === 'diger' ? q.trim() : '' }; detay(); return true;
      case 'egduzenle': { gun = t.dataset.k; const e = liste(gun)[+t.dataset.i]; if (e) { sec = { t: e.t, dk: e.dk, z: e.z ?? 1, elle: e.e ? String(e.kcal) : '', ad: e.n, i: +t.dataset.i }; detay(); } return true; }
      case 'egdk': sec.dk = t.dataset.v ? +t.dataset.v : Math.max(5, Math.min(1440, num(sec.dk) + +t.dataset.n)); $('#egDk').value = sec.dk; yenile(); return true;
      case 'egtempo': sec.z = +t.dataset.z; $$('#egTempo button').forEach(b => { const v = +b.dataset.z === sec.z; b.classList.toggle('on', v); b.setAttribute('aria-pressed', v); }); yenile(); return true;
      case 'egkaydet': kaydet(); return true;
      case 'egsil': { const l = S.log[t.dataset.k], e = l?.eg?.[+t.dataset.i]; if (e && confirm(`${e.n} kaydı silinsin mi?`)) { l.eg.splice(+t.dataset.i, 1); save(); if ($('#sheet').classList.contains('open')) closeSheet(); render(); toast('Kayıt silindi'); } return true; }
      case 'adimac': adimAc(t.dataset.k); return true;
      case 'adimkaydet': adimYaz(gun, sayiOku($('#adimSayi').value)); return true;
      case 'adimsay': sayacBaslat(); return true;
      case 'adimbitir': sayacBitir(); return true;
    }
    return false;
  }
  return { TUR, kcal, dakika, adim, adimKcal, bazal, gunluk, toplam, acik, kac, liste, ozetKarti, hizli, ikililer, denge, hareket, gunAcigi, donemAcigi, ortAcik, ozet, haftaDk, antrenmanBitti, algilayici, hesap, bulTur, tikla };
})();
