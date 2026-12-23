/* Assil Mode : interactions de la page (script classique, fonctionne en file://). */
(function () {
  'use strict';
  var root = document.documentElement;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var NOMS = { noir: 'Noir', brique: 'Brique', ecru: 'Écru chiné' };
  var NOMS_AR = { noir: 'أسود', brique: 'آجُرّي', ecru: 'عاجي مُبرقَش' };
  var lang = 'fr';
  function nom(c) { return lang === 'ar' ? NOMS_AR[c] : NOMS[c]; }
  function court(c) { return lang === 'ar' ? NOMS_AR[c] : (c === 'ecru' ? 'Écru' : NOMS[c]); }
  var VOILE = { noir: ['#0b0c0e', '#f2eee6'], brique: ['#6e2c1f', '#fff3ea'], ecru: ['#e6e3d9', '#1d1e18'] };
  var THEME = { noir: '#0b0c0e', brique: '#3a1712', ecru: '#e6e3d9' };

  var fieldset = $('#couleurs');
  var radios = $$('input', fieldset);
  var links = $$('a[href^="https://wa.me/"]');
  var baseUrl = links[0].getAttribute('href');
  var figure = $('.mannequin');
  var pivot = $('.pivot');
  var geant = $('.geant span');
  var passage = $('.passage');
  var annonce = $('#annonce');
  var state = { color: 'noir', vue: 'face', token: 0 };

  function sources(color, vue) {
    var p = 'img/' + color + '-' + vue + '-cut-';
    return { src: p + '345.webp', srcset: p + '215.webp 215w, ' + p + '345.webp 345w, ' + p + '546.webp 546w' };
  }
  function altText(color, vue) {
    if (lang === 'ar') return 'الطقم بلون ' + NOMS_AR[color] + (vue === 'dos' ? ' من الخلف: القبّعة وقَصّة التنورة' : ' من الأمام: هودي بقبّعة وتنورة طويلة واسعة');
    return 'Ensemble ' + NOMS[color].toLowerCase() + ' porté de ' + vue +
      (vue === 'dos' ? ', capuche et coupe de la jupe' : ', sweat à capuche et jupe longue évasée');
  }
  function setFigure(color, vue) {
    var s = sources(color, vue);
    figure.srcset = s.srcset; figure.src = s.src; figure.alt = altText(color, vue);
  }
  function preload(color, vue) {
    var s = sources(color, vue), im = new Image();
    im.sizes = figure.sizes; im.srcset = s.srcset; im.src = s.src;
    return (im.decode ? im.decode() : Promise.resolve()).catch(function () {});
  }

  function apply(color) {
    root.setAttribute('data-color', color);
    requestAnimationFrame(function () { pickStep(); }); /* finitions de la nouvelle couleur */
    geant.textContent = court(color); deuxVues(color);
    setFigure(color, state.vue);
    $$('.resume .pastille img, .collante .pastille img').forEach(function (im) { im.src = 'img/tissu-' + color + '-160.webp'; });
    $$('.choisi').forEach(function (el) { el.textContent = nom(color); });
    $$('.lune').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.c === color)); });
    var meta = $('meta[name="theme-color"]'); if (meta) meta.content = THEME[color];
  }

  /* Message WhatsApp : couleur + taille choisie (sans taille, on demande les tailles) */
  var tailleRadios = Array.prototype.slice.call(document.querySelectorAll('#tailles input'));
  function tailleChoisie() { var t = tailleRadios.filter(function (r) { return r.checked; })[0]; return t ? t.value : ''; }
  function majLiens(color) {
    var t = tailleChoisie();
    var msg = lang === 'ar'
      ? 'السلام عليكم Assil Mode، أرغب في طلب طقم الهودي والتنورة الطويلة، اللون: ' + NOMS_AR[color] +
        (t ? '، المقاس: ' + t + '. هل يمكنكم تأكيد السعر والتوصيل؟' : '. هل يمكنكم تأكيد السعر والمقاسات والتوصيل؟')
      : 'Bonjour Assil Mode, je souhaite commander l\'ensemble sweat à capuche et jupe longue, couleur ' + NOMS[color] +
      (t ? ', taille ' + t + '. Pouvez-vous me confirmer le prix et la livraison ?'
         : '. Pouvez-vous me confirmer le prix, les tailles et la livraison ?');
    var url = baseUrl.split('?')[0] + '?text=' + encodeURIComponent(msg);
    links.forEach(function (a) { a.href = url; });
  }
  tailleRadios.forEach(function (r) {
    r.addEventListener('change', function () { majLiens(state.color); annonce.textContent = (lang === 'ar' ? 'المقاس ' : 'Taille ') + r.value; });
  });

  function select(color, opts) {
    opts = opts || {};
    if (!NOMS[color]) return;
    var radio = radios.filter(function (r) { return r.value === color; })[0];
    radio.checked = true;
    majLiens(color);
    if (opts.hash) history.replaceState(null, '', '#' + color);
    if (color === state.color && !opts.force) return;
    state.color = color;
    var token = ++state.token;
    if (!opts.animate || calm.matches) {
      apply(color);
      if (window.AssilMonde) window.AssilMonde.go(color);
      if (opts.animate) annonce.textContent = (lang === 'ar' ? 'اللون ' : 'Couleur ') + nom(color);
      return;
    }
    var ox = opts.x == null ? innerWidth / 2 : opts.x, oy = opts.y == null ? innerHeight / 2 : opts.y;
    /* le voile part de la pastille touchée et y retourne */
    passage.style.setProperty('--ox', ox + 'px'); passage.style.setProperty('--oy', oy + 'px');
    passage.style.setProperty('--fx', ox + 'px'); passage.style.setProperty('--fy', oy + 'px');
    passage.style.setProperty('--pbg', VOILE[color][0]); passage.style.setProperty('--pink', VOILE[color][1]);
    passage.style.backgroundImage = 'url(img/tissu-' + color + '.webp)';
    passage.firstElementChild.textContent = court(color);
    passage.classList.remove('ferme');
    void passage.offsetWidth;
    passage.classList.add('ouvre');
    Promise.all([preload(color, state.vue), new Promise(function (res) { setTimeout(res, 340); })]).then(function () {
      if (token !== state.token) return;
      apply(color);
      if (window.AssilMonde) window.AssilMonde.go(color, ox / innerWidth, oy / innerHeight);
      passage.classList.remove('ouvre');
      passage.classList.add('ferme');
      annonce.textContent = (lang === 'ar' ? 'اللون ' : 'Couleur ') + nom(color);
      setTimeout(function () { if (token === state.token) passage.classList.remove('ferme'); }, 470);
    });
  }

  function readHash() {
    var c = location.hash.slice(1);
    if (NOMS[c]) select(c, { force: true });
    else if (!location.hash) select('noir', { force: true });
  }

  fieldset.disabled = false;
  var lastPointer = null;
  fieldset.addEventListener('pointerdown', function (e) { lastPointer = [e.clientX, e.clientY]; });
  fieldset.addEventListener('change', function (e) {
    var lab = e.target.labels && e.target.labels[0];
    var p = lastPointer;
    if (!p && lab) { var b = lab.getBoundingClientRect(); p = [b.left + b.width / 2, b.top + 26]; }
    lastPointer = null;
    select(e.target.value, { animate: true, hash: true, x: p && p[0], y: p && p[1] });
  });
  $$('.lune').forEach(function (b) {
    b.addEventListener('click', function () {
      var d = $('.disque', b).getBoundingClientRect();
      select(b.dataset.c, { animate: true, hash: true, x: d.left + d.width / 2, y: d.top + d.height / 2 });
    });
  });
  /* Face et dos côte à côte : suivent la couleur choisie */
  function deuxVues(color) {
    ['face', 'dos'].forEach(function (v) {
      var im = document.querySelector('.v-' + v); if (!im) return;
      var p = 'img/' + color + '-' + v + '-cut-';
      im.srcset = p + '215.webp 215w, ' + p + '345.webp 345w, ' + p + '546.webp 546w'; im.src = p + '345.webp';
      im.alt = lang === 'ar' ? 'الطقم بلون ' + NOMS_AR[color] + (v === 'face' ? ' من الأمام' : ' من الخلف')
                             : 'Ensemble ' + NOMS[color].toLowerCase() + ' porté de ' + v;
    });
  }

  /* ——— Français / arabe ——— */
  var AR = window.ASSIL_AR || { t: {}, a: {} }, orig = new Map(), origAttr = new Map();
  var TITRE_FR = document.title, DESC = document.querySelector('meta[name="description"]'), DESC_FR = DESC ? DESC.content : '';
  function textes(rt) {
    var w = document.createTreeWalker(rt, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
      var p = n.parentNode;
      if (!p || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(p.nodeName) || p.closest('svg, .geant, .passage, .choisi, .langue, [aria-live]')) return NodeFilter.FILTER_REJECT;
      return n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; } });
    var out = []; while (w.nextNode()) out.push(w.currentNode); return out;
  }
  var manque = [];
  function traduire(l) {
    manque = [];
    textes(document.body).forEach(function (n) {
      if (!orig.has(n)) orig.set(n, n.nodeValue);
      var fr = orig.get(n), cle = fr.trim().replace(/\s+/g, ' ');
      if (l === 'ar' && AR.t[cle] == null) manque.push(cle);
      n.nodeValue = l === 'ar' && AR.t[cle] != null ? fr.match(/^\s*/)[0] + AR.t[cle] + fr.match(/\s*$/)[0] : fr;
    });
    document.querySelectorAll('[alt], [aria-label]').forEach(function (el) {
      if (el.closest('.langue') || el.classList.contains('v-face') || el.classList.contains('v-dos') || el.classList.contains('mannequin')) return;
      ['alt', 'aria-label'].forEach(function (a) {
        if (!el.hasAttribute(a)) return;
        if (!origAttr.has(el)) origAttr.set(el, {});
        var o = origAttr.get(el); if (!(a in o)) o[a] = el.getAttribute(a);
        if (l === 'ar' && o[a] && AR.a[o[a]] == null) manque.push('@' + o[a]);
        el.setAttribute(a, l === 'ar' && AR.a[o[a]] != null ? AR.a[o[a]] : o[a]);
      });
    });
    window.__manque = manque;
  }
  var btnLangue = document.querySelector('.langue');
  function setLang(l, save) {
    if (l !== 'ar') l = 'fr';
    lang = l;
    root.lang = l; root.dir = l === 'ar' ? 'rtl' : 'ltr';
    traduire(l);
    document.title = l === 'ar' ? AR.titre : TITRE_FR;
    if (DESC) DESC.content = l === 'ar' ? AR.desc : DESC_FR;
    if (btnLangue) {
      btnLangue.innerHTML = l === 'ar' ? '<span class="long">Français</span><span class="court">FR</span>' : '<span class="long">العربية</span><span class="court">ع</span>';
      btnLangue.lang = l === 'ar' ? 'fr' : 'ar';
      btnLangue.setAttribute('aria-label', l === 'ar' ? 'Version française' : 'النسخة العربية');
    }
    if (save) { try { localStorage.setItem('assil-langue', l); } catch (e) {} }
    select(state.color, { force: true });
    setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 30);
  }
  if (btnLangue) btnLangue.addEventListener('click', function () { setLang(lang === 'ar' ? 'fr' : 'ar', true); });
  var demande = (location.search.match(/[?&]lang=(ar|fr)/) || [])[1], memo = null;
  try { memo = localStorage.getItem('assil-langue'); } catch (e) {}
  if (demande) { try { localStorage.setItem('assil-langue', demande); } catch (e) {} }

  readHash();
  if ((demande || memo) === 'ar') setLang('ar', false);
  window.addEventListener('hashchange', readHash);
  window.addEventListener('pageshow', readHash);

  /* Face / dos : la silhouette pivote sur elle-même */
  var vues = $$('.vue input'), vueToken = 0;
  function tourne(vue) {
    if (vue === state.vue) return;
    state.vue = vue;
    if (calm.matches) { setFigure(state.color, vue); return; }
    var tk = ++vueToken;
    preload(state.color, vue).then(function () {
      if (tk !== vueToken) return; /* clic plus récent : on ne joue que le dernier */
      pivot.classList.add('tourne');
      setTimeout(function () {
        if (tk !== vueToken) return;
        setFigure(state.color, state.vue);
        pivot.classList.remove('tourne');
      }, 260);
    });
  }
  vues.forEach(function (v) { v.addEventListener('change', function () { tourne(v.value); }); });
  var scene = $('.scene'), touch = null;
  scene.addEventListener('touchstart', function (e) { touch = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
  scene.addEventListener('touchend', function (e) {
    if (!touch) return;
    var dx = e.changedTouches[0].clientX - touch.clientX, dy = e.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.5)) { var other = vues.filter(function (v) { return !v.checked; })[0]; other.click(); }
  }, { passive: true });

  /* Ancres : on garde la couleur dans l'adresse */
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var target = document.getElementById(a.hash.slice(1));
      if (!target) return;
      e.preventDefault();
      var focus = target === fieldset ? $(':checked', fieldset) : target;
      focus.focus({ preventScroll: true });
      if (target.id === 'ensemble') window.scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
      else target.scrollIntoView({ block: target === fieldset ? 'center' : 'start', behavior: calm.matches ? 'auto' : 'smooth' });
    });
  });

  /* Parallaxe du héros (souris + défilement) */
  var hero = $('.hero'), mx = 0, tmx = 0, ticking = false;
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse' || calm.matches) return;
    tmx = e.clientX / innerWidth * 2 - 1; kick();
  }, { passive: true });
  function kick() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  function frame() {
    ticking = false;
    mx += (tmx - mx) * .12;
    if (!calm.matches) {
      hero.style.setProperty('--mx', mx.toFixed(3));
      hero.style.setProperty('--sy', Math.min(1.2, scrollY / innerHeight).toFixed(3));
    }
    if (Math.abs(tmx - mx) > .002) kick();
  }

  /* Finitions : la loupe s'approche du point exact du vêtement */
  var loupe = $('.loupe'), steps = [], active = -2, stepsColor = '';
  /* une liste de finitions par couleur : on ne suit que celle de la couleur affichée */
  function majSteps() {
    var c = root.getAttribute('data-color') || 'noir';
    if (c === stepsColor) return false;
    steps.forEach(function (s) { s.classList.remove('ouvert'); });
    stepsColor = c; steps = $$('.details[data-pour="' + c + '"] .detail'); active = -2;
    return true;
  }
  var desk = window.matchMedia('(min-width: 900px)');
  function focusStep(i) {
    if (!loupe || !loupe.offsetParent) return;
    var sw = loupe.clientWidth, shh = loupe.clientHeight, fw = shh * 546 / 1424;
    var k, X, Y, ax, ay;
    if (i < 0) {
      k = 1; X = desk.matches ? sw * .28 - fw / 2 : (sw - fw) / 2; Y = 0;
      loupe.classList.remove('vise'); loupe.dataset.fig = stepsColor || 'noir';
    } else {
      var s = steps[i];
      k = desk.matches ? 2.7 : 2.6;
      ax = desk.matches ? .3 : .5; ay = desk.matches ? .5 : .27;
      X = sw * ax - parseFloat(s.dataset.x) * fw * k;
      Y = shh * ay - parseFloat(s.dataset.y) * shh * k;
      var v = $('.viseur', loupe); v.style.left = sw * ax + 'px'; v.style.top = shh * ay + 'px';
      loupe.classList.add('vise'); loupe.dataset.fig = s.dataset.fig;
    }
    $$('img', loupe).forEach(function (im) { im.style.transform = 'translate(' + X.toFixed(1) + 'px,' + Y.toFixed(1) + 'px) scale(' + k + ')'; });
  }
  function pickStep() {
    majSteps();
    var mid = innerHeight * .5, best = -1;
    steps.forEach(function (s, i) {
      var b = s.getBoundingClientRect();
      if (b.top < mid + innerHeight * .2 && b.bottom > mid - innerHeight * .1) best = i;
    });
    if (best === -1 && steps.length) {
      var last = steps[steps.length - 1].getBoundingClientRect();
      if (last.bottom < mid) best = steps.length - 1;
    }
    if (best !== active) {
      active = best;
      steps.forEach(function (s, i) { s.classList.toggle('ouvert', i === best); });
      focusStep(best);
    }
  }

  /* Cordon géant : il se déroule avec le défilement, embout métal en tête */
  var svg = $('.cordon'), page = $('.page');
  var pOmbre = $('.cordon-ombre'), pCorps = $('.cordon-corps'), pTors = $('.cordon-torsade');
  var embout = $('.embout');
  var table = [], total = 0, pageTop = 0, svgH = 0, cordScale = 1;
  function rel(el) { var b = el.getBoundingClientRect(); return { l: b.left, t: b.top + scrollY - pageTop, w: b.width, h: b.height }; }
  function catmull(pts) {
    var d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += ' C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ' ' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + ' ' +
        (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ' ' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + ' ' +
        p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
    }
    return d;
  }
  function buildCord() {
    if (!svg || !svg.getBoundingClientRect().width) return;
    pageTop = page.getBoundingClientRect().top + scrollY;
    var W = page.clientWidth, small = W < 900, g = small ? 9 : Math.max(40, W * .045);
    var heroB = rel($('.hero')), fin = rel($('#titre-finitions')), det = rel($('.details')), mat = rel($('.matieres')),
      info = rel($('.monolithe')), cta = rel($('.fin .commande'));
    var R = W - g, L = g;
    var pts = [
      [W * .82, -30],
      [R, heroB.t + heroB.h * .35],
      [R, heroB.t + heroB.h * .92],
      [small ? W * .7 : W * .62, fin.t - 30],
      [L, fin.t + fin.h + 40],
      [L, det.t + det.h * .5],
      [small ? R : W * .5, det.t + det.h - 40],
      [R, mat.t + 40],
      [small ? R : W * .72, mat.t + mat.h * .55],
      [L, info.t + info.h * .3],
      [L, info.t + info.h + 30],
      [cta.l - (small ? 4 : 40), cta.t - (small ? 34 : 10)]
    ];
    if (small) pts[pts.length - 1] = [cta.l + 30, cta.t - 22];
    var d = catmull(pts);
    [pOmbre, pCorps, pTors].forEach(function (p) { p.setAttribute('d', d); });
    var wBody = small ? 5 : 9;
    pCorps.setAttribute('stroke-width', wBody); pOmbre.setAttribute('stroke-width', wBody);
    pOmbre.setAttribute('transform', 'translate(3 6)');
    pTors.setAttribute('stroke-width', wBody * .62); pTors.setAttribute('stroke-dasharray', small ? '2 5' : '3 8');
    total = pCorps.getTotalLength();
    table = [];
    for (var i = 0; i <= 400; i++) { var l = total * i / 400; table.push([l, pCorps.getPointAtLength(l).y]); }
    svgH = svg.getBoundingClientRect().height; cordScale = small ? .7 : 1; lastClip = -1;
    drawCord();
  }
  function lenForY(y) {
    var best = 0;
    for (var i = 0; i < table.length; i++) { if (table[i][1] <= y) best = table[i][0]; }
    return best;
  }
  /* Le cordon est dessiné une seule fois ; on le dévoile par un découpage rectangulaire (calque GPU,
     pas de redessin) et seul le petit embout se déplace par transform. */
  var lastClip = -1;
  function drawCord() {
    if (!total) return;
    var len = calm.matches ? total : Math.max(40, Math.min(total, lenForY(scrollY + innerHeight * .78 - pageTop)));
    var p = pCorps.getPointAtLength(len), q = pCorps.getPointAtLength(Math.max(0, len - 6));
    var ang = Math.atan2(p.y - q.y, p.x - q.x) * 180 / Math.PI - 90;
    var cut = Math.max(0, Math.round(svgH - p.y - 2));
    if (cut !== lastClip) { lastClip = cut; svg.style.clipPath = calm.matches ? '' : 'inset(0 0 ' + cut + 'px 0)'; }
    embout.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) rotate(' + ang.toFixed(1) + 'deg) scale(' + cordScale + ')';
  }

  /* Barre de commande collante : visible quand aucun bouton principal n'est à l'écran */
  var collante = $('.collante'), orders = $$('main .commande'), seen = new Map();
  function majCollante() {
    var any = false; seen.forEach(function (v) { if (v) any = true; });
    var hide = any; /* la barre apparaît dès l ouverture si le bouton principal est hors écran (petit téléphone, paysage) */
    if (hide === collante._hide) return; /* rien à écrire si l'état ne change pas */
    collante._hide = hide;
    collante.classList.toggle('cache', hide);
    collante.setAttribute('aria-hidden', String(hide));
    $('a', collante).tabIndex = hide ? -1 : 0;
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { seen.set(e.target, e.intersectionRatio > .6); }); majCollante(); }, { threshold: [0, .6, 1] });
    orders.forEach(function (o) { io.observe(o); });
  }

  var scrollQueued = false;
  window.addEventListener('scroll', function () {
    if (scrollQueued) return; scrollQueued = true;
    requestAnimationFrame(function () { scrollQueued = false; pickStep(); frame(); drawCord(); majCollante(); }); /* lectures de mise en page avant les écritures */
  }, { passive: true });
  var rz;
  window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { active = -2; pickStep(); buildCord(); }, 120); });
  if ('ResizeObserver' in window) { var ro = new ResizeObserver(function () { clearTimeout(rz); rz = setTimeout(buildCord, 150); }); ro.observe(document.body); }
  window.addEventListener('load', function () {
    buildCord();
    /* précharge discrète des autres mondes pour des passages instantanés */
    setTimeout(function () { ['brique', 'ecru', 'noir'].forEach(function (c) { if (c !== state.color) preload(c, 'face'); }); }, 1200);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(buildCord);
  /* Photos du bas de page : chargées et décodées 1,5 écran à l'avance, hors du fil principal,
     pour que le défilement ne s'arrête jamais sur un décodage d'image */
  if ('IntersectionObserver' in window) {
    var pre = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var im = e.target; pre.unobserve(im);
        im.loading = 'eager';
        if (im.decode) im.decode().catch(function () {});
      });
    }, { rootMargin: '150% 0px' });
    document.querySelectorAll('img[loading="lazy"]').forEach(function (im) { im.decoding = 'async'; pre.observe(im); });
  }
  frame(); pickStep(); buildCord(); majCollante();
})();
