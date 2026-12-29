import labels from './productSearchLabels.json' with { type: 'json' };

// Shared by the three public search endpoints. No manual filter state is read here.
const normalize = (value) => String(value ?? '').normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').toUpperCase()
  .replace(/[º°]/g, '').replace(/[^\p{L}\p{N}+]+/gu, ' ').trim();

const aliases = new Map();
const add = (column, codes, names, strict = false) => {
  for (const name of names) {
    const key = normalize(name);
    if (!key) continue;
    const entry = aliases.get(key) ?? { fields: new Map(), strict: false };
    const values = entry.fields.get(column) ?? new Set();
    codes.forEach(code => values.add(code));
    entry.fields.set(column, values);
    entry.strict ||= strict;
    aliases.set(key, entry);
  }
};

for (const [column, codes] of Object.entries(labels)) {
  for (const [code, names] of Object.entries(codes)) {
    add(column, [code], names, ['uso', 'mantenimiento'].includes(column));
  }
}

for (const [code, name] of Object.entries({
  ARE: 'Arena', BAS: 'Bassari', FLA: 'Flamenco', HAR: 'Harbour', CJM: 'CJM'
})) add('codmarca', [code], [code, name]);

// Special searches use actual classifications, never a partial match of a name.
add('uso', ['IMO'], ['IMO', 'marítimo', 'marítima', 'uso marítimo', 'naval', 'marine', 'maritime', 'IMO certified', 'certification IMO',
  'barco', 'barcos', 'embarcación', 'embarcaciones', 'buque', 'buques', 'yate', 'yates', 'velero', 'veleros', 'crucero', 'cruceros', 'náutico', 'náutica', 'náuticos', 'náuticas', 'marino', 'marina', 'marinos', 'marinas', 'mar', 'alta mar', 'uso en el mar',
  'boat', 'boats', 'ship', 'ships', 'yacht', 'yachts', 'sailboat', 'sailboats', 'vessel', 'vessels', 'nautical', 'sea', 'seafaring', 'cruise ship', 'cruise ships',
  'bateau', 'bateaux', 'navire', 'navires', 'voilier', 'voiliers', 'embarcation', 'embarcations', 'nautique', 'nautiques', 'marin', 'marins', 'mer', 'paquebot', 'paquebots', 'croisière', 'croisières'], true);
add('uso', ['FR'], ['FR', 'ignífugo', 'ignífuga', 'ignífugos', 'ignífugas', 'resistente al fuego', 'flame retardant', 'fire retardant', 'fire resistant', 'ignifugé', 'ignifugée', 'ignifugés', 'ignifugées', 'ignifuge'], true);
add('mantenimiento', ['EASYCLEAN', 'EASY CLEAN'], ['EASYCLEAN', 'EASY CLEAN', 'fácil de limpiar', 'fácil limpieza', 'limpieza fácil', 'easy to clean', 'facile à nettoyer', 'nettoyage facile'], true);
add('mantenimiento', ['LAVABLE'], ['lavable', 'lavables', 'washable'], true);
// Match complete outdoor expressions before individual words, retaining other search terms.
add('uso', ['OUTDOOR', 'OUTDOOR-INDOOR'], ['outdoor','outdoors','exterior','exteriores','extérieur','extérieurs','extérieure','extérieures','terraza','terrazas','jardín','jardines','patio','patios','garden','terrace','terrasse','terrasses','jardin','jardins','outdoor indoor','indoor outdoor'], true);
add('uso', ['INDOOR', 'OUTDOOR-INDOOR'], ['indoor','indoors','interior','interiores','intérieur','intérieurs','intérieure','intérieures'], true);
add('uso', ['CORTINA', 'CORTINAS'], ['cortina', 'cortinas', 'curtain', 'curtains', 'rideau', 'rideaux'], true);
add('uso', ['TAPICERIA', 'TAPICERIA DECORATIVA'], ['tapicería', 'upholstery', 'ameublement'], true);
add('tipo', ['BLACKOUT', 'FOSCURIT'], ['blackout', 'foscurit', 'opaco', 'occultant']);
add('tipo', ['WALLPAPER', 'PAPEL PINTADO', 'PAPEL PARED'], ['wallpaper', 'papel pintado', 'papel pared', 'papier peint']);
add('colorprincipal', ['GRIS'], ['gray']);
add('uso', ['ALFOMBRAS'], ['alfombra', 'alfombras', 'rug', 'rugs', 'carpet', 'carpets', 'tapis'], true);
add('uso', ['100% OPACIDAD'], ['100% opacidad', '100% opacity', '100% opacité'], true);
add('uso', ['90% OPACIDAD'], ['90% opacidad', '90% opacity', '90% opacité'], true);
add('mantenimiento', ['LAVAR A 30º DELICADO'], ['lavar a 30 delicado', 'wash at 30 delicate', 'lavage à 30 délicat'], true);
add('mantenimiento', ['LAVAR A 30º MUY DELICADO'], ['lavar a 30 muy delicado', 'wash at 30 very delicate', 'lavage à 30 très délicat'], true);
add('mantenimiento', ['LAVAR A 90º'], ['lavar a 90', 'wash at 90', 'lavage à 90'], true);
add('tipo', ['TERCIOPELO', 'TERCIOPLEO', 'TERCIOPELO FR'], ['terciopelo', 'velvet', 'velours']);
add('tipo', ['VISILLO', 'VISILLO FR'], ['visillo', 'voile']);
add('estilo', ['RAYAS', 'RAYA'], ['rayas', 'raya', 'stripe', 'stripes', 'rayure', 'rayures']);
add('estilo', ['CUADROS'], ['cuadros', 'checks', 'checkered', 'carreaux']);

add('colorprincipal', ['AZUL'], ['azules','bleus','bleues','blues']);
add('colorprincipal', ['VERDE'], ['verdes','verts','vertes','greens']);
add('colorprincipal', ['ROJO'], ['roja','rojos','rojas','rouges','reds']);
add('colorprincipal', ['BLANCO'], ['blanca','blancos','blancas','blancs','blanches']);
add('tipo', ['TERCIOPELO','TERCIOPLEO','TERCIOPELO FR'], ['terciopelos']);
// Color morphology: explicit language-specific irregular forms, plus regular
// Spanish plurals and gender variants from canonical catalog colors.
for (const code of Object.keys(labels.colorprincipal)) {
  const key = normalize(code);
  const forms = [/[AEIOU]$/.test(key) ? key + 'S' : key + 'ES'];
  if (key.endsWith('O')) forms.push(key.slice(0, -1) + 'A', key.slice(0, -1) + 'AS');
  for (const form of forms) if (!aliases.has(form)) add('colorprincipal', [code], [form]);
}
const colorForms = {
  GRIS: ['grises', 'grise', 'greys', 'grays'],
  NEGRO: ['noire', 'noires', 'noirs', 'blacks'],
  VERDE: ['verte'], BLANCO: ['blanche', 'whites'],
  AZUL: ['bleue'], AMARILLO: ['jaunes', 'yellows'],
  MARRON: ['marrons', 'browns'], BEIGE: ['beiges'],
  NARANJA: ['oranges'], MORADO: ['pourpres', 'purples'],
  VIOLETA: ['violette', 'violettes', 'violets'], ROSA: ['roses', 'pinks'],
};
for (const [code, forms] of Object.entries(colorForms)) {
  for (const form of forms) if (!aliases.has(normalize(form))) add('colorprincipal', [code], [form]);
}
// Generate conservative inflections from existing dictionary entries, never overwrite exact aliases.
for (const [key, entry] of [...aliases]) {
  if (!/^[A-Z]{4,}$/.test(key) || entry.fields.has('codmarca')) continue;
  const variants = /[AEIOU]$/.test(key) ? [key + 'S'] : /[NRL]$/.test(key) ? [key + 'ES'] : [];
  if (key.endsWith('O') && entry.fields.has('colorprincipal')) variants.push(key.slice(0,-1)+'A', key.slice(0,-1)+'AS');
  for (const variant of variants) if (!aliases.has(variant)) aliases.set(variant, entry);
}
const maxAliasWords = Math.max(...[...aliases.keys()].map(key => key.split(' ').length));
// Only dictionary words are corrected; references and unknown terms remain literal.
const filler = new Set(normalize('busco busca buscar buscame buscamos buscando quiero queremos quisiera necesito necesitamos necesito encontrar encuentrame ensename mostrar muestrame dame que sean sea son es ser tenga tengan tiene tienen alguna alguno algunas algunos gustaria podria puedes puede poner tejidos tejido telas tela textiles textil para de del el la los las un una unos unas con en y color colores fabrics fabric textile textiles for the a an of with and in i need want looking show me use tissus tissu pour le la les des du de d l avec et en je cherche voudrais couleur couleurs recherche recherchez trouver montre souhaitez soit soient sont est des qui que avoir ayant please find search searching would like that are is be have has some any').split(' '));
// Keep meaningful labels such as ESTAMPADO available as exact searches.
const fuzzyWords = [...aliases].filter(([key, entry]) => /^[A-Z]{4,}$/.test(key) && !entry.fields.has('codmarca'));
function distance(a, b) {
  const rows = Array.from({length:a.length+1}, (_,i) => [i]);
  rows[0] = Array.from({length:b.length+1}, (_,i)=>i);
  for(let i=1;i<=a.length;i++) for(let j=1;j<=b.length;j++) {
    rows[i][j] = Math.min(rows[i-1][j]+1, rows[i][j-1]+1, rows[i-1][j-1]+(a[i-1]!==b[j-1]));
    if(i>1 && j>1 && a[i-1]===b[j-2] && a[i-2]===b[j-1]) rows[i][j]=Math.min(rows[i][j],rows[i-2][j-2]+1);
  }
  return rows[a.length][b.length];
}
const signature = entry => JSON.stringify([...entry.fields].map(([k,v])=>[k,[...v].sort()]).sort());
function fuzzy(word) {
  if (!/^[A-Z]{4,32}$/.test(word)) return null;
  let best = word.length >= 7 ? 2 : 1, candidates = [];
  for (const [key,entry] of fuzzyWords) {
    if(Math.abs(key.length-word.length)>best) continue;
    const d=distance(word,key);
    if(d>best || d/Math.max(word.length,key.length)>0.26) continue;
    if(d<best) { best=d; candidates=[]; }
    candidates.push([key,entry]);
  }
  if (!candidates.length) return null;
  if (new Set(candidates.map(([,e])=>signature(e))).size!==1) {
    // Accept a broader dictionary entry only when it contains every competing classification.
    const superset = candidates.find(([,e]) => candidates.every(([,other]) => [...other.fields].every(([k,v]) => [...v].every(code => e.fields.get(k)?.has(code)))));
    return superset ?? null;
  }
  return candidates[0];
}
const sqlNorm = column => `upper(unaccent(replace(replace(COALESCE(${column}::text, ''), 'º', ''), '°', '')))`;
const sqlWords = column => `BTRIM(regexp_replace(${sqlNorm(column)}, '[^[:alnum:]+]+', ' ', 'g'))`;
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const escapeLike = value => value.replace(/[\\%_]/g, '\\$&');

// Normalize number groups so "50.000 ciclos" and "50,000 cycles" are equivalent.
export function parseProductSearch(query) {
  const cleaned = String(query ?? '').trim().replace(/(\d)[.,\s](?=\d{3}(?:\D|$))/g, '$1');
  const words = normalize(cleaned).split(' ').filter(Boolean);
  // Preserve ordinary product references and punctuation for literal searches.
  if (!words.length || cleaned.length > 200 || words.length > 24) return [];
  const terms = [];
  
  for (let i = 0; i < words.length;) {
    let found = false;
    for (let length = Math.min(maxAliasWords, words.length - i); length > 0; length--) {
      const phrase = words.slice(i, i + length).join(' ');
      const entry = aliases.get(phrase);
      if (entry && !(length === 1 && filler.has(phrase) && words.length > 1)) {
        terms.push({ phrase, ...entry });
        i += length;
        found = true;
        break;
      }
    }
    if (found) continue;
    const word = words[i++];
    if (filler.has(word)) { continue; }
    const correction = fuzzy(word);
    if (correction) { terms.push({phrase: correction[0], ...correction[1], strict:true}); continue; }
    if (/^\d{4,6}\+?$/.test(word)) {
      const suffix = /^(CICLOS?|CYCLES?|MARTINDALE)$/.test(words[i] ?? '');
      if (suffix) i++;
      const previous = terms.at(-1);
      const explicit = previous?.phrase === 'MARTINDALE';
      if (explicit) terms.pop();
      terms.push({ phrase: word, martindale: Number(word.replace('+', '')), minimum: word.endsWith('+'), strict: suffix || explicit || word.endsWith('+') });
    } else {
      terms.push({ phrase: word });
    }
  }
  return terms.some(term => term.fields || term.martindale !== undefined) ? terms : words.map(phrase => terms.find(term => term.phrase === phrase) ?? {phrase});
}

export function buildProductSearch(query) {
  const terms = parseProductSearch(query);
  const params = [];
  const bind = value => { params.push(value); return `$${params.length}`; };
  if (!terms.length) return { clause: 'FALSE', params, technical: false };

  const predicates = terms.map(term => {
    const matches = [];
    if (!term.strict && (!term.fields || terms.length === 1)) {
      const value = bind('%' + escapeLike(term.phrase) + '%');
      for (const column of ['nombre', 'tonalidad', 'coleccion', 'codprodu']) {
        matches.push(`${term.phrase.includes(' ') ? sqlWords('p.' + column) : sqlNorm('p.' + column)} LIKE ${value}`);
      }
    }
    if (term.martindale !== undefined) {
      matches.push(`p.martindale ${term.minimum ? '>=' : '='} ${bind(term.martindale)}`);
    }
    if (term.fields) {
      for (const [column, values] of term.fields) {
        const patterns = [...values].map(code => {
          const normalized = normalize(code);
          // Care is XML (<Valor>...</Valor>); match complete values, including negatives.
          if (column === 'mantenimiento') {
            return '<VALOR>[[:space:]]*' + escapeRegex(normalized).replace(/ /g, '[^[:alnum:]]*') + '[º°[:space:]]*</VALOR>';
          }
          if (column === 'uso') {
            const literal = escapeRegex(normalized).replace(/ /g, '[^[:alnum:]]+');
            return '(^|[,;|/\\n\\r])[[:space:]]*' + literal + '[[:space:]]*($|[,;|/\\n\\r])';
          }
          if (column === 'codmarca' || column === 'colorprincipal') return '^' + escapeRegex(normalized) + '$';
          return '(^| )' + escapeRegex(normalized) + '( |$)';
        });
        const expr = ['uso', 'mantenimiento'].includes(column) ? sqlNorm('p.' + column) : sqlWords('p.' + column);
        matches.push(`${expr} ~ ANY(${bind(patterns)}::text[])`);
      }
    } else if (term.martindale === undefined) {
      const word = escapeRegex(term.phrase);
      // Unknown/dynamic values remain searchable without changing the filter catalog.
      const value = bind('(^| )' + word + '( |$)');
      for (const column of ['colorprincipal', 'tipo', 'estilo', 'uso', 'codmarca']) {
        matches.push(`${sqlWords('p.' + column)} ~ ${value}`);
      }
      matches.push(`${sqlNorm('p.mantenimiento')} ~ ${bind('<VALOR>[[:space:]]*' + word + '[[:space:]]*</VALOR>')}`);
    }
    return '(' + matches.join(' OR ') + ')';
  });
  const technical = terms.some(term => term.strict);
  let clause = predicates.join(' AND ');
  // Preserve exact names/codes/collections even when a word happens to be a filter label.
  if (!technical && terms.length > 1 && terms.some(term => term.fields)) {
    const exact = bind(normalize(query));
    clause = '(' + clause + ' OR ' + ['nombre', 'coleccion', 'codprodu'].map(column =>
      `${sqlWords('p.' + column)} = ${exact}`
    ).join(' OR ') + ')';
  }
  return { clause, params, technical };
}
