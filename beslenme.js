'use strict';
/* Kalori ekranının öğünleri ve yemek ekleme sayfası. Besinler yemekler.js içindedir.
   Kayıt: { n: görünen ad, kcal, p, c, o: öğün, b: besin adı, u: ölçü, m: miktar }. Son üçü yalnız listeden eklenende bulunur, miktar sonradan değiştirilebilsin diye. */
const BESIN = (() => {
  const OGUN = [['k', 'Kahvaltı'], ['o', 'Öğle'], ['a', 'Akşam'], ['r', 'Ara öğün']];
  const ogunAdi = o => (OGUN.find(x => x[0] === o) || [])[1] || '';
  const COK = ['Haşlanmış yumurta', 'Menemen', 'Beyaz peynir (tam yağlı)', 'Tam buğday ekmeği', 'Simit', 'Mercimek çorbası', 'Pirinç pilavı', 'Bulgur pilavı', 'Tavuk göğsü (ızgara)', 'Izgara köfte', 'Kuru fasulye', 'Karnıyarık', 'Yaprak sarma (etli)', 'Mantı (yoğurtlu)', 'Lahmacun', 'Tavuk döner dürüm', 'Çoban salata', 'Yoğurt (tam yağlı)', 'Ayran', 'Muz'];
  // aramada kullanılan yalın yazı: "böreği" ile "börek" aynı sayılır
  const yalin = t => ' ' + sadeles(t).replace(/[^a-z0-9]+/g, ' ').replace(/egi(?= |$)/g, 'ek').trim() + ' ';
  const LISTE = [], ADLA = new Map();
  for (const [tur, turAd, renk] of YEMEK_TUR) for (const s of YEMEK_HAM[tur].trim().split('\n')) {
    const [adH, olcuH, degerH, araH = ''] = s.split('|'), [kcal, p, c, y] = degerH.split(' ').map(Number), ad = adH.replace(/\*$/, '');
    const birim = tur === 'icecek' ? 'ml' : 'g';
    const olcu = olcuH.split(',').map(o => { const [, u, g, , m] = /^(.+):([\d.]+)(x(\d+))?$/.exec(o); return { u, g: +g, m: +(m || 1) }; });
    olcu.push({ u: birim, g: 1, m: Math.round(olcu[0].g * olcu[0].m) });
    const b = { ad, tur, turAd, renk, kcal, p, c, y, olcu, birim, alkol: adH !== ad, ara: yalin(`${ad} ${araH} ${turAd}`) };
    LISTE.push(b); ADLA.set(ad, b);
  }
  const sayi = n => n.toLocaleString('tr-TR', { maximumFractionDigits: 2 });
  const tam = u => u === 'g' || u === 'ml';
  const olcuYaz = (o, m) => `${sayi(m)} ${o.u}`;
  const deger = (b, o, m) => { const k = o.g * m / 100, y1 = n => Math.round(n * k * 10) / 10; return { kcal: Math.round(b.kcal * k), p: y1(b.p), c: y1(b.c), y: y1(b.y) }; };
  const kayit = (b, o, m) => { const d = deger(b, o, m); return { n: `${b.ad} (${olcuYaz(o, m)})`, kcal: d.kcal, p: d.p, c: d.c, b: b.ad, u: o.u, m }; };

  // ---------- arama: Türkçe harf, ek ve küçük yazım hatasına takılmaz ----------
  function uzaklik(a, b) { // harf ekleme, silme, değiştirme ve yer değiştirme sayısı
    let o2, o = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) {
      const s = [i];
      for (let j = 1; j <= b.length; j++) {
        s[j] = Math.min(o[j] + 1, s[j - 1] + 1, o[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (o2 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) s[j] = Math.min(s[j], o2[j - 2] + 1);
      }
      o2 = o; o = s;
    }
    return o[b.length];
  }
  const kelimeler = q => yalin(q).split(' ').filter(Boolean).map(k => k.length > 5 ? k.replace(/(lari|leri|lar|ler|si|su|i|u)$/, '') : k);
  function bul(q) {
    const kl = kelimeler(q); if (!kl.length) return [];
    // önce adında tam kelime geçen, sonra kelimesi öyle başlayan; eşitlikte kısa ad önde
    const puan = b => { const ad = yalin(b.ad), k = kl[0]; return (ad.includes(` ${k} `) ? 0 : ad.includes(' ' + k) ? 2 : ad.includes(k) ? 4 : 6) + (kl.every(x => ad.includes(x)) ? 0 : 8) - (ad.startsWith(' ' + k) ? 0.5 : 0) - (COK.includes(b.ad) ? 1 : 0) + ad.length / 1000; };
    const sirala = l => l.map(b => [puan(b), b]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    // kelime başından tutanlar varsa yalnız onlar ("et" yazınca "omlet" çıkmasın)
    const bas = LISTE.filter(b => kl.every(k => b.ara.includes(' ' + k))); if (bas.length) return sirala(bas);
    const ic = LISTE.filter(b => kl.every(k => b.ara.includes(k))); if (ic.length) return sirala(ic);
    const bitisik = kl.join(''); if (bitisik.length > 4) { const l = LISTE.filter(b => b.ara.replace(/ /g, '').includes(bitisik)); if (l.length) return sirala(l); }
    const yakin = (k, w) => { if (k.length < 4) return w.startsWith(k) ? 0 : 9; let e = 9; for (let n = k.length - 1; n <= k.length + 1; n++) e = Math.min(e, uzaklik(k, w.slice(0, n))); return e <= (k.length > 7 ? 2 : 1) ? e : 9; };
    return LISTE.map(b => { const w = b.ara.trim().split(' '); return [kl.reduce((t, k) => t + Math.min(...w.map(x => yakin(k, x))), 0), b]; }).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  }
  // son üç ayda en çok yenenler (elle yazılanlar da çıkar)
  function sik() {
    const m = new Map(), sinir = keyOf(addDays(new Date(), -90));
    for (const [k, l] of Object.entries(S.log)) if (k >= sinir) for (const f of l?.food || []) { const e = m.get(f.n) || { f, n: 0, son: '' }; e.n++; if (k >= e.son) { e.son = k; e.f = f; } m.set(f.n, e); }
    return [...m.values()].sort((a, b) => b.n - a.n || (b.son > a.son ? 1 : -1)).map(x => x.f);
  }

  // ---------- Kalori ekranındaki öğünler ----------
  const satir = (f, i) => {
    const ic = `<span class="ysad">${esc(f.n)}</span><small>${fmt1(f.p)} g protein, ${fmt1(f.c)} g karb.</small>`;
    return `<div class="yk">${ADLA.has(f.b) ? `<button class="grow" data-act="yduzenle" data-i="${i}" aria-label="${esc(f.n)}, miktarını değiştir">${ic}</button>` : `<div class="grow">${ic}</div>`}<b>${fmt(f.kcal)}</b><button class="ysil" data-act="delfood" data-i="${i}" aria-label="${esc(f.n)} sil">×</button></div>`;
  };
  function ogunler(k) {
    const y = S.log[k]?.food || [], dun = S.log[keyOf(addDays(fromKey(k), -1))]?.food || [];
    const bol = (o, ad) => {
      const l = y.map((f, i) => [f, i]).filter(([f]) => o ? f.o === o : !ogunAdi(f.o)), d = o ? dun.filter(f => f.o === o) : [];
      if (!o && !l.length) return '';
      return `<div class="yogun"><div class="ybas"><h3>${ad}</h3>${l.length ? `<span>${fmt(l.reduce((t, [f]) => t + num(f.kcal), 0))} kcal</span>` : ''}${o ? `<button class="btn sm" data-act="yac" data-o="${o}" aria-label="${ad} için yemek ekle">+ Ekle</button>` : ''}</div>
        ${l.map(([f, i]) => satir(f, i)).join('')}${!l.length && d.length ? `<button class="ydun" data-act="ydun" data-o="${o}">Bir önceki günü tekrarla <small>${esc(d.map(f => f.n.replace(/ \([^()]*\)$/, '')).join(', '))}</small></button>` : ''}</div>`;
    };
    return `<section class="card"><button class="btn block primary" data-act="yac">Yemek ekle</button>${bol('', 'Öğünü seçilmemiş')}${OGUN.map(([o, ad]) => bol(o, ad)).join('')}</section>`;
  }

  // ---------- yemek ekleme sayfası ----------
  let ogun = 'k', tur = 'sik', q = '', kayma = 0, gosterilen = [], secili = null; // secili: { b, o (ölçü sırası), m, i (düzenlenen kaydın sırası) }
  const saatOgunu = () => { const s = new Date().getHours(); return s < 5 ? 'r' : s < 11 ? 'k' : s < 15 ? 'o' : s < 18 ? 'r' : s < 22 ? 'a' : 'r'; };
  const ogunSec = act => `<div class="seg yseg" role="group" aria-label="Öğün">${OGUN.map(([o, ad]) => `<button class="${o === ogun ? 'on' : ''}" aria-pressed="${o === ogun}" data-act="${act}" data-o="${o}">${ad}</button>`).join('')}</div>`;
  function ac(o) { ogun = o || saatOgunu(); tur = 'sik'; q = ''; kayma = 0; liste(); }
  function toplam() {
    const l = (S.log[foodDay]?.food || []).filter(f => f.o === ogun), e = $('#yToplam'); if (!e) return;
    e.textContent = l.length ? `${ogunAdi(ogun)}: ${l.length} yemek, ${fmt(l.reduce((t, f) => t + num(f.kcal), 0))} kcal` : `${ogunAdi(ogun)} için yemek seç. + bir ölçü ekler, ada dokununca miktarı seçersin.`;
  }
  function liste() {
    secili = null;
    openSheet(`<div class="ysayfa"><div class="grab"></div>
      <div class="row between" style="margin-bottom:12px"><h2 style="margin:0">Yemek ekle</h2><button class="btn sm primary" data-act="close">Bitti</button></div>
      ${ogunSec('yogun')}<p class="muted small" id="yToplam" role="status" style="margin:0 0 4px"></p>
      <div class="yust"><input id="yAra" type="search" enterkeyhint="search" placeholder="Yemek ara: karnıyarık, menemen…" aria-label="Yemek ara" value="${esc(q)}" autocomplete="off">
        <div class="chips gchips" id="yTur">${[['sik', 'Sık yenenler', '#17131f'], ...YEMEK_TUR].map(([id, ad, r]) => `<button class="chip ${id === tur ? 'on' : ''}" style="--c:${r}" data-g="${id}" data-act="ytur" aria-pressed="${id === tur}">${ad}</button>`).join('')}</div></div>
      <div id="yListe"></div>
      <button class="btn block" style="margin-top:14px" data-act="yelle">Listede yok, elle ekle</button>
      <p class="muted small" style="margin:12px 0 0">Değerler ortalama tarife göre yaklaşıktır. Yağı ve porsiyonu farklı olan yemekte değişir.</p></div>`);
    toplam(); ciz(); showGroup(); $('#sheet').scrollTop = kayma;
    $('#yAra').addEventListener('input', e => { q = e.target.value; ciz(); const s = $('#sheet'), u = $('.yust'); if (s.scrollTop > u.offsetTop) s.scrollTop = u.offsetTop; });
  }
  function ciz() {
    const e = $('#yListe'); if (!e) return;
    const ara = q.trim(); $('#yTur').hidden = !!ara;
    const bolum = (baslik, l) => l.length ? (baslik ? `<h3 class="ybolum">${baslik}</h3>` : '') + l.map(x => {
      const i = gosterilen.push(x) - 1, b = x.olcu ? x : null, o = b?.olcu[0], ad = b ? b.ad : x.n, alt = b ? `${olcuYaz(o, o.m)}${o.g * o.m === 1 ? '' : `, ${sayi(Math.round(o.g * o.m))} ${b.birim}`}` : 'Daha önce yediğin';
      return `<div class="yr" style="--c:${b ? b.renk : ADLA.get(x.b)?.renk || 'var(--ink)'}"><button class="grow" data-act="ysec" data-i="${i}"><span class="ysad">${esc(ad)}</span><small>${alt}</small></button><b>${fmt(b ? deger(b, o, o.m).kcal : x.kcal)}<small>kcal</small></b><button class="yarti" data-act="yhizli" data-i="${i}" aria-label="${esc(ad)} ekle">+</button></div>`;
    }).join('') : '';
    gosterilen = [];
    if (ara) {
      const kl = kelimeler(ara), kendi = sik().filter(f => !f.b && kl.every(k => sadeles(f.n).includes(k))).slice(0, 5), l = bul(ara);
      e.innerHTML = bolum('', [...kendi, ...l.slice(0, 60)]) || `<p class="muted" style="text-align:center;margin:28px 0">“${esc(ara)}” listede yok. Kalorisini biliyorsan elle ekleyebilirsin.</p>`;
    } else if (tur === 'sik') {
      const s = sik().slice(0, 15), var_ = new Set(s.map(f => f.b || f.n));
      e.innerHTML = bolum('Senin sık yediklerin', s) + bolum(s.length ? 'Çok yenen yemekler' : '', COK.map(a => ADLA.get(a)).filter(b => !var_.has(b.ad)));
    } else e.innerHTML = bolum('', LISTE.filter(b => b.tur === tur));
  }
  function ekle(f) {
    dayLog(foodDay, true).food.push({ ...f, o: ogun }); save(); render(); vibrate(20);
    toast(`${ogunAdi(ogun)}: ${f.n.replace(/ \([^()]*\)$/, '')} eklendi, ${fmt(f.kcal)} kcal`);
  }

  // ---------- miktar seçimi ----------
  function detay(b, o, m, i = null) {
    secili = { b, o, m, i };
    $('#toast').classList.remove('show');
    openSheet(`<div class="grab"></div><div class="row between" style="margin-bottom:4px"><h2 style="margin:0">${esc(b.ad)}</h2><button class="btn sm" data-act="${i == null ? 'yliste' : 'close'}">${i == null ? '‹ Geri' : 'Kapat'}</button></div>
      <p class="muted small" style="margin:0 0 14px">${b.turAd}</p>
      <div class="chips" id="yOlcu" style="margin-bottom:12px"></div>
      <div class="yadet"><button class="btn" data-act="yeksi" aria-label="Azalt">−</button><label><input id="yMik" inputmode="decimal" autocomplete="off" aria-label="Miktar"><span id="yBirim"></span></label><button class="btn" data-act="yarti" aria-label="Artır">+</button></div>
      <div id="yDeger" role="status"></div>
      <h3>Öğün</h3><div id="yOgun">${ogunSec('yogun2')}</div>
      <button class="btn block primary" id="yKaydet" data-act="ykaydet">${i == null ? 'Ekle' : 'Kaydet'}</button>`, i == null ? liste : null);
    $('#yMik').addEventListener('input', e => { secili.m = Math.min(num(e.target.value), 5000); degerCiz(); });
    $('#yMik').addEventListener('focus', e => e.target.select());
    olcuCiz();
  }
  function olcuCiz() {
    const { b, o, m } = secili, x = b.olcu[o];
    $('#yOlcu').innerHTML = b.olcu.map((z, j) => `<button class="chip ${j === o ? 'on' : ''}" aria-pressed="${j === o}" data-act="yolcu" data-i="${j}">${tam(z.u) ? (z.u === 'g' ? 'gram' : 'mililitre') : `${esc(z.u)} (${sayi(z.g)} ${b.birim})`}</button>`).join('');
    $('#yMik').value = sayi(m).replace(/\./g, ''); $('#yBirim').textContent = x.u; degerCiz();
  }
  function degerCiz() {
    const { b, o, m } = secili, x = b.olcu[o], d = deger(b, x, m), g = Math.round(x.g * m);
    $('#yDeger').innerHTML = `<div class="ykutu"><div><b>${fmt(d.kcal)}</b><span>kcal</span></div><div style="--c:#a3216f"><b>${fmt1(d.p)} g</b><span>Protein</span></div><div style="--c:#b45309"><b>${fmt1(d.c)} g</b><span>Karb.</span></div><div style="--c:#5b7a12"><b>${fmt1(d.y)} g</b><span>Yağ</span></div></div>${tam(x.u) ? '' : `<p class="muted small" style="text-align:center;margin:-6px 0 14px">Toplam ${fmt(g)} ${b.birim}</p>`}`;
    $('#yKaydet').disabled = !(m > 0);
  }
  function adim(y) {
    const x = secili.b.olcu[secili.o], a = tam(x.u) ? 10 : x.g < 40 ? 1 : 0.5, m = secili.m;
    secili.m = Math.max(a, y > 0 ? Math.floor(m / a + 1e-6) * a + a : Math.ceil(m / a - 1e-6) * a - a); olcuCiz();
  }
  function elle() {
    openSheet(`<div class="grab"></div><div class="row between" style="margin-bottom:12px"><h2 style="margin:0">Elle ekle</h2><button class="btn sm" data-act="yliste">‹ Geri</button></div>
      <p class="muted small" style="margin:0 0 12px">Bir kez yazdığın yemek sonra “Senin sık yediklerin” bölümünde çıkar.</p>
      <label class="f">Yemeğin adı<input id="fName" maxlength="80" value="${esc(q.trim())}" autocomplete="off"></label>
      <label class="f">Kalori (kcal)<input id="fKcal" inputmode="numeric" autocomplete="off"></label>
      <div class="grid2"><label class="f">Protein, g (isteğe bağlı)<input id="fP" inputmode="decimal" autocomplete="off"></label><label class="f">Karbonhidrat, g (isteğe bağlı)<input id="fC" inputmode="decimal" autocomplete="off"></label></div>
      <p class="ghata" id="fHata" role="alert"></p>
      <button class="btn block primary" data-act="yelleok">${ogunAdi(ogun)} öğününe ekle</button>`, liste);
  }
  function tikla(a, t) {
    const i = +t.dataset.i;
    switch (a) {
      case 'ybugun': foodDay = todayKey(); ac(); return true;
      case 'yac': ac(t.dataset.o); return true;
      case 'yliste': liste(); return true;
      case 'ytur': tur = t.dataset.g; $$('#yTur .chip').forEach(c => { const on = c.dataset.g === tur; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); }); ciz(); showGroup(); return true;
      case 'yogun': case 'yogun2': ogun = t.dataset.o; $$('.yseg button').forEach(b => { const on = b.dataset.o === ogun; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); toplam(); return true;
      case 'yhizli': case 'ysec': {
        const x = gosterilen[i], b = x.olcu ? x : ADLA.get(x.b);
        if (a === 'ysec' && b) { kayma = $('#sheet').scrollTop; const o = x.olcu ? 0 : Math.max(0, b.olcu.findIndex(z => z.u === x.u)); detay(b, o, x.olcu ? b.olcu[0].m : num(x.m) || b.olcu[o].m); return true; }
        const { o, ...f } = x.olcu ? kayit(b, b.olcu[0], b.olcu[0].m) : x; ekle(f); toplam();
        t.closest('.yr').classList.add('eklendi'); const d = $('.yarti', t.closest('.yr')); d.textContent = '✓'; clearTimeout(d._z); d._z = setTimeout(() => { d.textContent = '+'; d.closest('.yr')?.classList.remove('eklendi'); }, 1400); return true;
      }
      case 'yduzenle': { const f = S.log[foodDay]?.food[i], b = ADLA.get(f?.b); if (!b) return true; ogun = ogunAdi(f.o) ? f.o : saatOgunu(); const o = Math.max(0, b.olcu.findIndex(z => z.u === f.u)); detay(b, o, num(f.m) || b.olcu[o].m, i); return true; }
      case 'yolcu': secili.o = i; secili.m = secili.b.olcu[i].m; olcuCiz(); return true;
      case 'yeksi': adim(-1); return true;
      case 'yarti': adim(1); return true;
      case 'ykaydet': {
        const f = kayit(secili.b, secili.b.olcu[secili.o], secili.m);
        if (secili.i == null) { ekle(f); liste(); } else { S.log[foodDay].food[secili.i] = { ...f, o: ogun }; save(); closeSheet(); render(); toast('Değiştirildi'); }
        return true;
      }
      case 'yelle': kayma = $('#sheet').scrollTop; elle(); return true;
      case 'yelleok': {
        const n = $('#fName').value.trim(), kc = num($('#fKcal').value);
        if (!n || !(kc > 0)) { $('#fHata').textContent = n ? 'Kalorisini yaz.' : 'Yemeğin adını yaz.'; $(n ? '#fKcal' : '#fName').focus(); return true; }
        ekle({ n, kcal: Math.round(kc), p: Math.max(0, num($('#fP').value)), c: Math.max(0, num($('#fC').value)) }); q = ''; kayma = 0; liste(); return true;
      }
      case 'ydun': { const l = (S.log[keyOf(addDays(fromKey(foodDay), -1))]?.food || []).filter(f => f.o === t.dataset.o); dayLog(foodDay, true).food.push(...l.map(f => ({ ...f }))); save(); render(); toast(`${ogunAdi(t.dataset.o)} eklendi`); return true; }
    }
    return false;
  }
  return { LISTE, OGUN, bul, ogunler, ogunAdi, deger, tikla };
})();
