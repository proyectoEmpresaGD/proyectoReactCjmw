const BRANDS = {
    ARE: { name: 'Arena', path: '/arenaHome' },
    BAS: { name: 'Bassari', path: '/bassariHome' },
    CJM: { name: 'CJM', path: '/cjmHome' },
    FLA: { name: 'Flamenco', path: '/flamencoHome' },
    HAR: { name: 'Harbour', path: '/harbourHome' },
};
const ORDER = { home: 0, brand: 1, collections: 2, brandCollections: 3, collection: 4, products: 5, product: 6 };
const HOME = { kind: 'home', to: '/' };
const CATALOGUE = { kind: 'products', to: '/products' };

function decode(value) {
    try { return decodeURIComponent(value); } catch { return value; }
}

// Only known, public catalogue routes may become clickable breadcrumb links.
export function describeProductRoute(value) {
    if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || /[\\\r\n]/.test(value)) return null;
    const [withoutHash] = value.split('#');
    const queryIndex = withoutHash.indexOf('?');
    const rawPath = queryIndex < 0 ? withoutHash : withoutHash.slice(0, queryIndex);
    const search = queryIndex < 0 ? '' : withoutHash.slice(queryIndex);
    const pathname = rawPath.replace(/\/+$/, '') || '/';
    const lower = pathname.toLowerCase();
    const params = new URLSearchParams(search);
    if (lower === '/') return HOME;

    const brand = Object.entries(BRANDS).find(([, item]) => item.path.toLowerCase() === lower);
    if (brand) return { kind: 'brand', to: brand[1].path, brand: brand[0], name: brand[1].name };
    if (lower === '/colecciones') return { kind: 'collections', to: pathname + search };
    const brandCollection = /^\/colecciones\/([^/]+)$/i.exec(pathname);
    if (brandCollection) {
        const code = decode(brandCollection[1]).toUpperCase();
        if (!BRANDS[code]) return null;
        return { kind: 'brandCollections', to: pathname + search, brand: code, name: BRANDS[code].name };
    }
    const collection = /^\/coleccion\/([^/]+)$/i.exec(pathname);
    if (collection) return { kind: 'collection', to: pathname + search, name: decode(collection[1]), brand: params.get('brand')?.toUpperCase() };
    if (lower === '/products') {
        // Old QR/product links redirect to the detail. Do not send the user
        // back into that redirect from the catalogue breadcrumb.
        for (const key of ['pid', 'sid', 'productId']) params.delete(key);
        const clean = params.toString();
        return { kind: 'products', to: '/products' + (clean ? '?' + clean : ''), brand: params.get('brand')?.toUpperCase() };
    }
    const product = /^\/products\/([^/]+)$/i.exec(pathname);
    if (product) return { kind: 'product', to: pathname + search, name: decode(product[1]) };
    return null;
}

function defaultBrand(code) {
    const item = BRANDS[code];
    return item ? { kind: 'brand', to: item.path, brand: code, name: item.name } : null;
}

export function buildProductTrail(location, previousTrail = []) {
    const current = describeProductRoute(location.pathname + (location.search || ''));
    if (!current || current.kind === 'home') return [HOME];
    if (current.kind === 'brand') return [HOME, current];

    let ancestors = previousTrail.filter(item => ORDER[item.kind] < ORDER[current.kind] && item.kind !== 'home');

    // The existing product redirect supplies returnTo. On a direct reload
    // it recovers the originating catalogue/brand/collection when available.
    if (!ancestors.length && current.kind === 'product') {
        const origin = describeProductRoute(location.state?.returnTo);
        if (origin && ORDER[origin.kind] < ORDER.product && origin.kind !== 'home') {
            ancestors = buildProductTrail({ pathname: origin.to }).slice(1);
        }
    }

    if (!ancestors.some(item => item.kind === 'brand')) {
        const brand = defaultBrand(current.brand || ancestors.find(item => item.brand)?.brand);
        if (brand) ancestors.unshift(brand);
    }

    // A direct or shared product URL still offers an ordinary catalogue link.
    if (current.kind === 'product' && !ancestors.length) ancestors.push(CATALOGUE);
    return [HOME, ...ancestors, current];
}
