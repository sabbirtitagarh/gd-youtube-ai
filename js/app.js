/* ==========================================================
   GD YouTube AI - main app (UI, routing, state)  v1.2
   Naya: professional UI (SVG icons), thumbnail ke liye apni image
   (frame / background), image history ke saath save (IndexedDB).
   ========================================================== */
(function () {
  'use strict';
  var GD = window.GD;
  var AI = window.GDAI;
  var TH = window.GDThumb;
  var DR = window.GDDrive;
  var O = GD.OWNER;

  var LS_SET = 'gdyt.settings';
  var LS_HIST = 'gdyt.history';
  var MAX_HISTORY = 60;
  var LS_ADMIN = 'gdyt.admin';
  var APP_BUILD = '1.2.0';
  var MAX_IMG_MB = 15;
  var MAX_IMG_SIDE = 1600;

  var state = {
    page: 'home',
    settings: loadSettings(),
    history: loadLocalHistory(),
    current: null, // entry
    thumbCanvas: null,
    busy: false,
    deferredInstall: null,
    credits: null,
    pending: null, // form me chuni hui image (abhi generate nahi hua)
    curImg: null // current result ki thumbnail image
  };

  var copyStore = {};
  var copySeq = 0;

  /* ---------------- icons (inline SVG) ---------------- */
  var ICONS = {
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    spark: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15v4M17 17h4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    sliders: '<path d="M4 6h8M16 6h4M4 12h2M10 12h10M4 18h10M18 18h2"/><circle cx="14" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="18" r="2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    download: '<path d="M12 4v11"/><path d="M7 11l5 5 5-5"/><path d="M5 20h14"/>',
    upload: '<path d="M12 16V5"/><path d="M7 9l5-5 5 5"/><path d="M5 20h14"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.7"/><path d="M21 16l-5-5-8 8"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14-4L4 9"/><path d="M4 4v5h5"/><path d="M4 13a8 8 0 0 0 14 4l2-2"/><path d="M20 20v-5h-5"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    text: '<path d="M4 6h16M4 10h16M4 14h10M4 18h7"/>',
    hash: '<path d="M5 9h15M4 15h15M10 4L8 20M16 4l-2 16"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 5 .3c0 1.7-2.5 2-2.5 3.7"/><path d="M12 17h.01"/>',
    cloud: '<path d="M7 18a4 4 0 0 1-.6-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1 0 9z"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    pulse: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    call: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    pin: '<path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    play: '<rect x="3" y="5" width="18" height="14" rx="4"/><path d="M10 9.5v5l4.5-2.5z"/>',
    camera: '<rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/>',
    thumbs: '<path d="M7 11v9H4v-9zM7 11l4-7c1.5 0 2.5 1 2 3l-.5 3H19a2 2 0 0 1 2 2l-1.5 6a2 2 0 0 1-2 1.5H7"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    frame: '<rect x="5" y="4" width="14" height="16" rx="3"/><circle cx="12" cy="10" r="2"/><path d="M7 18c1-3 3-4 5-4s4 1 5 4"/>',
    wallpaper: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 15l5-4 4 3 3-2 6 4"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    gift: '<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M12 9v11M3 13h18M12 9c-3 0-5-1-5-3s3-2 5 3c2-5 5-5 5-3s-2 3-5 3z"/>'
  };
  function ic(name) {
    return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }
  var NAV = [
    { go: 'home', label: 'Home', icon: 'home' },
    { go: 'generate', label: 'Create', icon: 'spark' },
    { go: 'history', label: 'History', icon: 'clock' },
    { go: 'settings', label: 'Settings', icon: 'sliders' },
    { go: 'about', label: 'About', icon: 'user' }
  ];
  var SOCIAL_IC = { YouTube: 'play', Instagram: 'camera', Facebook: 'thumbs', WhatsApp: 'chat' };

  /* ---------------- utils ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function slug(s) { return AI.clean(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'video'; }
  function fmtDate(ts) {
    try { return new Date(ts).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return ''; }
  }
  function fmtSize(n) {
    if (!n) return '';
    return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  }

  var toastTimer;
  function toast(msg, isErr) {
    var t = $('#toast');
    t.textContent = msg;
    t.className = 'toast show' + (isErr ? ' err' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = 'toast'; }, isErr ? 4500 : 2200);
  }

  function copyText(text, btn) {
    function done() {
      toast('Copy ho gaya ✅');
      if (btn) {
        var old = btn.innerHTML;
        btn.classList.add('done');
        btn.innerHTML = ic('check') + ' Copied';
        setTimeout(function () { btn.classList.remove('done'); btn.innerHTML = old; }, 1500);
      }
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('Copy nahi ho paya', true); }
      document.body.removeChild(ta);
    }
  }
  function reg(text) { var id = 'c' + (++copySeq); copyStore[id] = text; return id; }

  /* ---------------- image store (IndexedDB) ----------------
     Thumbnail ki apni image history ke saath is device par save hoti hai.
     (localStorage me bade images nahi rakhte.) Fail ho to app phir bhi chalta hai. */
  var IMGDB = (function () {
    var db = null;
    function open() {
      return new Promise(function (res, rej) {
        if (!window.indexedDB) return rej(new Error('no idb'));
        var r = indexedDB.open('gdyt-img', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('imgs'); };
        r.onsuccess = function () { res(r.result); };
        r.onerror = function () { rej(r.error); };
      });
    }
    function run(mode, fn) {
      return (db ? Promise.resolve(db) : open().then(function (d) { db = d; return d; })).then(function (d) {
        return new Promise(function (res, rej) {
          var t = d.transaction('imgs', mode);
          var rq = fn(t.objectStore('imgs'));
          t.oncomplete = function () { res(rq ? rq.result : null); };
          t.onerror = function () { rej(t.error); };
          t.onabort = function () { rej(t.error); };
        });
      });
    }
    return {
      put: function (k, blob) { return run('readwrite', function (s) { return s.put(blob, k); }).catch(function () {}); },
      get: function (k) { return run('readonly', function (s) { return s.get(k); }).catch(function () { return null; }); },
      del: function (k) { return run('readwrite', function (s) { return s['delete'](k); }).catch(function () {}); },
      wipe: function () { try { if (db) db.close(); db = null; indexedDB.deleteDatabase('gdyt-img'); } catch (e) {} }
    };
  })();

  function makeImgObj(blob, name) {
    return { blob: blob, url: URL.createObjectURL(blob), name: name || 'image', size: blob.size };
  }
  function freeImg(o) { if (o && o.url) { try { URL.revokeObjectURL(o.url); } catch (e) {} } }

  // File -> chhota (max 1600px) blob. PNG/WebP/GIF ka transparency bacha rahta hai.
  function processImageFile(file) {
    return new Promise(function (resolve, reject) {
      if (!file) return reject(new Error('Image nahi mili.'));
      if (!/^image\//i.test(file.type) && !/\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(file.name || '')) {
        return reject(new Error('Sirf image file chunein (JPG, PNG ya WebP).'));
      }
      if (file.size > MAX_IMG_MB * 1048576) return reject(new Error('Image ' + MAX_IMG_MB + ' MB se chhoti rakhein.'));
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var sc = Math.min(1, MAX_IMG_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
          var w = Math.max(1, Math.round(img.naturalWidth * sc));
          var h = Math.max(1, Math.round(img.naturalHeight * sc));
          var c = document.createElement('canvas');
          c.width = w; c.height = h;
          c.getContext('2d').drawImage(img, 0, 0, w, h);
          var keepAlpha = /png|webp|gif|avif/i.test(file.type);
          c.toBlob(function (b) {
            URL.revokeObjectURL(url);
            if (!b) return reject(new Error('Image process nahi ho payi.'));
            resolve(makeImgObj(b, file.name));
          }, keepAlpha ? 'image/png' : 'image/jpeg', 0.92);
        } catch (e) { URL.revokeObjectURL(url); reject(new Error('Image process nahi ho payi.')); }
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('Ye image khul nahi payi. JPG ya PNG try karein (iPhone HEIC support nahi).'));
      };
      img.src = url;
    });
  }

  /* ---------------- settings & history storage ---------------- */
  function defaultSettings() {
    var sharedReady = GD.APPS_SCRIPT_URL && !/PASTE_/.test(GD.APPS_SCRIPT_URL);
    return {
      mode: sharedReady ? 'shared' : 'own',
      apiKey: '',
      model: 'gemini-3.5-flash-lite',
      theme: (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light',
      palette: 'ai',
      layout: 'ai',
      mascot: true,
      imgMode: 'frame'
    };
  }
  function loadSettings() {
    var d = defaultSettings();
    try {
      var s = JSON.parse(localStorage.getItem(LS_SET));
      if (s && typeof s === 'object') return Object.assign(d, s);
    } catch (e) {}
    return d;
  }
  function saveSettings() { try { localStorage.setItem(LS_SET, JSON.stringify(state.settings)); } catch (e) {} }
  function loadLocalHistory() {
    try { var h = JSON.parse(localStorage.getItem(LS_HIST)); return Array.isArray(h) ? h : []; } catch (e) { return []; }
  }
  function saveLocalHistory() {
    try { localStorage.setItem(LS_HIST, JSON.stringify(state.history.slice(0, MAX_HISTORY))); } catch (e) {}
  }
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.settings.theme);
    $('#themeBtn').innerHTML = ic(state.settings.theme === 'dark' ? 'sun' : 'moon');
    $('#themeBtn').setAttribute('aria-label', state.settings.theme === 'dark' ? 'Light theme' : 'Dark theme');
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', state.settings.theme === 'dark' ? '#08122B' : '#0B1F4A');
  }

  /* ---------------- routing ---------------- */
  var PAGES = ['home', 'generate', 'history', 'settings', 'about', 'admin'];
  function go(page, opts) {
    if (PAGES.indexOf(page) < 0) page = 'home';
    state.page = page;
    $all('.page').forEach(function (p) { p.classList.toggle('active', p.id === 'page-' + page); });
    $all('.nav button').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-go') === page); });
    if (location.hash !== '#/' + page) { try { history.replaceState(null, '', '#/' + page); } catch (e) {} }
    var renderers = { home: renderHome, generate: renderGenerate, history: renderHistory, settings: renderSettings, about: renderAbout, admin: renderAdmin };
    renderers[page](opts || {});
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  function pageTitle(icon, title, sub) {
    return '<div class="page-title"><span class="pt-ic">' + ic(icon) + '</span><div><h1>' + title + '</h1>' +
      (sub ? '<p class="muted">' + sub + '</p>' : '') + '</div></div>';
  }

  /* ---------------- image picker (home + generate + result) ---------------- */
  function getImg(kind) { return kind === 'current' ? state.curImg : state.pending; }

  function pickerHtml(kind) {
    var o = getImg(kind);
    if (o) {
      return '<div class="picked"><img src="' + esc(o.url) + '" alt="Chuni hui image" />' +
        '<div class="pi"><b>' + esc(o.name) + '</b><small>' + esc(fmtSize(o.size)) + ' • thumbnail me lagegi</small></div>' +
        '<div class="acts"><button type="button" class="mini" data-act="replace" aria-label="Image badlein" title="Image badlein">' + ic('refresh') + '</button>' +
        '<button type="button" class="mini del" data-act="remove" aria-label="Image hatayein" title="Image hatayein">' + ic('trash') + '</button></div></div>';
    }
    return '<button type="button" class="drop" data-act="pick"><span class="ic-box">' + ic('image') + '</span><span>' +
      '<b>Thumbnail ke liye apni image lagayein</b>' +
      '<small>Optional • JPG, PNG, WebP • tap karein ya drag &amp; drop karein</small></span></button>';
  }

  function mountPicker(host) {
    var kind = host.getAttribute('data-kind');
    host.innerHTML = pickerHtml(kind) + '<input type="file" accept="image/*" hidden />';
    var fin = $('input[type=file]', host);
    fin.onchange = function () {
      var f = fin.files && fin.files[0];
      fin.value = '';
      if (f) acceptFile(kind, f);
    };
    $all('[data-act]', host).forEach(function (b) {
      b.onclick = function () {
        var a = b.getAttribute('data-act');
        if (a === 'pick' || a === 'replace') fin.click();
        else if (a === 'remove') applyImg(kind, null);
      };
    });
    var drop = $('.drop', host);
    if (drop) {
      ['dragenter', 'dragover'].forEach(function (ev) {
        drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); });
      });
      ['dragleave', 'drop'].forEach(function (ev) {
        drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); });
      });
      drop.addEventListener('drop', function (e) {
        var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (f) acceptFile(kind, f);
      });
    }
  }
  function mountPickers(kind) {
    $all('.imgpick' + (kind ? '[data-kind="' + kind + '"]' : '')).forEach(mountPicker);
  }

  async function acceptFile(kind, file) {
    try {
      var o = await processImageFile(file);
      applyImg(kind, o);
    } catch (e) { toast(e.message, true); }
  }

  function applyImg(kind, o) {
    if (kind === 'current') return setCurrentImage(o);
    freeImg(state.pending);
    state.pending = o;
    mountPickers('pending');
    if (o) toast('Image chun li gayi ✅ Ab package banayein');
  }

  async function setCurrentImage(o) {
    var e = state.current;
    if (!e) return;
    freeImg(state.curImg);
    state.curImg = o;
    e.hasImg = !!o;
    e.imgName = o ? o.name : '';
    if (o) await IMGDB.put(e.id, o.blob); else await IMGDB.del(e.id);
    saveLocalHistory();
    mountPickers('current');
    syncImgControls();
    await drawThumb();
    toast(o ? 'Thumbnail me image lag gayi ✅' : 'Image hata di gayi');
  }

  /* ---------------- HOME ---------------- */
  var FEATURES = [
    { ic: 'target', t: 'SEO Titles', d: '3+ natural, clickable titles + best pick' },
    { ic: 'text', t: 'Description', d: 'Short SEO description with CTA' },
    { ic: 'hash', t: 'Hashtags', d: '8-15 topic-specific tags' },
    { ic: 'key', t: 'SEO Keywords', d: '15-25 keywords, comma separated' },
    { ic: 'image', t: 'Thumbnail', d: '1280 × 720 px PNG + apni image lagayein' },
    { ic: 'help', t: 'Quiz (3 Q)', d: 'Easy, Medium, Tricky + explanations' },
    { ic: 'cloud', t: 'Your Drive', d: 'Data sirf aapke Google Drive me', go: 'settings' },
    { ic: 'phone', t: 'Install App', d: 'Mobile par app ki tarah install karein', install: true, accent: true }
  ];

  function renderHome() {
    var el = $('#page-home');
    var feats = FEATURES.map(function (f, i) {
      return '<button type="button" class="fcard' + (f.accent ? ' accent' : '') + '" data-feat="' + i + '">' +
        '<span class="ic-box">' + ic(f.ic) + '</span><b>' + esc(f.t) + '</b><span class="d">' + esc(f.d) + '</span></button>';
    }).join('');
    var keep = $('#homeTitle') ? $('#homeTitle').value : '';
    el.innerHTML =
      '<div class="card hero"><div class="hero-row"><div style="flex:1">' +
      '<span class="badge">' + ic('spark') + ' FREE AI • PWA</span>' +
      '<h1>' + esc(GD.APP.tagline) + '</h1>' +
      '<p>' + esc(GD.APP.description) + '</p></div>' +
      '<img src="icons/mascot.png" alt="GD TECH ACADEMY mascot" /></div></div>' +
      '<div class="card"><label class="lbl" for="homeTitle">Video Title</label>' +
      '<input type="text" id="homeTitle" maxlength="160" placeholder="e.g. Excel me VLOOKUP kaise use kare" autocomplete="off" />' +
      '<div class="imgpick" data-kind="pending"></div>' +
      '<div class="gap12"></div><button type="button" class="btn amber" id="homeGo">' + ic('spark') + ' Content Package Banao</button></div>' +
      '<div class="section-label">Features</div><div class="grid">' + feats + '</div>' +
      '<div class="card how"><h2>Kaise kaam karta hai?</h2>' +
      '<div class="kv"><span class="n">1</span><span>Video title likhein (chahein to apni thumbnail image bhi lagayein)</span></div>' +
      '<div class="kv"><span class="n">2</span><span>AI poora package banata hai</span></div>' +
      '<div class="kv"><span class="n">3</span><span>Copy karein, thumbnail download karein</span></div>' +
      '<div class="kv"><span class="n">4</span><span>History aapke Google Drive me save</span></div></div>' +
      '<div class="card"><div class="owner"><img src="icons/logo.png" alt="" /><div>' +
      '<h3>' + esc(O.name) + '</h3><p class="muted" style="margin:0">' + esc(O.role) + '<br>' + esc(O.brand) + '</p></div></div>' +
      '<div class="gap12"></div><button type="button" class="btn ghost" data-go="about">' + ic('user') + ' Owner ki jaankari dekhein</button></div>';
    $('#homeTitle').value = keep;
    mountPickers('pending');
    $('#homeGo').onclick = function () {
      var v = $('#homeTitle').value;
      go('generate', { title: v, auto: !!AI.clean(v), focus: !AI.clean(v) });
    };
    $('#homeTitle').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('#homeGo').click(); });
    $all('.fcard', el).forEach(function (b) {
      b.onclick = function () {
        var f = FEATURES[+b.getAttribute('data-feat')];
        if (f.install) return doInstall();
        go(f.go || 'generate', { focus: true });
      };
    });
  }

  /* ---------------- GENERATE ---------------- */
  function renderGenerate(opts) {
    var el = $('#page-generate');
    if (!el.getAttribute('data-ready')) {
      el.setAttribute('data-ready', '1');
      el.innerHTML =
        pageTitle('spark', 'Create Content Package', 'Sirf video title likhein, baaki AI karega') +
        '<div class="card">' +
        '<label class="lbl" for="vTitle">Video Title</label>' +
        '<input type="text" id="vTitle" maxlength="160" placeholder="e.g. Excel me VLOOKUP kaise use kare" autocomplete="off" />' +
        '<div class="imgpick" data-kind="pending"></div>' +
        '<div class="gap12"></div><button type="button" class="btn" id="genBtn">' + ic('spark') + ' Generate Package</button>' +
        '<p class="muted" id="modeInfo" style="margin:12px 0 0"></p></div>' +
        '<div id="resultArea"></div>';
      $('#genBtn').onclick = onGenerate;
      $('#vTitle').addEventListener('keydown', function (e) { if (e.key === 'Enter') onGenerate(); });
    }
    mountPickers('pending');
    updateModeInfo();
    if (opts.title != null) $('#vTitle').value = opts.title;
    if (opts.entry) openEntry(opts.entry);
    else if (!state.current) $('#resultArea').innerHTML = '';
    if (opts.focus) setTimeout(function () { $('#vTitle').focus(); }, 50);
    if (opts.auto) onGenerate();
  }

  async function openEntry(entry) {
    freeImg(state.curImg);
    state.curImg = null;
    state.current = entry;
    $('#vTitle').value = entry.topic;
    if (entry.hasImg) {
      var blob = await IMGDB.get(entry.id);
      if (blob) state.curImg = makeImgObj(blob, entry.imgName);
    }
    if (state.current !== entry) return; // beech me kuch aur khul gaya
    await renderResult();
  }

  function updateModeInfo() {
    var s = state.settings;
    var info = $('#modeInfo');
    if (!info) return;
    if (s.mode === 'shared') {
      info.innerHTML = ic('lock') + ' Mode: <b>GD Free Credits</b> (Google sign-in zaruri)' +
        (state.credits != null ? ' • Aaj bache: <b>' + state.credits + '</b>' : '') +
        (DR.isSignedIn() ? '' : ' • <a href="#/settings" data-go="settings">Sign in karein</a>');
    } else {
      info.innerHTML = ic('key') + ' Mode: <b>Meri apni Gemini key</b>' +
        (s.apiKey ? '' : ' • <a href="#/settings" data-go="settings">Key add karein</a>');
    }
  }

  async function onGenerate() {
    if (state.busy) return;
    var title = AI.clean($('#vTitle').value);
    if (!title) { toast('Pehle video title likhein', true); $('#vTitle').focus(); return; }
    var s = state.settings;
    var opts = { mode: s.mode, model: s.model };

    if (s.mode === 'shared') {
      if (!DR.isSignedIn()) { toast('Pehle Google se sign in karein (Settings)', true); go('settings'); return; }
      try { opts.token = await DR.getAccessToken(); } catch (e) { toast(e.message, true); return; }
    } else {
      if (!s.apiKey) { toast('Settings me apni free Gemini API key add karein', true); go('settings'); return; }
      opts.apiKey = s.apiKey;
    }

    state.busy = true;
    $('#genBtn').disabled = true;
    $('#resultArea').innerHTML =
      '<div class="card loader"><div class="spin"></div><b>AI kaam kar raha hai…</b>' +
      '<p class="muted" style="margin:4px 0 0">Poora package ban raha hai (10-30 sec)</p>' +
      '<ul class="steps"><li>SEO titles</li><li>Description</li><li>Hashtags &amp; keywords</li><li>Thumbnail design</li><li>Quiz questions</li><li>Final check</li></ul></div>';
    try {
      var out = await AI.generatePackage(title, opts);
      if (out.meta && out.meta.remaining != null) state.credits = out.meta.remaining;
      var entry = { id: uid(), ts: Date.now(), topic: title, data: out.data, thumbFileId: '' };

      // form me chuni image is entry ki ho jati hai
      freeImg(state.curImg);
      state.curImg = null;
      if (state.pending) {
        state.curImg = state.pending;
        state.pending = null;
        entry.hasImg = true;
        entry.imgName = state.curImg.name;
        await IMGDB.put(entry.id, state.curImg.blob);
        mountPickers('pending');
      }

      state.current = entry;
      state.history.unshift(entry);
      state.history = state.history.slice(0, MAX_HISTORY);
      saveLocalHistory();
      updateModeInfo();
      await renderResult();
      persistToDrive(entry);
    } catch (e) {
      $('#resultArea').innerHTML = '<div class="card"><h3>⚠️ Problem aaya</h3><p>' + esc(e.message) + '</p></div>';
      toast(e.message, true);
    } finally {
      state.busy = false;
      var b = $('#genBtn'); if (b) b.disabled = false;
    }
  }

  function sectionHead(no, icon, title, text) {
    return '<div class="sec-head"><div class="sec-t"><span class="sec-ic">' + ic(icon) + '</span><div><span class="sec-no">' + no + '</span><h3>' + title + '</h3></div></div>' +
      '<button type="button" class="copy" data-copy="' + reg(text) + '">' + ic('copy') + ' Copy</button></div>';
  }

  async function renderResult() {
    var e = state.current;
    if (!e) return;
    var d = e.data;
    var s = state.settings;
    copyStore = {}; copySeq = 0;

    var titlesHtml = d.titles.slice(0, 3).map(function (t, i) {
      return '<div class="title-item' + (i === d.bestTitleIndex ? ' best' : '') + '" role="button" tabindex="0" data-copy="' + reg(t.text) + '">' +
        (i + 1) + '. ' + esc(t.text) + (t.style ? '<small>' + esc(t.style) + (i === d.bestTitleIndex ? ' • ⭐ Best' : '') + ' • tap to copy</small>' : '') + '</div>';
    }).join('');
    var best = d.titles[d.bestTitleIndex] || d.titles[0];
    var titlesCopy = d.titles.slice(0, 3).map(function (t, i) { return (i + 1) + '. ' + t.text; }).join('\n') + '\n\nBest Recommended Title:\n' + best.text;

    var quizHtml = d.quiz.map(function (q, qi) {
      var opts = q.options.map(function (o, k) {
        return '<button type="button" class="opt" data-q="' + qi + '" data-k="' + k + '"><b>' + 'ABCD'[k] + '</b><span>' + esc(o) + '</span></button>';
      }).join('');
      return '<div class="quiz-q" id="quiz' + qi + '"><div class="sec-head"><span class="lvl">Question ' + (qi + 1) + ' – ' + esc(q.difficulty) +
        '</span><button type="button" class="copy" data-copy="' + reg(AI.quizToText(q, qi)) + '">' + ic('copy') + ' Copy</button></div><div><b>' + esc(q.question) + '</b></div>' +
        opts + '<div class="expl" id="expl' + qi + '"><b>Correct: ' + 'ABCD'[q.correctIndex] + '.</b> ' + esc(q.explanation) + '</div></div>';
    }).join('');
    var quizAll = d.quiz.map(AI.quizToText).join('\n\n');

    var palOpts = '<option value="ai">AI pick</option>' + Object.keys(TH.PRESETS).map(function (k) {
      return '<option value="' + k + '"' + (s.palette === k ? ' selected' : '') + '>' + TH.PRESETS[k].name + '</option>';
    }).join('');
    var layOpts = [['ai', 'AI pick'], ['left', 'Left'], ['center', 'Center'], ['split', 'Split']].map(function (a) {
      return '<option value="' + a[0] + '"' + (s.layout === a[0] ? ' selected' : '') + '>' + a[1] + '</option>';
    }).join('');

    $('#resultArea').innerHTML =
      '<div class="card"><div class="sec-head"><h2>' + ic('layers') + ' Content Package</h2>' +
      '<button type="button" class="copy" data-copy="' + reg(AI.toMarkdown(d)) + '">' + ic('copy') + ' Copy All</button></div>' +
      '<p class="muted"><b>Topic:</b> ' + esc(d.topic) + '</p>' +
      '<div class="row"><button type="button" class="btn ghost sm" id="dlMd">' + ic('download') + ' Download .md</button>' +
      '<button type="button" class="btn ghost sm" id="newBtn">' + ic('plus') + ' Naya title</button></div></div>' +

      '<div class="card">' + sectionHead('01', 'target', 'SEO-Friendly Titles', titlesCopy) + titlesHtml +
      '<p class="muted" style="margin:0">⭐ Best Recommended: <b>' + esc(best.text) + '</b></p></div>' +

      '<div class="card">' + sectionHead('02', 'text', 'Short YouTube Description', d.description) +
      '<div class="desc">' + esc(d.description) + '</div></div>' +

      '<div class="card">' + sectionHead('03', 'hash', 'Tags / Hashtags', d.hashtags.join(' ')) +
      '<div class="chips">' + d.hashtags.map(function (h) { return '<span class="chip">' + esc(h) + '</span>'; }).join('') + '</div></div>' +

      '<div class="card">' + sectionHead('04', 'key', 'SEO Keywords', d.keywords.join(', ')) +
      '<div class="chips">' + d.keywords.map(function (k) { return '<span class="chip kw">' + esc(k) + '</span>'; }).join('') + '</div>' +
      '<p class="muted" style="margin:8px 0 0">' + d.keywords.length + ' keywords • comma separated copy</p></div>' +

      '<div class="card"><div class="sec-head"><div class="sec-t"><span class="sec-ic">' + ic('image') + '</span><div><span class="sec-no">05</span><h3>Thumbnail</h3></div></div></div>' +
      '<div class="thumb-wrap" id="thumbWrap"></div>' +
      '<div class="thumb-meta">Size: 1280 × 720 px • Text: <b>' + esc(d.thumbnail.text) + '</b></div>' +
      '<p class="muted"><b>Visual Concept:</b> ' + esc(d.thumbnail.visualConcept) + '</p>' +

      '<div class="ctrl-block"><div class="lbl2">' + ic('upload') + ' Apni image</div>' +
      '<div class="imgpick" data-kind="current" style="margin-top:0"></div>' +
      '<div id="imgModeBox" style="margin-top:10px">' +
      '<label class="lbl">Image kaise lagayein</label><div class="segbtn" id="imgMode">' +
      '<button type="button" data-m="frame">' + ic('frame') + ' Frame (side)</button>' +
      '<button type="button" data-m="background">' + ic('wallpaper') + ' Background</button></div></div></div>' +

      '<div class="ctrl-block"><div class="lbl2">' + ic('sliders') + ' Style</div>' +
      '<div class="row"><div><label class="lbl" for="tPal">Colours</label><select id="tPal">' + palOpts + '</select></div>' +
      '<div><label class="lbl" for="tLay">Layout</label><select id="tLay">' + layOpts + '</select></div></div>' +
      '<div class="gap12"></div><label class="switch" id="mascotSw"><input type="checkbox" id="tMascot"' + (s.mascot ? ' checked' : '') + '><span class="sl"></span><span>Mascot dikhayein</span></label>' +
      '<p class="muted" id="mascotNote" style="margin:6px 0 0" hidden>Frame mode me aapki image right side me aati hai, isliye mascot nahi dikhta. Background mode me mascot chalega.</p></div>' +

      '<div class="gap12"></div><div class="btn-stack"><button type="button" class="btn amber" id="dlThumb">' + ic('download') + ' Download Thumbnail (1280×720 PNG)</button>' +
      (DR.isSignedIn() ? '<button type="button" class="btn ghost" id="saveDrive">' + ic('cloud') + ' Is thumbnail ko Google Drive me save karein</button>' : '') + '</div></div>' +

      '<div class="card">' + sectionHead('06', 'help', 'Quiz Questions', quizAll) +
      '<p class="muted">Option par tap karke check karein.</p>' + quizHtml +
      '<button type="button" class="btn ghost" id="showAns">' + ic('check') + ' Sab answers dikhayein</button></div>';

    mountPickers('current');
    wireResult();
    syncImgControls();
    await drawThumb();
  }

  // image ke hisaab se mode buttons / mascot note update
  function syncImgControls() {
    var has = !!state.curImg;
    var box = $('#imgModeBox');
    if (box) box.hidden = !has;
    $all('#imgMode button').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-m') === state.settings.imgMode);
    });
    var frame = has && state.settings.imgMode === 'frame';
    var cb = $('#tMascot');
    if (cb) cb.disabled = frame;
    var sw = $('#mascotSw');
    if (sw) sw.classList.toggle('dis', frame);
    var note = $('#mascotNote');
    if (note) note.hidden = !frame;
  }

  function wireResult() {
    var area = $('#resultArea');
    $all('[data-copy]', area).forEach(function (b) {
      b.onclick = function () { copyText(copyStore[b.getAttribute('data-copy')], b.classList.contains('copy') ? b : null); };
      if (b.classList.contains('title-item')) {
        b.onkeydown = function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); b.click(); } };
      }
    });
    $all('.opt', area).forEach(function (b) {
      b.onclick = function () {
        var q = +b.getAttribute('data-q'), k = +b.getAttribute('data-k');
        var correct = state.current.data.quiz[q].correctIndex;
        $all('.opt[data-q="' + q + '"]', area).forEach(function (o) { o.classList.remove('ok', 'bad'); });
        b.classList.add(k === correct ? 'ok' : 'bad');
        if (k !== correct) $('.opt[data-q="' + q + '"][data-k="' + correct + '"]', area).classList.add('ok');
        $('#expl' + q).classList.add('show');
      };
    });
    $('#showAns').onclick = function () {
      state.current.data.quiz.forEach(function (q, i) {
        $all('.opt[data-q="' + i + '"]', area).forEach(function (o, k) { o.classList.toggle('ok', k === q.correctIndex); });
        $('#expl' + i).classList.add('show');
      });
    };
    $('#dlMd').onclick = function () {
      var blob = new Blob([AI.toMarkdown(state.current.data)], { type: 'text/markdown' });
      downloadBlob(blob, 'youtube-content-package-' + slug(state.current.topic) + '.md');
    };
    $('#newBtn').onclick = function () {
      state.current = null;
      freeImg(state.curImg); state.curImg = null;
      $('#resultArea').innerHTML = ''; $('#vTitle').value = ''; $('#vTitle').focus();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    ['tPal', 'tLay'].forEach(function (id) {
      $('#' + id).onchange = function () {
        state.settings.palette = $('#tPal').value; state.settings.layout = $('#tLay').value; saveSettings(); drawThumb();
      };
    });
    $('#tMascot').onchange = function () { state.settings.mascot = $('#tMascot').checked; saveSettings(); drawThumb(); };
    $all('#imgMode button').forEach(function (b) {
      b.onclick = function () {
        state.settings.imgMode = b.getAttribute('data-m');
        saveSettings(); syncImgControls(); drawThumb();
      };
    });
    $('#dlThumb').onclick = async function () {
      if (!state.thumbCanvas) await drawThumb();
      var blob = state.thumbCanvas ? await TH.toBlob(state.thumbCanvas) : null;
      if (!blob) return toast('Thumbnail export nahi hua', true);
      downloadBlob(blob, 'thumbnail-' + slug(state.current.topic) + '-1280x720.png');
    };
    var sd = $('#saveDrive');
    if (sd) sd.onclick = async function () {
      sd.disabled = true;
      try { await saveThumbToDrive(state.current); }
      catch (e) { toast('Drive save nahi hua: ' + e.message, true); }
      sd.disabled = false;
    };
  }

  async function drawThumb() {
    var e = state.current;
    if (!e) return null;
    var s = state.settings;
    try {
      var c = await TH.render(e.data.thumbnail, {
        palette: s.palette, layout: s.layout, mascot: s.mascot,
        imageSrc: state.curImg ? state.curImg.url : null, imageMode: s.imgMode
      });
      if (c.imageFailed) toast('Aapki image thumbnail me nahi lag payi. Dusri image try karein.', true);
      state.thumbCanvas = c;
      var wrap = $('#thumbWrap');
      if (wrap) { wrap.innerHTML = ''; wrap.appendChild(c); }
      return c;
    } catch (err) {
      toast('Thumbnail banane me problem: ' + err.message, true);
      return null;
    }
  }

  function downloadBlob(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
  }

  /* ---------------- Drive persistence ---------------- */
  async function persistToDrive(entry) {
    if (!DR.isSignedIn()) return;
    try {
      var canvas = state.thumbCanvas || (await drawThumb());
      if (canvas) {
        var blob = await TH.toBlob(canvas);
        if (blob) entry.thumbFileId = await DR.saveThumbnail(entry.id, blob);
      }
      saveLocalHistory();
      await DR.saveHistory(state.history.slice(0, MAX_HISTORY));
      toast('☁️ Aapke Google Drive me save ho gaya');
    } catch (e) {
      toast('Drive save nahi hua: ' + e.message, true);
    }
  }

  // thumbnail badalne (image/style) ke baad Drive ki file update karein
  async function saveThumbToDrive(entry) {
    if (!entry) return;
    if (!DR.isSignedIn()) { toast('Pehle Settings me Google sign in karein', true); return; }
    var canvas = state.thumbCanvas || (await drawThumb());
    var blob = canvas ? await TH.toBlob(canvas) : null;
    if (!blob) throw new Error('Thumbnail export nahi hua');
    var old = entry.thumbFileId;
    entry.thumbFileId = await DR.saveThumbnail(entry.id, blob);
    if (old) await DR.trashFile(old);
    saveLocalHistory();
    await DR.saveHistory(state.history.slice(0, MAX_HISTORY));
    toast('☁️ Thumbnail Google Drive me save ho gaya');
  }

  async function syncFromDrive(silent) {
    if (!DR.isSignedIn()) return;
    try {
      var remote = await DR.loadHistory();
      var map = {};
      state.history.concat(remote).forEach(function (h) { if (h && h.id && !map[h.id]) map[h.id] = h; });
      state.history = Object.keys(map).map(function (k) { return map[k]; })
        .sort(function (a, b) { return b.ts - a.ts; }).slice(0, MAX_HISTORY);
      saveLocalHistory();
      await DR.saveHistory(state.history);
      if (!silent) toast('Drive se sync ho gaya ✅');
    } catch (e) {
      if (!silent) toast('Sync fail: ' + e.message, true);
    }
  }

  /* ---------------- HISTORY ---------------- */
  function renderHistory() {
    var el = $('#page-history');
    var items = state.history.map(function (h) {
      return '<div class="hitem"><span class="av">' + ic('layers') + '</span><div class="meta"><b>' + esc(h.topic) + '</b><small>' + esc(fmtDate(h.ts)) +
        (h.hasImg ? '<span class="tag">' + ic('image') + ' Image</span>' : '') +
        (h.thumbFileId ? '<span class="tag">' + ic('cloud') + ' Drive</span>' : '') + '</small></div>' +
        '<button type="button" class="btn sm" data-open="' + esc(h.id) + '">Open</button>' +
        '<button type="button" class="btn sm danger" data-del="' + esc(h.id) + '" aria-label="Delete">' + ic('trash') + '</button></div>';
    }).join('');
    el.innerHTML =
      pageTitle('clock', 'History', DR.isSignedIn()
        ? 'Save location: aapka Google Drive → "' + esc(GD.DRIVE_FOLDER_NAME) + '" folder.'
        : 'Abhi sirf is device me save ho raha hai. Settings me Google Drive connect karein.') +
      (DR.isSignedIn() ? '<div style="margin:0 0 12px"><button type="button" class="btn ghost sm" id="syncBtn">' + ic('refresh') + ' Sync Drive</button></div>' : '') +
      (items || '<div class="card empty"><div class="em-ic">' + ic('spark') + '</div><b>Abhi koi history nahi</b><p class="muted" style="margin:4px 0 14px">Pehla package banayein, yahan save ho jayega.</p>' +
        '<button type="button" class="btn sm" data-go="generate">' + ic('spark') + ' Package banayein</button></div>');
    $all('[data-open]', el).forEach(function (b) {
      b.onclick = function () {
        var h = state.history.find(function (x) { return x.id === b.getAttribute('data-open'); });
        if (h) go('generate', { entry: h });
      };
    });
    $all('[data-del]', el).forEach(function (b) {
      b.onclick = async function () {
        if (!confirm('Is item ko delete karein?')) return;
        var id = b.getAttribute('data-del');
        var h = state.history.find(function (x) { return x.id === id; });
        state.history = state.history.filter(function (x) { return x.id !== id; });
        if (state.current && state.current.id === id) {
          state.current = null;
          freeImg(state.curImg); state.curImg = null;
          var ra = $('#resultArea'); if (ra) ra.innerHTML = '';
        }
        IMGDB.del(id);
        saveLocalHistory();
        renderHistory();
        if (DR.isSignedIn()) {
          try {
            if (h && h.thumbFileId) await DR.trashFile(h.thumbFileId);
            await DR.saveHistory(state.history);
          } catch (e) { toast('Drive update fail: ' + e.message, true); }
        }
      };
    });
    var sb = $('#syncBtn');
    if (sb) sb.onclick = async function () { sb.disabled = true; await syncFromDrive(false); renderHistory(); };
  }

  /* ---------------- SETTINGS ---------------- */
  function renderSettings() {
    var el = $('#page-settings');
    var s = state.settings;
    var u = DR.getUser();
    var sharedReady = GD.APPS_SCRIPT_URL && !/PASTE_/.test(GD.APPS_SCRIPT_URL);
    el.innerHTML =
      pageTitle('sliders', 'Settings', 'Account, AI mode aur app options') +
      (isOwner() ? '<div class="card"><h2>' + ic('shield') + ' Admin</h2><p class="muted">Aap owner hain. Stats aur shared AI settings yahan hain.</p><button type="button" class="btn amber" data-go="admin">Admin Panel kholein</button></div>' : '') +
      '<div class="card"><h2>' + ic('cloud') + ' Google Drive (Aapka Data)</h2>' +
      (u
        ? '<div class="owner"><img src="' + esc(u.picture || 'icons/icon-192.png') + '" alt="" referrerpolicy="no-referrer" style="width:52px;height:52px;border-radius:50%" />' +
          '<div><b>' + esc(u.name) + '</b><br><span class="muted">' + esc(u.email) + '</span></div></div>' +
          '<p class="muted" style="margin-top:10px">History aur thumbnails aapke apne Drive ke "' + esc(GD.DRIVE_FOLDER_NAME) + '" folder me save hote hain. App sirf apni banayi files dekh sakta hai.</p>' +
          '<div class="row"><button type="button" class="btn ghost sm" id="openDrive">' + ic('folder') + ' Folder kholein</button><button type="button" class="btn danger sm" id="signOut">Sign out</button></div>'
        : '<p class="muted">Google se sign in karein. Aapka data sirf <b>aapke apne Google Drive</b> me store hoga - owner ke paas nahi.</p>' +
          '<button type="button" class="btn" id="signIn">' + ic('lock') + ' Sign in with Google</button><div class="notice" id="signErr" style="display:none;margin-top:10px"></div>' +
          (DR.configured() ? '' : '<p class="notice" style="margin-top:10px">Admin setup baaki hai: js/config.js me GOOGLE_CLIENT_ID daalein.</p>')) +
      '</div>' +

      '<div class="card"><h2>' + ic('spark') + ' AI Mode</h2><div class="seg">' +
      '<label class="' + (s.mode === 'shared' ? 'sel' : '') + '"><input type="radio" name="mode" value="shared"' + (s.mode === 'shared' ? ' checked' : '') + '>GD Free Credits' +
      '<br><span class="muted">Sign in + daily limit</span></label>' +
      '<label class="' + (s.mode === 'own' ? 'sel' : '') + '"><input type="radio" name="mode" value="own"' + (s.mode === 'own' ? ' checked' : '') + '>Meri apni key' +
      '<br><span class="muted">Free Gemini key</span></label></div>' +
      (sharedReady ? '' : '<p class="notice" style="margin-top:10px">Shared credits abhi setup nahi hain. Apni free Gemini key use karein.</p>') +
      '<div class="gap12"></div><label class="lbl" for="apiKey">Gemini API Key (free)</label>' +
      '<input type="password" id="apiKey" placeholder="AIza..." autocomplete="off" value="' + esc(s.apiKey) + '" />' +
      '<p class="muted" style="margin-top:6px">Key sirf is device ke browser me rehti hai. <a href="' + esc(GD.GET_KEY_URL) + '" target="_blank" rel="noopener">Free key yahan se lein ↗</a></p>' +
      '<label class="lbl" for="model" style="margin-top:8px">Model</label>' +
      '<input type="text" id="model" value="' + esc(s.model) + '" />' +
      '<button type="button" class="btn ghost sm" id="listModelsBtn" style="margin-top:8px">' + ic('refresh') + ' Available models dekhein</button><div id="modelsOut" class="chips" style="margin-top:8px"></div>' +
      '<div class="gap10"></div><button type="button" class="btn" id="saveSet">' + ic('check') + ' Save Settings</button></div>' +

      '<div class="card"><h2>' + ic('pulse') + ' Connection Check</h2><p class="muted">Login ya server me problem ho to ye chalayein. Ye bata dega ki kya galat set hai.</p>' +
      '<button type="button" class="btn" id="diagBtn">Check chalayein</button><div id="diagOut" style="margin-top:10px"></div></div>' +
      '<div class="card btn-stack"><h2>' + ic('phone') + ' App</h2><button type="button" class="btn ghost" id="themeBtn2">' + ic(s.theme === 'dark' ? 'sun' : 'moon') + ' Theme: ' + (s.theme === 'dark' ? 'Dark → Light' : 'Light → Dark') + '</button>' +
      '<button type="button" class="btn amber" id="installBtn">' + ic('download') + ' Install App</button>' +
      '<button type="button" class="btn ghost" id="forceBtn">' + ic('refresh') + ' App ko force update karein</button>' +
      '<button type="button" class="btn danger" id="clearBtn">' + ic('trash') + ' Is device ka local data clear karein</button></div>' +

      '<div class="card"><h2>' + ic('help') + ' About App</h2>' +
      '<div class="kv"><span>App</span><b>' + esc(GD.APP.name) + '</b></div>' +
      '<div class="kv"><span>Version</span><b>' + esc(GD.APP.version) + '</b></div>' +
      '<div class="kv"><span>Build (code)</span><b>' + esc(APP_BUILD) + '</b></div>' +
      '<div class="kv"><span>Brand</span><b>' + esc(O.brand) + '</b></div></div>';

    $all('input[name="mode"]', el).forEach(function (r) {
      r.onchange = function () {
        state.settings.mode = r.value; saveSettings();
        $all('.seg label', el).forEach(function (l) { l.classList.toggle('sel', l.querySelector('input').checked); });
      };
    });
    $('#listModelsBtn').onclick = async function () {
      var key = $('#apiKey').value.trim() || state.settings.apiKey;
      var out = $('#modelsOut');
      if (!key) { toast('Pehle Gemini API key daalein', true); return; }
      out.innerHTML = '<span class="muted">Load ho raha hai…</span>';
      try {
        var list = await AI.listModels(key);
        out.innerHTML = list.length
          ? list.map(function (id) { return '<button type="button" class="chip" data-m="' + esc(id) + '" style="cursor:pointer">' + esc(id) + '</button>'; }).join('')
          : '<span class="muted">Koi model nahi mila.</span>';
        $all('[data-m]', out).forEach(function (b) {
          b.onclick = function () { $('#model').value = b.getAttribute('data-m'); toast('Model chuna. "Save Settings" dabayein'); };
        });
      } catch (e) { out.innerHTML = ''; toast(e.message, true); }
    };
    $('#saveSet').onclick = function () {
      state.settings.apiKey = $('#apiKey').value.trim();
      state.settings.model = $('#model').value.trim() || 'gemini-3.5-flash-lite';
      saveSettings(); toast('Settings save ho gayi ✅');
    };
    $('#themeBtn2').onclick = toggleTheme;
    $('#installBtn').onclick = doInstall;
    $('#forceBtn').onclick = forceUpdate;
    $('#diagBtn').onclick = runDiagnostics;
    $('#clearBtn').onclick = function () {
      if (!confirm('Local history, settings, API key aur save ki hui images delete hongi. Drive ka data safe rahega. Continue?')) return;
      try { localStorage.removeItem(LS_HIST); localStorage.removeItem(LS_SET); } catch (e) {}
      IMGDB.wipe();
      freeImg(state.curImg); freeImg(state.pending);
      state.history = []; state.current = null; state.curImg = null; state.pending = null;
      state.settings = defaultSettings(); applyTheme(); renderSettings(); toast('Local data clear ho gaya');
    };
    var si = $('#signIn');
    if (si) si.onclick = async function () {
      si.disabled = true;
      var box = $('#signErr');
      if (box) box.style.display = 'none';
      try {
        await DR.signIn();
        var derr = DR.getDriveError();
        if (!derr) await syncFromDrive(true);
        await refreshAdminFlag();
        updateNav();
        renderSettings();
        if (derr) toast('Login ho gaya, par Drive me problem: ' + derr, true);
        else toast('Google Drive connect ho gaya ✅');
      } catch (e) {
        if (box) {
          box.innerHTML = '<b>Login nahi hua:</b> ' + esc(e.message) + '<br><small>Neeche "Connection Check" chalayein aur uski report bhejein.</small>';
          box.style.display = 'block';
        }
        toast(e.message, true);
        si.disabled = false;
      }
    };
    var so = $('#signOut');
    if (so) so.onclick = function () { DR.signOut(); state.credits = null; try { localStorage.removeItem(LS_ADMIN); } catch (e) {} toast('Sign out ho gaye'); updateNav(); renderSettings(); };
    var od = $('#openDrive');
    if (od) od.onclick = function () { window.open(DR.folderUrl(), '_blank', 'noopener'); };
  }

  /* ---------------- ABOUT ---------------- */
  function renderAbout() {
    var el = $('#page-about');
    el.innerHTML =
      '<div class="card hero"><div class="owner" style="position:relative;z-index:1"><img src="icons/logo.png" alt="" style="background:none" />' +
      '<div><span class="badge">OWNER</span><h2 style="margin:0">' + esc(O.name) + '</h2><p style="margin:0;font-size:13px;opacity:.9">' + esc(O.role) + '</p></div></div></div>' +
      '<div class="card"><h2>' + ic('user') + ' About</h2>' + O.about.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
      '<div class="chips">' + O.skills.map(function (k) { return '<span class="chip">' + esc(k) + '</span>'; }).join('') + '</div></div>' +
      '<div class="card linklist"><h2>' + ic('call') + ' Contact</h2>' +
      '<a href="tel:' + esc(O.phone) + '">' + ic('call') + ' ' + esc(O.phoneDisplay) + '</a>' +
      '<a href="' + esc(O.whatsapp) + '" target="_blank" rel="noopener">' + ic('chat') + ' WhatsApp Chat</a>' +
      '<a href="mailto:' + esc(O.email) + '">' + ic('mail') + ' ' + esc(O.email) + '</a>' +
      '<a href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(O.location) + '" target="_blank" rel="noopener">' + ic('pin') + ' ' + esc(O.location) + '</a>' +
      '<a href="' + esc(O.website) + '" target="_blank" rel="noopener">' + ic('globe') + ' gyaankadabba.blogspot.com</a></div>' +
      '<div class="card linklist"><h2>' + ic('play') + ' Social Media</h2><div class="social">' +
      O.social.map(function (s) {
        return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + (SOCIAL_IC[s.label] ? ic(SOCIAL_IC[s.label]) : esc(s.icon)) + ' ' + esc(s.label) + '</a>';
      }).join('') + '</div></div>' +
      '<div class="card linklist"><h2>' + ic('link') + ' Quick Links</h2>' +
      O.links.map(function (l) { return '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + ic('link') + ' ' + esc(l.label) + '</a>'; }).join('') + '</div>';
  }

  /* ---------------- ADMIN (owner only) ----------------
     Yahan ka check sirf UI chhupane ke liye hai. Asli suraksha server par hai:
     har admin request par Apps Script Google token se email verify karta hai. */
  function getAdminFlag() {
    try { return JSON.parse(localStorage.getItem(LS_ADMIN)); } catch (e) { return null; }
  }
  function setAdminFlag(email, isAdmin) {
    try { localStorage.setItem(LS_ADMIN, JSON.stringify({ email: String(email).toLowerCase(), isAdmin: !!isAdmin })); } catch (e) {}
  }
  // Server (ADMIN_EMAILS) ka jawab sabse upar; server se jawab na mila ho to config ka email hint
  function isOwner() {
    var u = DR.getUser();
    if (!u || !u.email) return false;
    var email = String(u.email).toLowerCase();
    var f = getAdminFlag();
    if (f && f.email === email) return !!f.isAdmin;
    var list = (GD.ADMIN_EMAILS && GD.ADMIN_EMAILS.length ? GD.ADMIN_EMAILS : [O.email]).map(function (x) {
      return String(x).toLowerCase();
    });
    return list.indexOf(email) >= 0;
  }
  async function refreshAdminFlag() {
    if (!DR.isSignedIn() || !DR.hasValidToken()) return null;
    try {
      var out = await adminCall('whoami');
      setAdminFlag(out.email, out.isAdmin);
      updateNav();
      return out;
    } catch (e) { return null; }
  }

  function updateNav() {
    var nav = $('.nav');
    var old = $('.nav [data-go="admin"]');
    if (old) old.remove();
    if (isOwner()) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-go', 'admin');
      b.innerHTML = '<span class="i">' + ic('shield') + '</span>Admin';
      b.onclick = function () { go('admin'); };
      if (state.page === 'admin') b.classList.add('active');
      nav.appendChild(b);
    }
  }

  async function adminCall(action, extra) {
    if (!GD.APPS_SCRIPT_URL || /PASTE_/.test(GD.APPS_SCRIPT_URL)) throw new Error('APPS_SCRIPT_URL set nahi hai (js/config.js).');
    var token = await DR.getAccessToken();
    var res;
    try {
      res = await fetch(GD.APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({ action: action, token: token }, extra || {}))
      });
    } catch (e) { throw new Error('Server se connect nahi ho paya. Internet check karein.'); }
    var out;
    try { out = await res.json(); } catch (e) { throw new Error('Server ka response galat hai. Apps Script me naya version deploy kiya?'); }
    if (!out.ok) {
      if (/Unknown action/i.test(out.error || '')) throw new Error('Apps Script me purana code chal raha hai. Naya Code.gs paste karke "New version" deploy karein.');
      throw new Error(out.error || 'Server error');
    }
    return out;
  }

  async function renderAdmin() {
    var el = $('#page-admin');
    if (!isOwner()) {
      el.innerHTML = '<div class="card"><h2>' + ic('shield') + ' Admin</h2><p class="muted">Ye page sirf owner ke liye hai. Settings me owner ke Google account se sign in karein.</p>' +
        '<button type="button" class="btn" data-go="settings">Settings kholein</button></div>';
      return;
    }
    el.innerHTML = '<div class="card loader"><div class="spin"></div><b>Admin data load ho raha hai…</b></div>';
    var d;
    try { d = await adminCall('adminStats'); }
    catch (e) {
      el.innerHTML = '<div class="card"><h2>⚠️ Admin load nahi hua</h2><p>' + esc(e.message) + '</p><button type="button" class="btn ghost" id="admRetry">Dobara try karein</button></div>';
      $('#admRetry').onclick = renderAdmin;
      return;
    }
    drawAdmin(el, d);
  }

  function drawAdmin(el, d) {
    var c = d.config;
    var today = d.days[0];
    var max = Math.max.apply(null, d.days.map(function (x) { return x.requests; }).concat([1]));
    var bars = d.days.map(function (x) {
      var label = x.day.slice(6, 8) + '/' + x.day.slice(4, 6);
      return '<div class="bar-row"><span>' + label + '</span><div class="bar"><i style="width:' + Math.round(x.requests / max * 100) +
        '%"></i></div><b>' + x.requests + ' • 👤' + x.users + '</b></div>';
    }).join('');
    el.innerHTML =
      '<div class="card hero"><span class="badge">ADMIN</span><h2 style="margin:0;position:relative;z-index:1">' + ic('shield') + ' Admin Panel</h2>' +
      '<p style="margin:4px 0 0;font-size:13px;opacity:.9;position:relative;z-index:1">' + esc(d.admin) + '</p></div>' +
      '<div class="stats">' +
      '<div class="stat"><b>' + today.requests + '</b><span>Aaj requests</span></div>' +
      '<div class="stat"><b>' + today.users + '</b><span>Aaj users</span></div>' +
      '<div class="stat"><b>' + d.totalAll + '</b><span>Total requests</span></div></div>' +
      '<div class="card"><div class="sec-head"><h3>Pichhle 7 din</h3><button type="button" class="btn ghost sm" id="admRefresh">' + ic('refresh') + ' Refresh</button></div>' + bars +
      '<p class="muted" style="margin-top:8px">Bar = shared credits se hui requests, 👤 = unique users. Gintee admin update deploy hone ke baad se shuru hoti hai.</p></div>' +
      '<div class="card"><h3>Server status</h3>' +
      '<div class="kv"><span>Gemini API key</span><b>' + (c.keySet ? '✅ Set' : '❌ Missing') + '</b></div>' +
      '<div class="kv"><span>Google Client ID</span><b>' + (c.clientIdSet ? '✅ Set' : '❌ Missing') + '</b></div></div>' +
      '<div class="card"><h3>Shared AI Settings</h3>' +
      '<label class="switch" style="margin-bottom:4px"><input type="checkbox" id="admShared"' + (c.sharedEnabled ? ' checked' : '') + '><span class="sl"></span><span>Shared free credits ON</span></label>' +
      '<div class="row" style="margin-top:12px"><div><label class="lbl" for="admUser">Per-user daily limit</label><input type="text" inputmode="numeric" id="admUser" value="' + esc(c.dailyLimitUser) + '"></div>' +
      '<div><label class="lbl" for="admGlobal">Total daily limit</label><input type="text" inputmode="numeric" id="admGlobal" value="' + esc(c.dailyLimitGlobal) + '"></div></div>' +
      '<label class="lbl" for="admModels" style="margin-top:10px">Models (comma separated)</label><input type="text" id="admModels" value="' + esc(c.models) + '">' +
      '<label class="lbl" for="admKey" style="margin-top:10px">Naya Gemini API key (optional)</label>' +
      '<input type="password" id="admKey" autocomplete="off" placeholder="' + (c.keySet ? 'Key set hai. Khaali chhodein to wahi rahegi' : 'AIza...') + '">' +
      '<p class="muted" style="margin-top:6px">Key kabhi wapas dikhayi nahi jaati, sirf badli ja sakti hai.</p>' +
      '<div class="gap10"></div><button type="button" class="btn" id="admSave">Save Admin Settings</button></div>' +
      '<div class="card"><h3>Models check</h3><p class="muted">Aapki Gemini key par kaun se models chal rahe hain, yahan dekhein aur test karein. "Use" dabane par model list ke upar set hota hai, phir upar "Save Admin Settings" dabayein.</p>' +
      '<button type="button" class="btn ghost" id="admModelsBtn">Available models dekhein</button><div id="admModelsOut" style="margin-top:10px"></div></div>';
    $('#admRefresh').onclick = renderAdmin;
    $('#admModelsBtn').onclick = async function () {
      var out = $('#admModelsOut');
      out.innerHTML = '<p class="muted">Load ho raha hai…</p>';
      try {
        var r = await adminCall('adminModels');
        if (!r.models.length) { out.innerHTML = '<p class="muted">Koi model nahi mila.</p>'; return; }
        out.innerHTML = r.models.map(function (m) {
          return '<div class="mrow"><div class="mhead"><b>' + esc(m.id) + '</b><button type="button" class="btn ghost sm" data-test="' + esc(m.id) +
            '">Test</button><button type="button" class="btn sm" data-use="' + esc(m.id) + '">Use</button></div><small class="mres"></small></div>';
        }).join('');
        $all('[data-test]', out).forEach(function (b) {
          b.onclick = async function () {
            var res = b.closest('.mrow').querySelector('.mres');
            res.textContent = 'Test ho raha hai…';
            try {
              var t = await adminCall('adminTestModel', { model: b.getAttribute('data-test') });
              res.textContent = t.works ? '✅ Chal raha hai' : '❌ ' + t.detail;
            } catch (e) { res.textContent = '❌ ' + e.message; }
          };
        });
        $all('[data-use]', out).forEach(function (b) {
          b.onclick = function () {
            var id = b.getAttribute('data-use');
            var cur = $('#admModels').value.split(',').map(function (x) { return x.trim(); }).filter(Boolean).filter(function (x) { return x !== id; });
            $('#admModels').value = [id].concat(cur).slice(0, 4).join(',');
            toast(id + ' list ke upar set hua. "Save Admin Settings" dabayein');
          };
        });
      } catch (e) { out.innerHTML = '<p class="muted">❌ ' + esc(e.message) + '</p>'; }
    };
    $('#admSave').onclick = async function () {
      var btn = this;
      btn.disabled = true;
      try {
        var cfg = {
          sharedEnabled: $('#admShared').checked,
          dailyLimitUser: parseInt($('#admUser').value, 10),
          dailyLimitGlobal: parseInt($('#admGlobal').value, 10),
          models: $('#admModels').value.trim()
        };
        var k = $('#admKey').value.trim();
        if (k) cfg.apiKey = k;
        var out = await adminCall('adminSave', { config: cfg });
        toast('Admin settings save ho gayi ✅');
        drawAdmin(el, out);
      } catch (e) { toast(e.message, true); btn.disabled = false; }
    };
  }

  async function runDiagnostics() {
    var box = $('#diagOut');
    box.innerHTML = '<p class="muted">Check ho raha hai…</p>';
    var d = DR.diagnose();
    var rows = [];
    function add(ok, label, tip) { rows.push({ ok: ok, label: label, tip: tip || '' }); }
    add(true, 'App build: ' + APP_BUILD);
    add(true, 'Site origin: ' + d.origin + d.path + ' (Google Cloud ke "Authorized JavaScript origins" me sirf ' + d.origin + ' hona chahiye)');
    add(d.secure, 'HTTPS secure connection', 'App ko https:// link se kholein.');
    add(d.clientIdSet, 'Client ID config.js me set hai', 'js/config.js me GOOGLE_CLIENT_ID daalein aur GitHub par upload karein.');
    add(d.clientIdFormatOk, 'Client ID format: ' + d.clientIdMasked, 'Client ID "1234-abc.apps.googleusercontent.com" jaisa hona chahiye (Client secret ya project ID nahi).');
    add(d.gisLoaded, 'Google Sign-In script load hui', 'Internet, ad-blocker ya DNS check karein.');
    add(!d.inAppBrowser, 'Normal browser me khula hai', 'WhatsApp/Telegram/Facebook ke andar se na kholein. Link ko Chrome me kholein.');
    var url = GD.APPS_SCRIPT_URL;
    if (!url || /PASTE_/.test(url)) {
      add(false, 'Apps Script URL set nahi hai', 'js/config.js me APPS_SCRIPT_URL daalein.');
    } else {
      try {
        var r = await fetch(url + (url.indexOf('?') >= 0 ? '&' : '?') + 'action=status');
        var j = await r.json();
        add(!!j.ok, 'Apps Script server chal raha hai' + (j.ok ? ' (shared AI: ' + (j.sharedKeyEnabled ? 'ON' : 'OFF ya key missing') + ')' : ''), 'Deploy: Execute as Me, Access Anyone, URL /exec par khatam.');
      } catch (e) {
        add(false, 'Apps Script server se connect nahi hua', 'Web app access "Anyone" ho aur URL sahi ho.');
      }
    }
    add(DR.isSignedIn(), 'Google sign-in: ' + (DR.isSignedIn() ? DR.getUser().email : 'abhi sign in nahi'), 'Upar "Sign in with Google" dabayein. Error aaye to uska exact text bhejein.');
    if (DR.isSignedIn()) {
      var de = DR.getDriveError();
      add(!de, 'Google Drive folder' + (de ? '' : ' ready'), de);
      if (DR.hasValidToken()) {
        try {
          var w = await adminCall('whoami');
          setAdminFlag(w.email, w.isAdmin);
          updateNav();
          add(true, 'Server ne verify kiya: ' + w.email + ' • Admin: ' + (w.isAdmin ? 'HAAN' : 'NAHI'),
            w.isAdmin ? '' : 'Admin banna ho to Apps Script Script Property ADMIN_EMAILS me ye email daalein.');
          if (!w.isAdmin) rows[rows.length - 1].ok = false;
        } catch (e) {
          add(false, 'Server token verify fail: ' + e.message, 'Script Property GOOGLE_CLIENT_ID wahi hona chahiye jo config.js me hai. Apps Script me naya version deploy karein.');
        }
      } else add(true, 'Token expire hai. Server check ke liye dobara sign in karein.');
    }
    var report = rows.map(function (x) { return (x.ok ? '[OK] ' : '[X] ') + x.label + (!x.ok && x.tip ? ' -> ' + x.tip : ''); }).join('\n');
    box.innerHTML = '<div class="diag">' + rows.map(function (x) {
      return '<div class="kv"><span>' + (x.ok ? '✅' : '❌') + ' ' + esc(x.label) +
        (!x.ok && x.tip ? '<br><small class="muted">👉 ' + esc(x.tip) + '</small>' : '') + '</span></div>';
    }).join('') + '</div><div class="gap8"></div><button type="button" class="btn ghost sm" id="diagCopy">' + ic('copy') + ' Report copy karein</button>';
    $('#diagCopy').onclick = function () { copyText(report, this); };
  }

  async function forceUpdate() {
    try {
      if ('serviceWorker' in navigator) {
        var regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map(function (r) { return r.unregister(); }));
      }
      if (window.caches) {
        var keys = await caches.keys();
        await Promise.all(keys.map(function (k) { return caches.delete(k); }));
      }
    } catch (e) {}
    location.reload();
  }

  /* ---------------- PWA install ---------------- */
  function doInstall() {
    if (state.deferredInstall) {
      state.deferredInstall.prompt();
      state.deferredInstall.userChoice.finally(function () { state.deferredInstall = null; });
      return;
    }
    var ua = navigator.userAgent || '';
    if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return toast('App pehle se installed hai ✅');
    if (/iPhone|iPad|iPod/i.test(ua)) toast('Safari me Share → "Add to Home Screen" dabayein', false);
    else toast('Browser menu (⋮) → "Install app" / "Add to Home screen"', false);
  }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); state.deferredInstall = e; });
  window.addEventListener('appinstalled', function () { toast('App install ho gaya 🎉'); state.deferredInstall = null; });

  function toggleTheme() {
    state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
    saveSettings(); applyTheme();
    if (state.page === 'settings') renderSettings();
  }

  /* ---------------- boot ---------------- */
  function boot() {
    applyTheme();
    $('#themeBtn').onclick = toggleTheme;
    $('#footer').innerHTML =
      '<a href="' + esc(GD.BRAND.hubUrl) + '" target="_blank" rel="noopener">' + esc(GD.BRAND.poweredBy) + '</a><br>© ' +
      new Date().getFullYear() + ' ' + esc(O.name) + ' • Made with ❤️ for Education';
    // bottom nav (SVG icons)
    $all('.nav button').forEach(function (b, i) {
      var n = NAV[i];
      b.innerHTML = '<span class="i">' + ic(n.icon) + '</span>' + n.label;
      b.onclick = function () { go(b.getAttribute('data-go')); };
    });
    updateNav();
    if (DR.isSignedIn() && DR.hasValidToken()) refreshAdminFlag();
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('[data-go]');
      if (a && !a.closest('.nav')) { e.preventDefault(); go(a.getAttribute('data-go')); }
    });
    // browser back/forward aur #/page links
    window.addEventListener('hashchange', function () {
      var p = (location.hash || '').replace('#/', '');
      if (PAGES.indexOf(p) >= 0 && p !== state.page) go(p);
    });
    var start = (location.hash || '').replace('#/', '');
    go(PAGES.indexOf(start) >= 0 ? start : 'home');
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
    }
  }
  boot();
})();
