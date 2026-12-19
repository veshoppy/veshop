// Heuristica de genero e marca a partir do nome do produto.

const GENDER_WORDS = [
  [/\binfantil\b|\bkids?\b/i, 'Infantil'],
  [/\bunissex\b|\bunisex\b/i, 'Unissex'],
  [/\bfeminin[oa]\b/i, 'Feminino'],
  [/\bmasculin[oa]\b/i, 'Masculino'],
];
const GENDER_HINTS = [
  [/\b(pour femme|for her|woman|women|femme)\b/i, 'Feminino'],
  [/\b(pour homme|for him|man|men|homme)\b/i, 'Masculino'],
];

export function deriveGender(name = '') {
  // A palavra explicita que aparece primeiro decide (ex.: "Kit Perfume Masculino ... + Perfume Capilar").
  let best = null;
  for (const [re, g] of GENDER_WORDS) {
    const m = name.match(re);
    if (m && (best === null || m.index < best.index)) best = { index: m.index, g };
  }
  if (best) return best.g;
  for (const [re, g] of GENDER_HINTS) if (re.test(name)) return g;
  return null;
}

// Marcas conhecidas (perfumaria arabe, importados e cosmeticos comuns no Paraguai).
export const KNOWN_BRANDS = [
  'Brand Collection', 'Lattafa', 'Armaf', 'Al Wataniah', 'Maison Alhambra', 'French Avenue', 'Rasasi',
  'Afnan', 'Al Haramain', 'Ajmal', 'Swiss Arabian', 'Fragrance World', 'Paris Corner', 'Emper',
  'Zimaya', 'Asdaaf', 'Orientica', 'Arabiyat', 'Khadlaj', 'Nabeel', 'Ard Al Zaafaran', 'Gulf Orchid',
  'Mirada', 'Grandeur', 'Riiffs', 'Pendora Scents', 'Le Falcone', 'Dumont', 'Milestone', 'Nusuk',
  'Carolina Herrera', "Victoria's Secret", 'Britney Spears', 'Paco Rabanne', 'Rabanne', 'Calvin Klein',
  'Hugo Boss', 'Giorgio Armani', 'Armani', 'Dolce & Gabbana', 'Jean Paul Gaultier', 'Yves Saint Laurent',
  'Ralph Lauren', 'Tommy Hilfiger', 'Antonio Banderas', 'Shakira', 'Ariana Grande', 'Paris Hilton',
  'Lancôme', 'Lancome', 'Dior', 'Chanel', 'Givenchy', 'Versace', 'Prada', 'Montblanc', 'Azzaro',
  'Burberry', 'Bvlgari', 'Bulgari', 'Gucci', 'Guess', 'Lacoste', 'Moschino', 'Mugler', 'Kenzo',
  'Issey Miyake', 'Valentino', 'Diesel', 'Davidoff', 'Cacharel', 'Hermès', 'Hermes', 'Benetton',
  'Nautica', 'Halloway', 'Jacques Bogart', 'Ferrari', 'Bentley', 'Jaguar', 'Mercedes-Benz',
  'Bath & Body Works', 'Abercrombie & Fitch', 'Hollister', 'Natura', 'Boticário', 'Disney',
  'Medicube', 'CeraVe', 'Cerave', 'La Roche-Posay', 'Neutrogena', 'Nivea', 'Dove', 'Rexona',
  "L'Oréal", "L'Oreal", 'Maybelline', 'Revlon', 'Ruby Rose', 'Vult', 'Max Love', 'Mac', 'Fenty Beauty',
  'Elf', 'e.l.f.', 'NYX', 'Bioderma', 'The Ordinary', 'Cosrx', 'Some By Mi', 'Anua', 'Skin1004',
  'Beauty of Joseon', 'Garnier', 'Pantene', 'Elseve', 'Kérastase', 'Kerastase', 'Wella', 'Schwarzkopf',
  'Redken', 'Lola Cosmetics', 'Salon Line', 'Truss', 'Olaplex', 'Moroccanoil', 'Inoar', 'Haskell',
  'Babaçu', 'Johnson', "Johnson's", 'Eucerin', 'Vichy', 'Avène', 'Avene', 'Banana Boat', 'Hawaiian Tropic',
];

const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`´]/g, "'").toLowerCase();
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const CANON = new Map();
for (const b of KNOWN_BRANDS) {
  const key = norm(b);
  if (!CANON.has(key)) CANON.set(key, b === 'Lancome' ? 'Lancôme' : b);
}
const BRAND_RE = new RegExp(`(^|[^a-z0-9])(${[...CANON.keys()].sort((a, b) => b.length - a.length).map(esc).join('|')})(?=$|[^a-z0-9])`, 'g');

// Prefixos de tipo removidos antes do fallback por frequencia.
const TYPE_PREFIX = /^(kit\s+)?(perfume capilar|perfume|body splash|body mist|colonia|agua de colonia|desodorante( em barra| spray| roll on)?|hair mist|locao|creme)(\s+(feminino|masculino|unissex|infantil))?\s+/i;
const STOP = new Set(['al', 'la', 'le', 'the', 'de', 'mini', 'set', 'kit', 'eau', 'edp', 'edt', 'new', 'el', 'des', 'du', 'for', 'pour', 'no.', 'n']);

function knownBrand(name) {
  BRAND_RE.lastIndex = 0;
  const m = BRAND_RE.exec(norm(name));
  return m ? CANON.get(m[2]) : null;
}

export function firstToken(name) {
  const rest = norm(name).replace(TYPE_PREFIX, '');
  if (rest === norm(name)) return null; // sem prefixo de tipo reconhecido, nao arrisca
  const tok = rest.split(/\s+/)[0];
  return tok && tok.length > 2 && !STOP.has(tok) && /^[a-z]/.test(tok) ? tok : null;
}

// brands: marca conhecida em qualquer posicao do nome; senao, primeiro token apos o prefixo
// se ele se repetir em pelo menos 3 produtos (indicio forte de marca). Caso contrario, null.
export function assignBrands(items) {
  const freq = new Map();
  for (const it of items) {
    if (knownBrand(it.name)) continue;
    const t = firstToken(it.name);
    if (t) freq.set(t, (freq.get(t) || 0) + 1);
  }
  for (const it of items) {
    let b = knownBrand(it.name);
    if (!b) {
      const t = firstToken(it.name);
      if (t && freq.get(t) >= 3) {
        const orig = it.name.split(/\s+/).find((w) => norm(w) === t);
        b = orig || t[0].toUpperCase() + t.slice(1);
      }
    }
    it.brand = b || null;
  }
  return items;
}

export const deriveBrand = (name) => knownBrand(name);
