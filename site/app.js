/* VE Shop catálogo. JS puro, sem dependências. */
(function () {
  'use strict';

  var PER_PAGE = 45;
  var ARAB = ['Lattafa', 'Armaf', 'Al Wataniah', 'Maison Alhambra', 'Afnan', 'Rasasi', 'French Avenue', 'Al Haramain', 'Adyan', 'Ard Al Zaafaran', 'Ajyad', "Al A'raaf", 'Anfar', 'Orientica', 'Paris Corner', 'Fragrance World', 'Emir', 'Zimaya', 'Khadlaj', 'Nabeel', 'Swiss Arabian'];
  var CATS = { perfumaria: 'Perfumaria', cosmeticos: 'Cosméticos' };
  var GENDERS = ['Feminino', 'Masculino', 'Unissex'];
  var SORTS = [['relevantes', 'Mais relevantes'], ['menor', 'Menor preço'], ['maior', 'Maior preço'], ['nome', 'Nome A a Z'], ['promocoes', 'Promoções']];
  var PRICE_RANGES = [[0, 20, 'Até U$ 20'], [20, 50, 'U$ 20 a 50'], [50, 100, 'U$ 50 a 100'], [100, 0, 'Acima de U$ 100']];

  var CFG = { cotacao: 6, acrescimo_usd: 3, whatsapp: '595995660324', loja: 'VE Shop', cidade: 'Ciudad del Este, Paraguai', instagram: '', arredondar_reais: 0 };
  var DATA = { items: [], updated: null };
  var BY_ID = Object.create(null);
  var ARAB_SET = {};
  ARAB.forEach(function (b) { ARAB_SET[norm(b)] = 1; });

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var view = $('#view');

  /* ---------- utilidades ---------- */
  function norm(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function icon(id, cls) { return '<svg class="i' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#i-' + id + '"/></svg>'; }
  function money(v) { return v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function plural(n, a, b) { return n === 1 ? a : b; }

  /* preço exibido */
  function priceUsd(usd) { return usd == null ? null : Math.round((Number(usd) + Number(CFG.acrescimo_usd || 0)) * 100) / 100; }
  function toBrl(usdShown) {
    if (usdShown == null) return null;
    var v = usdShown * Number(CFG.cotacao || 0);
    var step = Number(CFG.arredondar_reais || 0);
    if (step > 0) return Math.ceil(v / step - 1e-9) * step;
    return Math.round(v * 100) / 100;
  }
  function itemPrice(it) { return it._p; }

  function waLink(text) { return 'https://wa.me/' + CFG.whatsapp + (text ? '?text=' + encodeURIComponent(text) : ''); }
  function waPhoneLabel() {
    var n = String(CFG.whatsapp);
    if (n.indexOf('595') === 0 && n.length === 12) return '+595 ' + n.slice(3, 6) + ' ' + n.slice(6, 9) + ' ' + n.slice(9);
    return '+' + n;
  }

  /* ---------- dados ---------- */
  function fetchJson(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function prepare(d) {
    DATA.updated = d.updated || null;
    DATA.items = (d.items || []).filter(function (x) { return x && x.id != null; });
    DATA.items.forEach(function (it, i) {
      it.id = String(it.id);
      it._i = i;
      it._p = priceUsd(it.usd);
      it._old = it.usd_old != null && it.usd != null && Number(it.usd_old) > Number(it.usd) ? priceUsd(it.usd_old) : null;
      it._off = it._old ? Math.round((1 - it._p / it._old) * 100) : 0;
      it._s = norm([it.name, it.brand, it.code, it.sub].join(' '));
      it._n = norm(it.name);
      it._arab = it.brand ? !!ARAB_SET[norm(it.brand)] : false;
      it._cat = it.cat === 'Cosméticos' ? 'cosmeticos' : 'perfumaria';
      BY_ID[it.id] = it;
    });
  }

  /* ---------- estado local ---------- */
  var cart = store('ve_cart') || [];
  var favs = store('ve_favs') || [];
  if (!Array.isArray(cart)) cart = [];
  if (!Array.isArray(favs)) favs = [];
  var buyer = store('ve_buyer') || {};
  var viewMode = store('ve_view') === 'list' ? 'list' : 'grid';

  function saveCart() { store('ve_cart', cart); updateCounts(); }
  function isFav(id) { return favs.indexOf(id) > -1; }
  function toggleFav(id) {
    var i = favs.indexOf(id);
    if (i > -1) favs.splice(i, 1); else favs.unshift(id);
    store('ve_favs', favs);
    updateCounts();
    return i < 0;
  }
  function cartAdd(id, qty) {
    var it = BY_ID[id]; if (!it || it._p == null) return;
    var line = cart.find(function (l) { return l.id === id; });
    if (line) line.qty = Math.min(99, line.qty + qty);
    else cart.push({ id: id, qty: qty, name: it.name, code: it.code, img: it.img });
    saveCart();
  }
  function updateCounts() {
    var n = cart.reduce(function (a, l) { return a + l.qty; }, 0);
    var c = $('#cartCount'); c.textContent = n; c.hidden = !n;
    $('#cartBtn').setAttribute('aria-label', 'Abrir carrinho, ' + n + ' ' + plural(n, 'item', 'itens'));
    var f = $('#favCount'); f.textContent = favs.length; f.hidden = !favs.length;
  }

  /* ---------- rotas ---------- */
  function parseHash() {
    var h = location.hash.replace(/^#/, '') || '/';
    var qi = h.indexOf('?');
    var path = qi > -1 ? h.slice(0, qi) : h;
    var params = new URLSearchParams(qi > -1 ? h.slice(qi + 1) : '');
    return { parts: path.split('/').filter(Boolean), params: params };
  }
  function listUrl(slug, p) {
    var q = new URLSearchParams();
    Object.keys(p).forEach(function (k) { var v = p[k]; if (v == null || v === '' || (Array.isArray(v) && !v.length)) return; q.set(k, Array.isArray(v) ? v.join('|') : v); });
    var s = q.toString().replace(/\+/g, '%20');
    return '#/c/' + slug + (s ? '?' + s : '');
  }

  function route() {
    closeCats();
    var r = parseHash();
    var a = r.parts[0];
    var main = $('#main');
    setActiveShortcut();
    if (!a) renderHome();
    else if (a === 'c') renderList(r.parts[1] || 'todos', r.params);
    else if (a === 'p') renderProduct(r.parts[1]);
    else if (a === 'favoritos') renderFavs();
    else if (a === 'como-comprar') renderHowTo();
    else renderNotFound();
    if (!route.keepScroll) window.scrollTo(0, 0);
    route.keepScroll = false;
    checkImgs(view);
    if (route.focusMain) { main.focus({ preventScroll: true }); route.focusMain = false; }
  }
  function setActiveShortcut() {
    var h = location.hash;
    $$('.shortcuts a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === h); });
  }

  /* ---------- componentes ---------- */
  function imgHtml(it, w, eager) {
    return '<img src="' + esc(it.img || 'assets/logo-512.png') + '" alt="' + esc(it.name) + '" width="' + w + '" height="' + w + '" loading="' + (eager ? 'eager' : 'lazy') + '" decoding="async" data-fb>' +
      '<span class="img-fb" aria-hidden="true"><img src="assets/logo-180.png" alt="" width="90" height="90"><b>' + esc(it.brand || 'VE Shop') + '</b></span>';
  }
  function priceHtml(it, big) {
    if (it._p == null) return '<div class="c-consult">Consulte</div><div class="c-brl">Preço sob consulta</div>';
    var p = it._p, b = toBrl(p);
    var cls = big ? 'pd-usd' : 'c-usd', cb = big ? 'pd-brl' : 'c-brl';
    return (it._old ? '<div class="c-old"><span class="sr">De </span>U$ ' + money(it._old) + '</div>' : '') +
      '<div class="' + cls + '"><small>U$</small>' + money(p) + '</div>' +
      '<div class="' + cb + '">R$ ' + money(b) + '</div>';
  }
  function badgesHtml(it) {
    var s = '';
    if (it.stock) s += '<span class="b-stock">' + esc(it.stock) + '</span>';
    if (it._off > 0) s += '<span class="b-sale">' + it._off + '% off</span>';
    (it.badges || []).slice(0, 1).forEach(function (b) { if (b && b !== it.stock) s += '<span class="b-extra">' + esc(b) + '</span>'; });
    return '<div class="c-badges">' + s + '</div>';
  }
  function card(it) {
    var fav = isFav(it.id);
    var act = it._p == null
      ? '<a class="c-add wa" href="' + esc(waLink('Olá! Qual o preço do produto Cód: ' + it.code + ' (' + it.name + ')?')) + '" target="_blank" rel="noopener">' + icon('wa') + '<span>Consultar <span class="l-long">preço</span></span></a>'
      : '<button type="button" class="c-add" data-add="' + esc(it.id) + '" aria-label="Adicionar ao carrinho: ' + esc(it.name) + '">' + icon('bag') + '<span>Adicionar<span class="l-long"> ao carrinho</span></span></button>';
    return '<article class="card">' +
      '<button type="button" class="fav" data-fav="' + esc(it.id) + '" aria-pressed="' + fav + '" aria-label="' + (fav ? 'Remover dos favoritos' : 'Salvar nos favoritos') + '"><span>' + icon(fav ? 'heart-f' : 'heart') + '</span></button>' +
      '<a class="card-link" href="#/p/' + encodeURIComponent(it.id) + '">' +
      '<div class="c-media">' + badgesHtml(it) + imgHtml(it, 240) + '</div>' +
      '<div class="c-body"><div class="c-meta"><span class="c-brand">' + esc(it.brand || '') + '</span><span class="c-code">Cód: ' + esc(it.code) + '</span></div>' +
      '<h3 class="c-name">' + esc(it.name) + '</h3>' +
      '<div class="c-price">' + priceHtml(it) + '</div></div></a>' +
      '<div class="c-actions">' + act + '</div></article>';
  }
  function crumbs(list) {
    return '<nav class="crumbs" aria-label="Você está em"><a href="#/">Início</a>' + list.map(function (c, i) {
      return icon('right') + (i === list.length - 1 ? '<span aria-current="page">' + esc(c[0]) + '</span>' : '<a href="' + c[1] + '">' + esc(c[0]) + '</a>');
    }).join('') + '</nav>';
  }

  /* ---------- filtros ---------- */
  function readFilters(slug, params) {
    var arr = function (k) { var v = params.get(k); return v ? v.split('|').filter(Boolean) : []; };
    return {
      slug: CATS[slug] || slug === 'todos' ? slug : 'todos',
      sub: arr('sub'), marca: arr('marca'), genero: arr('genero'),
      min: parseFloat(params.get('min')) || 0, max: parseFloat(params.get('max')) || 0,
      ordem: params.get('ordem') || 'relevantes',
      pag: Math.max(1, parseInt(params.get('pag'), 10) || 1),
      q: params.get('q') || '', promo: params.get('promo') === '1', colecao: params.get('colecao') || ''
    };
  }
  function fParams(f, over) {
    var p = { q: f.q, sub: f.sub, marca: f.marca, genero: f.genero, min: f.min || '', max: f.max || '', promo: f.promo ? '1' : '', colecao: f.colecao, ordem: f.ordem === 'relevantes' ? '' : f.ordem, pag: '' };
    Object.keys(over || {}).forEach(function (k) { p[k] = over[k]; });
    return p;
  }
  function matcher(f, skip) {
    var toks = f.q ? norm(f.q).split(/\s+/).filter(Boolean) : [];
    return function (it) {
      if (f.slug !== 'todos' && it._cat !== f.slug) return false;
      if (f.promo && !it._old) return false;
      if (f.colecao === 'arabes' && !it._arab) return false;
      for (var t = 0; t < toks.length; t++) if (it._s.indexOf(toks[t]) < 0) return false;
      if (skip !== 'sub' && f.sub.length && f.sub.indexOf(it.sub) < 0) return false;
      if (skip !== 'marca' && f.marca.length && f.marca.indexOf(it.brand) < 0) return false;
      if (skip !== 'genero' && f.genero.length && f.genero.indexOf(it.gender) < 0) return false;
      if (skip !== 'price' && (f.min || f.max)) {
        if (it._p == null) return false;
        if (f.min && it._p < f.min) return false;
        if (f.max && it._p > f.max) return false;
      }
      return true;
    };
  }
  function facet(list, key) {
    var m = new Map();
    list.forEach(function (it) { var v = it[key]; if (!v) return; m.set(v, (m.get(v) || 0) + 1); });
    return m;
  }
  function sortItems(arr, ordem, q) {
    var nul = function (it, dir) { return it._p == null ? (dir > 0 ? 1e9 : -1e9) : it._p; };
    var a = arr.slice();
    if (ordem === 'menor') a.sort(function (x, y) { return nul(x, 1) - nul(y, 1) || x._i - y._i; });
    else if (ordem === 'maior') a.sort(function (x, y) { return nul(y, -1) - nul(x, -1) || x._i - y._i; });
    else if (ordem === 'nome') { var col = new Intl.Collator('pt-BR'); a.sort(function (x, y) { return col.compare(x.name, y.name); }); }
    else if (ordem === 'promocoes') a.sort(function (x, y) { return (y._off - x._off) || x._i - y._i; });
    else if (q) {
      var nq = norm(q);
      a.sort(function (x, y) {
        var sx = (x.code === q ? 0 : x._n.indexOf(nq) > -1 ? 1 : 2), sy = (y.code === q ? 0 : y._n.indexOf(nq) > -1 ? 1 : 2);
        return sx - sy || x._i - y._i;
      });
    }
    return a;
  }

  function optList(name, entries, selected, f, key) {
    return entries.map(function (e) {
      var v = e[0], n = e[1], on = selected.indexOf(v) > -1;
      return '<label class="fopt' + (n ? '' : ' is-zero') + '" data-name="' + esc(norm(v)) + '"><input type="checkbox" data-f="' + key + '" value="' + esc(v) + '"' + (on ? ' checked' : '') + '><span>' + esc(v) + '</span><em>' + n + '</em></label>';
    }).join('');
  }

  function renderList(slug, params) {
    var f = readFilters(slug, params);
    var base = DATA.items.filter(matcher({ slug: f.slug, q: f.q, promo: f.promo, colecao: f.colecao, sub: [], marca: [], genero: [] }, ''));
    var res = base.filter(matcher(f));
    var subF = facet(base.filter(matcher(f, 'sub')), 'sub');
    var brandF = facet(base.filter(matcher(f, 'marca')), 'brand');
    var genF = facet(base.filter(matcher(f, 'genero')), 'gender');
    var catCount = { perfumaria: 0, cosmeticos: 0 };
    DATA.items.forEach(function (it) { catCount[it._cat]++; });

    var title = f.promo ? 'Promoções' : f.colecao === 'arabes' ? 'Perfumes árabes' : f.slug === 'todos' ? (f.q ? 'Resultados da busca' : 'Todos os produtos') : CATS[f.slug];
    if (f.q) $('#q').value = f.q;
    document.title = title + ' | VE Shop';

    var sorted = sortItems(res, f.ordem, f.q);
    var pages = Math.max(1, Math.ceil(sorted.length / PER_PAGE));
    if (f.pag > pages) f.pag = pages;
    var start = (f.pag - 1) * PER_PAGE;
    var pageItems = sorted.slice(start, start + PER_PAGE);

    var withSel = function (map, sel) { sel.forEach(function (v) { if (!map.has(v)) map.set(v, 0); }); return map; };
    var subs = Array.from(withSel(subF, f.sub)).sort(function (a, b) { return a[0].localeCompare(b[0], 'pt-BR'); });
    var brands = Array.from(withSel(brandF, f.marca)).sort(function (a, b) { return (f.marca.indexOf(b[0]) > -1) - (f.marca.indexOf(a[0]) > -1) || b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'); });
    var gens = GENDERS.map(function (g) { return [g, genF.get(g) || 0]; }).filter(function (g) { return g[1] || f.genero.indexOf(g[0]) > -1; });

    var hasF = f.sub.length || f.marca.length || f.genero.length || f.min || f.max;
    var catLinks = [['todos', 'Todos os produtos', DATA.items.length], ['perfumaria', 'Perfumaria', catCount.perfumaria], ['cosmeticos', 'Cosméticos', catCount.cosmeticos]].map(function (c) {
      return '<a class="fopt' + (f.slug === c[0] ? ' on' : '') + '" href="' + listUrl(c[0], { q: f.q, promo: f.promo ? '1' : '', colecao: f.colecao }) + '"' + (f.slug === c[0] ? ' aria-current="true"' : '') + '><span>' + c[1] + '</span><em>' + c[2] + '</em></a>';
    }).join('');
    var priceChips = PRICE_RANGES.map(function (r) {
      var on = (f.min || 0) === r[0] && (f.max || 0) === r[1];
      return '<a class="chip' + (on ? ' on' : '') + '" href="' + listUrl(f.slug, fParams(f, on ? { min: '', max: '' } : { min: r[0] || '', max: r[1] || '' })) + '">' + r[2] + '</a>';
    }).join('');

    var filters = '<aside class="filters" id="filters" aria-label="Filtros"><div class="f-head"><h2>' + icon('filter') + 'Filtros</h2>' +
      (hasF ? '<a class="f-clear" href="' + listUrl(f.slug, { q: f.q, promo: f.promo ? '1' : '', colecao: f.colecao }) + '">Limpar</a>' : '') +
      '<button type="button" class="icon-btn f-close" data-closef aria-label="Fechar filtros" style="display:none">' + icon('x') + '</button></div><div class="f-scroll">' +
      '<div class="fgroup"><h3>Categorias</h3><div class="fopts">' + catLinks + '</div></div>' +
      (subs.length ? '<div class="fgroup"><h3>Subcategorias <small>' + subs.length + '</small></h3><div class="fopts">' + optList('sub', subs, f.sub, f, 'sub') + '</div></div>' : '') +
      (brands.length ? '<div class="fgroup"><h3>Marcas <small>' + brands.length + '</small></h3>' + (brands.length > 6 ? '<div class="fsearch">' + icon('search') + '<label class="sr" for="brandQ">Buscar marca</label><input id="brandQ" type="search" placeholder="Buscar marca" autocomplete="off"></div>' : '') + '<div class="fopts" id="brandList">' + optList('marca', brands, f.marca, f, 'marca') + '</div></div>' : '') +
      (gens.length ? '<div class="fgroup"><h3>Gênero</h3><div class="fopts">' + optList('genero', gens, f.genero, f, 'genero') + '</div></div>' : '') +
      '<div class="fgroup"><h3>Faixa de preço</h3><form class="price-in" id="priceForm"><label>Mínimo U$<input type="number" inputmode="decimal" min="0" name="min" value="' + (f.min || '') + '" placeholder="0"></label><span class="dash" aria-hidden="true">a</span><label>Máximo U$<input type="number" inputmode="decimal" min="0" name="max" value="' + (f.max || '') + '" placeholder="sem limite"></label><button class="sr" type="submit">Aplicar</button></form><div class="chips">' + priceChips + '</div></div>' +
      '</div><div class="f-apply"><button type="button" class="btn btn-dark btn-block" data-closef>Ver ' + res.length + ' ' + plural(res.length, 'produto', 'produtos') + '</button></div></aside>';

    var active = [];
    f.sub.forEach(function (v) { active.push([v, { sub: f.sub.filter(function (x) { return x !== v; }) }]); });
    f.marca.forEach(function (v) { active.push([v, { marca: f.marca.filter(function (x) { return x !== v; }) }]); });
    f.genero.forEach(function (v) { active.push([v, { genero: f.genero.filter(function (x) { return x !== v; }) }]); });
    if (f.min || f.max) active.push([(f.min ? 'U$ ' + f.min : 'U$ 0') + (f.max ? ' a ' + f.max : ' ou mais'), { min: '', max: '' }]);
    if (f.q) active.push(['Busca: ' + f.q, { q: '' }]);
    var activeHtml = active.length ? '<div class="active-f">' + active.map(function (a) { return '<a class="chip on" href="' + listUrl(f.slug, fParams(f, a[1])) + '" aria-label="Remover filtro ' + esc(a[0]) + '">' + esc(a[0]) + icon('x') + '</a>'; }).join('') + '</div>' : '';

    var rbar = '<div class="rbar"><p class="rbar-info">' + (res.length ? 'Mostrando <b>' + (start + 1) + '-' + (start + pageItems.length) + '</b> de <b>' + res.length + '</b> ' + plural(res.length, 'resultado', 'resultados') : 'Nenhum resultado') + '</p>' +
      '<div class="rbar-tools"><button type="button" class="btn btn-line filter-btn" id="openFilters" aria-controls="filters">' + icon('filter') + 'Filtrar' + (hasF ? ' (' + (f.sub.length + f.marca.length + f.genero.length + (f.min || f.max ? 1 : 0)) + ')' : '') + '</button>' +
      '<div class="sel">' + icon('sort') + '<label class="sr" for="ordem">Ordenar por</label><select id="ordem">' + SORTS.map(function (s) { return '<option value="' + s[0] + '"' + (f.ordem === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select>' + icon('down') + '</div></div></div>';

    var body = pageItems.length
      ? '<div class="grid' + (viewMode === 'list' ? ' as-list' : '') + '" id="grid">' + pageItems.map(card).join('') + '</div>' + pager(f, pages)
      : '<div class="empty"><h2>Nenhum produto encontrado</h2><p>Revise a busca ou remova alguns filtros. Se procura algo específico, a loja verifica a disponibilidade pelo WhatsApp.</p><div class="hero-cta"><a class="btn btn-dark" href="' + listUrl(f.slug, {}) + '">Limpar filtros</a><a class="btn btn-wa" target="_blank" rel="noopener" href="' + esc(waLink('Olá! Procuro o produto: ' + (f.q || ''))) + '">' + icon('wa') + 'Perguntar no WhatsApp</a></div></div>';

    var crumbList = f.slug === 'todos' ? [[title, '']] : [[CATS[f.slug], listUrl(f.slug, {})]].concat(f.sub.length === 1 ? [[f.sub[0], '']] : f.colecao === 'arabes' ? [['Perfumes árabes', '']] : []);
    if (crumbList.length === 1) crumbList[0][1] = '';

    view.innerHTML = '<div class="wrap">' + crumbs(crumbList) +
      '<div class="phead"><div class="phead-t"><h1>' + esc(f.sub.length === 1 && !f.promo && !f.colecao ? f.sub[0] : title) + '</h1><span class="pcount">' + res.length + ' ' + plural(res.length, 'produto', 'produtos') + '</span></div>' +
      '<div class="vtoggle" role="group" aria-label="Modo de exibição"><button type="button" data-view="grid" aria-pressed="' + (viewMode === 'grid') + '" aria-label="Ver em grade">' + icon('grid') + '</button><button type="button" data-view="list" aria-pressed="' + (viewMode === 'list') + '" aria-label="Ver em lista">' + icon('list') + '</button></div></div>' +
      '<div class="listing">' + filters + '<section aria-label="Produtos">' + rbar + activeHtml + body + '</section></div></div>';

    // eventos da listagem
    var go = function (over) { location.hash = listUrl(f.slug, fParams(f, over)); };
    $$('input[data-f]', view).forEach(function (inp) {
      inp.addEventListener('change', function () {
        var k = inp.getAttribute('data-f');
        var cur = f[k].slice(), i = cur.indexOf(inp.value);
        if (inp.checked && i < 0) cur.push(inp.value); else if (!inp.checked && i > -1) cur.splice(i, 1);
        var o = {}; o[k] = cur; route.keepScroll = true; reopenFilters = isMobile() && $('#filters').classList.contains('open'); go(o);
      });
    });
    var bq = $('#brandQ');
    if (bq) bq.addEventListener('input', function () {
      var t = norm(bq.value.trim());
      $$('#brandList .fopt').forEach(function (l) { l.hidden = t && l.getAttribute('data-name').indexOf(t) < 0; });
    });
    $('#priceForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var fd = new FormData(e.target);
      go({ min: parseFloat(fd.get('min')) || '', max: parseFloat(fd.get('max')) || '' });
    });
    $$('#priceForm input').forEach(function (i) { i.addEventListener('change', function () { $('#priceForm').requestSubmit(); }); });
    $('#ordem').addEventListener('change', function (e) { route.keepScroll = true; go({ ordem: e.target.value === 'relevantes' ? '' : e.target.value }); });
    $$('[data-view]', view).forEach(function (b) {
      b.addEventListener('click', function () {
        viewMode = b.getAttribute('data-view'); store('ve_view', viewMode);
        var g = $('#grid'); if (g) g.classList.toggle('as-list', viewMode === 'list');
        $$('[data-view]', view).forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      });
    });
    $('#openFilters').addEventListener('click', openFilters);
    $$('[data-closef]', view).forEach(function (b) { b.addEventListener('click', closeFilters); });
    if (reopenFilters) { reopenFilters = false; openFilters(true); }
  }
  var reopenFilters = false;
  function isMobile() { return window.matchMedia('(max-width:899px)').matches; }
  function openFilters(instant) {
    var el = $('#filters'); if (!el) return;
    if (instant === true) { el.style.transition = 'none'; requestAnimationFrame(function () { el.style.transition = ''; }); }
    el.classList.add('open'); $('.f-close', el).style.display = 'inline-flex';
    showScrim(closeFilters); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    var first = $('.f-close', el); if (first) first.focus();
  }
  function closeFilters() {
    var el = $('#filters'); if (!el) return;
    el.classList.remove('open'); el.removeAttribute('role'); el.removeAttribute('aria-modal');
    hideScrim(); var b = $('#openFilters'); if (b && isMobile()) b.focus();
  }

  function pager(f, pages) {
    if (pages < 2) return '';
    var cur = f.pag, out = [];
    var link = function (p, label, cls, aria) { return '<a href="' + listUrl(f.slug, fParams(f, { pag: p > 1 ? p : '' })) + '"' + (cls ? ' class="' + cls + '"' : '') + (aria ? ' aria-label="' + aria + '"' : '') + '>' + label + '</a>'; };
    out.push(cur > 1 ? link(cur - 1, icon('left'), '', 'Página anterior') : '<span class="dis" aria-hidden="true">' + icon('left') + '</span>');
    var set = [1, pages, cur - 1, cur, cur + 1].filter(function (p, i, a) { return p >= 1 && p <= pages && a.indexOf(p) === i; }).sort(function (a, b) { return a - b; });
    if (cur <= 3) set = set.concat([2, 3, 4].filter(function (p) { return p <= pages && set.indexOf(p) < 0; })).sort(function (a, b) { return a - b; });
    var prev = 0;
    set.forEach(function (p) {
      if (p - prev > 1) out.push('<span class="gap" aria-hidden="true">…</span>');
      var far = Math.abs(p - cur) > 1 && p !== 1 && p !== pages ? 'pg-far' : '';
      out.push(p === cur ? '<span aria-current="page">' + p + '</span>' : link(p, p, far, 'Página ' + p));
      prev = p;
    });
    out.push(cur < pages ? link(cur + 1, icon('right'), '', 'Próxima página') : '<span class="dis" aria-hidden="true">' + icon('right') + '</span>');
    return '<nav class="pager" aria-label="Paginação">' + out.join('') + '</nav>';
  }

  /* ---------- início ---------- */
  function renderHome() {
    document.title = 'VE Shop | Perfumes e cosméticos importados';
    $('#q').value = '';
    var items = DATA.items;
    var cnt = function (fn) { return items.filter(fn).length; };
    var tiles = [
      ['Perfumes árabes', '#/c/perfumaria?colecao=arabes', cnt(function (i) { return i._arab; }), 'diamond', true],
      ['Perfumes femininos', '#/c/perfumaria?genero=Feminino', cnt(function (i) { return i._cat === 'perfumaria' && i.gender === 'Feminino'; })],
      ['Perfumes masculinos', '#/c/perfumaria?genero=Masculino', cnt(function (i) { return i._cat === 'perfumaria' && i.gender === 'Masculino'; })],
      ['Perfumes unissex', '#/c/perfumaria?genero=Unissex', cnt(function (i) { return i._cat === 'perfumaria' && i.gender === 'Unissex'; })],
      ['Body splash', '#/c/perfumaria?sub=Body%20Splash%20%26%20Col%C3%B4nia', cnt(function (i) { return i.sub === 'Body Splash & Colônia'; })],
      ['Maquiagem', '#/c/cosmeticos?sub=Maquiagens', cnt(function (i) { return i.sub === 'Maquiagens'; })],
      ['Skincare', '#/c/cosmeticos?sub=Skincare', cnt(function (i) { return i.sub === 'Skincare'; })]
    ];
    var promos = items.filter(function (i) { return i._old; }).sort(function (a, b) { return b._off - a._off || a._i - b._i; }).slice(0, 15);
    var arabs = items.filter(function (i) { return i._arab && i._p != null && i._cat === 'perfumaria'; }).slice(0, 15);
    var grid = items.slice(0, 15);
    var minArab = arabs.length ? Math.min.apply(null, arabs.map(function (i) { return i._p; })) : null;

    var rail = function (id, title, sub, list, more) {
      if (!list.length) return '';
      return '<section class="section wrap" aria-labelledby="' + id + '-t"><div class="sec-head"><div><h2 id="' + id + '-t">' + title + '</h2><p>' + sub + '</p></div><div style="display:flex;gap:10px;align-items:center"><a class="sec-link" href="' + more + '">Ver todos' + icon('right', 'i-sm') + '</a><div class="rail-nav"><button type="button" data-rail="' + id + '" data-dir="-1" aria-label="Anterior">' + icon('left') + '</button><button type="button" data-rail="' + id + '" data-dir="1" aria-label="Próximo">' + icon('right') + '</button></div></div></div>' +
        '<div class="rail" id="' + id + '">' + list.map(card).join('') + '</div></section>';
    };

    view.innerHTML =
      '<section class="hero"><div class="wrap hero-in"><div>' +
      '<h1>Perfumes importados com preço do Paraguai</h1>' +
      '<p>Árabes, grifes e cosméticos com estoque em Ciudad del Este. Monte seu pedido aqui e finalize com a loja pelo WhatsApp.</p>' +
      '<div class="hero-cta"><a class="btn btn-gold" href="#/c/perfumaria">Ver perfumes</a><a class="btn btn-ghost-l" href="#/como-comprar">Como comprar</a></div>' +
      '<div class="hero-facts"><span><b>' + items.length.toLocaleString('pt-BR') + '</b>produtos no catálogo</span>' +
      (minArab != null ? '<span><b>U$ ' + money(minArab) + '</b>árabes a partir de</span>' : '') +
      '<span><b>R$ ' + money(Number(CFG.cotacao)) + '</b>por dólar, referência</span></div>' +
      '</div><div class="hero-art"><img src="assets/logo-512.png" width="340" height="340" alt="" fetchpriority="high"></div></div></section>' +
      '<section class="section wrap" aria-labelledby="cat-t"><div class="sec-head"><h2 id="cat-t">Compre por categoria</h2></div><div class="tiles">' +
      tiles.filter(function (t) { return t[2] > 0; }).map(function (t) { return '<a class="tile' + (t[4] ? ' dark' : '') + '" href="' + t[1] + '">' + icon(t[3] || 'diamond') + '<span><b>' + t[0] + '</b><small>' + t[2] + ' ' + plural(t[2], 'produto', 'produtos') + '</small></span></a>'; }).join('') +
      '</div></section>' +
      rail('r-promo', 'Em promoção', 'Preços reduzidos enquanto durar o estoque.', promos, '#/c/todos?promo=1') +
      rail('r-arab', 'Perfumes árabes', 'Lattafa, Armaf, Maison Alhambra, Afnan e outras casas.', arabs, '#/c/perfumaria?colecao=arabes') +
      '<section class="section wrap" aria-labelledby="all-t"><div class="sec-head"><div><h2 id="all-t">Catálogo</h2><p>' + items.length + ' ' + plural(items.length, 'produto disponível', 'produtos disponíveis') + '</p></div><a class="sec-link" href="#/c/todos">Ver todos' + icon('right', 'i-sm') + '</a></div>' +
      '<div class="grid home-grid">' + grid.map(card).join('') + '</div>' +
      '<div class="home-more"><a class="btn btn-dark" href="#/c/todos">Ver todos os ' + items.length + ' produtos</a></div></section>';

    $$('[data-rail]', view).forEach(function (b) {
      b.addEventListener('click', function () {
        var r = document.getElementById(b.getAttribute('data-rail'));
        r.scrollBy({ left: r.clientWidth * 0.9 * Number(b.getAttribute('data-dir')), behavior: 'smooth' });
      });
    });
  }

  /* ---------- produto ---------- */
  function renderProduct(id) {
    var it = BY_ID[decodeURIComponent(id || '')];
    if (!it) return renderNotFound('Este produto não está mais no catálogo. Ele pode ter esgotado.');
    document.title = it.name + ' | VE Shop';
    var catUrl = listUrl(it._cat, {});
    var fav = isFav(it.id);
    var rel = DATA.items.filter(function (x) { return x !== it && it.brand && x.brand === it.brand; });
    if (rel.length < 5) rel = rel.concat(DATA.items.filter(function (x) { return x !== it && x.sub === it.sub && rel.indexOf(x) < 0; }));
    rel = rel.slice(0, 15);
    var consult = it._p == null;
    var buy = consult
      ? '<div class="pd-buy" style="grid-template-columns:1fr"><a class="btn btn-wa" target="_blank" rel="noopener" href="' + esc(waLink('Olá! Qual o preço do produto Cód: ' + it.code + ' (' + it.name + ')?')) + '">' + icon('wa') + 'Consultar preço pelo WhatsApp</a></div>'
      : '<div class="pd-buy"><div class="qty" role="group" aria-label="Quantidade"><button type="button" data-q="-1" aria-label="Diminuir quantidade">' + icon('minus') + '</button><input id="pdQty" type="number" min="1" max="99" value="1" inputmode="numeric" aria-label="Quantidade"><button type="button" data-q="1" aria-label="Aumentar quantidade">' + icon('plus') + '</button></div>' +
        '<button type="button" class="btn btn-gold" id="pdAdd">' + icon('bag') + 'Adicionar ao carrinho</button>' +
        '<a class="btn btn-wa" id="pdWa" target="_blank" rel="noopener" href="#">' + icon('wa') + 'Comprar pelo WhatsApp</a></div>';

    view.innerHTML = '<div class="wrap">' + crumbs([[CATS[it._cat], catUrl], [it.sub || 'Produto', it.sub ? listUrl(it._cat, { sub: [it.sub] }) : catUrl], [it.name, '']]) +
      '<div class="pd"><div class="pd-media">' + badgesHtml(it) + imgHtml(it, 600, true) + '</div>' +
      '<div class="pd-main">' + (it.brand ? '<a class="pd-brand" href="' + listUrl(it._cat, { marca: [it.brand] }) + '">' + esc(it.brand) + '</a>' : '') +
      '<h1>' + esc(it.name) + '</h1><div class="pd-meta"><span class="c-code">Cód: ' + esc(it.code) + '</span>' + (it.stock ? '<span class="b-stock">' + esc(it.stock) + '</span>' : '') + '</div>' +
      '<div class="pd-price">' + (it._off ? '<span class="b-sale" style="margin-bottom:8px">' + it._off + '% off</span>' : '') + priceHtml(it, true) +
      '<p class="pd-note">Cotação de referência US$ 1 = R$ ' + money(Number(CFG.cotacao)) + '. Valor final confirmado pelo WhatsApp.</p></div>' + buy +
      '<button type="button" class="pd-fav" data-fav="' + esc(it.id) + '" aria-pressed="' + fav + '">' + icon(fav ? 'heart-f' : 'heart') + '<span>' + (fav ? 'Salvo nos favoritos' : 'Salvar nos favoritos') + '</span></button>' +
      '<ul class="pd-info">' + (it.brand ? '<li><span>Marca</span><span>' + esc(it.brand) + '</span></li>' : '') +
      '<li><span>Categoria</span><span>' + esc(it.cat) + (it.sub ? ', ' + esc(it.sub) : '') + '</span></li>' +
      (it.gender ? '<li><span>Gênero</span><span>' + esc(it.gender) + '</span></li>' : '') +
      '<li><span>Compra</span><span>Pagamento, retirada ou entrega combinados pelo WhatsApp.</span></li></ul></div></div>' +
      '</div>' + (rel.length ? '<section class="section wrap" aria-labelledby="rel-t" style="padding-bottom:56px"><div class="sec-head"><div><h2 id="rel-t">' + (it.brand ? 'Mais de ' + esc(it.brand) : 'Produtos relacionados') + '</h2></div>' + (it.brand ? '<a class="sec-link" href="' + listUrl(it._cat, { marca: [it.brand] }) + '">Ver todos' + icon('right', 'i-sm') + '</a>' : '') + '</div><div class="rail" id="r-rel">' + rel.map(card).join('') + '</div></section>' : '');

    if (!consult) {
      var qi = $('#pdQty');
      var clamp = function () { var v = Math.max(1, Math.min(99, parseInt(qi.value, 10) || 1)); qi.value = v; return v; };
      var updWa = function () {
        var q = clamp(), p = it._p * q;
        $('#pdWa').href = waLink('Olá! Quero comprar:\n' + q + ' x ' + it.name + '\nCód: ' + it.code + '\nValor: U$ ' + money(p) + ' (R$ ' + money(toBrl(it._p) * q) + ')');
      };
      $$('[data-q]', view).forEach(function (b) { b.addEventListener('click', function () { qi.value = clamp() + Number(b.getAttribute('data-q')); updWa(); }); });
      qi.addEventListener('change', updWa);
      updWa();
      $('#pdAdd').addEventListener('click', function () { cartAdd(it.id, clamp()); toastAdded(it); });
    }
  }

  function renderFavs() {
    document.title = 'Favoritos | VE Shop';
    var list = favs.map(function (id) { return BY_ID[id]; }).filter(Boolean);
    view.innerHTML = '<div class="wrap">' + crumbs([['Favoritos', '']]) + '<div class="phead"><div class="phead-t"><h1>Favoritos</h1><span class="pcount">' + list.length + ' ' + plural(list.length, 'produto', 'produtos') + '</span></div></div>' +
      (list.length ? '<div class="grid" style="margin-bottom:56px">' + list.map(card).join('') + '</div>'
        : '<div class="empty" style="margin-bottom:56px"><h2>Nenhum favorito ainda</h2><p>Toque no coração de um produto para guardar aqui e comparar depois.</p><a class="btn btn-dark" href="#/c/perfumaria">Ver perfumes</a></div>') + '</div>';
  }
  function renderHowTo() {
    document.title = 'Como comprar | VE Shop';
    view.innerHTML = '<div class="wrap">' + crumbs([['Como comprar', '']]) + '<div class="phead"><div class="phead-t"><h1>Como comprar</h1></div></div>' +
      '<ol class="howto"><li><span class="n">1</span><h2>Escolha</h2><p>Navegue pelo catálogo, use os filtros e adicione os produtos ao carrinho.</p></li>' +
      '<li><span class="n">2</span><h2>Envie pelo WhatsApp</h2><p>No carrinho, informe nome e cidade e toque em Finalizar pelo WhatsApp. O pedido chega pronto para a loja.</p></li>' +
      '<li><span class="n">3</span><h2>Combine</h2><p>A loja confirma estoque e valor final e combina com você pagamento e retirada ou entrega.</p></li></ol>' +
      '<div class="empty" style="margin-bottom:56px"><h2>Dúvidas sobre um produto?</h2><p>Envie o código do produto e a loja responde com disponibilidade e preço.</p><a class="btn btn-wa" target="_blank" rel="noopener" href="' + esc(waLink('Olá! Tenho uma dúvida sobre um produto.')) + '">' + icon('wa') + 'Falar pelo WhatsApp</a></div></div>';
  }
  function renderNotFound(msg) {
    document.title = 'Página não encontrada | VE Shop';
    view.innerHTML = '<div class="wrap" style="padding:40px 16px 64px"><div class="empty"><h2>Página não encontrada</h2><p>' + esc(msg || 'O endereço não corresponde a nenhuma página do catálogo.') + '</p><a class="btn btn-dark" href="#/">Ir para o início</a></div></div>';
  }

  /* ---------- carrinho ---------- */
  var lastFocus = null;
  function showScrim(onClick) { var s = $('#scrim'); s.hidden = false; s.onclick = onClick; document.body.classList.add('lock'); }
  function hideScrim() { $('#scrim').hidden = true; document.body.classList.remove('lock'); }
  function openCart() {
    $('#toast').hidden = true;
    lastFocus = document.activeElement;
    renderCart();
    var d = $('#cart'); d.classList.add('open'); d.setAttribute('aria-hidden', 'false'); d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    $('#cartBtn').setAttribute('aria-expanded', 'true');
    showScrim(closeCart);
    setTimeout(function () { $('[data-close]', d).focus(); }, 30);
  }
  function closeCart() {
    var d = $('#cart'); if (!d.classList.contains('open')) return;
    d.classList.remove('open'); d.setAttribute('aria-hidden', 'true');
    $('#cartBtn').setAttribute('aria-expanded', 'false');
    hideScrim();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function cartTotals() {
    var usd = 0, brl = 0;
    cart.forEach(function (l) { var it = BY_ID[l.id]; if (it && it._p != null) { usd += it._p * l.qty; brl += toBrl(it._p) * l.qty; } });
    return { usd: Math.round(usd * 100) / 100, brl: Math.round(brl * 100) / 100 };
  }
  function renderCart() {
    var b = $('#cartBody');
    if (!cart.length) {
      b.innerHTML = '<div class="cart-empty">' + icon('bag') + '<h3>Carrinho vazio</h3><p>Adicione produtos para montar seu pedido.</p><button type="button" class="btn btn-dark" data-close>Continuar comprando</button></div>';
      return;
    }
    var t = cartTotals();
    b.innerHTML = '<ul class="ci-list">' + cart.map(function (l) {
      var it = BY_ID[l.id];
      var name = it ? it.name : l.name, code = it ? it.code : l.code;
      var fake = { name: name, img: it ? it.img : l.img, brand: '' };
      return '<li class="ci"><div class="ci-img">' + imgHtml(fake, 72) + '</div><div><a class="ci-name" href="#/p/' + encodeURIComponent(l.id) + '" data-close-nav>' + esc(name) + '</a><div class="ci-code">Cód: ' + esc(code) + (it && it._p != null ? ', U$ ' + money(it._p) + ' cada' : '') + '</div>' +
        (it && it._p != null ? '<div class="ci-row"><div class="qty sm" role="group" aria-label="Quantidade de ' + esc(name) + '"><button type="button" data-cq="-1" data-id="' + esc(l.id) + '" aria-label="Diminuir">' + icon('minus') + '</button><input type="number" min="1" max="99" value="' + l.qty + '" data-cqi="' + esc(l.id) + '" aria-label="Quantidade"><button type="button" data-cq="1" data-id="' + esc(l.id) + '" aria-label="Aumentar">' + icon('plus') + '</button></div><div class="ci-price">U$ ' + money(it._p * l.qty) + '<small>R$ ' + money(toBrl(it._p) * l.qty) + '</small></div></div>'
          : '<p class="ci-off">Indisponível no catálogo atual. Não entra no pedido.</p>') +
        '<button type="button" class="ci-rm" data-rm="' + esc(l.id) + '">' + icon('trash') + 'Remover</button></div></li>';
    }).join('') + '</ul>' +
      '<form class="cart-sum" id="checkout" novalidate><div class="tot"><span>Total</span><b>U$ ' + money(t.usd) + '</b></div><div class="tot-brl"><span>Em reais, cotação ' + money(Number(CFG.cotacao)) + '</span><strong>R$ ' + money(t.brl) + '</strong></div>' +
      '<div class="fld-row"><label class="fld">Seu nome<input name="nome" autocomplete="name" required value="' + esc(buyer.nome || '') + '"></label><label class="fld">Cidade<input name="cidade" autocomplete="address-level2" required value="' + esc(buyer.cidade || '') + '"></label></div>' +
      '<label class="fld">Observação<textarea name="obs" rows="2" placeholder="Ex.: retirada no sábado, presente">' + esc(buyer.obs || '') + '</textarea></label>' +
      '<p class="fld-err" id="ckErr" hidden>Informe seu nome e cidade para enviar o pedido.</p>' +
      '<button type="submit" class="btn btn-wa btn-block">' + icon('wa') + 'Finalizar pelo WhatsApp</button>' +
      '<p class="cart-note">Valores de referência. A loja confirma estoque, preço final, pagamento e entrega pelo WhatsApp.</p></form>';
    checkImgs(b);

    $('#checkout').addEventListener('input', function (e) {
      var fd = new FormData(e.currentTarget); buyer = { nome: fd.get('nome'), cidade: fd.get('cidade'), obs: fd.get('obs') }; store('ve_buyer', buyer);
    });
    $('#checkout').addEventListener('submit', function (e) {
      e.preventDefault();
      var fd = new FormData(e.target), nome = String(fd.get('nome') || '').trim(), cidade = String(fd.get('cidade') || '').trim(), obs = String(fd.get('obs') || '').trim();
      if (!nome || !cidade) { $('#ckErr').hidden = false; (nome ? e.target.cidade : e.target.nome).focus(); return; }
      var lines = cart.filter(function (l) { var it = BY_ID[l.id]; return it && it._p != null; }).map(function (l) {
        var it = BY_ID[l.id];
        return l.qty + ' x ' + it.name + '\nCód: ' + it.code + ' | U$ ' + money(it._p * l.qty) + ' (R$ ' + money(toBrl(it._p) * l.qty) + ')';
      });
      var tt = cartTotals();
      var msg = 'Olá! Quero fazer este pedido na ' + CFG.loja + ':\n\n' + lines.join('\n\n') +
        '\n\n*Total: U$ ' + money(tt.usd) + ' (R$ ' + money(tt.brl) + ')*\nCotação de referência: US$ 1 = R$ ' + money(Number(CFG.cotacao)) +
        '\n\nNome: ' + nome + '\nCidade: ' + cidade + (obs ? '\nObservação: ' + obs : '');
      window.open(waLink(msg), '_blank', 'noopener');
    });
  }
  function cartClick(e) {
    var t = e.target.closest('[data-cq],[data-rm],[data-close],[data-close-nav]');
    if (!t) return;
    if (t.hasAttribute('data-close')) return closeCart();
    if (t.hasAttribute('data-close-nav')) { closeCart(); return; }
    var id = t.getAttribute('data-id') || t.getAttribute('data-rm');
    var l = cart.find(function (x) { return x.id === id; });
    if (t.hasAttribute('data-rm')) { cart = cart.filter(function (x) { return x.id !== id; }); }
    else if (l) { l.qty = Math.max(1, Math.min(99, l.qty + Number(t.getAttribute('data-cq')))); }
    saveCart(); renderCart();
    var again = t.hasAttribute('data-rm') ? $('#cart [data-close]') : $('#cart [data-cq="' + t.getAttribute('data-cq') + '"][data-id="' + id + '"]');
    if (again) again.focus();
  }

  /* ---------- toast ---------- */
  var toastT;
  function toastAdded(it) {
    var t = $('#toast');
    t.innerHTML = icon('check') + '<span>Adicionado ao carrinho</span><button type="button" id="toastOpen">Ver carrinho</button>';
    t.hidden = false;
    $('#toastOpen').onclick = function () { t.hidden = true; openCart(); };
    clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 3500);
  }

  /* ---------- menu de categorias ---------- */
  function buildCats() {
    var html = Object.keys(CATS).map(function (slug) {
      var subs = facet(DATA.items.filter(function (i) { return i._cat === slug; }), 'sub');
      var total = 0; subs.forEach(function (n) { total += n; });
      if (!total) return '';
      return '<div class="cp-col"><h3><a href="' + listUrl(slug, {}) + '">' + CATS[slug] + '</a></h3>' +
        Array.from(subs).sort(function (a, b) { return a[0].localeCompare(b[0], 'pt-BR'); }).map(function (s) { return '<a class="cp-l" href="' + listUrl(slug, { sub: [s[0]] }) + '"><span>' + esc(s[0]) + '</span><span>' + s[1] + '</span></a>'; }).join('') +
        '<a class="cp-l" href="' + listUrl(slug, {}) + '"><span><b>Ver tudo em ' + CATS[slug] + '</b></span><span>' + total + '</span></a></div>';
    }).join('');
    var arabBrands = facet(DATA.items.filter(function (i) { return i._arab; }), 'brand');
    html += '<div class="cp-col"><h3><a href="#/c/perfumaria?colecao=arabes">Casas árabes</a></h3>' + Array.from(arabBrands).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 8).map(function (b) { return '<a class="cp-l" href="' + listUrl('perfumaria', { marca: [b[0]] }) + '"><span>' + esc(b[0]) + '</span><span>' + b[1] + '</span></a>'; }).join('') + '</div>';
    $('#catPanelIn').innerHTML = html;
  }
  function toggleCats() {
    var p = $('#catPanel'), open = p.hidden;
    p.hidden = !open; $('#catBtn').setAttribute('aria-expanded', open);
    if (open) { var a = $('a', p); if (a) a.focus(); }
  }
  function closeCats() { $('#catPanel').hidden = true; $('#catBtn').setAttribute('aria-expanded', 'false'); }

  /* ---------- eventos globais ---------- */
  /* imagens: a logo aparece por padrão e só some quando a foto carrega de verdade */
  function imgState(t, ok) {
    if (!t || t.tagName !== 'IMG' || !t.hasAttribute('data-fb')) return;
    var p = t.parentNode;
    if (ok && t.naturalWidth > 0) { p.classList.add('img-ok'); p.classList.remove('noimg'); }
    else { p.classList.add('noimg'); p.classList.remove('img-ok'); }
  }
  document.addEventListener('load', function (e) { imgState(e.target, true); }, true);
  document.addEventListener('error', function (e) { imgState(e.target, false); }, true);
  function checkImgs(root) {
    $$('img[data-fb]', root).forEach(function (t) { if (t.complete) imgState(t, t.naturalWidth > 0); });
  }
  document.addEventListener('click', function (e) {
    var add = e.target.closest('[data-add]');
    if (add) { e.preventDefault(); var it = BY_ID[add.getAttribute('data-add')]; cartAdd(it.id, 1); toastAdded(it); return; }
    var fb = e.target.closest('[data-fav]');
    if (fb) {
      e.preventDefault();
      var id = fb.getAttribute('data-fav'), on = toggleFav(id);
      $$('[data-fav="' + CSS.escape(id) + '"]').forEach(function (b) {
        b.setAttribute('aria-pressed', on);
        var u = $('use', b); if (u) u.setAttribute('href', on ? '#i-heart-f' : '#i-heart');
        if (b.classList.contains('fav')) b.setAttribute('aria-label', on ? 'Remover dos favoritos' : 'Salvar nos favoritos');
        var s = $('span', b); if (b.classList.contains('pd-fav') && s) s.textContent = on ? 'Salvo nos favoritos' : 'Salvar nos favoritos';
      });
      return;
    }
    if (!e.target.closest('#catPanel,#catBtn') && !$('#catPanel').hidden) closeCats();
  });
  $('#cart').addEventListener('click', cartClick);
  $('#cart').addEventListener('change', function (e) {
    var id = e.target.getAttribute('data-cqi'); if (!id) return;
    var l = cart.find(function (x) { return x.id === id; });
    if (l) { l.qty = Math.max(1, Math.min(99, parseInt(e.target.value, 10) || 1)); saveCart(); renderCart(); }
  });
  $('#cartBtn').addEventListener('click', openCart);
  $('#catBtn').addEventListener('click', toggleCats);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeCart(); closeFilters(); closeCats(); }
    if (e.key === 'Tab' && $('#cart').classList.contains('open')) {
      var f = $$('#cart a[href],#cart button,#cart input,#cart textarea').filter(function (x) { return x.offsetParent; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  $('#searchForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var q = $('#q').value.trim();
    var r = parseHash(), slug = r.parts[0] === 'c' && r.parts[1] ? r.parts[1] : 'todos';
    route.focusMain = true;
    location.hash = listUrl(q ? slug : 'todos', { q: q });
    $('#q').blur();
  });
  window.addEventListener('hashchange', function () { closeCart(); closeFilters(); route(); });

  /* ---------- início ---------- */
  function applyConfig() {
    $('#rateChip').textContent = 'R$ ' + money(Number(CFG.cotacao));
    $('#rateLong').textContent = 'Cotação de referência US$ 1 = R$ ' + money(Number(CFG.cotacao)) + ', confirmada no ato da compra';
    $('#rateShort').textContent = 'US$ 1 = R$ ' + money(Number(CFG.cotacao)) + ' (referência)';
    $$('[data-wa]').forEach(function (a) { a.href = waLink('Olá! Vim pelo site da ' + CFG.loja + '.'); });
    $$('[data-wa-label]').forEach(function (s) { s.textContent = waPhoneLabel(); });
    $$('[data-cidade]').forEach(function (s) { s.textContent = CFG.cidade; });
    if (CFG.instagram) {
      var li = $('#fInsta'); li.hidden = false;
      $('a', li).href = 'https://instagram.com/' + String(CFG.instagram).replace(/^@/, '');
      $('span', li).textContent = '@' + String(CFG.instagram).replace(/^@/, '');
    }
  }
  function showUpdated() {
    if (!DATA.updated) return;
    var d = new Date(DATA.updated); if (isNaN(d)) return;
    var opt = { timeZone: 'America/Sao_Paulo' };
    var date = d.toLocaleDateString('pt-BR', Object.assign({ day: '2-digit', month: '2-digit', year: 'numeric' }, opt));
    var time = d.toLocaleTimeString('pt-BR', Object.assign({ hour: '2-digit', minute: '2-digit' }, opt));
    $('#updated').textContent = 'Estoque atualizado em ' + date + ' às ' + time + '.';
  }

  updateCounts();
  Promise.all([
    fetchJson('data/config.json').catch(function () { return {}; }),
    fetchJson('data/products.json').catch(function () { return fetchJson('data/products.sample.json'); })
  ]).then(function (r) {
    Object.keys(r[0] || {}).forEach(function (k) { CFG[k] = r[0][k]; });
    prepare(r[1]);
    applyConfig(); showUpdated(); buildCats(); updateCounts();
    route();
  }).catch(function () {
    applyConfig();
    view.innerHTML = '<div class="wrap" style="padding:48px 16px 64px"><div class="empty"><h2>Catálogo indisponível no momento</h2><p>Não foi possível carregar a lista de produtos. Recarregue a página ou peça o catálogo pelo WhatsApp.</p><div class="hero-cta"><button type="button" class="btn btn-dark" onclick="location.reload()">Recarregar</button><a class="btn btn-wa" target="_blank" rel="noopener" href="' + esc(waLink('Olá! Gostaria de ver o catálogo.')) + '">' + icon('wa') + 'Pedir pelo WhatsApp</a></div></div></div>';
  });
})();
