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
add('uso', ['IMO'], ['IMO', 'marítimo', 'marítima', 'uso marítimo', 'naval', 'marine', 'maritime', 'IMO certified', 'certification IMO'], true);
add('uso', ['FR'], ['FR', 'ignífugo', 'ignífuga', 'ignífugos', 'ignífugas', 'resistente al fuego', 'flame retardant', 'fire retardant', 'fire resistant', 'ignifugé', 'ignifugée', 'ignifugés', 'ignifugées', 'ignifuge'], true);
add('mantenimiento', ['EASYCLEAN', 'EASY CLEAN'], ['EASYCLEAN', 'EASY CLEAN', 'fácil de limpiar', 'fácil limpieza', 'limpieza fácil', 'easy to clean', 'facile à nettoyer', 'nettoyage facile'], true);
add('mantenimiento', ['LAVABLE'], ['lavable', 'lavables', 'washable'], true);
// Match complete outdoor expressions before individual words, retaining other search terms.
const outdoorAliases = new Set(['outdoor', 'outdoors', 'exterior', 'exteriores', 'outdoor indoor', 'indoor outdoor', 'extérieur', 'extérieurs', 'extérieure', 'extérieures', 'terraza', 'terrazas', 'jardín', 'jardines', 'patio', 'patios', 'garden', 'terrasse', 'terrasses', 'jardin', 'jardins']);
for (const noun of ['tejido', 'tejidos', 'tela', 'telas', 'textil', 'textiles', 'tapicería']) {
  for (const destination of ['exterior', 'exteriores', 'terraza', 'terrazas', 'jardín', 'jardines', 'patio', 'patios']) {
    for (const connector of ['', 'de ', 'para ', 'para el ', 'para la ', 'para los ', 'para las ', 'del ']) outdoorAliases.add(`${noun} ${connector}${destination}`);
  }
}
for (const noun of ['fabric', 'fabrics', 'textile', 'textiles', 'upholstery']) {
  for (const destination of ['outdoor', 'outdoors', 'garden', 'patio', 'terrace']) {
    outdoorAliases.add(`${destination} ${noun}`);
    outdoorAliases.add(`${noun} for ${destination}`);
    outdoorAliases.add(`${noun} for ${destination} use`);
  }
}
for (const noun of ['tissu', 'tissus', 'textile', 'textiles', 'toile', 'toiles']) {
  for (const destination of ['extérieur', 'extérieurs', 'terrasse', 'jardin']) {
    for (const connector of ['', "d'", 'de ', 'pour ', "pour l'", 'pour le ', 'pour la ']) outdoorAliases.add(`${noun} ${connector}${destination}`);
  }
}
add('uso', ['OUTDOOR', 'OUTDOOR-INDOOR'], [...outdoorAliases], true);
add('uso', ['INDOOR', 'OUTDOOR-INDOOR'], ['indoor', 'interior', 'intérieur'], true);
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

const maxAliasWords = Math.max(...[...aliases.keys()].map(key => key.split(' ').length));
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
      if (entry) {
        terms.push({ phrase, ...entry });
        i += length;
        found = true;
        break;
      }
    }
    if (found) continue;
    const word = words[i++];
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
  return terms;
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
