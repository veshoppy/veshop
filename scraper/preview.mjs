// Gera um products.json de PREVIEW a partir de docs/mega_sample_page1.txt (sem rede).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parsePrice, finalize, isoBrasilia, DATA_DIR } from './scrape.mjs';
import { assignBrands } from './brand.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const IMG = 'https://resource.megaeletronicos.com/uploads/Product/new/';
const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function subFromName(name, gender) {
  if (/^body splash|col[oô]nia/i.test(name)) return 'Body Splash & Colônia';
  if (/^perfume capilar/i.test(name)) return 'Perfume Capilar';
  if (/^(kit )?perfume/i.test(name) && gender) return `Perfume ${gender}`;
  return 'Outros';
}

export function parseSample(text) {
  return text.split('\n').filter((l) => l && !l.startsWith('#')).map((line) => {
    const [id, code, name, prices, img] = line.split('|');
    const vals = prices ? prices.split('>').map(parsePrice) : [];
    const base = { id, code, name, stock: 'Em estoque', badges: [], img: IMG + img,
      url: `https://megaeletronicos.com/producto/${id}/${slug(name)}`,
      usd: vals.length ? vals[vals.length - 1] : null, usd_old: vals.length > 1 ? vals[0] : null };
    const item = finalize(base, 'Perfumaria', null);
    item.sub = subFromName(name, item.gender);
    return item;
  });
}

const text = await readFile(path.resolve(HERE, '../docs/mega_sample_page1.txt'), 'utf8');
const items = assignBrands(parseSample(text));
await mkdir(DATA_DIR, { recursive: true });
const updated = isoBrasilia();
await writeFile(path.join(DATA_DIR, 'products.json'),
  JSON.stringify({ preview: true, updated, source: 'megaeletronicos.com', count: items.length, items }, null, 1));
await writeFile(path.join(DATA_DIR, 'meta.json'),
  JSON.stringify({ preview: true, updated, counts: { Perfumaria: items.length, total: items.length }, duration_s: 0 }, null, 2) + '\n');
console.log(`Preview gravado com ${items.length} itens`);
