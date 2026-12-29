import { useEffect, useState } from 'react';
import { cdnUrl } from '../../../../Constants/cdn';
import { sameProductDesign } from '../../../../utils/productDetailVariants';

function normalizeUrl(raw) {
    const url = String(raw ?? '').trim();
    return url ? cdnUrl(url) : null;
}

function ensureArray(json) {
    if (Array.isArray(json)) return json;
    if (json && Array.isArray(json.rows)) return json.rows;
    return [];
}

function normalizeProductNameForImages(name) {
    // "LA CROIX" -> "LA_CROIX"
    return String(name ?? '')
        .trim()
        .toUpperCase()
        .replace(/\s+/g, '_');
}

function buildAmbientePairsFromImages(images) {
    // Solo AMBIENTE_(BAJA|BUENA)_NUM
    const byType = new Map();

    (images || []).forEach((img) => {
        const type = String(img?.codclaarchivo ?? '').trim().toUpperCase();
        const url = normalizeUrl(img?.ficadjunto ?? img?.url);
        if (!type || !url) return;
        byType.set(type, url);
    });

    const ambientGroups = new Map();

    for (const [type, url] of byType.entries()) {
        const match = /^AMBIENTE_(BAJA|BUENA)_(\d+)$/.exec(type);
        if (!match) continue;

        const quality = match[1];
        const num = Number(match[2]);
        if (!Number.isFinite(num)) continue;

        const current = ambientGroups.get(num) || { num, baja: null, buena: null };
        if (quality === 'BAJA') current.baja = url;
        if (quality === 'BUENA') current.buena = url;
        ambientGroups.set(num, current);
    }

    return Array.from(ambientGroups.values())
        .sort((a, b) => a.num - b.num)
        .map((g) => ({
            key: `ambiente-${g.num}`,
            kind: 'ambiente',
            group: g.num,
            thumb: g.baja || g.buena || null,
            full: g.buena || g.baja || null,
        }))
        .filter((p) => !!p.thumb || !!p.full);
}

export function useProductMedia({
    selectedProduct,
    defaultImageUrlModalProductos,
    initialSelectedImage,
    onResolvedImages,
}) {
    const [selectedImage, setSelectedImage] = useState(normalizeUrl(initialSelectedImage));
    const [mediaCode, setMediaCode] = useState(null);

    const [mainItem, setMainItem] = useState({
        key: 'product',
        kind: 'product',
        thumb: normalizeUrl(selectedProduct?.imageBaja || selectedProduct?.imageBuena),
        full: normalizeUrl(selectedProduct?.imageBuena || selectedProduct?.imageBaja),
    });

    const [galleryImages, setGalleryImages] = useState([]);
    const [isViewerOpen, setIsViewerOpen] = useState(false);
    const [photoIndex, setPhotoIndex] = useState(0);

    // Aquí mezclamos: [artistica] + [...ambientes]
    const [artisticPairs, setArtisticPairs] = useState([]);
    const [selectedArtisticIndex, setSelectedArtisticIndex] = useState(0);

    const code = selectedProduct?.codprodu;
    const fullUrl = selectedProduct?.imageBuena;
    const thumbUrl = selectedProduct?.imageBaja;
    const family = selectedProduct?.codfamil;
    const name = selectedProduct?.nombre;
    const brand = selectedProduct?.codmarca;
    const collection = selectedProduct?.coleccion;
    const fallback = normalizeUrl(defaultImageUrlModalProductos);

    // Every request belongs to a single variant; a late response must never
    // change the active product or the media of another variant.
    useEffect(() => {
        if (!code) return;
        const controller = new AbortController();
        const commit = (full, thumb) => {
            if (controller.signal.aborted) return;
            setMainItem({ key: 'product', kind: 'product', thumb, full });
            setSelectedImage(full);
            setMediaCode(code);
        };
        const full = normalizeUrl(fullUrl);
        const thumb = normalizeUrl(thumbUrl);
        if (full || thumb) {
            commit(full || thumb, thumb || full);
        } else {
            const load = async kind => {
                try {
                    const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/images/${encodeURIComponent(code)}/${kind}`, { signal: controller.signal });
                    return response.ok ? normalizeUrl((await response.json())?.ficadjunto) : null;
                } catch { return null; }
            };
            (async () => {
                const [high, low] = await Promise.all([load('PRODUCTO_BUENA'), load('PRODUCTO_BAJA')]);
                if (controller.signal.aborted) return;
                const images = { imageBuena: high || low || fallback, imageBaja: low || high || fallback };
                onResolvedImages(code, images);
                commit(images.imageBuena, images.imageBaja);
            })();
        }
        return () => controller.abort();
    }, [code, fullUrl, thumbUrl, fallback, onResolvedImages]);

    // The lightbox gallery is shared by the design, not by each colour.
    useEffect(() => {
        if (!name || !family) return;
        const controller = new AbortController();
        (async () => {
            try {
                const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/products/codfamil/${encodeURIComponent(family)}`, { signal: controller.signal });
                if (!res.ok) throw new Error('Gallery unavailable');
                const data = await res.json();
                const mismos = data.filter(p => sameProductDesign(p, { nombre: name, codfamil: family, codmarca: brand, coleccion: collection }));
                const images = await Promise.all(mismos.map(async prod => {
                    try {
                        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/images/${encodeURIComponent(prod.codprodu)}/PRODUCTO_BUENA`, { signal: controller.signal });
                        return response.ok ? normalizeUrl((await response.json())?.ficadjunto) : null;
                    } catch { return null; }
                }));
                if (!controller.signal.aborted) setGalleryImages(images.filter(Boolean));
            } catch {
                if (!controller.signal.aborted) setGalleryImages([]);
            }
        })();
        return () => controller.abort();
    }, [family, name, brand, collection]);

    useEffect(() => {
        const index = galleryImages.indexOf(selectedImage);
        setPhotoIndex(index >= 0 ? index : 0);
    }, [galleryImages, selectedImage]);

    useEffect(() => {
        setIsViewerOpen(false);
        // Only shared room photos remain valid while the new variant loads.
        setArtisticPairs(previous => previous.filter(pair => pair.kind === 'ambiente'));
        setSelectedArtisticIndex(0);
    }, [code]);

    // Artística (por codprodu) + Ambientes (por nombre normalizado)
    // Artística + Detallada por codprodu + Ambientes por nombre normalizado
    useEffect(() => {
        if (!selectedProduct?.codprodu) {
            setArtisticPairs([]);
            setSelectedArtisticIndex(0);
            return;
        }

        const cod = selectedProduct.codprodu;

        const normalizedNombre =
            normalizeProductNameForImages(
                selectedProduct?.nombre
            );

        let cancelled = false;

        (async () => {
            try {
                /*
                 * 1) Artística y detallada
                 * por codprodu.
                 */
                const [
                    artisticaBajaRes,
                    artisticaBuenaRes,
                    detalladaBajaRes,
                    detalladaBuenaRes,
                ] = await Promise.all([
                    fetch(
                        `${import.meta.env
                            .VITE_API_BASE_URL
                        }/api/images/${cod}/ARTISTICA_BAJA`
                    ),
                    fetch(
                        `${import.meta.env
                            .VITE_API_BASE_URL
                        }/api/images/${cod}/ARTISTICA_BUENA`
                    ),
                    fetch(
                        `${import.meta.env
                            .VITE_API_BASE_URL
                        }/api/images/${cod}/DETALLADA_BAJA`
                    ),
                    fetch(
                        `${import.meta.env
                            .VITE_API_BASE_URL
                        }/api/images/${cod}/DETALLADA_BUENA`
                    ),
                ]);

                const [
                    artisticaBajaJson,
                    artisticaBuenaJson,
                    detalladaBajaJson,
                    detalladaBuenaJson,
                ] = await Promise.all([
                    artisticaBajaRes.ok
                        ? artisticaBajaRes.json()
                        : null,

                    artisticaBuenaRes.ok
                        ? artisticaBuenaRes.json()
                        : null,

                    detalladaBajaRes.ok
                        ? detalladaBajaRes.json()
                        : null,

                    detalladaBuenaRes.ok
                        ? detalladaBuenaRes.json()
                        : null,
                ]);

                /*
                 * ARTÍSTICA
                 */
                const artisticaBajaUrl =
                    normalizeUrl(
                        artisticaBajaJson?.ficadjunto ||
                        artisticaBajaJson?.url
                    );

                const artisticaBuenaUrl =
                    normalizeUrl(
                        artisticaBuenaJson?.ficadjunto ||
                        artisticaBuenaJson?.url
                    );

                const artistic =
                    artisticaBajaUrl ||
                        artisticaBuenaUrl
                        ? [
                            {
                                key:
                                    'artistica',

                                kind:
                                    'artistica',

                                thumb:
                                    artisticaBajaUrl ||
                                    artisticaBuenaUrl,

                                full:
                                    artisticaBuenaUrl ||
                                    artisticaBajaUrl,
                            },
                        ]
                        : [];

                /*
                 * DETALLADA
                 */
                const detalladaBajaUrl =
                    normalizeUrl(
                        detalladaBajaJson?.ficadjunto ||
                        detalladaBajaJson?.url
                    );

                const detalladaBuenaUrl =
                    normalizeUrl(
                        detalladaBuenaJson?.ficadjunto ||
                        detalladaBuenaJson?.url
                    );

                const detailed =
                    detalladaBajaUrl ||
                        detalladaBuenaUrl
                        ? [
                            {
                                key:
                                    'detallada',

                                kind:
                                    'detallada',

                                thumb:
                                    detalladaBajaUrl ||
                                    detalladaBuenaUrl,

                                full:
                                    detalladaBuenaUrl ||
                                    detalladaBajaUrl,
                            },
                        ]
                        : [];

                /*
                 * 2) Ambientes por nombre
                 * normalizado.
                 */
                let ambiente = [];

                if (
                    normalizedNombre.length
                ) {
                    const response =
                        await fetch(
                            `${import.meta.env
                                .VITE_API_BASE_URL
                            }/api/images/product-name/${encodeURIComponent(
                                normalizedNombre
                            )}`
                        );

                    const json =
                        response.ok
                            ? await response.json()
                            : [];

                    const images =
                        ensureArray(
                            json
                        );

                    ambiente =
                        buildAmbientePairsFromImages(
                            images
                        );
                }

                /*
                 * Orden:
                 *
                 * artística
                 * detallada
                 * ambientes
                 */
                if (!cancelled) {
                    setArtisticPairs([
                        ...artistic,
                        ...detailed,
                        ...ambiente,
                    ]);

                    setSelectedArtisticIndex(
                        0
                    );
                }
            } catch {
                if (!cancelled) {
                    setArtisticPairs(
                        []
                    );

                    setSelectedArtisticIndex(
                        0
                    );
                }
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [
        selectedProduct?.codprodu,
        selectedProduct?.nombre,
    ]);
    // Opcional: blindaje para que nunca sea "" (evita warnings si alguien renderiza selectedImage sin check)
    const safeSelectedImage = typeof selectedImage === 'string' && selectedImage.trim() ? selectedImage : null;

    return {
        selectedImage: safeSelectedImage,
        mediaPending: mediaCode !== code,
        setSelectedImage,

        mainItem,
        setMainItem,

        galleryImages,
        isViewerOpen,
        setIsViewerOpen,
        photoIndex,
        setPhotoIndex,

        artisticPairs,
        setArtisticPairs,
        selectedArtisticIndex,
        setSelectedArtisticIndex,
    };
}