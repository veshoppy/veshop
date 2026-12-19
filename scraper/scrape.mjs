// Coleta perfumes e cosmeticos da Mega Eletronicos e grava site/data/products.json.
import { parseHTML } from 'linkedom';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { deriveGender, assignBrands } from './brand.mjs';

const BASE = 'https://megaeletronicos.com';
const HERE = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.resolve(HERE, '../site/data');
const MAX_PAGES = 120;
const MIN_RATIO = 0.6;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export const CATEGORIES = [
  { cat: 'Perfumaria', slug: 'perfumaria', id: 18, subs: {
    7120272: 'Body Splash & Colônia', 7120310: 'Perfume Capilar', 180102: 'Perfume Feminino',
    180103: 'Perfume Infantil', 180101: 'Perfume Masculino', 180106: 'Perfume Unissex' } },
  { cat: 'Cosméticos', slug: 'cosmeticos', id: 17, subs: {
    1804: 'Capilar', 401: 'Maquiagens', 180503: 'Skincare' } },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clean = (s) => (s || '').replace(/\s*[\u2013\u2014]\s*/g, ' - ').replace(/\s+/g, ' ').trim();
export const randomDelay = () => sleep(1500 + Math.random() * 1500);

// Fetch real com User-Agent de navegador e 3 tentativas com backoff exponencial.
export async function httpFetch(url, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { headers: {
        'User-Agent': UA,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'pt-BR,pt;q=0.9,es;q=0.8,en;q=0.7',
      }, signal: AbortSignal.timeout(30000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      if (i >= tries) throw err;
      const wait = 2000 * 2 ** (i - 1);
      console.warn(`  falha em ${url} (${err.message}), nova tentativa em ${wait / 1000}s`);
      await sleep(wait);
    }
  }
}

// "U$ 1.234,50" -> 1234.5 ; "U$ 43.00" -> 43
export function parsePrice(text) {
  let s = (text || '').replace(/[^\d.,]/g, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (!/^\d+\.\d{1,2}$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

const absNoQuery = (u) => {
  try { const x = new URL(u, BASE); x.search = ''; x.hash = ''; return x.href; } catch { return null; }
};

export function parseCard(a) {
  const href = a.getAttribute('href') || '';
  const id = (href.match(/\/producto\/(\d+)/) || [])[1];
  if (!id) return null;
  const imgEl = a.querySelector('img');
  const src = imgEl && ['data-src', 'data-lazy-src', 'src'].map((k) => imgEl.getAttribute(k))
    .find((v) => v && !v.startsWith('data:'));
  const meta = clean(a.querySelector('.product-card-meta')?.textContent || a.textContent);
  const code = (meta.match(/C[óo]d\.?:?\s*([\w-]+)/i) || [])[1] || id;

  const badgeTexts = [...a.querySelectorAll('.product-card-badges-top span')].map((s) => clean(s.textContent)).filter(Boolean);
  const stockBadge = badgeTexts.find((t) => /estoque/i.test(t));
  const stock = stockBadge || clean(a.querySelector('.product-card-list-stock')?.textContent) || 'Em estoque';
  const badges = [...new Set(badgeTexts.filter((t) => t !== stockBadge))];

  const usdVals = [...a.querySelectorAll('.product-card-price-col span')]
    .map((s) => clean(s.textContent)).filter((t) => /^U\$/i.test(t)).map(parsePrice).filter((n) => n !== null);
  const [usd, usd_old] = usdVals.length >= 2 ? [usdVals[1], usdVals[0]] : [usdVals[0] ?? null, null];

  const name = clean(a.querySelector('h3.p-title, .p-title')?.textContent);
  return { id, code, name, usd, usd_old, stock, badges, img: src ? absNoQuery(src) : null, url: absNoQuery(href) };
}

export function parseListing(html) {
  const { document } = parseHTML(html || '<html></html>');
  const cards = [...document.querySelectorAll('a.p-card')].map(parseCard).filter(Boolean);
  const subLinks = [];
  for (const a of document.querySelectorAll('a[href*="parent_id"]')) {
    const href = a.getAttribute('href') || '';
    const m = href.match(/parent_id=(\d+)/);
    const name = clean(a.textContent).replace(/\s*\(\d+\)$/, '');
    if (m && name && !subLinks.some((s) => s.id === m[1])) subLinks.push({ id: m[1], name, href });
  }
  return { cards, subLinks };
}

export const listUrl = (c, page, subId) =>
  `${BASE}/producto/categoria/${c.slug}/${c.id}?${subId ? `parent_id=${subId}&` : ''}page=${page}`;

// Percorre uma lista paginada ate pagina sem cards, erro, resposta vazia ou repeticao.
export async function scrapeList(urlFor, { fetchHtml = httpFetch, delay = randomDelay, maxPages = MAX_PAGES, label = '' } = {}) {
  const items = [];
  const seen = new Set();
  let subLinks = [];
  for (let page = 1; page <= maxPages; page++) {
    if (page > 1) await delay();
    let html;
    try { html = await fetchHtml(urlFor(page)); } catch (err) {
      console.warn(`  ${label} p${page}: parou (${err.message})`);
      break;
    }
    const parsed = parseListing(html);
    if (page === 1) subLinks = parsed.subLinks;
    const fresh = parsed.cards.filter((c) => !seen.has(c.id));
    if (!fresh.length) break;
    fresh.forEach((c) => { seen.add(c.id); items.push(c); });
  }
  console.log(`  ${label}: ${items.length} itens`);
  return { items, subLinks };
}

export function finalize(item, cat, sub) {
  return { id: item.id, code: item.code, name: item.name, cat, sub: sub || 'Outros', brand: null,
    gender: deriveGender(item.name), usd: item.usd, usd_old: item.usd_old, stock: item.stock,
    badges: item.badges || [], img: item.img, url: item.url };
}

export async function collect({ fetchHtml = httpFetch, delay = randomDelay, categories = CATEGORIES } = {}) {
  const byId = new Map();
  const counts = {};
  for (const c of categories) {
    console.log(`Categoria ${c.cat}`);
    await delay();
    const main = await scrapeList((p) => listUrl(c, p), { fetchHtml, delay, label: c.cat });
    const subs = { ...c.subs };
    // So aceita links de subcategoria da propria categoria (o menu do topo traz links de outras).
    for (const s of main.subLinks) {
      if (!subs[s.id] && s.href.includes(`/categoria/${c.slug}/${c.id}`)) subs[s.id] = s.name;
    }
    const subOf = new Map();
    const inMain = new Set(main.items.map((m) => m.id));
    for (const [subId, subName] of Object.entries(subs)) {
      await delay();
      const r = await scrapeList((p) => listUrl(c, p, subId), { fetchHtml, delay, label: `${c.cat} > ${subName}` });
      for (const it of r.items) {
        if (!subOf.has(it.id)) subOf.set(it.id, subName);
        if (!inMain.has(it.id)) { inMain.add(it.id); main.items.push(it); }
      }
    }
    let n = 0;
    for (const it of main.items) {
      if (byId.has(it.id)) continue;
      byId.set(it.id, finalize(it, c.cat, subOf.get(it.id)));
      n++;
    }
    counts[c.cat] = n;
  }
  return { items: assignBrands([...byId.values()]), counts };
}

export const shouldSave = (newCount, prevCount) =>
  newCount > 0 && (!prevCount || newCount >= MIN_RATIO * prevCount);

// Horario de Brasilia (UTC-3, sem horario de verao desde 2019).
export function isoBrasilia(d = new Date()) {
  return new Date(d.getTime() - 3 * 3600e3).toISOString().replace(/\.\d{3}Z$/, '-03:00');
}

async function readJson(file) {
  try { return JSON.parse(await readFile(file, 'utf8')); } catch { return null; }
}

export async function save(items, counts, { dir = DATA_DIR, started = Date.now(), now = new Date() } = {}) {
  const prev = await readJson(path.join(dir, 'products.json'));
  const prevCount = prev && !prev.preview ? prev.count : 0;
  if (!shouldSave(items.length, prevCount)) {
    console.error(`Coletados ${items.length} itens, menos de 60% dos ${prevCount} anteriores. Arquivo mantido.`);
    return false;
  }
  await mkdir(dir, { recursive: true });
  const updated = isoBrasilia(now);
  const data = { updated, source: 'megaeletronicos.com', count: items.length, items };
  await writeFile(path.join(dir, 'products.json'), JSON.stringify(data));
  const meta = { updated, counts: { ...counts, total: items.length }, duration_s: Math.round((Date.now() - started) / 1000) };
  await writeFile(path.join(dir, 'meta.json'), JSON.stringify(meta, null, 2) + '\n');
  console.log(`Gravados ${items.length} produtos em ${dir}`);
  return true;
}

async function main() {
  const started = Date.now();
  const { items, counts } = await collect();
  console.log('Contagem por categoria:', counts);
  if (!(await save(items, counts, { started }))) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => { console.error('Erro fatal:', err); process.exit(1); });
}
