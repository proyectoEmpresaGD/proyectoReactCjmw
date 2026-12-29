import test from 'node:test';
import assert from 'node:assert/strict';
import { productDesignKey, sameProductDesign, productCodeOf, isProductDetailPath, putDetailEntry } from '../../src/utils/productDetailVariants.js';

const a = { codprodu: 'A', nombre: 'JEWEL', codfamil: 'F1', codmarca: 'BAS', coleccion: 'C1', tonalidad: 'IVORY', ancho: 140 };
test('same design, different colour and width preserve identity', () => {
    const b = { ...a, codprodu: 'B', tonalidad: 'BLUE', ancho: 300 };
    assert.equal(productDesignKey(a), productDesignKey(b));
    assert.equal(sameProductDesign(a, b), true);
    assert.equal(productCodeOf(b), 'B');
});
test('product names alone must not match different collections, brands or families', () => {
    for (const field of ['nombre', 'codfamil', 'codmarca', 'coleccion']) {
        assert.equal(sameProductDesign(a, { ...a, codprodu: 'B', [field]: 'other' }), false);
    }
    assert.equal(sameProductDesign({ codprodu: 'A', nombre: 'JEWEL' }, { codprodu: 'B', nombre: 'JEWEL' }), false);
});
test('only detail-to-detail navigation is delegated by the global scroll manager', () => {
    for (const path of ['/products/ABC', '/products/A%20B', '/products/ABC/']) assert.equal(isProductDetailPath(path), true);
    for (const path of ['/products', '/about', '/products/ABC/other', '']) assert.equal(isProductDetailPath(path), false);
});
test('cache is isolated, bounded and keeps independent variant data', () => {
    const empty = new Map();
    const first = putDetailEntry(empty, 'A', { product: a, verifiedAt: 1 }, 2);
    const second = putDetailEntry(first, 'B', { product: { ...a, codprodu: 'B', tonalidad: 'BLUE' }, verifiedAt: 2 }, 2);
    assert.equal(empty.size, 0);
    assert.equal(first.size, 1);
    assert.equal(second.get('A').product.tonalidad, 'IVORY');
    const third = putDetailEntry(second, 'C', {}, 2);
    assert.equal(third.has('A'), false);
    assert.equal(third.has('B'), true);
});
