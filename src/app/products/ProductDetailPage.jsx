import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Header } from '../../components/header';
import { ProductDetail } from '../../components/ComponentesProductos/modal';
import { apiUrl } from '../../Constants/constants';
import { DETAIL_CACHE_TTL, productCodeOf, productDesignKey, putDetailEntry, sameProductDesign } from '../../utils/productDetailVariants';

export default function ProductDetailPage() {
    const { productCode } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const { i18n } = useTranslation();
    const lang = i18n.language?.split('-')[0];
    const labels = ({ es: ['Volver al catálogo', 'Cargando producto…', 'No se ha podido cargar el producto.'], fr: ['Retour au catalogue', 'Chargement du produit…', 'Impossible de charger le produit.'], en: ['Back to catalogue', 'Loading product…', 'Unable to load product.'] })[lang] || ['Back to catalogue', 'Loading product…', 'Unable to load product.'];
    const [entries, setEntries] = useState(() => new Map());
    const current = entries.get(productCode);
    const designKey = productDesignKey(current?.product);
    const lastDesign = useRef(null);

    useLayoutEffect(() => {
        if (!designKey || lastDesign.current !== designKey) {
            window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        }
        lastDesign.current = designKey;
    }, [productCode, designKey]);

    const selectProduct = useCallback((next) => {
        const code = productCodeOf(next);
        if (!code || code === productCode) return;
        // The family endpoint supplies the public catalogue fields; use them
        // immediately for siblings, then reconcile with the detail endpoint.
        if (sameProductDesign(current?.product, next)) {
            setEntries(previous => {
                const existing = previous.get(code);
                if (existing?.product && Date.now() - existing.verifiedAt < DETAIL_CACHE_TTL) return previous;
                return putDetailEntry(previous, code, { product: next, verifiedAt: 0 });
            });
        }
        navigate(`/products/${encodeURIComponent(code)}`, { state: location.state });
    }, [current?.product, location.state, navigate, productCode]);

    useEffect(() => {
        if (current?.error || (current?.verifiedAt && Date.now() - current.verifiedAt < DETAIL_CACHE_TTL)) return;
        const controller = new AbortController();
        (async () => {
            try {
                const response = await fetch(`${apiUrl}/api/products/${encodeURIComponent(productCode)}`, { signal: controller.signal });
                if (!response.ok) throw new Error('Product unavailable');
                const product = await response.json();
                if (productCodeOf(product) !== productCode) throw new Error('Invalid product');
                if (!controller.signal.aborted) {
                    setEntries(previous => {
                        const seed = previous.get(productCode)?.product;
                        return putDetailEntry(previous, productCode, {
                            product: { ...product, imageBuena: product.imageBuena || seed?.imageBuena, imageBaja: product.imageBaja || seed?.imageBaja },
                            verifiedAt: Date.now(),
                        });
                    });
                }
            } catch {
                if (!controller.signal.aborted) setEntries(previous => putDetailEntry(previous, productCode, { error: true }));
            }
        })();
        return () => controller.abort();
    }, [productCode, current]);

    useEffect(() => {
        if (current?.product) document.title = `${current.product.nombre || productCode} | CJMW`;
    }, [current, productCode]);
    return <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 w-full min-w-0 pt-[72px] lg:pt-[84px]">
            {!current && <div role="status" aria-label={labels[1]} className="w-full box-border px-6 sm:px-[88px] lg:px-[176px] 2xl:px-[280px] pt-8 sm:pt-10 lg:pt-14 pb-10">
                <div className="h-10 w-2/3 rounded-2xl bg-neutral-100 motion-safe:animate-pulse mb-8 lg:mb-12" />
                <div className="flex flex-col lg:flex-row gap-8 lg:gap-10">
                    <div className="w-full lg:w-7/12 aspect-square rounded-2xl bg-neutral-100 motion-safe:animate-pulse" />
                    <div className="flex-1 space-y-4">
                        {[0, 1, 2].map(i => <div key={i} className="h-24 rounded-2xl bg-neutral-100 motion-safe:animate-pulse" />)}
                    </div>
                </div>
            </div>}
            {current?.error && <p role="alert" className="p-10 text-center">{labels[2]}</p>}
            {current?.product && <ProductDetail key={designKey} isOpen product={current.product} onSelectProduct={selectProduct} />}
        </main>
    </div>;
}
