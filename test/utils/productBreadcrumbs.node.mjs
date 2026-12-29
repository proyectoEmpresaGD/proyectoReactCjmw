import test from 'node:test';
import assert from 'node:assert/strict';
import { buildProductTrail, describeProductRoute } from '../../src/utils/productBreadcrumbs.js';

const route = (pathname, search = '', state) => ({ pathname, search, state });
const paths = trail => trail.map(item => item.to);

test('Harbour -> filtered catalogue -> product -> colour -> catalogue', () => {
    const brand = buildProductTrail(route('/harbourHome'));
    const catalogue = buildProductTrail(route('/products', '?brand=HAR&search=linen'), brand);
    const detail = buildProductTrail(route('/products/ABC'), catalogue);
    const variant = buildProductTrail(route('/products/DEF'), detail);
    assert.deepEqual(paths(variant), ['/', '/harbourHome', '/products?brand=HAR&search=linen', '/products/DEF']);
    assert.deepEqual(paths(buildProductTrail(route('/products', '?brand=HAR&search=linen'), variant)), paths(catalogue));
});
test('catalogue filters update the existing breadcrumb instead of adding duplicates', () => {
    const brand = buildProductTrail(route('/arenaHome'));
    const catalogue = buildProductTrail(route('/products', '?brand=ARE'), brand);
    const filtered = buildProductTrail(route('/products', '?brand=ARE&color=BLUE&page=2'), catalogue);
    assert.deepEqual(paths(filtered), ['/', '/arenaHome', '/products?brand=ARE&color=BLUE&page=2']);
});
test('originating collection and brand collection remain clickable', () => {
    const brand = buildProductTrail(route('/bassariHome'));
    const collections = buildProductTrail(route('/colecciones/BAS'), brand);
    const collection = buildProductTrail(route('/coleccion/WABI%20SABI', '?brand=BAS'), collections);
    const catalogue = buildProductTrail(route('/products', '?brand=BAS&collection=WABI+SABI'), collection);
    const detail = buildProductTrail(route('/products/123'), catalogue);
    assert.deepEqual(paths(detail), ['/', '/bassariHome', '/colecciones/BAS', '/coleccion/WABI%20SABI?brand=BAS', '/products?brand=BAS&collection=WABI+SABI', '/products/123']);
    assert.equal(collection.at(-1).name, 'WABI SABI');
});
test('direct product and a reload with returnTo have useful links', () => {
    assert.deepEqual(paths(buildProductTrail(route('/products/123'))), ['/', '/products', '/products/123']);
    assert.deepEqual(paths(buildProductTrail(route('/products/123', '', {returnTo:'/products?brand=HAR&search=foo'}))), ['/', '/harbourHome', '/products?brand=HAR&search=foo', '/products/123']);
});
test('legacy links never create breadcrumb redirect loops; unrelated or unsafe paths are rejected', () => {
    assert.equal(describeProductRoute('/products?pid=legacy&sid=token&productId=1&brand=HAR').to, '/products?brand=HAR');
    for (const path of ['//example.com', 'https://example.com', '/login', '/products/a/b', '/about', '/\\example.com']) assert.equal(describeProductRoute(path), null);
    assert.deepEqual(paths(buildProductTrail(route('/about'), buildProductTrail(route('/harbourHome')))), ['/']);
});
