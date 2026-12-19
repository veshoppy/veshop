import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mkdtemp, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseHTML } from 'linkedom';
import { parsePrice, parseCard, parseListing, scrapeList, collect, shouldSave, save, listUrl, CATEGORIES } from './scrape.mjs';
import { deriveGender, deriveBrand, assignBrands } from './brand.mjs';

const fx = (f) => readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8');
const noDelay = async () => {};
const quiet = () => { const l = console.log, w = console.warn; console.log = console.warn = () => {}; return () => { console.log = l; console.warn = w; }; };

test('parsePrice converte formatos', () => {
  assert.equal(parsePrice('U$ 43,00'), 43);
  assert.equal(parsePrice('U$ 1.234,50'), 1234.5);
  assert.equal(parsePrice('U$ 43.00'), 43);
  assert.equal(parsePrice('U$ 1.234'), 1234);
  assert.equal(parsePrice(''), null);
});

test('parse de card normal, promocao, sem preco e selo extra', () => {
  const { cards } = parseListing(fx('perfumaria_p1.html'));
  assert.equal(cards.length, 4);
  const [normal, promo, semPreco, selo] = cards;
  assert.deepEqual(normal, {
    id: '1477306', code: '1477306', name: 'Perfume Masculino Armaf Club de Nuit Intense Man EDP 200 ml',
    usd: 43, usd_old: null, stock: 'Em estoque', badges: [],
    img: 'https://resource.megaeletronicos.com/uploads/Product/new/1/4/7/7/3/0/147730/1746457689_1746457689.webp',
    url: 'https://megaeletronicos.com/producto/1477306/slug-1477306',
  });
  assert.equal(promo.usd, 20.9);
  assert.equal(promo.usd_old, 24.75);
  assert.ok(!promo.img.includes('?'));
  assert.equal(semPreco.usd, null);
  assert.equal(semPreco.usd_old, null);
  assert.equal(semPreco.img, 'https://megaeletronicos.com/uploads/Product/new/1/6/7/9/7/4/167974/1793641107_1793641107.webp');
  assert.equal(semPreco.name, 'Desodorante em Barra Medicube Fresh That Lasts Vanilla & Pistachio de 83g');
  assert.equal(selo.stock, 'Em estoque');
  assert.deepEqual(selo.badges, ['Mega Ofertas de Natal']);
  assert.equal(selo.usd, 1234.5);
  assert.ok(selo.img.endsWith('1751915450_1751915450.webp'));
});

test('card sem selo usa .product-card-list-stock', () => {
  const { document } = parseHTML('<a class="p-card" href="/producto/9/x"><h3 class="p-title">X</h3><span class="product-card-list-stock">Últimas unidades em estoque</span></a>');
  assert.equal(parseCard(document.querySelector('a')).stock, 'Últimas unidades em estoque');
});

test('paginacao para na pagina vazia e em erro', async () => {
  const pages = { 1: fx('perfumaria_p1.html'), 2: fx('perfumaria_p2.html'), 3: fx('empty.html'), 4: fx('perfumaria_p1.html') };
  const calls = [];
  const restore = quiet();
  const r = await scrapeList((p) => p, { fetchHtml: async (p) => { calls.push(p); return pages[p]; }, delay: noDelay });
  const r2 = await scrapeList((p) => p, { fetchHtml: async (p) => { if (p === 2) throw new Error('HTTP 500'); return pages[p]; }, delay: noDelay });
  const r3 = await scrapeList((p) => p, { fetchHtml: async () => '', delay: noDelay });
  restore();
  assert.deepEqual(calls, [1, 2, 3]);
  assert.equal(r.items.length, 5); // repetido na p2 nao conta duas vezes
  assert.equal(r2.items.length, 4);
  assert.equal(r3.items.length, 0);
});

test('limite de seguranca de paginas', async () => {
  let n = 0;
  const restore = quiet();
  await scrapeList((p) => p, { fetchHtml: async (p) => { n++; return `<a class="p-card" href="/producto/${p}/x"></a>`; }, delay: noDelay, maxPages: 7 });
  restore();
  assert.equal(n, 7);
});

test('collect: subcategorias, descoberta por parent_id, Outros e dedupe', async () => {
  const routes = {
    [listUrl(CATEGORIES[0], 1)]: fx('perfumaria_p1.html'),
    [listUrl(CATEGORIES[0], 2)]: fx('perfumaria_p2.html'),
    [listUrl(CATEGORIES[0], 1, 180101)]: fx('perfumaria_sub_masc_p1.html'),
    [listUrl(CATEGORIES[1], 1)]: fx('cosmeticos_p1.html'),
    [listUrl(CATEGORIES[1], 1, 180777)]: fx('cosmeticos_sub_corpo_p1.html'),
  };
  const requested = [];
  const restore = quiet();
  const { items, counts } = await collect({ fetchHtml: async (u) => { requested.push(u); return routes[u] ?? fx('empty.html'); }, delay: noDelay });
  restore();
  const byId = Object.fromEntries(items.map((i) => [i.id, i]));
  assert.equal(items.length, new Set(items.map((i) => i.id)).size);
  assert.deepEqual(counts, { Perfumaria: 5, 'Cosméticos': 3 });
  assert.equal(byId['1477306'].sub, 'Perfume Masculino');
  assert.equal(byId['1532227'].sub, 'Outros');
  assert.equal(byId['2000002'].sub, 'Cuidados & Higiene Corporal');
  assert.equal(byId['2000002'].cat, 'Cosméticos');
  assert.equal(byId['2000001'].brand, 'Pantene');
  assert.ok(requested.includes(listUrl(CATEGORIES[1], 1, 180777)));
  // link do menu do topo (cosmeticos 401) na pagina de perfumaria nao vira subcategoria de perfumaria
  assert.ok(!requested.includes(listUrl(CATEGORIES[0], 1, 401)));
  const keys = ['id', 'code', 'name', 'cat', 'sub', 'brand', 'gender', 'usd', 'usd_old', 'stock', 'badges', 'img', 'url'];
  for (const it of items) assert.deepEqual(Object.keys(it), keys);
});

test('genero a partir do nome', () => {
  assert.equal(deriveGender('Perfume Masculino Armaf Club de Nuit'), 'Masculino');
  assert.equal(deriveGender('Body Splash Feminino Victoria\'s Secret'), 'Feminino');
  assert.equal(deriveGender('Perfume Unissex Lattafa Emeer'), 'Unissex');
  assert.equal(deriveGender('Perfume Infantil Disney Frozen'), 'Infantil');
  assert.equal(deriveGender('Kit Perfume Masculino Lattafa + Perfume Feminino'), 'Masculino');
  assert.equal(deriveGender('Afnan Rue Broca Luminus Pour Femme'), 'Feminino');
  assert.equal(deriveGender('Desodorante em Barra Medicube'), null);
});

test('marca a partir do nome', () => {
  assert.equal(deriveBrand('Perfume Masculino Carolina Herrera 212 Vip Black EDP 100 ml'), 'Carolina Herrera');
  assert.equal(deriveBrand('Body Splash Feminino Victoria’s Secret Bare Vanilla'), "Victoria's Secret");
  assert.equal(deriveBrand('Perfume Unissex Al Wataniah Amnia EDP 100 ml'), 'Al Wataniah');
  assert.equal(deriveBrand('Desodorante em Barra Medicube Fresh That Lasts'), 'Medicube');
  assert.equal(deriveBrand('Perfume Masculino Mini Brand Collection No. 314'), 'Brand Collection');
  assert.equal(deriveBrand('Perfume Feminino Marca Desconhecida X'), null);
  const items = assignBrands(['Zeta Alpha', 'Zeta Beta', 'Zeta Gama', 'Omega Uno'].map((n) => ({ name: `Perfume Feminino ${n} EDP` })));
  assert.deepEqual(items.map((i) => i.brand), ['Zeta', 'Zeta', 'Zeta', null]);
});

test('protecao de 60%', async () => {
  assert.equal(shouldSave(60, 100), true);
  assert.equal(shouldSave(59, 100), false);
  assert.equal(shouldSave(10, 0), true);
  assert.equal(shouldSave(0, 0), false);
  const dir = await mkdtemp(path.join(tmpdir(), 'veshop-'));
  const file = path.join(dir, 'products.json');
  await writeFile(file, JSON.stringify({ count: 100, items: [] }));
  const restore = quiet(); const err = console.error; console.error = () => {};
  const mk = (n) => Array.from({ length: n }, (_, i) => ({ id: String(i) }));
  const r1 = await save(mk(50), {}, { dir });
  const after1 = JSON.parse(await readFile(file, 'utf8')).count;
  const r2 = await save(mk(80), { Perfumaria: 80 }, { dir });
  console.error = err; restore();
  assert.equal(r1, false);
  assert.equal(after1, 100);
  assert.equal(r2, true);
  const saved = JSON.parse(await readFile(file, 'utf8'));
  assert.equal(saved.count, 80);
  assert.match(saved.updated, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d-03:00$/);
  const meta = JSON.parse(await readFile(path.join(dir, 'meta.json'), 'utf8'));
  assert.equal(meta.counts.Perfumaria, 80);
});

test('preview anterior nao bloqueia a primeira coleta real', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'veshop-'));
  await writeFile(path.join(dir, 'products.json'), JSON.stringify({ preview: true, count: 1000, items: [] }));
  const restore = quiet();
  const ok = await save([{ id: '1' }], {}, { dir });
  restore();
  assert.equal(ok, true);
});
