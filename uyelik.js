'use strict';
/* FitPlan üyelik: giriş ekranı, her üyenin programını sunucuda ayrı saklama, yönetici paneli.
   Kayıt önce telefona yazılır, internet varsa hemen sunucuya da gönderilir. */
const SUNUCU = 'https://adochktxdckvuffrwhhf.supabase.co';
const SUNUCU_ANAHTARI = 'sb_publishable_P_ZR1_VSOtfBTYZqHmFdZg_zWpfdbTe'; // herkese açık anahtar: yalnızca oturum denetleyen fp_... işlevlerini çağırabilir

const UYE = (() => {
  const OTURUM = 'fitplan.oturum', SONAD = 'fitplan.sonad', ESKI = 'fitplan.v1';
  const HATA = {
    yanlis: 'Ad, soyad ya da şifre yanlış. Kontrol edip tekrar dene.',
    cok_deneme: 'Çok fazla yanlış deneme oldu. 15 dakika sonra tekrar dene.',
    pasif: 'Üyeliğin kapalı. Açılması için yöneticine haber ver.',
    suresi_doldu: 'Üyelik süren doldu. Uzatmak için yöneticine haber ver.',
    oturum: 'Oturumun kapandı. Tekrar giriş yap.',
    sifre_kisa: 'Şifre en az 6 karakter olmalı.', sifre_kisa8: 'Şifre en az 8 karakter olmalı.',
    isim: 'Ad ve soyad gerekli.', isim_var: 'Bu ad ve soyadla bir üye zaten var. Ayırmak için ikinci ad ekleyebilirsin.',
    kendin: 'Yönetici hesabı kapatılamaz, silinemez ve süresi sınırlanamaz.', yetki: 'Bu işlem yalnızca yöneticiye açık.',
    uye_yok: 'Bu üye bulunamadı, silinmiş olabilir.', kod: 'Bu kurulum bağlantısı geçersiz ya da daha önce kullanılmış.',
    davet: 'Bu bağlantı kullanılmış ya da süresi dolmuş. Yöneticinden yeni bağlantı iste.',
    bildirim: 'Başlık ve mesaj gerekli.', telefon_yok: 'Bildirimi açık telefon yok. Üyenin uygulamada “Bildirimleri aç” düğmesine dokunması gerekir.',
    veri: 'Kayıt sunucuya gönderilemedi.', ag: 'Sunucuya ulaşılamadı. İnternetini kontrol edip tekrar dene.',
  };
  const mesaj = h => HATA[h] || HATA.ag;
  const oku = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const yaz = (k, v) => localStorage.setItem(k, JSON.stringify(v));

  let oturum = oku(OTURUM);      // { anahtar, uye, engel }
  let esit = null;               // { surum, kirli, temel }: sunucuyla eşitlenme bilgisi
  let acik = false, degisim = 0, gonderiliyor = null, bekle = null, sonOkuma = 0, agVar = true;
  const veriAnahtari = () => `${ESKI}.${oturum.uye.id}`, esitAnahtari = () => `fitplan.esit.${oturum.uye.id}`;

  const cagir = (ad, govde) => iste(`rest/v1/rpc/${ad}`, govde, 15000);
  async function iste(yol, govde, enCok) {
    const kes = new AbortController(), sure = setTimeout(() => kes.abort(), enCok);
    try {
      const r = await fetch(`${SUNUCU}/${yol}`, { method: 'POST', signal: kes.signal, headers: { apikey: SUNUCU_ANAHTARI, 'Content-Type': 'application/json' }, body: JSON.stringify(govde) });
      if (!r.ok) return { hata: 'ag' };
      return await r.json();
    } catch (e) { return { hata: 'ag' }; } finally { clearTimeout(sure); }
  }

  // ---------- kayıt ve eşitleme ----------
  function yerelYaz() { yaz(veriAnahtari(), S); yaz(esitAnahtari(), esit); }
  function degisti() { if (!acik) return; degisim++; esit.kirli = true; yerelYaz(); clearTimeout(bekle); bekle = setTimeout(gonder, 1200); durumYaz(); }
  const ayni = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // iki telefonda birden değişmişse: bu telefonda değişen yerler bizden, kalanı sunucudan
  function birlestir(temel, yerel, uzak) {
    const sec = (t, y, u) => { const c = { ...u }; for (const k of new Set([...Object.keys(t || {}), ...Object.keys(y || {})])) if (!ayni(t?.[k], y?.[k])) { if (y?.[k] === undefined) delete c[k]; else c[k] = y[k]; } return c; };
    const c = sec(temel, yerel, uzak); c.log = sec(temel?.log, yerel.log, uzak.log); return c;
  }
  const sayfaBos = () => !$('#sheet').classList.contains('open') && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
  function gonder() { return gonderiliyor || (gonderiliyor = gonderIc().finally(() => { gonderiliyor = null; durumYaz(); })); }
  async function gonderIc() {
    for (let i = 0; i < 5 && acik && esit.kirli; i++) {
      const o = oturum, n = degisim, metin = JSON.stringify(S);
      const r = await cagir('fp_kaydet', { p_oturum: o.anahtar, p_veri: S, p_surum: esit.surum });
      if (o !== oturum || !acik) return;
      agVar = r.hata !== 'ag';
      if (r.cakisma) {
        const uzak = r.veri ? hazirla(r.veri) : defaultState();
        S = hazirla(birlestir(esit.temel, S, uzak)); esit.surum = r.surum; esit.temel = uzak; yerelYaz();
        if (sayfaBos() && TAB !== 'admin') render();
        continue;
      }
      if (r.hata) { if (r.hata !== 'ag' && r.hata !== 'veri') engelle(r.hata); return; }
      esit.surum = r.surum; esit.temel = JSON.parse(metin);
      if (n === degisim) esit.kirli = false;
      yerelYaz();
    }
  }
  async function yenile(zorla) {
    if (!oturum || (!zorla && Date.now() - sonOkuma < 30000)) return;
    sonOkuma = Date.now();
    const o = oturum, n = degisim, r = await cagir('fp_oku', { p_oturum: o.anahtar });
    if (o !== oturum) return;
    agVar = r.hata !== 'ag'; durumYaz();
    if (r.hata) { if (r.hata !== 'ag') engelle(r.hata); return r.hata; }
    oturum.uye = r.uye; delete oturum.engel; yaz(OTURUM, oturum); yaz(SONAD, { ad: r.uye.ad, soyad: r.uye.soyad }); basligiAyarla();
    if (!acik) { basla(); return; }
    if (esit.kirli) { gonder(); return; }
    if (r.surum !== esit.surum && r.veri && n === degisim && sayfaBos()) {
      S = hazirla(r.veri); esit = { surum: r.surum, kirli: false, temel: JSON.parse(JSON.stringify(S)) }; yerelYaz();
      if (TAB !== 'admin') render();
    }
  }
  function engelle(h) {
    acik = false; closeSheet(); clearTimeout(bekle);
    if (h === 'oturum') { oturum = null; localStorage.removeItem(OTURUM); girisEkrani(mesaj(h)); return; }
    oturum.engel = h; yaz(OTURUM, oturum); engelEkrani(h);
  }

  // ---------- açılış ----------
  // giriş ekranlarının canlı arka planı: önce resim, sonra sessiz döngü videosu (az hareket ya da veri tasarrufu isteyene yalnız resim)
  function zemin(var_) {
    let z = $('#gzemin');
    if (!var_) { z?.remove(); return; }
    if (z) return;
    z = document.createElement('div'); z.id = 'gzemin'; z.setAttribute('aria-hidden', 'true');
    const sade = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;
    z.innerHTML = '<img src="giris.jpg" alt="">' + (sade ? '' : '<video autoplay loop muted playsinline poster="giris.jpg"><source src="giris.webm" type="video/webm"><source src="giris.mp4" type="video/mp4"></video>');
    const v = z.querySelector('video'); if (v) { v.muted = true; v.addEventListener('playing', () => v.classList.add('hazir'), { once: true }); }
    document.body.prepend(z);
  }
  function kilit(var_) { document.body.classList.toggle('kilitli', var_); zemin(var_); if (var_) window.scrollTo(0, 0); }
  function basligiAyarla() { $('#btnYonetici').hidden = !oturum?.uye.yonetici; }
  function basla() {
    S = hazirla(oku(veriAnahtari())); esit = oku(esitAnahtari()) || { surum: 0, kirli: true, temel: null };
    acik = true; kilit(false); basligiAyarla(); yerelYaz(); go('today'); hedefOku(); scheduleReminder(); gonder(); setTimeout(INDIR.basla, 3000); setTimeout(bildirimAc, 2000);
  }
  function acilis() {
    const kod = /^#kurulum=([\w-]+)$/.exec(location.hash), davet = /^#davet=(\w+)$/.exec(location.hash);
    if (davet) { davetEkrani(davet[1]); return; }
    if (kod && !oturum) { kurulumEkrani(kod[1]); return; }
    if (!oturum) { girisEkrani(); return; }
    const h = oturum.engel || (oturum.uye.bitis && oturum.uye.bitis < todayKey() ? 'suresi_doldu' : null);
    if (h) { engelEkrani(h); yenile(true); return; }
    if (!localStorage.getItem(veriAnahtari())) { icerikGetir(); return; }
    basla(); yenile(true);
  }
  // bu telefonda ilk giriş: üyenin kaydını sunucudan getir
  async function icerikGetir() {
    kilit(true); $('#view').innerHTML = kapak + '<div class="gkart"><p class="muted" role="status">Programın yükleniyor…</p></div>';
    const r = await cagir('fp_oku', { p_oturum: oturum.anahtar });
    if (r.hata) {
      if (r.hata !== 'ag') { engelle(r.hata); return; }
      $('#view').innerHTML = `${kapak}<div class="gkart"><h2>Programın yüklenemedi</h2><p class="muted">${mesaj('ag')}</p><button class="btn block primary" data-act="utekrar">Tekrar dene</button></div>`; return;
    }
    oturum.uye = r.uye; yaz(OTURUM, oturum);
    const eski = oku(ESKI); hesapta = r;
    if (eski && (eski.weeks || eski.program)) {
      const gun = Object.values(eski.log || {}).filter(l => l && l.status).length;
      $('#view').innerHTML = `${kapak}<div class="gkart"><h2>Bu telefonda eski bir program var</h2>
        <p class="muted">${gun ? `İçinde ${gun} günlük kayıt da var. ` : ''}${esc(oturum.uye.ad)} ${esc(oturum.uye.soyad)} hesabında ${r.veri ? 'şu anki program yerine bu kullanılsın mı?' : 'bu program kullanılsın mı?'}</p>
        <button class="btn block primary" data-act="ueski" data-v="1">Evet, bu telefondakini kullan</button>
        <button class="btn block" style="margin-top:10px" data-act="ueski" data-v="">Hayır, ${r.veri ? 'hesabımdakini kullan' : 'baştan başla'}</button></div>`; return;
    }
    hesaptakiyleBasla();
  }
  let hesapta = null; // giriş anında sunucudaki kayıt
  function hesaptakiyleBasla() {
    if (!hesapta.veri) { ilkKayit(defaultState()); return; }
    S = hazirla(hesapta.veri); esit = { surum: hesapta.surum, kirli: false, temel: JSON.parse(JSON.stringify(S)) }; yerelYaz(); basla();
  }
  function ilkKayit(d) { S = hazirla(d); esit = { surum: hesapta.surum, kirli: true, temel: null }; yerelYaz(); basla(); }
  function girdi(r) {
    oturum = { anahtar: r.oturum, uye: r.uye }; yaz(OTURUM, oturum); yaz(SONAD, { ad: r.uye.ad, soyad: r.uye.soyad });
    navigator.storage?.persist?.().catch(() => {}); // giriş kalıcı olsun: telefon yer açarken silmesin
    acilis();
  }

  // ---------- giriş ekranları ----------
  const alan = (id, etiket, ek = '') => `<label class="f" for="${id}">${etiket}<input id="${id}" ${ek}></label>`;
  const sifreAlani = (id, etiket, ek) => `<div class="f2w"><label class="f" for="${id}">${etiket}<input id="${id}" type="password" maxlength="64" ${ek}></label><button type="button" class="goster" data-act="ugoster" data-id="${id}" aria-pressed="false">Göster</button></div>`;
  const kapak = '<div class="gkapak"><i><svg viewBox="0 0 24 24"><path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11"/></svg></i><b>FitPlan</b><span>Programın, takibin ve 3D hareketlerin tek yerde</span></div>';
  // ---------- uygulamayı telefona kurma ----------
  let kuruldu = false;
  const uygulamada = () => kuruldu || navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const INDIRME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.500v11.500M7 10.500l5 5 5-5M4.500 20h15"/></svg>';
  const kurDugmesi = () => uygulamada() ? '' : `<button type="button" class="btn block kur" data-act="ukur">${INDIRME} Uygulamayı indir</button>`;
  // Android'de Chrome doğrudan kurar; öteki tarayıcılarda nasıl yapılacağı anlatılır
  async function kur() {
    const k = window.fpKur;
    if (k) { window.fpKur = null; k.prompt(); if ((await k.userChoice).outcome === 'accepted') toast('Uygulama telefonuna kuruluyor…'); return; }
    if (iphone) { iphoneKur(); return; }
    const adim = ['Sayfayı <b>Chrome</b> ile aç.', 'Sağ üstteki <b>üç nokta</b> menüsüne dokun.', '<b>Uygulamayı yükle</b> ya da <b>Ana ekrana ekle</b>’yi seç.', 'Ana ekranındaki FitPlan simgesinden aç. Simge zaten varsa uygulama kuruludur.'];
    openSheet(`<div class="grab"></div><h2>Uygulamayı telefonuna ekle</h2>${adimlar(adim)}<button class="btn block primary" style="margin-top:14px" data-act="close">Tamam</button>`);
  }
  const adimlar = a => `<ol class="steps">${a.map(x => `<li><span>${x}</span></li>`).join('')}</ol>`;
  // iPhone hiçbir tarayıcıda düğmeyle kurdurmaz; Paylaş menüsünün yeri tarayıcıya göre değişir
  function iphoneKur() {
    const ua = navigator.userAgent, chrome = /CriOS/.test(ua), safari = /Version\/[\d.]+.*Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA|DuckDuckGo|YaBrowser|Instagram|FBA[NV]/.test(ua);
    const simge = d => `<svg class="psimge" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
    const paylas = `<b>Paylaş</b> ${simge('<path d="M8.500 9H6.500v11.500h11V9h-2M12 15V3.500M8.500 6.800 12 3.300l3.500 3.500"/>')} düğmesine dokun`;
    const ekle = `Açılan listeyi aşağı kaydır, <b>Ana Ekrana Ekle</b> ${simge('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.500v7M8.500 12h7"/>')} satırına, sonra <b>Ekle</b>’ye dokun.`;
    const safaride = `${paylas}. Görünmüyorsa önce <b>•••</b> düğmesine dokun.`;
    // ana ekrandaki uygulama tarayıcıdan ayrı çalışır: davetli önce şifresini belirlemeli
    const adim = [...(chrome || safari ? [] : ['Aşağıdaki düğmeyle bağlantıyı kopyala.', '<b>Safari</b>’yi aç, adres çubuğuna yapıştırıp git.']), ...(location.hash.startsWith('#davet=') ? [chrome || safari ? 'Önce bu sayfada şifreni belirle.' : 'Açılan sayfada şifreni belirle.'] : []),
      chrome ? `Chrome’da adres çubuğunun yanındaki ${paylas}.` : `Safari’de ${safaride}`, ekle, 'Ana ekrandaki FitPlan simgesinden aç; adın, soyadın ve şifrenle giriş yap.'];
    const kopya = sinif => `<button class="btn block ${sinif}" style="margin-top:14px" data-act="ukurkopya">Bağlantıyı kopyala</button>`;
    openSheet(`<div class="grab"></div><h2>FitPlan’ı iPhone’una ekle</h2><p class="muted small" style="margin:0 0 14px">iPhone, düğmeyle kurmaya izin vermiyor. Bir kez şu adımları yapman yeterli:</p>${adimlar(adim)}
      ${chrome ? `<p class="muted small" style="margin:4px 0 0">Listede “Ana Ekrana Ekle” yoksa bağlantıyı kopyalayıp Safari’de aç ve aynısını orada yap.</p>` : ''}
      ${safari ? '' : kopya(chrome ? '' : 'primary')}<button class="btn block ${chrome || safari ? 'primary' : ''}" style="margin-top:10px" data-act="close">Tamam</button>`);
  }
  addEventListener('appinstalled', () => { kuruldu = true; document.querySelectorAll('.kur').forEach(b => b.remove()); if (acik && TAB === 'today' && sayfaBos()) render(); });
  function form(html, gonderince) {
    kilit(true); $('#view').innerHTML = html;
    $('#gform').addEventListener('submit', async e => {
      e.preventDefault(); const d = $('#gform [type=submit]'), h = $('#ghata'), yazi = d.textContent;
      h.textContent = ''; d.disabled = true; d.textContent = 'Bekle…';
      const hata = await gonderince();
      if (hata && $('#ghata')) { d.disabled = false; d.textContent = yazi; $('#ghata').textContent = hata; }
    });
  }
  // tarayıcının şifre kaydı tek bir kullanıcı adı ister: gizli gKul alanı "Ad Soyad" taşır, dolunca iki kutuya bölünür
  function girisEkrani(not = '') {
    const son = oku(SONAD) || {};
    form(`${kapak}${kurDugmesi()}<form class="gkart" id="gform"><h2>Giriş yap</h2>
      <input class="gkul" id="gKul" name="username" autocomplete="username" tabindex="-1" aria-hidden="true" value="${esc([son.ad, son.soyad].filter(Boolean).join(' '))}">
      <div class="grid2">${alan('gAd', 'Ad', `autocomplete="given-name" autocapitalize="words" required maxlength="40" value="${esc(son.ad || '')}"`)}${alan('gSoyad', 'Soyad', `autocomplete="family-name" autocapitalize="words" required maxlength="40" value="${esc(son.soyad || '')}"`)}</div>
      ${sifreAlani('gSifre', 'Şifre', 'autocomplete="current-password" required')}
      <p class="ghata" id="ghata" role="alert">${esc(not)}</p>
      <button class="btn block primary" type="submit">Giriş yap</button>
      <p class="muted small" style="margin:14px 0 0;text-align:center">Girişin bu telefonda hatırlanır, çıkış yapmadıkça şifre tekrar sorulmaz.</p>
      <p class="muted small" style="margin:8px 0 0;text-align:center">Üyeliğin yoksa ya da şifreni unuttuysan yöneticine haber ver.</p></form>`, async () => {
      const r = await cagir('fp_giris', { p_ad: $('#gAd').value, p_soyad: $('#gSoyad').value, p_sifre: $('#gSifre').value });
      if (r.hata) return mesaj(r.hata);
      girdi(r);
    });
    const kul = $('#gKul'), esle = () => { kul.value = `${$('#gAd').value.trim()} ${$('#gSoyad').value.trim()}`.trim(); };
    $('#gAd').addEventListener('input', esle); $('#gSoyad').addEventListener('input', esle);
    kul.addEventListener('input', () => { const p = kul.value.trim().split(/\s+/); if (p.length > 1) { $('#gSoyad').value = p.pop(); $('#gAd').value = p.join(' '); } });
  }
  function kurulumEkrani(kod) {
    form(`${kapak}<form class="gkart" id="gform"><h2>Yönetici hesabını oluştur</h2>
      <p class="muted small" style="margin-top:0">Üyeleri bu hesapla yöneteceksin. Şifreni unutmayacağın bir yere yaz.</p>
      <div class="grid2">${alan('gAd', 'Ad', 'autocomplete="given-name" autocapitalize="words" required maxlength="40"')}${alan('gSoyad', 'Soyad', 'autocomplete="family-name" autocapitalize="words" required maxlength="40"')}</div>
      ${sifreAlani('gSifre', 'Şifre (en az 8 karakter)', 'autocomplete="new-password" required minlength="8"')}
      ${sifreAlani('gSifre2', 'Şifre tekrar', 'autocomplete="new-password" required')}
      <p class="ghata" id="ghata" role="alert"></p>
      <button class="btn block primary" type="submit">Hesabı oluştur</button></form>`, async () => {
      if ($('#gSifre').value !== $('#gSifre2').value) return 'İki şifre aynı değil.';
      const r = await cagir('fp_ilk_kurulum', { p_kod: kod, p_ad: $('#gAd').value, p_soyad: $('#gSoyad').value, p_sifre: $('#gSifre').value });
      if (r.hata) return mesaj(r.hata);
      adresiTemizle(); girdi(r);
    });
  }
  const adresiTemizle = () => history.replaceState(null, '', location.pathname);
  // üyeye özel bağlantı: üye şifresini kendisi belirler ve doğrudan girer
  async function davetEkrani(kod) {
    if (acik && esit.kirli) await gonder();
    acik = false; clearTimeout(bekle); closeSheet(); kilit(true);
    const kal = oturum ? '<button type="button" class="btn block ghost" style="margin-top:8px" data-act="udavetsiz">Vazgeç, hesabımda kal</button>' : '<button type="button" class="btn block ghost" style="margin-top:8px" data-act="udavetsiz">Şifremi biliyorum, giriş yap</button>';
    $('#view').innerHTML = `${kapak}<div class="gkart"><p class="muted" role="status">Davetin açılıyor…</p></div>`;
    const r = await cagir('fp_davet_bak', { p_kod: kod });
    if (r.hata) { $('#view').innerHTML = `${kapak}<div class="gkart"><h2>Bağlantı açılamadı</h2><p class="muted">${mesaj(r.hata)}</p>${r.hata === 'ag' ? '<button class="btn block primary" data-act="udavet">Tekrar dene</button>' : ''}${kal}</div>`; return; }
    form(`${kapak}${kurDugmesi()}<form class="gkart" id="gform"><h2>Hoş geldin ${esc(r.ad)}</h2>
      <p class="muted" style="margin-top:0">Kendine bir şifre belirle. Sonraki girişlerinde adın, soyadın ve bu şifre yeterli.</p>
      <p class="muted small">Salon yöneticin programını, profilini, devam ve beslenme kayıtlarını görebilir; programını düzenleyebilir.</p>
      ${oturum ? `<p class="note">Bu telefonda şu an ${esc(oturum.uye.ad)} ${esc(oturum.uye.soyad)} hesabı açık. Devam edersen ${esc(r.ad)} ${esc(r.soyad)} hesabına geçilir.</p>` : ''}
      <input type="text" name="username" autocomplete="username" value="${esc(r.ad)} ${esc(r.soyad)}" hidden>
      ${sifreAlani('gSifre', 'Şifre (en az 6 karakter)', 'autocomplete="new-password" required minlength="6"')}
      <p class="ghata" id="ghata" role="alert"></p>
      <button class="btn block primary" type="submit">Şifremi kaydet ve başla</button>${kal}</form>`, async () => {
      const g = await cagir('fp_davet_kabul', { p_kod: kod, p_sifre: $('#gSifre').value });
      if (g.hata) return mesaj(g.hata);
      sessionStorage.removeItem('cardio'); adresiTemizle(); girdi(g);
    });
  }
  function engelEkrani(h) {
    kilit(true);
    $('#view').innerHTML = `${kapak}<div class="gkart"><h2>${h === 'pasif' ? 'Üyeliğin kapalı' : 'Üyelik süren doldu'}</h2><p class="muted">${mesaj(h).split('. ')[1]} Programın ve kayıtların silinmedi.</p>
      <button class="btn block primary" data-act="utekrar">Tekrar kontrol et</button><button class="btn block ghost" style="margin-top:8px" data-act="ucikis">Çıkış yap</button></div>`;
  }
  async function cikis() {
    if (acik && esit.kirli) await gonder();
    const kaldi = !acik || esit.kirli, o = oturum;
    acik = false; clearTimeout(bekle); closeSheet(); sessionStorage.removeItem('cardio');
    // gönderilmemiş kayıt varsa telefonda kalsın; tekrar girince gönderilir
    if (!kaldi) { localStorage.removeItem(veriAnahtari()); localStorage.removeItem(esitAnahtari()); }
    oturum = null; localStorage.removeItem(OTURUM); S = defaultState(); BASLA.sifirla(); sessionStorage.removeItem('fitplan.tanit'); basligiAyarla();
    girisEkrani(); cagir('fp_cikis', { p_oturum: o.anahtar });
    // çıkış yapan üyeye bildirim gelmesin (sunucu da telefonu oturumla birlikte siler)
    navigator.serviceWorker?.getRegistration().then(r => r?.pushManager?.getSubscription()).then(s => s?.unsubscribe()).catch(() => {});
  }

  // ---------- bildirimler ----------
  const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  // granted | default | denied | kur (iPhone'da önce ana ekrana eklenmeli) | yok
  const bildirimDurumu = () => 'Notification' in window && 'PushManager' in window && 'serviceWorker' in navigator ? Notification.permission : iphone && !navigator.standalone ? 'kur' : 'yok';
  const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  // izin verilmişse bu telefonu sunucuya kaydeder; her açılışta tazelenir
  async function bildirimAc() {
    if (!acik || bildirimDurumu() !== 'granted') return false;
    const o = oturum;
    try {
      const kayit = await Promise.race([navigator.serviceWorker.ready, new Promise((_, h) => setTimeout(h, 10000))]);
      for (let i = 0; i < 2; i++) {
        let s = await kayit.pushManager.getSubscription();
        if (!s) {
          const a = (await cagir('fp_bildirim_anahtar', {})).anahtar; if (!a) return false;
          s = await Promise.race([kayit.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: a }), new Promise((_, h) => setTimeout(h, 45000))]);
        }
        if (o !== oturum) return false;
        const j = s.toJSON(), r = await cagir('fp_bildirim_ac', { p_oturum: o.anahtar, p_adres: j.endpoint, p_p256dh: j.keys.p256dh, p_kimlik: j.keys.auth });
        if (r.hata) return false;
        const benim = s.options?.applicationServerKey;
        if (!benim || !r.anahtar || b64(benim) === r.anahtar) return true;
        await s.unsubscribe(); // sunucunun imzası değişmiş: yeniden kaydol
      }
    } catch (e) { /* sonraki açılışta yeniden denenir */ }
    return false;
  }
  const SONRA = 'fitplan.bildirim-sonra';
  function bildirimDaveti() {
    // önce uygulamayı kurdur, sonra bildirim izni iste
    if (window.fpKur && !uygulamada()) return `<section class="card"><h3>FitPlan’ı telefonuna ekle</h3><p class="muted small" style="margin:0 0 12px">Ana ekranından tek dokunuşla açılır, internetsiz de çalışır.</p>${kurDugmesi()}</section>`;
    const d = bildirimDurumu(); if ((d !== 'default' && d !== 'kur') || localStorage.getItem(SONRA)) return '';
    return `<section class="card"><h3>${d === 'kur' ? 'Uygulamayı ana ekrana ekle' : 'Salon duyurularını kaçırma'}</h3>
      <p class="muted small" style="margin:0 0 12px">${d === 'kur' ? 'Tek dokunuşla açılır, internetsiz de çalışır; salon duyuruları ve antrenman hatırlatmaları telefonuna düşer.' : 'Bildirimleri açarsan duyurular ve antrenman hatırlatmaları uygulama kapalıyken de telefonuna düşer.'}</p>
      <div class="grid2"><button class="btn" data-act="ubsonra">Şimdi değil</button>${d === 'kur' ? '<button class="btn primary" data-act="ukur">Nasıl eklenir?</button>' : '<button class="btn primary" data-act="perm">Bildirimleri aç</button>'}</div></section>`;
  }

  // ---------- ayarlardaki hesap kartı ----------
  const tarih = k => { const d = fromKey(k); return `${fmtDate(d)} ${d.getFullYear()}`; };
  const durumMetni = () => !esit?.kirli ? 'Kayıtların sunucuda güvende.' : agVar ? 'Kaydediliyor…' : 'İnternet yok. Kayıtların telefonda; bağlanınca gönderilecek.';
  function durumYaz() { const e = $('#esitDurum'); if (e && acik) e.textContent = durumMetni(); }
  const hesapKarti = () => { const u = oturum.uye; return `<section class="card"><h2>Hesabım</h2>
    <div class="row" style="gap:12px;margin-bottom:12px"><span class="bas">${esc(u.ad[0] + u.soyad[0])}</span><div class="grow"><div style="font-weight:800">${esc(u.ad)} ${esc(u.soyad)}</div>
    <div class="muted small">${u.yonetici ? 'Yönetici' : u.bitis ? `Üyelik bitişi: ${tarih(u.bitis)}` : 'Süresiz üyelik'}</div></div></div>
    <p class="muted small" id="esitDurum" role="status" style="margin:0 0 12px">${durumMetni()}</p>
    ${u.yonetici ? '' : '<p class="muted small" style="margin:0 0 12px">Salon yöneticin programını, profilini, devam ve beslenme kayıtlarını görebilir; programını düzenleyebilir.</p>'}
    ${u.yonetici ? '<button class="btn block primary" style="margin-bottom:10px" data-act="upanel">Yönetici paneli</button>' : ''}
    <div class="grid2"><button class="btn" data-act="usifre">Şifremi değiştir</button><button class="btn" data-act="ucikis">Çıkış yap</button></div></section>`; };
  function sifreSayfasi() {
    openSheet(`<div class="grab"></div><h2>Şifremi değiştir</h2><form id="sform">${sifreAlani('sEski', 'Şimdiki şifre', 'autocomplete="current-password" required')}${sifreAlani('sYeni', 'Yeni şifre (en az 6 karakter)', 'autocomplete="new-password" required minlength="6"')}
      <p class="ghata" id="shata" role="alert"></p><div class="grid2"><button type="button" class="btn" data-act="close">Vazgeç</button><button class="btn primary" type="submit">Değiştir</button></div></form>`);
    $('#sform').addEventListener('submit', async e => {
      e.preventDefault(); const d = $('#sform [type=submit]'); d.disabled = true;
      const r = await cagir('fp_sifre_degistir', { p_oturum: oturum.anahtar, p_eski: $('#sEski').value, p_yeni: $('#sYeni').value });
      if (r.hata) { d.disabled = false; $('#shata').textContent = r.hata === 'yanlis' ? 'Şimdiki şifre yanlış.' : mesaj(r.hata); return; }
      closeSheet(); toast('Şifren değişti');
    });
  }

  // ---------- yönetici paneli ----------
  const WA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.2-4.1A8 8 0 1 1 8.300 18.900z"/><path d="M9 8.500c0 3.500 3 6.500 6.500 6.500l1-1.600-2.200-1.200-1 .8a5 5 0 0 1-2.300-2.300l.8-1L10.600 7.500z"/></svg>';
  let liste = null, arama = '', suzgec = 'hepsi';
  const kalan = u => u.bitis ? Math.round((fromKey(u.bitis) - fromKey(todayKey())) / 864e5) : null;
  const durum = u => u.yonetici ? ['Yönetici', '#7c2fe0'] : !u.aktif ? ['Kapalı', '#5d5a6b'] : !u.bitis ? ['Süresiz', '#08804f'] : kalan(u) < 0 ? ['Süresi doldu', '#b3261e'] : kalan(u) <= 7 ? [kalan(u) === 0 ? 'Bugün bitiyor' : `${kalan(u)} gün kaldı`, '#b45309'] : ['Aktif', '#08804f'];
  const girebilir = u => u.aktif && (!u.bitis || kalan(u) >= 0);
  const once = z => { if (!z) return 'Henüz giriş yapmadı'; const g = Math.round((fromKey(todayKey()) - fromKey(keyOf(new Date(z)))) / 864e5); return `Son giriş: ${g <= 0 ? 'bugün' : g === 1 ? 'dün' : g < 30 ? g + ' gün önce' : fmtDate(new Date(z))}`; };
  function yoneticiHatasi(h) { if (['oturum', 'pasif', 'suresi_doldu'].includes(h)) { engelle(h); return true; } return false; }
  function panel(v) {
    if (!oturum?.uye.yonetici) { go('today'); return; }
    v.innerHTML = `<div class="sec-title" style="margin-top:4px"><h2>Yönetici paneli</h2><div class="muted small">Değerlerini görmek ve programını düzenlemek için üyeye dokun.</div></div>
      <div class="grid2" style="margin-bottom:14px"><button class="btn primary" data-act="uyeni">+ Yeni üye</button><button class="btn" data-act="ubildirim">${I.bell} Bildirim gönder</button></div><button class="btn block" style="margin:-4px 0 10px" data-act="uoto">Otomatik bildirimler</button><button class="btn block" style="margin:0 0 14px" data-act="utoplu">Programları topluca kaldır</button><div id="uozet"></div>
      <input id="uara" placeholder="Üye ara…" aria-label="Üye ara" value="${esc(arama)}" autocomplete="off" style="margin-bottom:10px"><div id="uliste"></div>`;
    $('#uara').addEventListener('input', e => { arama = e.target.value; listeCiz(); });
    listeCiz(); listeGetir();
  }
  async function listeGetir() {
    const r = await cagir('fp_uyeler', { p_oturum: oturum.anahtar });
    if (r.hata) { if (!yoneticiHatasi(r.hata) && $('#uliste')) $('#uliste').innerHTML = `<section class="card"><p style="margin-top:0">${mesaj(r.hata)}</p><button class="btn block" data-act="upanel">Tekrar dene</button></section>`; return; }
    liste = r.uyeler; listeCiz();
  }
  function listeCiz() {
    const y = $('#uliste'); if (!y) return;
    if (!liste) { y.innerHTML = '<p class="muted small" role="status">Üyeler yükleniyor…</p>'; return; }
    const uye = liste.filter(u => !u.yonetici), grup = { hepsi: uye, aktif: uye.filter(girebilir), biten: uye.filter(u => !girebilir(u)) };
    $('#uozet').innerHTML = `<div class="seg">${[['hepsi', 'Hepsi'], ['aktif', 'Aktif'], ['biten', 'Kapalı']].map(([k, t]) => `<button class="${suzgec === k ? 'on' : ''}" aria-pressed="${suzgec === k}" data-act="usuz" data-v="${k}">${t} (${grup[k].length})</button>`).join('')}</div>`;
    const q = arama.toLocaleLowerCase('tr').trim(), g = grup[suzgec].filter(u => `${u.ad} ${u.soyad}`.toLocaleLowerCase('tr').includes(q));
    y.innerHTML = g.length ? `<div class="moves">${g.map(u => { const [t, c] = durum(u); return `<button class="uye" style="--c:${c}" data-act="udetay" data-id="${u.id}"><span class="bas">${esc(u.ad[0] + u.soyad[0])}</span>
      <span class="grow"><b>${esc(u.ad)} ${esc(u.soyad)}</b><small>${u.bitis ? `Bitiş: ${tarih(u.bitis)}` : 'Süresiz üyelik'}</small><small>${once(u.son_giris)}${u.bildirim ? ', bildirimi açık' : ''}</small></span><span class="udurum">${t}</span></button>`; }).join('')}</div>`
      : `<p class="muted small" style="text-align:center;margin:24px 0">${uye.length ? 'Bu aramada üye bulunamadı.' : 'Henüz üye yok. Yukarıdaki düğmeyle ilk üyeni ekle.'}</p>`;
  }
  // ---------- üyenin programı ve değerleri (yalnız programı değiştirilebilir) ----------
  // Kayıt üyenin telefonundan gelir, güvenilmez: yalnız beklenen alanlar, beklenen türde alınır.
  function ayikla(d) {
    const yazi = (x, n) => typeof x === 'string' ? x.slice(0, n) : '', dizi = x => Array.isArray(x) ? x : [], nes = x => x && typeof x === 'object' ? x : {};
    const gun = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, sec = (x, l) => l.includes(x) ? x : l[0], bos = x => x == null || x === '' ? null : num(x);
    const haftalar = l => l.slice(0, 52).map(w => {
      const days = {};
      for (let i = 0; i < 7; i++) { const g = nes(nes(nes(w).days)[i]); days[i] = { title: yazi(g.title, 80) || 'Dinlenme', type: sec(g.type, ['rest', 'strength', 'cardio']), minutes: num(g.minutes), exercises: dizi(g.exercises).slice(0, 60).map(e => { const y = ex(yazi(nes(e).name, 120)); if (nes(e).o) { const s = Math.round(num(e.sets)), r = Math.round(num(e.reps)); if (s > 0 && s <= 20 && r > 0 && r <= 600) setKoy(y, s, r); } return y; }).filter(e => e.name) }; }
      return { days };
    });
    const p = nes(d.profile), c = { profile: { sex: sec(p.sex, ['m', 'f']), goal: sec(p.goal, ['maintain', 'cut', 'bulk']) }, weeks: [], log: {} }, def = defaultState().profile;
    for (const k of ['age', 'height', 'weight', 'activity']) c.profile[k] = p[k] == null ? def[k] : num(p[k]);
    c.weeks = haftalar(Array.isArray(d.weeks) ? d.weeks : d.program ? [{ days: d.program }] : []);
    const eski = dizi(d.gecmis).filter(g => gun.test(nes(g).son) && gun.test(g.rotStart) && dizi(g.weeks).length).slice(-12);
    if (eski.length) c.gecmis = eski.map(g => ({ son: g.son, weeks: haftalar(g.weeks), rotStart: g.rotStart }));
    if (gun.test(d.rotStart)) c.rotStart = d.rotStart;
    for (const [k, l] of Object.entries(nes(d.log))) if (gun.test(k) && l && typeof l === 'object') c.log[k] = { status: ['done', 'missed'].includes(l.status) ? l.status : null, cardioMin: num(l.cardioMin), burned: bos(l.burned), minutes: bos(l.minutes), food: dizi(l.food).slice(0, 200).map(f => ({ n: yazi(nes(f).n, 120), kcal: num(nes(f).kcal), p: num(nes(f).p), c: num(nes(f).c), o: yazi(nes(f).o, 1) })), adim: num(l.adim), eg: dizi(l.eg).slice(0, 50).map(e => ({ t: yazi(nes(e).t, 20), n: yazi(nes(e).n, 40), dk: num(nes(e).dk), z: [0, 1, 2].includes(nes(e).z) ? e.z : 1, kcal: num(nes(e).kcal), ...(nes(e).e ? { e: 1 } : {}) })) };
    return hazirla(c);
  }
  let bak = null; // { u, d, ham (programın sunucudaki hali), acmamis, zaman, hazirProfil, hazirProgram, sekme, hafta, geri }
  // uygulamanın hesapları S üzerinden çalışır: kısa süre üyenin kaydıyla hesaplatıp hemen geri al
  const uyeyle = f => { const ben = S; S = bak.d; try { return f(); } finally { S = ben; } };
  async function uyeDetay(id) {
    const u = liste?.find(x => x.id === id); if (!u) return;
    const benim = bak = { u, sekme: 'ozet', hafta: null, geri: 0 };
    detayCiz('<p class="muted" role="status">Yükleniyor…</p>');
    const r = await cagir('fp_uye_kayit', { p_oturum: oturum.anahtar, p_id: id });
    if (bak !== benim || !$('#udetay')) return;
    if (r.hata) { if (!yoneticiHatasi(r.hata)) detayCiz(`<p>${mesaj(r.hata)}</p><button class="btn block primary" data-act="udetay" data-id="${u.id}">Tekrar dene</button>`); return; }
    const h = hazirla({});
    // uygulamayı hiç açmamış üyeye program şimdiden hazırlanabilir; ilk girişinde onu bulur
    if (!r.veri) { bak.acmamis = true; bak.sekme = 'program'; }
    bak.d = ayikla(r.veri || h); bak.ham = r.veri?.weeks ?? null; bak.zaman = r.guncelleme;
    bak.hazirProfil = ayni(bak.d.profile, ayikla(h).profile); bak.hazirProgram = ayni(bak.d.weeks, ayikla(h).weeks);
    detayCiz();
  }
  // Üyenin programını değiştirir. Sunucu yalnız programı yazar; üyenin o sırada girdiği kayıtlar bozulmaz.
  async function programYaz(f) {
    const b = bak, yeni = { ...b.d, weeks: JSON.parse(JSON.stringify(b.d.weeks)) }, ben = S;
    S = yeni; try { f(); } finally { S = ben; }
    const r = await cagir('fp_uye_program', { p_oturum: oturum.anahtar, p_id: b.u.id, p_haftalar: yeni.weeks, p_baslangic: yeni.rotStart, p_eski: b.ham, p_gecmis: yeni.gecmis || null });
    if (r.cakisma) { toast('Üye programını az önce değiştirmiş. Güncel hali açıldı.'); if (bak === b && $('#sheet').classList.contains('open')) { await uyeDetay(b.u.id); if (bak.d) { bak.sekme = 'program'; detayCiz(); } } return false; }
    if (r.hata) { if (!yoneticiHatasi(r.hata)) toast(r.hata === 'ag' ? 'Kaydedilemedi. İnternetini kontrol edip tekrar dene.' : mesaj(r.hata)); return false; }
    b.d = yeni; b.ham = yeni.weeks; b.hazirProgram = false;
    toast('Program kaydedildi. Üye uygulamayı açınca görecek.'); return true;
  }
  // ---------- programları topluca kaldırma ----------
  // Yalnız program boşaltılır. Eskisi üyenin geçmişinde kalır: raporlar bozulmaz ve üyenin sayfasından “Önceki programa dön” ile geri alınabilir.
  let toplu = null; // [{ u, d (ayıklanmış kayıt), ham (programın sunucudaki hali), hazir (hazır program adı), sil }]
  async function topluSayfasi() {
    openSheet('<div class="grab"></div><h2>Programları topluca kaldır</h2><p class="muted" id="topluDurum" role="status">Üyelerin programlarına bakılıyor…</p>');
    const r = await cagir('fp_uyeler', { p_oturum: oturum.anahtar }); if (r.hata) { if (!yoneticiHatasi(r.hata) && $('#topluDurum')) $('#topluDurum').textContent = mesaj(r.hata); return; }
    liste = r.uyeler; const sira = liste.filter(u => !u.yonetici), l = []; let hata = 0;
    await Promise.all([0, 1, 2, 3].map(async () => { for (let u; (u = sira.shift());) {
      const k = await cagir('fp_uye_kayit', { p_oturum: oturum.anahtar, p_id: u.id }); if (k.hata) { hata++; continue; }
      const v = ayikla(k.veri || {}); if (!k.veri || programsiz(v.weeks)) continue;
      const hazir = HAZIR.suanki(v.weeks)?.ad || ''; l.push({ u, d: v, ham: k.veri.weeks ?? null, hazir, sil: !hazir });
    } }));
    if (!$('#topluDurum')) return;
    toplu = l.sort((a, b) => `${a.u.ad} ${a.u.soyad}`.localeCompare(`${b.u.ad} ${b.u.soyad}`, 'tr')); topluCiz(hata);
  }
  const gunler = w => [...new Set(w.flatMap(x => [1, 2, 3, 4, 5, 6, 0].map(i => x.days[i]).filter(g => g.type !== 'rest').map(g => g.title)))].join(', ');
  function topluCiz(hata) {
    $('#sheet').innerHTML = `<div class="grab"></div><h2>Programları topluca kaldır</h2>${toplu.length ? `<p class="muted small" style="margin-top:0">İşaretli üyelerin programı kaldırılır, kendileri hazır programlardan seçer. <b>Programı kalacak üyelerin işaretini kaldır.</b> Senin programına, devam, yemek ve kilo kayıtlarına dokunulmaz.</p>
      ${hata ? `<p class="note">${hata} üyenin programı okunamadı, listede yok.</p>` : ''}
      <div>${toplu.map((x, i) => `<label class="tsatir"><input type="checkbox" data-toplu="${i}" ${x.sil ? 'checked' : ''}><span class="grow"><b>${esc(x.u.ad)} ${esc(x.u.soyad)}</b><small>${x.hazir ? `Hazır program: ${esc(x.hazir)}` : `Özel program: ${esc(gunler(x.d.weeks))}`}</small></span><em></em></label>`).join('')}</div>
      <div class="pickfoot"><button class="btn block danger" data-act="utoplusil"></button><button class="btn block ghost" style="margin-top:4px" data-act="close">Vazgeç</button></div>`
      : `<p class="muted">${hata ? 'Üyelerin programları okunamadı. İnternetini kontrol edip tekrar dene.' : 'Programı olan üye yok.'}</p><button class="btn block" data-act="close">Kapat</button>`}`;
    const yaz = () => { $$('[data-toplu]').forEach(e => { const x = toplu[+e.dataset.toplu]; x.sil = e.checked; const s = e.closest('label').querySelector('em'); s.textContent = x.sil ? 'Kaldırılacak' : 'Kalacak'; s.className = x.sil ? 'sil' : ''; });
      const n = toplu.filter(x => x.sil).length, b = $('[data-act=utoplusil]'); if (b) { b.disabled = !n; b.textContent = n ? `${n} üyenin programını kaldır` : 'Kimse seçilmedi'; } };
    $$('[data-toplu]').forEach(e => e.addEventListener('change', yaz)); yaz();
  }
  async function topluKaldir(t) {
    const ad = x => `${x.u.ad} ${x.u.soyad}`, sil = toplu.filter(x => x.sil), kalan = toplu.filter(x => !x.sil);
    if (!sil.length || !confirm(`${sil.length} üyenin programı kaldırılacak:\n${sil.map(ad).join(', ')}\n\nProgramı kalacaklar:\n${kalan.length ? kalan.map(ad).join(', ') : 'kimse'}\n\nOnaylıyor musun?`)) return;
    t.disabled = true; $$('[data-toplu]').forEach(e => { e.disabled = true; }); const olmayan = [];
    for (const [i, x] of sil.entries()) {
      if (t.isConnected) t.textContent = `Kaldırılıyor… ${i + 1} / ${sil.length}`;
      const yeni = { ...x.d }, ben = S; S = yeni; try { HAZIR.gec([bosHafta()]); } finally { S = ben; }
      const r = await cagir('fp_uye_program', { p_oturum: oturum.anahtar, p_id: x.u.id, p_haftalar: yeni.weeks, p_baslangic: yeni.rotStart, p_eski: x.ham, p_gecmis: yeni.gecmis || null });
      if (r.hata && yoneticiHatasi(r.hata)) return;
      if (!r.tamam) olmayan.push(ad(x));
    }
    if (!t.isConnected) { toast(olmayan.length ? `${olmayan.length} üyenin programı kaldırılamadı` : `${sil.length} üyenin programı kaldırıldı`); return; }
    $('#sheet').innerHTML = `<div class="grab"></div><h2>${sil.length - olmayan.length} üyenin programı kaldırıldı</h2><p class="muted">Uygulamayı açtıklarında “Kendine bir program seç” ekranını görecekler.${olmayan.length ? '' : ' Birini geri almak istersen üyenin sayfasında Program, “Hazır program seç”, “Önceki programa dön” yolunu izle.'}</p>
      ${olmayan.length ? `<p class="note">Kaldırılamayanlar: ${esc(olmayan.join(', '))}. Üye az önce programını değiştirmiş ya da bağlantı kopmuş olabilir. Yeniden dene.</p><button class="btn block primary" data-act="utoplu">Yeniden dene</button>` : ''}<button class="btn block" style="margin-top:8px" data-act="close">Kapat</button>`;
  }
  const kendiHaftasi = () => bak.hafta ?? uyeyle(() => weekIdx(new Date()));
  function gunDuzenle(i) {
    const w = kendiHaftasi();
    editDay(i, { kisi: `${bak.u.ad} ${bak.u.soyad}`, w, plan: uyeyle(() => planOf(w, i)), kaydet: p => programYaz(() => { S.weeks[w].days[i] = p; }), geri: () => detayCiz() });
  }
  const hazirSec = () => HAZIR.ac({ kisi: `${bak.u.ad} ${bak.u.soyad}`, veri: () => bak.d, uygula: async f => { const oldu = await programYaz(f); if (oldu) bak.hafta = null; return oldu; }, geri: () => detayCiz() });
  async function haftaIslemi(a, t) {
    const w = kendiHaftasi(); let hafta = w;
    if (a === 'uhaftasil' && !confirm(`${weekName(w)} silinsin mi? Üyenin geçmiş kayıtları silinmez.`)) return;
    t.disabled = true;
    const oldu = await programYaz(() => {
      if (a === 'uhaftaek') { hafta = S.weeks.length; S.weeks.push(JSON.parse(JSON.stringify(S.weeks[w]))); }
      else if (a === 'uhaftasimdi') setCurrentWeek(w);
      else { const cur = weekIdx(new Date()); S.weeks.splice(w, 1); setCurrentWeek(Math.min(cur > w ? cur - 1 : cur, S.weeks.length - 1)); hafta = null; }
    });
    if (!t.isConnected) return;
    if (oldu) { bak.hafta = hafta; detayCiz(); } else t.disabled = false;
  }
  function detayCiz(govde) {
    const u = bak.u, [t, c] = durum(u), yer = $('#udetay') ? $('#sheet').scrollTop : 0;
    const ic = govde || uyeyle({ ozet: detayOzet, program: detayProgram, yemek: detayYemek }[bak.sekme]);
    openSheet(`<div class="grab"></div><div id="udetay"><div class="ubas" style="--c:${c}"><span class="bas">${esc(u.ad[0] + u.soyad[0])}</span><div class="grow"><h2>${esc(u.ad)} ${esc(u.soyad)}</h2>
      <small>${u.bitis ? `Bitiş: ${tarih(u.bitis)}` : 'Süresiz üyelik'}, ${once(u.son_giris).toLocaleLowerCase('tr')}</small></div><span class="udurum">${t}</span></div>
      ${govde ? '' : `<div class="seg">${[['ozet', 'Özet'], ['program', 'Program'], ['yemek', 'Beslenme']].map(([k, y]) => `<button class="${bak.sekme === k ? 'on' : ''}" aria-pressed="${bak.sekme === k}" data-act="usekme" data-v="${k}">${y}</button>`).join('')}</div>`}
      ${ic}
      <div class="grid2" style="margin-top:14px"><button class="btn" data-act="close">Kapat</button><button class="btn" data-act="uduzenle" data-id="${u.id}">Üyeliği düzenle</button></div></div>`);
    $('#sheet').scrollTop = yer;
  }
  // dört haftalık dönem; üyeliğin başlamadığı günler sayılmaz
  function donem() {
    const bas = addDays(startOfWeek(new Date()), -21 - 28 * bak.geri), son = addDays(bas, 27), uyelik = bak.u.olusturma ? keyOf(new Date(bak.u.olusturma)) : '';
    const ilkKayit = Object.keys(S.log).sort()[0] || uyelik, ilk = uyelik && ilkKayit < uyelik ? ilkKayit : uyelik;
    return { bas, son, ilk, r: stats(ilk > keyOf(bas) ? fromKey(ilk) : bas, son), gunler: stats(bas, son).days };
  }
  const donemSecimi = d => `<div class="row between" style="margin:4px 0 12px"><button class="btn sm" data-act="udonem" data-n="1" ${d.ilk && d.ilk >= keyOf(d.bas) ? 'disabled' : ''} aria-label="Önceki dört hafta">‹</button><b>${fmtDate(d.bas)} – ${fmtDate(bak.geri ? d.son : new Date())}</b><button class="btn sm" data-act="udonem" data-n="-1" ${bak.geri ? '' : 'disabled'} aria-label="Sonraki dört hafta">›</button></div>`;
  const kutu = (renk, deger, birim, etiket) => `<div class="stat" style="--c:${renk}"><div class="v">${deger}${birim ? ` <small>${birim}</small>` : ''}</div><div class="l">${etiket}</div></div>`;
  function detayOzet() {
    const p = S.profile, d = donem(), r = d.r;
    const aktivite = { 1.2: 'Çoğunlukla oturuyor', 1.375: 'Ara sıra hareketli', 1.55: 'Günün çoğunda ayakta', 1.725: 'Bedenen çalışıyor', 1.9: 'Çok ağır bedensel iş' }[p.activity] || 'Belirtilmemiş';
    return `<h3>Vücut değerleri</h3>${bak.hazirProfil ? '<p class="note" style="margin:0 0 10px">Üye profilini henüz doldurmamış. Aşağıdakiler uygulamanın hazır değerleri.</p>' : ''}
      <div class="grid3" style="margin-bottom:10px">${kutu('var(--brandd)', fmt1(p.weight), 'kg', 'Kilo')}${kutu('#2456f5', fmt(p.height), 'cm', 'Boy')}${kutu('#7c2fe0', fmt(p.age), '', 'Yaş')}</div>
      <div class="ubilgi" style="margin-bottom:20px"><span>Cinsiyet</span><b>${p.sex === 'f' ? 'Kadın' : 'Erkek'}</b><span>Hedef</span><b>${{ cut: 'Yağ yakmak', maintain: 'Kilosunu korumak', bulk: 'Kas kazanmak' }[p.goal]}</b><span>Günlük yaşam</span><b>${aktivite}</b><span>Günlük kalori hedefi</span><b>${fmt(targetKcal())} kcal</b></div>
      <h3>Antrenmana devam</h3>${donemSecimi(d)}
      <div class="grid2" style="margin-bottom:12px">${kutu('var(--brandd)', `${r.rate}<small>%</small>`, '', `Devam oranı, ${r.done}/${r.planned} gün`)}${kutu('#7c2fe0', streak(), 'antrenman', 'Aralıksız seri')}
        ${kutu('var(--okd)', `${r.strength} <small>${agirlikAdi(S.weeks).toLocaleLowerCase('tr')}</small> ${r.cardio} <small>kardiyo</small>`, '', 'Yapılan antrenman')}${kutu('var(--badd)', r.missed, '', `Gidilmeyen${r.unmarked ? `, ${r.unmarked} işaretsiz` : ''}`)}
        ${kutu('#c2410c', `${r.eg} <small>kez</small> ${fmt(r.egDk)} <small>dk</small>`, '', 'Eklediği egzersiz')}${kutu('#08804f', r.adimGun ? fmt(r.adim / r.adimGun) : 0, '', 'Günlük ort. adım')}</div>
      ${attendanceStrip(d.gunler, 'ugun')}
      <div class="legend"><span><i style="background:var(--ok)"></i>Gitti</span><span><i style="background:var(--bad)"></i>Gitmedi</span><span><i style="background:var(--soft);border-radius:50%;width:7px;height:7px"></i>Antrenman günü</span></div>
      <p class="muted small" style="margin:10px 0 0">Ayrıntı için güne dokun. ${bak.zaman ? `Son kayıt: ${fmtDate(new Date(bak.zaman))} ${pad(new Date(bak.zaman).getHours())}.${pad(new Date(bak.zaman).getMinutes())}` : ''}</p>`;
  }
  function detayProgram() {
    const n = S.weeks.length, cur = weekIdx(new Date()), w = bak.hafta ?? cur;
    return `${bak.acmamis ? '<p class="note" style="margin:0 0 12px">Üye uygulamayı henüz açmamış. Programını şimdiden hazırlayabilirsin; ilk girişinde bunu görür.</p>' : bak.hazirProgram ? '<p class="note" style="margin:0 0 12px">Üyenin henüz programı yok. Hazır bir program seçebilir ya da günleri tek tek hazırlayabilirsin.</p>' : ''}
      ${n > 1 ? `<div class="wtabs" style="margin-bottom:12px">${S.weeks.map((_, i) => `<button class="${i === w ? 'on' : ''}" aria-pressed="${i === w}" data-act="uhafta" data-w="${i}">${weekName(i)}${i === cur ? '<i>bu hafta</i>' : ''}</button>`).join('')}</div>` : ''}
      <button class="btn block primary" style="margin-bottom:10px" data-act="uhazir">Hazır program seç</button>
      <div class="row" style="flex-wrap:wrap;gap:8px;margin-bottom:14px">${w === cur ? '' : `<button class="btn sm primary" data-act="uhaftasimdi">${weekName(w)} bu hafta olsun</button>`}<button class="btn sm" data-act="uhaftaek">${n > 1 ? 'Bu haftayı kopyala' : '+ Hafta ekle'}</button>${n > 1 ? '<button class="btn sm danger" data-act="uhaftasil">Haftayı sil</button>' : ''}</div>
      ${haftaKartlari(w, 'ugunduz')}`;
  }
  function detayYemek() {
    const d = donem(), g = d.r.days.filter(x => S.log[x.k]?.food?.length), ort = f => g.length ? g.reduce((a, x) => a + f(x.k), 0) / g.length : 0;
    const bos = '<p class="muted small" style="text-align:center;margin:20px 0">Bu dönemde yemek kaydı yok.</p>';
    return donemSecimi(d) + (g.length ? `<div class="grid2" style="margin-bottom:10px">${kutu('#2456f5', fmt(ort(intakeFor)), 'kcal', `Günlük ortalama, hedef ${fmt(targetKcal())}`)}${kutu('var(--okd)', g.length, 'gün', 'Yemek kaydı girilen')}</div>
      <div class="grid2" style="margin-bottom:16px">${macroBox('Protein (ort.)', ort(proteinFor), proteinTarget(), '#a3216f')}${macroBox('Karbonhidrat (ort.)', ort(carbFor), carbTarget(), '#b45309')}</div>
      <h3>Alınan ve yakılan kalori</h3>${chartKcal(d.gunler)}
      <div class="legend"><span><i style="background:#4d7dff"></i>Alınan</span><span><i style="background:#ff6b2c"></i>Yakılan (bütün gün)</span><span><i style="background:var(--soft);height:2px"></i>Hedef</span></div>${EGZ.donemAcigi(g)}<div style="height:18px"></div>
      <h3>Günler</h3>${g.reverse().map(x => `<button class="ugun" data-act="ugun" data-k="${x.k}"><span class="grow"><b>${DAY_NAMES[x.d.getDay()]}, ${fmtDate(x.d)}</b><small>${S.log[x.k].food.length} kayıt, ${fmt(proteinFor(x.k))} g protein</small></span><strong>${fmt(x.intake)} kcal</strong></button>`).join('')}` : bos);
  }
  function detayGun(k) {
    const html = uyeyle(() => {
      const d = fromKey(k), p = planFor(d), l = S.log[k] || {}, y = l.food || [], gitti = l.status === 'done';
      return `<div class="grab"></div><p class="muted small" style="margin:0">${esc(bak.u.ad)} ${esc(bak.u.soyad)}</p><h2 style="margin:0 0 2px">${DAY_NAMES[d.getDay()]}, ${fmtDate(d)}</h2><div style="color:${parlak(colorFor(d))};font-weight:700;margin-bottom:14px">${esc(p.title)}</div>
        <div class="ubilgi" style="margin-bottom:16px"><span>Antrenman</span><b>${gitti ? 'Gitti' : l.status === 'missed' ? 'Gitmedi' : k > todayKey() ? 'Henüz gelmedi' : p.type === 'rest' ? 'Dinlenme günü' : 'İşaretlenmemiş'}</b>
          ${gitti ? `<span>Süre</span><b>${fmt(minutesFor(k))} dakika${l.minutes || l.cardioMin ? '' : ' (plana göre)'}</b><span>Antrenmanda yakılan</span><b>${fmt(antrenmanKcal(k))} kcal${l.burned == null ? ' (tahmini)' : ''}</b>` : ''}
          ${l.adim ? `<span>Adım</span><b>${fmt(l.adim)}</b>` : ''}${k <= todayKey() ? `<span>Toplam yakılan</span><b>${fmt(EGZ.toplam(k))} kcal</b>` : ''}
          <span>Alınan</span><b>${y.length ? `${fmt(intakeFor(k))} kcal` : 'Kayıt yok'}</b>${y.length && k <= todayKey() ? `<span>Kalori dengesi</span><b>${EGZ.kac(EGZ.acik(k))}</b>` : ''}</div>
        ${EGZ.ozet(k, true)}
        ${y.length ? `<h3>Yedikleri</h3>${y.map(f => `<div class="li"><div class="grow" style="font-weight:600;overflow-wrap:anywhere">${esc(f.n)}<div class="muted small" style="font-weight:400">${BESIN.ogunAdi(f.o) ? `${BESIN.ogunAdi(f.o)}, ` : ""}${fmt1(f.p)} g protein, ${fmt1(f.c)} g karbonhidrat</div></div><b>${fmt(f.kcal)} kcal</b></div>`).join('')}` : ''}
        <button class="btn block" style="margin-top:14px" data-act="ugeri">‹ Üyeye dön</button>`;
    });
    openSheet(html, () => detayCiz());
  }

  const sifreUret = () => { const h = 'abcdefghjkmnpqrstuvwxyz23456789', b = crypto.getRandomValues(new Uint32Array(8)); return [...b].map(x => h[x % h.length]).join(''); };
  function uyeSayfasi(id, ust) {
    const u = id ? liste.find(x => x.id === id) : null; if (id && !u) return;
    const yon = u?.yonetici;
    openSheet(`<div class="grab"></div><h2>${u ? `${esc(u.ad)} ${esc(u.soyad)}` : 'Yeni üye'}</h2><form id="uform" data-id="${id || ''}" autocomplete="off">
      <div class="grid2">${alan('uAd', 'Ad', `required maxlength="40" autocapitalize="words" autocomplete="off" value="${esc(u?.ad)}"`)}${alan('uSoyad', 'Soyad', `required maxlength="40" autocapitalize="words" autocomplete="off" value="${esc(u?.soyad)}"`)}</div>
      ${yon ? '<p class="note">Bu senin yönetici hesabın. Şifreni Ayarlar bölümünden değiştirebilirsin.</p>' : `
      ${u ? `<button type="button" class="btn block wa" style="margin-bottom:16px" data-act="ubaglanti" data-id="${u.id}">${WA} Giriş bağlantısı gönder</button>
      ${u.bildirim ? `<button type="button" class="btn block" style="margin:-6px 0 16px" data-act="ubildirim" data-id="${u.id}">${I.bell} Bildirim gönder</button>` : ''}` : ''}
      ${alan('uBitis', 'Üyelik bitişi (boşsa süresiz)', `type="date" value="${u?.bitis || ''}"`)}
      <div class="chips" style="margin:-2px 0 14px">${[['1', '+1 ay'], ['3', '+3 ay'], ['6', '+6 ay'], ['12', '+1 yıl'], ['', 'Süresiz']].map(([v, t]) => `<button type="button" class="chip" data-act="usure" data-v="${v}">${t}</button>`).join('')}</div>
      ${u ? `<label class="anahtar"><input type="checkbox" id="uAktif" ${u.aktif ? 'checked' : ''}><span><b>Üyelik açık</b><small>Kapatırsan giremez, programı silinmez.</small></span></label>` : ''}`}
      ${u && !yon ? `<details class="elle"><summary>Şifreyi elle belirle</summary><div class="f2w">${alan('uSifre', 'Yeni şifre (en az 6 karakter)', 'type="text" minlength="6" maxlength="64" autocomplete="off" autocapitalize="none" spellcheck="false"')}<button type="button" class="goster" data-act="uuret">Üret</button></div></details>` : ''}
      ${u ? '' : '<p class="muted small" style="margin-top:0">Ekleyince üyeye özel bir bağlantı oluşur. Üye bağlantıya dokunup şifresini kendisi belirler.</p>'}
      <p class="ghata" id="uhata" role="alert"></p>
      <div class="grid2"><button type="button" class="btn" data-act="close">Vazgeç</button><button class="btn primary" type="submit">${u ? 'Kaydet' : 'Ekle, bağlantı oluştur'}</button></div>
      ${u && !yon ? `<button type="button" class="btn block danger" style="margin-top:18px" data-act="usil" data-id="${u.id}">Üyeyi sil</button>` : ''}</form>`, ust);
    $('#uform').addEventListener('submit', async e => {
      e.preventDefault(); const d = $('#uform [type=submit]'), sifre = $('#uSifre')?.value || ''; d.disabled = true; $('#uhata').textContent = '';
      const r = await cagir('fp_uye_kaydet', { p_oturum: oturum.anahtar, p_id: id || null, p_ad: $('#uAd').value, p_soyad: $('#uSoyad').value, p_sifre: sifre || null, p_bitis: $('#uBitis')?.value || null, p_aktif: $('#uAktif')?.checked ?? true });
      if (r.hata) { if (yoneticiHatasi(r.hata)) return; d.disabled = false; $('#uhata').textContent = mesaj(r.hata); return; }
      if (yon) { oturum.uye = r.uye; yaz(OTURUM, oturum); }
      listeGetir();
      if (!u) await davetGonder(r.uye, true); else if (sifre) sifreSonrasi(r.uye, sifre); else { closeSheet(); toast('Kaydedildi'); }
    });
  }
  // ---------- bildirim gönderme ----------
  let taslak = {}, bgecmis = [], bgrup = 0; // yazılmakta olan bildirim, son gönderilenler, açık hazır mesaj grubu
  function bildirimSayfasi(id) {
    taslak.kime = id || '';
    const acikOlan = (liste || []).filter(u => u.bildirim && girebilir(u));
    openSheet(`<div class="grab"></div><h2>Bildirim gönder</h2>
      <p class="muted small">${acikOlan.length ? `Bildirimi açık ${acikOlan.length} kişi var. Mesaj, uygulama kapalıyken de telefonuna düşer.` : 'Henüz kimse bildirimleri açmamış. Üyeler uygulamada “Bildirimleri aç” düğmesine dokununca buradan yazabilirsin.'}</p>
      <form id="bform"><label class="f" for="bKime">Kime<select id="bKime"><option value="">Herkese (${acikOlan.length} kişi)</option>${acikOlan.map(u => `<option value="${u.id}" ${u.id === id ? 'selected' : ''}>${esc(u.ad)} ${esc(u.soyad)}</option>`).join('')}</select></label>
      <button type="button" class="btn block" style="margin-bottom:14px" data-act="ubhazir">Hazır mesaj seç</button>
      ${alan('bBaslik', 'Başlık', 'required maxlength="60" autocomplete="off" placeholder="Örneğin: Salon duyurusu"')}
      <label class="f" for="bMetin">Mesaj<textarea id="bMetin" rows="4" required maxlength="400" placeholder="Örneğin: Yarın salon 10.00’da açılacak."></textarea></label>
      <label class="f" for="bEkran">Dokununca açılsın<select id="bEkran">${BILDIRIM_EKRANI.map(([k, ad]) => `<option value="${k}" ${k === (taslak.ekran || '') ? 'selected' : ''}>${ad}</option>`).join('')}</select></label>
      <p class="ghata" id="bhata" role="alert"></p>
      <div class="grid2"><button type="button" class="btn" data-act="close">Vazgeç</button><button class="btn primary" type="submit" ${acikOlan.length ? '' : 'disabled'}>Gönder</button></div></form>
      <div id="bgecmis" style="margin-top:20px"></div>`);
    $('#bBaslik').value = taslak.baslik || ''; $('#bMetin').value = taslak.metin || '';
    $('#bform').addEventListener('submit', async e => {
      e.preventDefault(); const d = $('#bform [type=submit]'), kime = $('#bKime').value;
      if (!kime && !confirm(`Bu bildirim ${acikOlan.length} kişiye gidecek ve geri alınamaz. Gönderilsin mi?`)) return;
      d.disabled = true; d.textContent = 'Gönderiliyor…'; $('#bhata').textContent = '';
      const r = await iste('functions/v1/bildirim', { oturum: oturum.anahtar, uye: kime || null, baslik: $('#bBaslik').value, metin: $('#bMetin').value, ekran: $('#bEkran').value }, 60000);
      if (r.hata) {
        if (yoneticiHatasi(r.hata) || !$('#bhata')) return;
        d.disabled = false; d.textContent = 'Gönder';
        $('#bhata').textContent = r.hata === 'ag' ? 'Yanıt alınamadı. Yeniden göndermeden önce aşağıdaki listeden gidip gitmediğine bak.' : mesaj(r.hata); bildirimGecmisi(); return;
      }
      taslak = {}; closeSheet(); toast(!r.ulasan ? 'Bildirim iletilemedi' : r.ulasan === r.telefon ? `${r.ulasan} telefona iletildi` : `${r.telefon} telefondan ${r.ulasan} tanesine iletildi`); listeGetir();
    });
    bildirimGecmisi();
  }
  async function bildirimGecmisi() {
    const r = await cagir('fp_bildirimler', { p_oturum: oturum.anahtar }), y = $('#bgecmis');
    if (!r.hata) bgecmis = r.bildirimler;
    if (!y || r.hata || !r.bildirimler.length) return;
    const saat = z => { const d = new Date(z); return `${fmtDate(d)} ${pad(d.getHours())}.${pad(d.getMinutes())}`; };
    y.innerHTML = `<h3>Son gönderilenler</h3>${r.bildirimler.map(b => `<div class="bgecmis"><b>${esc(b.baslik)}</b><p>${esc(b.metin)}</p><small>${saat(b.zaman)}, ${b.kime ? esc(b.kime) : 'herkese'}${b.oto ? ', otomatik' : ''}, ${b.ulasan == null ? 'sonuç bilinmiyor' : `${b.telefon} telefondan ${b.ulasan} tanesine iletildi`}</small></div>`).join('')}`;
  }
  // ---------- otomatik bildirimler ----------
  // Kime ne yazılacağını sunucudaki "bildirim" işlevi üyenin kayıtlarına bakarak seçer (sunucu/bildirim.ts, oner). Kişi başına günde en çok bir bildirim gider.
  let oto = null; // { acik, saat, l: [{ u, durum, sebep, baslik, metin, gonder, telefon, bekle }] }
  const OTO_RENK = { ozledik: '#2456f5', cokozledik: '#2456f5', baslamadi: '#7c2fe0', programsiz: '#7c2fe0', bugun: '#c2410c', hafta: '#b45309', rozet: '#b45309', beslenme: '#08804f' };
  async function otoSayfasi() {
    openSheet('<div class="grab"></div><h2>Otomatik bildirimler</h2><p class="muted" id="otoDurum" role="status">Üyelerin durumuna bakılıyor…</p>');
    const [a, l, r] = await Promise.all([cagir('fp_oto', { p_oturum: oturum.anahtar }), cagir('fp_uyeler', { p_oturum: oturum.anahtar }), iste('functions/v1/bildirim', { islem: 'oneri', oturum: oturum.anahtar }, 30000)]);
    const h = a.hata || l.hata || r.hata; if (!$('#otoDurum')) return;
    if (h || !r.oneriler) { if (!yoneticiHatasi(h)) $('#otoDurum').outerHTML = `<p>${mesaj(h)}</p><button class="btn block primary" data-act="uoto">Tekrar dene</button>`; return; }
    liste = l.uyeler; oto = { acik: a.acik, saat: a.saat, l: r.oneriler.map(o => ({ ...o, u: liste.find(u => u.id === o.id) })).filter(o => o.u) }; otoCiz();
  }
  const otoGidecek = () => oto.l.filter(o => o.gonder && o.telefon);
  function otoCiz() {
    const ad = o => `${esc(o.u.ad)} ${esc(o.u.soyad)}`, git = otoGidecek(), kapali = oto.l.filter(o => o.gonder && !o.telefon), yok = oto.l.filter(o => !o.gonder), renk = o => OTO_RENK[o.durum] || '#6a6787';
    const saat = n => `${pad(n)}.00`, yer = $('#otoKart') ? $('#sheet').scrollTop : 0;
    $('#sheet').innerHTML = `<div class="grab"></div><h2>Otomatik bildirimler</h2>
      <p class="muted small" style="margin-top:0">Antrenman günü gelene hatırlatma, ara verene “seni özledik”, haftasını bitirene tebrik gider. Kişi başına günde en çok bir bildirim. Uzun süre gelmeyene giderek daha seyrek yazılır.</p>
      <div id="otoKart"><div class="seg" style="margin-bottom:12px">${[[0, 'Kapalı'], [1, 'Açık']].map(([v, t]) => `<button class="${+oto.acik === v ? 'on' : ''}" aria-pressed="${+oto.acik === v}" data-act="uotoac" data-v="${v}">${t}</button>`).join('')}</div>
      <label class="f" for="otoSaat">Her gün saat kaçta gitsin?<select id="otoSaat">${Array.from({ length: 13 }, (x, i) => i + 9).map(n => `<option value="${n}" ${n === oto.saat ? 'selected' : ''}>${saat(n)}</option>`).join('')}</select></label>
      <p class="note" style="margin:0 0 18px">${oto.acik ? `Açık. Her gün ${saat(oto.saat)} civarında kendiliğinden gider.` : 'Kapalı. Açana kadar kendiliğinden hiçbir şey gitmez.'}</p></div>
      <h3>Bugün yazılacaklar (${git.length})</h3>
      ${git.length ? `<p class="muted small" style="margin:0 0 10px">Mesajı değiştirip kendin göndermek için dokun.</p>${git.map(o => `<button class="hmesaj" style="--c:${renk(o)}" data-act="uotosec" data-id="${o.id}"><em>${ad(o)}: ${esc(o.sebep)}</em><b>${esc(o.baslik)}</b><span>${esc(o.metin)}</span></button>`).join('')}
        <button class="btn block primary" style="margin:12px 0 0" data-act="uotosimdi">${git.length} kişiye şimdi gönder</button>` : '<p class="muted small">Bugün bildirim gönderilecek kimse yok.</p>'}
      ${kapali.length ? `<h3 style="margin-top:22px">Bildirimi kapalı olanlar (${kapali.length})</h3><p class="muted small" style="margin:0 0 6px">Uygulamada “Bildirimleri aç” demedikleri için bildirim gitmez. İstersen WhatsApp’tan yaz.</p>${kapali.map(o => `<div class="tsatir"><span class="grow"><b>${ad(o)}</b><small>${esc(o.sebep)}</small></span><a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${o.baslik}\n${o.metin}`)}">WhatsApp</a></div>`).join('')}` : ''}
      ${yok.length ? `<details class="dokum" style="margin-top:18px"><summary>Bugün yazılmayacaklar (${yok.length})</summary>${yok.map(o => `<div class="tsatir"><span class="grow"><b>${ad(o)}</b><small>${esc(o.durum === 'duzenli' ? o.sebep : `${o.sebep}. ${o.bekle}`)}</small></span></div>`).join('')}</details>` : ''}
      <button class="btn block" style="margin-top:18px" data-act="close">Kapat</button>`;
    $('#sheet').scrollTop = yer;
    $('#otoSaat').addEventListener('change', e => otoAyar({ p_saat: +e.target.value }));
  }
  async function otoAyar(d) {
    $$('#otoKart button, #otoKart select').forEach(e => { e.disabled = true; });
    const r = await cagir('fp_oto', { p_oturum: oturum.anahtar, ...d });
    if (r.hata) { if (yoneticiHatasi(r.hata)) return; toast(r.hata === 'ag' ? 'Kaydedilemedi. İnternetini kontrol edip tekrar dene.' : mesaj(r.hata)); } else { oto.acik = r.acik; oto.saat = r.saat; toast('p_acik' in d ? (r.acik ? 'Otomatik bildirimler açıldı' : 'Otomatik bildirimler kapatıldı') : 'Saat kaydedildi'); }
    if ($('#otoKart')) otoCiz();
  }
  async function otoSimdi(t) {
    const git = otoGidecek(); if (!confirm(`${git.length} kişiye kendi mesajı şimdi gidecek ve geri alınamaz:\n${git.map(o => `${o.u.ad} ${o.u.soyad}`).join(', ')}\n\nBugün bu kişilere başka otomatik bildirim gitmez. Gönderilsin mi?`)) return;
    t.disabled = true; t.textContent = 'Gönderiliyor…';
    const r = await iste('functions/v1/bildirim', { islem: 'simdi', oturum: oturum.anahtar }, 90000);
    if (r.hata) { if (yoneticiHatasi(r.hata)) return; toast(r.hata === 'ag' ? 'Yanıt alınamadı. Aynı kişiye bugün ikinci kez gitmez, yeniden deneyebilirsin.' : mesaj(r.hata)); } else toast(r.kisi ? `${r.kisi} kişiye iletildi` : 'Hiçbir telefona iletilemedi');
    if (t.isConnected) otoSayfasi();
  }
  // hazır mesajlar: dokununca gönderme ekranına yazılır, orada değiştirilebilir
  function hazirMesajlar(ilk) {
    if (ilk) taslak = { kime: $('#bKime').value, baslik: $('#bBaslik').value, metin: $('#bMetin').value, ekran: $('#bEkran').value };
    const [, renk, l] = HAZIR_BILDIRIM[bgrup], once = b => { const g = bgecmis.find(x => x.baslik === b); return g ? `<em>Son gönderim: ${fmtDate(new Date(g.zaman))}</em>` : ''; };
    const html = `<div class="grab"></div><div class="row between" style="margin-bottom:4px"><h2 style="margin:0">Hazır mesajlar</h2><button class="btn sm" data-act="ubdon">Geri</button></div>
      <p class="muted small" style="margin:0 0 12px">Birine dokun. Göndermeden önce istediğin gibi değiştirebilirsin.</p>
      <div class="chips" style="margin-bottom:14px">${HAZIR_BILDIRIM.map(([ad, r], i) => `<button class="chip ${i === bgrup ? 'on' : ''}" style="--c:${r}" aria-pressed="${i === bgrup}" data-act="ubgrup" data-i="${i}">${ad}</button>`).join('')}</div>
      ${l.map(([b, m], i) => `<button class="hmesaj" style="--c:${renk}" data-act="ubsec" data-i="${i}"><b>${b}</b><span>${m}</span>${once(b)}</button>`).join('')}`;
    if (ilk) openSheet(html, () => bildirimSayfasi(taslak.kime)); else $('#sheet').innerHTML = html;
  }
  // ---------- WhatsApp'tan gönderme ----------
  let bilgi = '';
  const adres = () => location.origin + location.pathname;
  function gonderSayfasi(baslik, ozet, not) {
    openSheet(`<div class="grab"></div><h2>${baslik}</h2>${ozet}<p class="muted small">${not}</p>
      <a class="btn block wa" href="https://wa.me/?text=${encodeURIComponent(bilgi)}" target="_blank" rel="noopener">${WA} WhatsApp'tan gönder</a>
      <button class="btn block" style="margin-top:10px" data-act="ukopya">Mesajı kopyala</button><button class="btn block ghost" style="margin-top:6px" data-act="close">Kapat</button>`);
  }
  const kisi = u => `<div class="ubilgi"><span>Üye</span><b>${esc(u.ad)} ${esc(u.soyad)}</b><span>Bitiş</span><b>${u.bitis ? tarih(u.bitis) : 'Süresiz'}</b>`;
  async function davetGonder(u, yeni) {
    const r = await cagir('fp_davet', { p_oturum: oturum.anahtar, p_id: u.id });
    if (r.hata) { if (yoneticiHatasi(r.hata)) return; closeSheet(); toast(yeni ? 'Üye eklendi ama bağlantı oluşmadı. Üyeye dokunup tekrar dene.' : mesaj(r.hata)); return; }
    bilgi = `Merhaba ${u.ad}, FitPlan ${yeni ? 'üyeliğin hazır' : 'giriş bağlantın'}. Bağlantıya dokun, şifreni belirle ve başla:\n${adres()}#davet=${r.kod}\n\nBağlantı sana özel ve 7 gün geçerli. Sonraki girişlerinde adın, soyadın ve belirlediğin şifre yeterli.${u.bitis ? `\nÜyelik bitişi: ${tarih(u.bitis)}` : ''}`;
    gonderSayfasi(yeni ? 'Üye eklendi' : 'Bağlantı hazır', kisi(u) + '</div>', 'Bağlantı yalnızca bu üye için. 7 gün geçerli ve şifre belirlenince kapanır. Yenisini oluşturursan eskisi geçersiz olur.');
  }
  // elle verilen şifre yalnızca bu anda görünür; sunucuda okunamaz biçimde saklanır
  function sifreSonrasi(u, sifre) {
    bilgi = `Merhaba ${u.ad}, FitPlan giriş bilgilerin:\n${adres()}\nAd: ${u.ad}\nSoyad: ${u.soyad}\nŞifre: ${sifre}`;
    gonderSayfasi('Yeni şifre kaydedildi', `${kisi(u)}<span>Şifre</span><b>${esc(sifre)}</b></div>`, 'Bu ekran kapanınca şifre bir daha gösterilmez, unutulursa yenisini verirsin.');
  }

  // ---------- düğmeler ----------
  async function tikla(a, t) {
    switch (a) {
      case 'ugoster': { const i = $('#' + t.dataset.id), ac = i.type === 'password'; i.type = ac ? 'text' : 'password'; t.textContent = ac ? 'Gizle' : 'Göster'; t.setAttribute('aria-pressed', ac); break; }
      case 'utekrar': { t.disabled = true; t.textContent = 'Bekle…'; if (!oturum.engel) { icerikGetir(); break; } const h = await yenile(true); if (h === 'ag') { t.disabled = false; t.textContent = 'Tekrar kontrol et'; toast('Sunucuya ulaşılamadı'); } break; }
      case 'ueski': { const eski = oku(ESKI); if (t.dataset.v) { ilkKayit(eski); localStorage.setItem('fitplan.eski-yedek', JSON.stringify(eski)); localStorage.removeItem(ESKI); toast('Eski programın aktarıldı'); } else hesaptakiyleBasla(); break; }
      case 'ucikis': t.disabled = true; cikis(); break;
      case 'usifre': sifreSayfasi(); break;
      case 'upanel': closeSheet(); go('admin'); break;
      case 'uyeni': uyeSayfasi(); break;
      case 'ubildirim': taslak = {}; bildirimSayfasi(t.dataset.id); break;
      case 'uoto': otoSayfasi(); break;
      case 'uotoac': if (+oto.acik !== +t.dataset.v) otoAyar({ p_acik: t.dataset.v === '1' }); break;
      case 'uotosec': { const o = oto.l.find(x => x.id === t.dataset.id); taslak = { baslik: o.baslik, metin: o.metin, ekran: o.ekran }; bildirimSayfasi(o.id); break; }
      case 'uotosimdi': otoSimdi(t); break;
      case 'utoplu': topluSayfasi(); break;
      case 'utoplusil': topluKaldir(t); break;
      case 'ubhazir': hazirMesajlar(true); break;
      case 'ubgrup': bgrup = +t.dataset.i; hazirMesajlar(); break;
      case 'ubsec': { const [b, m, e] = HAZIR_BILDIRIM[bgrup][2][+t.dataset.i]; Object.assign(taslak, { baslik: b, metin: m, ekran: e ?? HAZIR_BILDIRIM[bgrup][3] ?? '' }); } bildirimSayfasi(taslak.kime); break;
      case 'ubdon': bildirimSayfasi(taslak.kime); break;
      case 'ukur': kur(); break;
      case 'ukurkopya': try { await navigator.clipboard.writeText(location.href); toast('Bağlantı kopyalandı. Safari’de aç.'); } catch (e) { t.outerHTML = `<label class="f" style="margin-top:14px">Bağlantıya basılı tutup kopyala<input readonly value="${esc(location.href)}"></label>`; } break;
      case 'ubsonra': localStorage.setItem(SONRA, '1'); render(); break;
      case 'udetay': uyeDetay(t.dataset.id); break;
      case 'uduzenle': uyeSayfasi(t.dataset.id, () => uyeDetay(t.dataset.id)); break;
      case 'usekme': bak.sekme = t.dataset.v; detayCiz(); $('#sheet').scrollTop = 0; break;
      case 'uhafta': bak.hafta = +t.dataset.w; detayCiz(); break;
      case 'udonem': bak.geri = Math.max(0, bak.geri + +t.dataset.n); detayCiz(); break;
      case 'uhazir': hazirSec(); break;
      case 'ugunduz': gunDuzenle(+t.dataset.i); break;
      case 'uhaftaek': case 'uhaftasil': case 'uhaftasimdi': haftaIslemi(a, t); break;
      case 'ugun': detayGun(t.dataset.k); break;
      case 'ugeri': detayCiz(); break;
      case 'usuz': suzgec = t.dataset.v; listeCiz(); break;
      case 'uuret': $('#uSifre').value = sifreUret(); break;
      case 'usure': {
        if (!t.dataset.v) { $('#uBitis').value = ''; break; }
        const b = $('#uBitis').value, d = fromKey(b && b > todayKey() ? b : todayKey()), gun = d.getDate();
        d.setMonth(d.getMonth() + +t.dataset.v); if (d.getDate() !== gun) d.setDate(0); // 31 Ocak + 1 ay = 28 Şubat
        $('#uBitis').value = keyOf(d); break;
      }
      case 'usil': {
        const u = liste.find(x => x.id === t.dataset.id);
        if (!confirm(`${u.ad} ${u.soyad} silinsin mi? Programı ve bütün kayıtları da silinir, geri alınamaz.`)) break;
        t.disabled = true; const r = await cagir('fp_uye_sil', { p_oturum: oturum.anahtar, p_id: u.id });
        if (r.hata) { if (!yoneticiHatasi(r.hata)) { t.disabled = false; $('#uhata').textContent = mesaj(r.hata); } break; }
        closeSheet(); toast('Üye silindi'); listeGetir(); break;
      }
      case 'ubaglanti': { t.disabled = true; await davetGonder(liste.find(x => x.id === t.dataset.id)); break; }
      case 'ukopya': try { await navigator.clipboard.writeText(bilgi); toast('Mesaj kopyalandı'); } catch (e) { toast('Kopyalanamadı'); } break;
      case 'udavet': acilis(); break;
      case 'udavetsiz': adresiTemizle(); acilis(); break;
    }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) yenile(); else if (acik && esit.kirli) { clearTimeout(bekle); gonder(); } });
  window.addEventListener('online', () => yenile(true));
  window.addEventListener('hashchange', () => { if (!acik || location.hash.startsWith('#davet=')) acilis(); });
  return { acilis, degisti, tikla, panel, hesapKarti, bildirimDurumu, bildirimAc, bildirimDaveti, acikMi: () => acik };
})();
UYE.acilis();
