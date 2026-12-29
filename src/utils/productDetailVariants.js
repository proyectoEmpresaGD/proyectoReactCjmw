// Public catalogue identity: a colour or width is not a new design.
export const productCodeOf = product => String(product?.codprodu ?? '').trim();
const normalized = value => String(value ?? '').trim().toUpperCase();

export function productDesignKey(product) {
    if (!product) return null;
    const fields = [product.codmarca, product.codfamil, product.coleccion, product.nombre].map(normalized);
    return fields[0] && fields[1] && fields[3]
        ? JSON.stringify(fields)
        : JSON.stringify(['code', productCodeOf(product)]);
}

export function sameProductDesign(a, b) {
    return Boolean(a && b && productDesignKey(a) === productDesignKey(b));
}

export function isProductDetailPath(pathname) {
    return /^\/products\/[^/]+\/?$/.test(pathname);
}

export const DETAIL_CACHE_TTL = 5 * 60 * 1000;
export function putDetailEntry(entries, code, entry, limit = 80) {
    const next = new Map(entries);
    next.delete(code);
    next.set(code, entry);
    while (next.size > limit) next.delete(next.keys().next().value);
    return next;
}
