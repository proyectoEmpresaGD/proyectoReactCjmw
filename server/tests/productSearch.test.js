import test from 'node:test';
import assert from 'node:assert/strict';
import { buildProductSearch, parseProductSearch } from '../config/productSearch.js';
import { productSearchParams } from '../../src/utils/productSearchNavigation.js';

function codes(query, field) {
  return parseProductSearch(query).flatMap(term => [...(term.fields?.get(field) ?? [])]);
}
test('IMO and FR are classified using usage values in all three languages', () => {
  for (const word of ['IMO', 'maritimo', 'MARÍTIMO', 'naval', 'marine', 'maritime']) {
    assert.deepEqual(codes(word, 'uso'), ['IMO']);
    const { clause, params } = buildProductSearch(word);
    assert.match(clause, /p\.uso/);
    assert.doesNotMatch(clause, /p\.nombre|p\.coleccion/);
    assert.match(params[0][0], /IMO/);
  }
  for (const word of ['FR', 'ignifugo', 'Ignífugo', 'flame retardant', 'fire-retardant', 'ignifugé', 'ignifugés']) {
    assert.deepEqual(codes(word, 'uso'), ['FR']);
    const { clause, params } = buildProductSearch(word);
    assert.match(clause, /p\.uso/);
    assert.doesNotMatch(clause, /p\.nombre/);
    assert.match(params[0][0], /FR/);
  }
});
test('EasyClean is an XML care value, not any product name or generic washable label', () => {
  for (const word of ['EASY CLEAN', 'easyclean', 'facil de limpiar', 'fácil limpieza', 'easy to clean', 'facile à nettoyer']) {
    assert.deepEqual(codes(word, 'mantenimiento').sort(), ['EASY CLEAN', 'EASYCLEAN']);
    const result = buildProductSearch(word);
    assert.match(result.clause, /p\.mantenimiento::text/);
    assert.doesNotMatch(result.clause, /p\.nombre/);
    assert.ok(result.params[0].every(pattern => pattern.startsWith('<VALOR>') && pattern.endsWith('</VALOR>')));
  }
  assert.deepEqual(codes('washable', 'mantenimiento'), ['LAVABLE']);
  assert.deepEqual(codes('no lavar en seco', 'mantenimiento'), ['NO LAVAR EN SECO']);
  assert.deepEqual(codes('lavar en seco', 'mantenimiento'), ['LAVAR EN SECO']);
});
test('localized color, type, style, usage and brand combine with AND', () => {
  for (const [q, field, expected] of [
    ['blue velvet', 'colorprincipal', 'AZUL'],
    ['lin beige', 'tipo', 'LINO'],
    ['Bassari floral verde', 'codmarca', 'BAS'],
    ['rideaux ignifugés', 'uso', 'CORTINAS'],
    ['azul marítimo', 'colorprincipal', 'AZUL'],
    ['outdoor rayas', 'estilo', 'RAYAS'],
  ]) {
    assert.ok(codes(q, field).includes(expected), q);
    assert.match(buildProductSearch(q).clause, / AND /, q);
  }
});
test('technical numbers and ordinary searches are preserved', () => {
  assert.deepEqual(buildProductSearch('50.000 ciclos').params, [50000]);
  assert.match(buildProductSearch('50000+').clause, /martindale >=/);
  const { clause, params } = buildProductSearch('FLA000860');
  assert.match(clause, /p\.codprodu/);
  assert.match(clause, /p\.coleccion/);
  assert.ok(params.includes('%FLA000860%'));
});
test('SQL binds every value, limits long input and ignores empty punctuation', () => {
  for (const query of ['fr', 'lino beige ignifugo', "x' OR 1=1 --", '50,000 cycles', 'blue velvet', 'lavar a mano']) {
    const { clause, params } = buildProductSearch(query);
    const indexes = [...clause.matchAll(/\$(\d+)/g)].map(match => Number(match[1]));
    assert.deepEqual([...new Set(indexes)].sort((a,b) => a-b), params.map((_, index) => index + 1));
    assert.ok(!clause.includes("x' OR"));
  }
  assert.equal(buildProductSearch(' '.repeat(5)).clause, 'FALSE');
  assert.equal(buildProductSearch('x'.repeat(201)).clause, 'FALSE');
  assert.equal(buildProductSearch('!!!').clause, 'FALSE');
});
test('typed FR search starts at page one and neither inherits nor sends manual filters', () => {
  const manual = 'brand=BAS&color=ROJO&uso=OUTDOOR&fabricType=LINO&fabricPattern=FLORAL&martindale=50000&mantenimiento=LAVABLE&page=3&productId=P001';
  const params = productSearchParams(' FR ', manual);
  assert.deepEqual([...params.entries()], [['search', 'FR'], ['page', '1']]);
  assert.equal(productSearchParams('F', manual), null);
  const cleared = productSearchParams('', manual);
  assert.equal(cleared.get('color'), 'ROJO');
  assert.equal(cleared.get('page'), '1');
  assert.equal(cleared.has('productId'), false);
});

test('classification patterns distinguish exact codes and care values in synthetic fixtures', () => {
  // Translate only the POSIX classes used by the generated PostgreSQL regex
  // to JS for offline tests; this is not a PostgreSQL integration test.
  const regex = source => new RegExp(source
    .replaceAll('[:space:]', '\\s')
    .replaceAll('[:alnum:]', 'A-Z0-9'), 'u');
  const matches = (query, value) =>
    buildProductSearch(query).params.flat().some(pattern => regex(pattern).test(value));
  assert.equal(matches('FR', 'CORTINAS; FR,IMO'), true);
  assert.equal(matches('FR', 'FRANCIA'), false);
  assert.equal(matches('IMO', 'FR, IMO'), true);
  assert.equal(matches('IMO', 'MAXIMO'), false);
  assert.equal(matches('easy clean', '<LIST><VALOR>EASY CLEAN</VALOR></LIST>'), true);
  assert.equal(matches('easy clean', '<LIST><VALOR>LAVABLE</VALOR></LIST>'), false);
  assert.equal(matches('lavar en seco', '<LIST><VALOR>NO LAVAR EN SECO</VALOR></LIST>'), false);
});

test('floral synonyms match both style and type, including combined searches', () => {
  for (const q of ['flores','flor','florales','estampado de flores','flowers','fleurs']) {
    assert.ok(codes(q,'estilo').includes('FLORAL'), q);
    assert.ok(codes(q,'estilo').includes('FLORES'), q);
    assert.ok(codes(q,'tipo').includes('FLORAL'), q);
  }
  assert.match(buildProductSearch('flores azul FR').clause, / AND /);
  assert.ok(codes('flores azul FR','colorprincipal').includes('AZUL'));
  assert.deepEqual(codes('flores azul FR','uso'), ['FR']);
});

test('natural outdoor phrases resolve to one classification in three languages', () => {
  for (const q of ['exteriores','tejido para exteriores','telas de exterior','tejidos para terraza','tejidos para jardín','outdoor fabrics','patio fabrics','garden fabrics',"tissu d’extérieur",'tissus pour extérieur','tissus pour terrasse','tissus pour jardin']) {
    assert.equal(parseProductSearch(q).length, 1, q);
    assert.deepEqual(codes(q,'uso').sort(), ['OUTDOOR','OUTDOOR-INDOOR'], q);
    assert.match(buildProductSearch(q).clause, /p\.uso/);
    assert.doesNotMatch(buildProductSearch(q).clause, /p\.nombre/);
  }
  for (const q of ['tejido para exteriores azul','tela de exterior ignífuga','blue outdoor fabrics','tissus pour extérieur bleu']) {
    assert.equal(parseProductSearch(q).length, 2, q);
    assert.match(buildProductSearch(q).clause, / AND /);
  }
});

test('natural keyword searches tolerate misspellings without fuzzy acronyms or references', () => {
  assert.deepEqual(codes('tejidos para interior','uso').sort(), ['INDOOR','OUTDOOR-INDOOR']);
  const q = 'busco tejidos para extriores con flroes azules';
  assert.equal(parseProductSearch(q).length,3);
  assert.ok(codes(q,'uso').includes('OUTDOOR'));
  assert.ok(codes(q,'estilo').includes('FLORAL'));
  assert.ok(codes(q,'colorprincipal').includes('AZUL'));
  assert.ok(codes('interor','uso').includes('INDOOR'));
  assert.ok(codes('ignifgo','uso').includes('FR'));
  assert.ok(codes('tercioplo','tipo').includes('TERCIOPELO'));
  assert.ok(codes('tissus pour intérieur beige','uso').includes('INDOOR'));
  assert.equal(parseProductSearch('IMX')[0].fields,undefined);
  assert.equal(parseProductSearch('FLA000860')[0].phrase,'FLA000860');
});

test('natural language regression: filler verbs and inflections do not become literal predicates', () => {
  for (const [q, field, code, color] of [
    ['TEJIDOS QUE SEAN IGNIFUGOS ROJOS','uso','FR','ROJO'],
    ['BUSCA LINOS QUE SEAN VERDES','tipo','LINO','VERDE'],
    ['QUIERO FLORES DE COLOR VERDE','estilo','FLORAL','VERDE'],
    ['BUSCA LNOS VRDES','tipo','LINO','VERDE'],
    ['Me gustaría encontrar linos que sean verdes','tipo','LINO','VERDE'],
    ['Enséñame terciopelos que sean de color azul','tipo','TERCIOPELO','AZUL'],
    ['Please find green linen fabrics','tipo','LINO','VERDE'],
    ['Je voudrais des tissus en lin vert','tipo','LINO','VERDE'],
  ]) {
    assert.equal(parseProductSearch(q).length,2,q);
    assert.ok(codes(q,field).includes(code),q);
    assert.ok(codes(q,'colorprincipal').includes(color),q);
    assert.match(buildProductSearch(q).clause,/ AND /,q);
  }
  assert.equal(parseProductSearch('FLA000860')[0].phrase,'FLA000860');
  assert.ok(parseProductSearch('ALPHONSE 7').some(t=>t.phrase==='ALPHONSE'));
});

test('color inflections resolve exactly and combine with FR', () => {
  for (const [color, forms] of Object.entries({GRIS:['grises','grise','greys','grays'], NEGRO:['negras','noires'], VERDE:['verdes','verte'], BEIGE:['beiges'], BLANCO:['blancas','blanche'], MARRON:['marrones','marrons'], AZUL:['azules','bleue'], AMARILLO:['amarillas','jaunes'], NARANJA:['naranjas','oranges'], ROJO:['rojas','rouges'], MORADO:['moradas','pourpres'], VIOLETA:['violetas','violettes'], ROSA:['rosas','roses']})) {
    for (const form of forms) {
      const query = `TELAS IGNIFUGAS ${form}`;
      assert.deepEqual(codes(query,'colorprincipal'), [color], query);
      assert.deepEqual(codes(query,'uso'), ['FR'], query);
      assert.equal(parseProductSearch(query).length, 2, query);
      assert.match(buildProductSearch(query).clause, / AND /);
      assert.ok(buildProductSearch(query).params.some(p => Array.isArray(p) && p.includes(`^${color}$`)));
    }
  }
});

test('maritime vocabulary maps to IMO and combines with colors', () => {
  for (const word of ['barco','barcos','mar','marítimo','marítimas','náutica','embarcaciones','yates','buques','cruceros','boat','ships','yachts','sea','nautical','bateaux','navires','mer','nautique']) {
    assert.deepEqual(codes(word,'uso'), ['IMO'], word);
    assert.doesNotMatch(buildProductSearch(word).clause, /p\.nombre|p\.coleccion/, word);
  }
  for (const q of ['TELAS PARA BARCOS GRISES','TEJIDOS MARITIMOS GRISES','grey fabrics for yachts','tissus gris pour bateaux']) {
    assert.deepEqual(codes(q,'uso'), ['IMO'], q);
    assert.deepEqual(codes(q,'colorprincipal'), ['GRIS'], q);
    assert.equal(parseProductSearch(q).length,2,q);
    assert.match(buildProductSearch(q).clause,/ AND /,q);
  }
});
