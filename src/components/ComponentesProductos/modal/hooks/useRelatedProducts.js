import { useEffect, useState } from 'react';
import { productDesignKey, sameProductDesign } from '../../../../utils/productDetailVariants';
import { cdnUrl } from '../../../../Constants/cdn';

export function useRelatedProducts({
    selectedProduct,
    setSelectedProduct,
    defaultImageUrlModalProductos,
}) {
    const [relatedProducts, setRelatedProducts] = useState([]);
    const [productsForCarousel, setProductsForCarousel] = useState([]);

    const [collectionProducts, setCollectionProducts] = useState([]);
    const [recommendedProducts, setRecommendedProducts] = useState([]);

    const designKey = productDesignKey(selectedProduct);
    const family = selectedProduct?.codfamil;
    const collection = selectedProduct?.coleccion;
    const name = selectedProduct?.nombre;
    const brand = selectedProduct?.codmarca;
    const selectedAncho = String(selectedProduct?.ancho ?? '');
    const anchoOptions = [...new Set(relatedProducts
        .filter(p => p.tonalidad === selectedProduct?.tonalidad)
        .map(p => String(p.ancho ?? '')).filter(Boolean))];

    // Relacionados por nombre
    useEffect(() => {
        if (!family || !name) return;
        let cancelled = false;

        setRelatedProducts([]);
        setProductsForCarousel([]);

        const fetchRelated = async () => {
            try {
                const resp = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/products/codfamil/${encodeURIComponent(family)}`);
                const data = await resp.json();

                const mismos = data.filter(p => sameProductDesign(p, { codfamil: family, nombre: name, coleccion: collection, codmarca: brand }));
                const productsWithImages = await Promise.all(
                    mismos.map(async (prod) => {
                        const [bRes, lRes] = await Promise.all([
                            fetch(`${import.meta.env.VITE_API_BASE_URL}/api/images/${prod.codprodu}/PRODUCTO_BUENA`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
                            fetch(`${import.meta.env.VITE_API_BASE_URL}/api/images/${prod.codprodu}/PRODUCTO_BAJA`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
                        ]);

                        const rawB = bRes?.ficadjunto ? `${bRes.ficadjunto}` : null;
                        const rawL = lRes?.ficadjunto ? `${lRes.ficadjunto}` : null;

                        return {
                            ...prod,
                            imageBuena: rawB ? cdnUrl(rawB) : (rawL ? cdnUrl(rawL) : null),
                            imageBaja: rawL ? cdnUrl(rawL) : (rawB ? cdnUrl(rawB) : null),
                        };
                    })
                );

                if (cancelled) return;
                setRelatedProducts(productsWithImages);

                const byTonalidad = productsWithImages.filter((p, i, arr) => {
                    const key = (p.tonalidad || '').trim().toLowerCase();
                    return key && i === arr.findIndex((q) => (q.tonalidad || '').trim().toLowerCase() === key);
                });

                setProductsForCarousel(byTonalidad);

            } catch { }
        };

        fetchRelated();
        return () => { cancelled = true; };
    }, [designKey, family, name, collection, brand]);

    // Por colección
    useEffect(() => {
        if (!collection || !family) return;
        let cancelled = false;

        setCollectionProducts([]);

        const fetchCollection = async () => {
            try {
                const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/products/codfamil/${encodeURIComponent(family)}`);
                const data = await response.json();

                const filtered = data.filter(
                    (p) => p.nombre && p.nombre.trim() !== '' && p.coleccion === collection && p.nombre !== name
                );

                const uniqueByName = filtered.filter((p, idx, self) => idx === self.findIndex((q) => q.nombre === p.nombre));
                if (!uniqueByName.length) {
                    if (!cancelled) setCollectionProducts([]);
                    return;
                }

                const productsWithImages = await Promise.all(
                    uniqueByName.map(async (prod) => {
                        const [b, l] = await Promise.all([
                            fetch(`${import.meta.env.VITE_API_BASE_URL}/api/images/${prod.codprodu}/PRODUCTO_BUENA`).then((res) => (res.ok ? res.json() : null)).catch(() => null),
                            fetch(`${import.meta.env.VITE_API_BASE_URL}/api/images/${prod.codprodu}/PRODUCTO_BAJA`).then((res) => (res.ok ? res.json() : null)).catch(() => null),
                        ]);

                        const rawB = b?.ficadjunto ? `${b.ficadjunto}` : defaultImageUrlModalProductos;
                        const rawL = l?.ficadjunto ? `${l.ficadjunto}` : defaultImageUrlModalProductos;

                        return { ...prod, imageBuena: cdnUrl(rawB), imageBaja: cdnUrl(rawL) };
                    })
                );

                if (!cancelled) setCollectionProducts(productsWithImages);
            } catch { }
        };

        fetchCollection();
        return () => { cancelled = true; };
    }, [designKey, family, collection, name, defaultImageUrlModalProductos]);

    useEffect(() => {
        setRecommendedProducts(collectionProducts);
    }, [collectionProducts]);

    const handleAnchoChange = (e) => {
        const next = relatedProducts.find(p =>
            p.tonalidad === selectedProduct.tonalidad && String(p.ancho) === e.target.value);
        if (next) setSelectedProduct(next);
    };

    const handleColorClick = (colorProduct) => {
        // Preserve the width if the chosen colour is available in it.
        const next = relatedProducts.find(p =>
            p.tonalidad === colorProduct.tonalidad && String(p.ancho) === selectedAncho) || colorProduct;
        setSelectedProduct(next);
    };

    return {
        relatedProducts,
        productsForCarousel,
        anchoOptions,
        selectedAncho,

        collectionProducts,
        recommendedProducts,

        handleAnchoChange,
        handleColorClick,
    };
}
