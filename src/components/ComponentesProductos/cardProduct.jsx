import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import debounce from 'lodash.debounce';
import { useCart } from '../CartContext';
import ProductBreadcrumbs from "../common/ProductBreadcrumbs";
import Modal from './modal';
import Filtro from '../filters/buttonFiltro';
import SubMenuCarousel from '../filters/SubMenuCarousel';
import ScrollToTopButton from "../common/ScrollToTopButton";
import CryptoJS from 'crypto-js';
import DesktopFiltersSidebar from "../filters/DesktopFiltersSidebar";
import { useTranslation } from 'react-i18next';
import { getSingleUsageDisplayValue } from '../../utils/usageDisplay';
import { productSearchParams } from '../../utils/productSearchNavigation';
import { cdnUrl } from '../../Constants/cdn';
import { secretKey, itemsPerPage, defaultImageUrl, apiUrl, usoImages, mantenimientoImages } from '../../Constants/constants';
import {
    Compass,
    Filter,
    Layers,
    Search,
    Tag,
    Wrench,
    Type,
    LayoutGrid,
    List,
    ArrowDownAZ,
    ArrowUpAZ,
} from "lucide-react";
import "./productSpecialIcons.css";

const ProductSpecialIcons = ({ product, language }) => {
    const usages = new Set(String(product.uso || '').split(';').map(v => v.trim().toUpperCase()));
    const keys = ['FR', 'IMO', 'OUTDOOR'].filter(key => usages.has(key));
    if (typeof product.mantenimiento === 'string' && /EASY\s*CLEAN/i.test(product.mantenimiento)) {
        const xml = new DOMParser().parseFromString(product.mantenimiento, 'text/xml');
        if (Array.from(xml.getElementsByTagName('Valor')).some(node => node.textContent.trim().toUpperCase().replace(/\s+/g, '') === 'EASYCLEAN')) keys.push('EASYCLEAN');
    }
    if (!keys.length) return null;
    const labels = ({ es: ['Ignífugo', 'Uso marítimo', 'Exterior', 'Fácil de limpiar'], en: ['Flame retardant', 'Marine use', 'Outdoor', 'Easy clean'], fr: ['Ignifugé', 'Usage maritime', 'Extérieur', 'Facile à nettoyer'] })[language?.split('-')[0]] || ['Flame retardant', 'Marine use', 'Outdoor', 'Easy clean'];
    return (
        <div className="cjmw-special-icons">
            {keys.map(key => {
                const label = labels[['FR', 'IMO', 'OUTDOOR', 'EASYCLEAN'].indexOf(key)];
                return (
                    <button
                        key={key}
                        type="button"
                        className="cjmw-special-icon"
                        aria-label={label}
                        onClick={event => event.currentTarget.focus({ preventScroll: true })}
                        onKeyDown={event => {
                            if (event.key === 'Escape') event.currentTarget.blur();
                        }}
                    >
                        <img
                            src={key === 'EASYCLEAN' ? mantenimientoImages.EASYCLEAN : usoImages[key]}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="cjmw-special-icon-image"
                        />
                        <span className="cjmw-special-icon-label" aria-hidden="true">
                            {label}
                        </span>
                    </button>
                );
            })}
        </div>
    );
};

const LazyImage = ({ src, alt, className }) => {
    const [visible, setVisible] = useState(false);
    const ref = useRef(null);

    useEffect(() => {
        const obs = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setVisible(true);
                obs.disconnect();
            }
        }, { threshold: 0.1 });

        if (ref.current) obs.observe(ref.current);
        return () => obs.disconnect();
    }, []);

    return (
        <div ref={ref} className="w-full h-full bg-gray-100">
            {visible && (
                <img
                    src={src}
                    alt={alt}
                    className={className}
                    onError={(e) => { e.currentTarget.src = defaultImageUrl; }}
                />
            )}
        </div>
    );
};

const asBoolean = (value) => {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value !== 0;
    if (typeof value === 'string') {
        const normalized = value.trim().toLowerCase();
        return ['true', '1', 'yes', 'si', 'sí'].includes(normalized);
    }
    return false;
};

const extractNumber = (value) => {
    if (value == null) return null;
    const sanitized = String(value)
        .replace(/[^0-9,.-]/g, '')
        .replace(/,(?=\d{3}(?:\D|$))/g, '')
        .replace(',', '.');
    const num = Number(sanitized);
    return Number.isFinite(num) ? num : null;
};

const formatPrice = (value, currencyHint) => {
    if (!Number.isFinite(value)) return null;

    if (typeof currencyHint === 'string') {
        const trimmed = currencyHint.trim();
        if (/^[A-Za-z]{3}$/.test(trimmed)) {
            try {
                return new Intl.NumberFormat(undefined, {
                    style: 'currency',
                    currency: trimmed.toUpperCase(),
                }).format(value);
            } catch {
                //
            }
        }
        if (trimmed.length > 0 && trimmed.length <= 2) {
            return `${trimmed} ${value.toLocaleString()}`;
        }
    }

    try {
        return new Intl.NumberFormat(undefined, {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2,
        }).format(value);
    } catch {
        return value.toString();
    }
};

/* ──────────────────────────────────────────────────────────────────────────────
   NAVIDAD: Prefijos y descuento por defecto (DESACTIVADO)
   ────────────────────────────────────────────────────────────────────────────── */
// const STATIC_SALE_PREFIXES = ['ADELFAS', 'GENESIS'];
// const HOLIDAY_DEFAULT_DISCOUNT = 30;

const resolveSaleInfo = (product = {}) => {
    const normalizedName = (product.nombre || '')
        .trim()
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toUpperCase();

    // const nameIsStaticSale = STATIC_SALE_PREFIXES.some((prefix) =>
    //     normalizedName.startsWith(prefix)
    // );
    const nameIsStaticSale = false;

    const saleFlags = [
        product.enOferta,
        product.oferta,
        product.esOferta,
        product.esoferta,
        product.isOnSale,
        product.en_promocion,
        product.promocion,
        product.promo,
    ];

    const rawSalePrice =
        product.precioOferta ??
        product.precio_oferta ??
        product.precioPromocion ??
        product.precio_promocion ??
        product.salePrice ??
        product.priceOffer ??
        product.offerPrice ??
        null;

    const rawOriginalPrice =
        product.precioOriginal ??
        product.precio_original ??
        product.precio ??
        product.precioVenta ??
        product.price ??
        product.precioLista ??
        null;

    const rawDiscount =
        product.descuento ??
        product.discount ??
        product.porcentajeDescuento ??
        product.porcentaje_descuento ??
        product.offPercent ??
        product.discountPercent ??
        null;

    const salePriceNumber = extractNumber(rawSalePrice);
    const originalPriceNumber = extractNumber(rawOriginalPrice);
    const explicitDiscount = extractNumber(rawDiscount);

    let derivedDiscount = Number.isFinite(explicitDiscount)
        ? Math.round(explicitDiscount)
        : null;

    if (
        derivedDiscount == null &&
        Number.isFinite(salePriceNumber) &&
        Number.isFinite(originalPriceNumber) &&
        originalPriceNumber > 0
    ) {
        const computed = Math.round((1 - salePriceNumber / originalPriceNumber) * 100);
        if (Number.isFinite(computed) && computed > 0) {
            derivedDiscount = computed;
        }
    }

    // if (nameIsStaticSale && derivedDiscount == null) {
    //     derivedDiscount = HOLIDAY_DEFAULT_DISCOUNT;
    // }

    const currencyHint =
        product.moneda ||
        product.currency ||
        product.simboloMoneda ||
        product.currencySymbol ||
        null;

    const salePrice = Number.isFinite(salePriceNumber)
        ? formatPrice(salePriceNumber, currencyHint)
        : rawSalePrice != null
            ? String(rawSalePrice)
            : null;

    const originalPrice = Number.isFinite(originalPriceNumber)
        ? formatPrice(originalPriceNumber, currencyHint)
        : rawOriginalPrice != null
            ? String(rawOriginalPrice)
            : null;

    const isOnSale =
        // nameIsStaticSale ||
        saleFlags.some(asBoolean) ||
        Boolean(derivedDiscount) ||
        Boolean(salePrice);

    return {
        isOnSale,
        isLiquidation: false,
        discount: Number.isFinite(derivedDiscount) ? derivedDiscount : null,
        salePrice,
        originalPrice,
    };
};



const CONTEXT_TOKEN_KEYS = [
    'search',
    'brand',
    'collection',
    'fabricType',
    'fabricPattern',
    'uso',
    'mantenimiento',
    'type',
];

const TOKEN_ORDER = [
    'search',
    'brand',
    'collection',
    'fabricType',
    'fabricPattern',
    'uso',
    'mantenimiento',
    'type',
];

export default function CardProduct() {
    const { t, i18n } = useTranslation('cardProduct');
    const emptyResultsFallback = {"es": {"title": "No se han encontrado resultados", "description": "Prueba con otros términos de búsqueda o elimina los filtros para descubrir nuestro catálogo.", "action": "Ver todos los productos"}, "en": {"title": "No results found", "description": "Try different search terms or clear the filters to explore our catalogue.", "action": "View all products"}, "fr": {"title": "Aucun résultat trouvé", "description": "Essayez d’autres termes de recherche ou effacez les filtres pour découvrir notre catalogue.", "action": "Voir tous les produits"}}[(i18n.resolvedLanguage || i18n.language || "en").split("-")[0]];
    const { addToCart } = useCart();
    const location = useLocation();
    const navigate = useNavigate();
    const nextPageRequestRef = useRef(null);
    const containerRef = useRef(null);
    const sentinelRef = useRef(null);
    const observerRef = useRef(null);
    const controllerRef = useRef(null);
    const userHasScrolledRef = useRef(false);
    const [
        mobileFiltersOpen,
        setMobileFiltersOpen
    ] = useState(false);
    const getQueryString = useCallback(() => {
        if (location.search && location.search !== '?') return location.search;

        const hash = location.hash || window.location.hash || '';
        const qIndex = hash.indexOf('?');
        return qIndex >= 0 ? hash.slice(qIndex) : '';
    }, [location.search, location.hash]);

    const params = useMemo(() => new URLSearchParams(getQueryString()), [getQueryString]);

    // URL params (ya unificados: search o hash)
    const searchQuery = params.get('search');
    const pidEnc = params.get('pid');
    const productId = params.get('productId');
    const fabricPattern = params.get('fabricPattern');
    const uso = params.get('uso');
    const brand = params.get('brand');
    const fabricType = params.get('fabricType');
    const collection = params.get('collection');
    const typeParam = params.get('type');
    const mantenimiento = params.get('mantenimiento');

    // const isHolidayParam = params.get('holiday') === '1';

    const decryptedPid = pidEnc
        ? CryptoJS.AES.decrypt(pidEnc, secretKey).toString(CryptoJS.enc.Utf8)
        : null;
    const fetchByIdParam = decryptedPid || productId;

    // State
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [page, setPage] = useState(1);
    const [totalProducts, setTotalProducts] = useState(0);
    const [hasMore, setHasMore] = useState(false);
    const [filters, setFilters] = useState({});
    const [activeCategory, setActiveCategory] = useState(null);

    // UI
    const [searchInput, setSearchInput] = useState('');
    const [sortOrder, setSortOrder] = useState('alpha-asc');
    const [viewMode, setViewMode] = useState('grid4');

    // Marca si el usuario ha hecho scroll (para no auto-cargar sin interacción)
    useEffect(() => {
        const onScroll = () => {
            userHasScrolledRef.current = true;
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    // useEffect(() => {
    //     setShowOnlyHoliday(isHolidayParam);
    // }, [isHolidayParam]);

    useEffect(() => {
        setSearchInput(searchQuery || '');
    }, [searchQuery]);

    useEffect(() => {
        setActiveCategory(uso || fabricType || fabricPattern || mantenimiento || null);
    }, [uso, fabricType, fabricPattern, mantenimiento]);

    const getArray = useCallback((key) => {
        const seen = new Set();
        const values = params
            .getAll(key)
            .map((value) => (value == null ? '' : value.trim()))
            .filter(Boolean)
            .filter((value) => {
                const normalized = value
                    .normalize('NFD')
                    .replace(/\p{Diacritic}/gu, '')
                    .toUpperCase();
                if (seen.has(normalized)) return false;
                seen.add(normalized);
                return true;
            });
        return values;
    }, [params]);

    const buildAppliedFilters = useCallback(() => {
        if (searchQuery?.trim()) return { search: searchQuery };
        const ap = {};

        const brands = getArray('brand');
        const colors = getArray('color');
        const collections = getArray('collection');
        const fabricTypes = getArray('fabricType');
        const patterns = getArray('fabricPattern');

        const martindales = getArray('martindale')
            .map((value) => Number(value))
            .filter(Number.isFinite);

        const martindaleRanges =
            getArray('martindaleRange');

        const usos =
            getArray('uso');

        const mantenimientos =
            getArray('mantenimiento');

        const codtipos =
            getArray('codtipo');

        if (brands.length) {
            ap.brand = brands;
        }

        if (colors.length) {
            ap.color = colors;
        }

        if (collections.length) {
            ap.collection = collections;
        }

        if (fabricTypes.length) {
            ap.fabricType = fabricTypes;
        }

        if (patterns.length) {
            ap.fabricPattern = patterns;
        }

        if (martindales.length) {
            ap.martindale = martindales;
        }

        if (martindaleRanges.length) {
            ap.martindaleRanges =
                martindaleRanges;
        }

        if (usos.length) {
            ap.uso = usos;
        }

        if (mantenimientos.length) {
            ap.mantenimiento =
                mantenimientos;
        }

        /*
         * Si viene un codtipo explícito en la URL,
         * respetamos ese código.
         */
        if (codtipos.length) {
            ap.codtipo = codtipos;
        }

        /*
         * WALLPAPERS - VER TODO
         *
         * Solo ponemos los tres códigos cuando
         * no se ha seleccionado un tipo concreto.
         */
        if (
            typeParam === 'wallpaper' &&
            !codtipos.length
        ) {
            ap.codtipo = [
                '103',
                '111',
                '112'
            ];
        }

        /*
         * TELAS - VER TODO
         */
        if (
            typeParam === 'tela' &&
            !codtipos.length
        ) {
            ap.codtipo = ['101'];
        }

        return ap;
    }, [
        getArray,
        searchQuery,
        typeParam
    ]);

    const fetchLowResImage = useCallback(async (codprodu) => {
        if (!codprodu) {
            return null;
        }

        try {
            const response = await fetch(
                `${apiUrl}/api/images/${encodeURIComponent(
                    codprodu
                )}/PRODUCTO_BAJA`
            );

            if (!response.ok) {
                return null;
            }

            const data = await response.json();

            if (!data?.ficadjunto) {
                return null;
            }

            return cdnUrl(data.ficadjunto);
        } catch {
            return null;
        }
    }, []);

    const normalizeSuggestionName = (value) =>
        String(value || "")
            .trim()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/\s+/g, " ")
            .toUpperCase();

    const preferSuggestionsWithImage = (
        products,
        defaultImageUrl
    ) => {
        const bestByName = new Map();

        for (const product of products || []) {
            const nameKey =
                normalizeSuggestionName(
                    product?.nombre
                );

            if (!nameKey) {
                continue;
            }

            const current =
                bestByName.get(
                    nameKey
                );

            const hasOwnImage =
                Boolean(
                    product?.imageBaja &&
                    product.imageBaja !==
                    defaultImageUrl &&
                    product?.imageCodprodu ===
                    product?.codprodu
                );

            /*
             * Si todavía no existe sugerencia,
             * guardamos esta.
             */
            if (!current) {
                bestByName.set(
                    nameKey,
                    {
                        product,
                        hasOwnImage,
                    }
                );

                continue;
            }

            /*
             * Si la sugerencia actual no tiene
             * imagen pero esta sí, sustituimos.
             */
            if (
                !current.hasOwnImage &&
                hasOwnImage
            ) {
                bestByName.set(
                    nameKey,
                    {
                        product,
                        hasOwnImage,
                    }
                );
            }
        }

        return Array.from(
            bestByName.values()
        ).map(
            ({ product }) =>
                product
        );
    };

    const normalizeProductName = (value) =>
        String(value || "")
            .trim()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/\s+/g, " ")
            .toUpperCase();

    const findAlternativeProductImage = useCallback(
        async (prod) => {
            const productName =
                String(prod?.nombre || "").trim();

            if (!productName) {
                return null;
            }

            try {
                const url = new URL(
                    `${apiUrl}/api/products/search-products`
                );

                url.searchParams.set(
                    "query",
                    productName
                );

                url.searchParams.set(
                    "limit",
                    "50"
                );

                url.searchParams.set(
                    "page",
                    "1"
                );

                let response =
                    await fetch(url);

                // Compatibilidad con el endpoint antiguo
                if (!response.ok) {
                    const legacyUrl =
                        new URL(
                            `${apiUrl}/api/products/search`
                        );

                    legacyUrl.searchParams.set(
                        "query",
                        productName
                    );

                    legacyUrl.searchParams.set(
                        "limit",
                        "50"
                    );

                    legacyUrl.searchParams.set(
                        "page",
                        "1"
                    );

                    response =
                        await fetch(
                            legacyUrl
                        );
                }

                if (!response.ok) {
                    return null;
                }

                const data =
                    await response.json();

                const candidates =
                    Array.isArray(
                        data?.products
                    )
                        ? data.products
                        : Array.isArray(data)
                            ? data
                            : [];

                const normalizedName =
                    normalizeProductName(
                        productName
                    );

                const sameProductCandidates =
                    candidates.filter(
                        (candidate) =>
                            candidate?.codprodu &&
                            candidate.codprodu !==
                            prod.codprodu &&
                            normalizeProductName(
                                candidate.nombre
                            ) ===
                            normalizedName
                    );

                for (const candidate of sameProductCandidates) {
                    const image =
                        await fetchLowResImage(
                            candidate.codprodu
                        );

                    if (image) {
                        return {
                            image,
                            sourceProduct:
                                candidate,
                        };
                    }
                }

                return null;
            } catch (error) {
                console.error(
                    `Error buscando imagen alternativa para ${productName}:`,
                    error
                );

                return null;
            }
        },
        [fetchLowResImage]
    );

    const loadLowRes = useCallback(
        async (
            prod,
            {
                allowAlternativeImage = true
            } = {}
        ) => {
            const ownImage =
                await fetchLowResImage(
                    prod.codprodu
                );

            if (ownImage) {
                return {
                    ...prod,
                    imageBaja:
                        ownImage,
                    imageCodprodu:
                        prod.codprodu,
                };
            }

            /*
             * En búsquedas rápidas no queremos
             * reutilizar la imagen de otro color.
             *
             * Si SNOW no tiene imagen:
             * SNOW -> default.webp
             *
             * Nunca:
             * SNOW -> foto de IVORY
             */
            if (!allowAlternativeImage) {
                return {
                    ...prod,
                    imageBaja:
                        defaultImageUrl,
                    imageCodprodu:
                        null,
                };
            }

            /*
             * En otros listados sí permitimos
             * buscar otra variante del mismo producto.
             */
            const alternative =
                await findAlternativeProductImage(
                    prod
                );

            if (alternative?.image) {
                return {
                    ...prod,
                    imageBaja:
                        alternative.image,
                    imageCodprodu:
                        alternative
                            .sourceProduct
                            ?.codprodu ||
                        null,
                };
            }

            return {
                ...prod,
                imageBaja:
                    defaultImageUrl,
                imageCodprodu:
                    null,
            };
        },
        [
            fetchLowResImage,
            findAlternativeProductImage,
        ]
    );

    const preloadHighResInto = useCallback(async (prod) => {
        try {
            const hi = await fetch(
                `${apiUrl}/api/images/${prod.codprodu}/PRODUCTO_BUENA`
            ).then((r) => (r.ok ? r.json() : null));
            if (hi) {
                setSelectedProduct((prev) =>
                    prev && prev.codprodu === prod.codprodu
                        ? { ...prev, imageBuena: cdnUrl(`${hi.ficadjunto}`) }
                        : prev
                );
            }
        } catch {
            //
        }
    }, []);

    // fetch normal de productos (sin función duplicada dentro)
    const fetchProducts = useCallback(async (pageNum = 1, appliedFilters = {}) => {
        controllerRef.current?.abort();
        const controller = new AbortController();
        controllerRef.current = controller;

        setLoading(true);
        setError(null);

        try {
            let data;
            let list;

            if (appliedFilters.search && String(appliedFilters.search).trim()) {
                const u = new URL(`${apiUrl}/api/products/search-products`);
                u.searchParams.set('query', String(appliedFilters.search).trim());
                u.searchParams.set('limit', itemsPerPage);
                u.searchParams.set('page', pageNum);

                let resp = await fetch(u, { signal: controller.signal });
                if (!resp.ok) {
                    const legacy = new URL(`${apiUrl}/api/products/search`);
                    legacy.searchParams.set('query', String(appliedFilters.search).trim());
                    legacy.searchParams.set('limit', itemsPerPage);
                    legacy.searchParams.set('page', pageNum);
                    resp = await fetch(legacy, { signal: controller.signal });
                }
                if (!resp.ok) throw new Error('Error searching');
                data = await resp.json();
                list = data.products || [];
            } else {
                const hasFilters =
                    Object.keys(appliedFilters).length > 0 &&
                    Object.entries(appliedFilters).some(
                        ([k, v]) =>
                            k !== 'search' &&
                            (Array.isArray(v) ? v.length > 0 : Boolean(v))
                    );

                if (hasFilters) {
                    const resp = await fetch(
                        `${apiUrl}/api/products/filter?page=${pageNum}&limit=${itemsPerPage}`,
                        {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(appliedFilters),
                            signal: controller.signal,
                        }
                    );
                    if (!resp.ok) throw new Error('Error filtering');
                    data = await resp.json();
                    list = data.products || [];
                } else {
                    const resp = await fetch(
                        `${apiUrl}/api/products?limit=${itemsPerPage}&page=${pageNum}`,
                        { signal: controller.signal }
                    );
                    if (!resp.ok) throw new Error('Error fetching');
                    data = await resp.json();
                    list = data.products || data;
                }
            }

            const isQuickSearch =
                Boolean(
                    appliedFilters.search &&
                    String(
                        appliedFilters.search
                    ).trim()
                );

            const wi =
                await Promise.all(
                    (list || []).map(
                        (product) =>
                            loadLowRes(
                                product,
                                {
                                    allowAlternativeImage:
                                        !isQuickSearch,
                                }
                            )
                    )
                );

            const processedProducts =
                isQuickSearch
                    ? preferSuggestionsWithImage(
                        wi,
                        defaultImageUrl
                    )
                    : wi;


            setProducts((prev) => {
                if (!isQuickSearch) {
                    return pageNum > 1
                        ? [
                            ...prev,
                            ...processedProducts,
                        ]
                        : processedProducts;
                }

                /*
                 * En búsqueda agrupamos también con
                 * páginas ya cargadas.
                 *
                 * Si existe el mismo nombre varias veces,
                 * preferimos la variante que realmente
                 * tenga fotografía propia.
                 */
                const combined =
                    pageNum > 1
                        ? [
                            ...prev,
                            ...processedProducts,
                        ]
                        : processedProducts;

                return preferSuggestionsWithImage(
                    combined,
                    defaultImageUrl
                );
            });

            const totalFromApi =
                data?.pagination?.totalResults ??
                data?.total ??
                data?.pagination?.totalValidResults ??
                null;

            const hasNextFromApi =
                typeof data?.pagination?.hasNextPage === 'boolean'
                    ? data.pagination.hasNextPage
                    : undefined;

            if (totalFromApi !== null && Number.isFinite(totalFromApi)) {
                setTotalProducts(totalFromApi);
                const computedHasMore =
                    typeof hasNextFromApi === 'boolean'
                        ? hasNextFromApi
                        : pageNum * itemsPerPage < totalFromApi;

                setHasMore(computedHasMore);

                if (!computedHasMore) {
                    try {
                        observerRef.current?.disconnect();
                        observerRef.current = null;
                    } catch {
                        //
                    }
                }
            } else {
                const maybeMore = wi.length === itemsPerPage;
                setHasMore(maybeMore);
                const fallbackTotal =
                    (pageNum - 1) * itemsPerPage + wi.length + (maybeMore ? 1 : 0);
                setTotalProducts(fallbackTotal);

                if (!maybeMore) {
                    try {
                        observerRef.current?.disconnect();
                        observerRef.current = null;
                    } catch {
                        //
                    }
                }
            }
        } catch (err) {
            if (err.name !== 'AbortError') setError(err.message);
            setHasMore(false);
            try {
                observerRef.current?.disconnect();
                observerRef.current = null;
            } catch {
                //
            }
        } finally {
            if (controllerRef.current === controller) {
                setLoading(false);
            }
        }
    }, [getQueryString, loadLowRes, navigate]);

    // fetch por id (modal)
    const fetchById = useCallback(async (id) => {
        controllerRef.current?.abort();
        const controller = new AbortController();
        controllerRef.current = controller;

        setLoading(true);
        setError(null);
        try {
            const r = await fetch(`${apiUrl}/api/products/${id}`, {
                signal: controller.signal,
            });
            if (!r.ok) throw new Error('Error fetching by ID');
            const prod = await r.json();
            const low = await loadLowRes(prod);
            setSelectedProduct(low);
            setModalOpen(true);
            preloadHighResInto(low);
        } catch (err) {
            if (err.name !== 'AbortError') setError(err.message);
        } finally {
            if (controllerRef.current === controller) {
                setLoading(false);
            }
        }
    }, [loadLowRes, preloadHighResInto]);

    // Abrir la modal únicamente cuando la URL contiene un producto explícito.
    useEffect(() => {
        if (!fetchByIdParam) return undefined;

        try {
            observerRef.current?.disconnect();
            observerRef.current = null;
        } catch {
            //
        }

        fetchById(fetchByIdParam);

        return () => controllerRef.current?.abort();
    }, [fetchByIdParam, fetchById]);

    // Si desaparece pid/productId de la URL, limpiar cualquier modal abierta por URL.
    useEffect(() => {
        if (fetchByIdParam) return;

        setModalOpen(false);
        setSelectedProduct(null);
    }, [fetchByIdParam]);


    // filtros desde <Filtro> (acepta total opcional)
    const handleFilteredProducts = (prods, selFilters, total) => {
        try {
            observerRef.current?.disconnect();
            observerRef.current = null;
        } catch {
            //
        }
        const safe = Array.isArray(prods) ? prods : [];
        const normalizedTotal = Number.isFinite(total) ? total : safe.length;

        setProducts(safe);
        setFilters(selFilters);
        setPage(1);

        // 1) cuando no hay resultados, conservar filtros actuales
        if (normalizedTotal === 0) {
            setTotalProducts(0);
            setHasMore(false);

            const u = new URLSearchParams(getQueryString());
            u.set('page', '1');
            navigate(`/products?${u.toString()}`,);

            try {
                window.scrollTo({ top: 0, behavior: 'auto' });
            } catch {
                //
            }
            return;
        }

        setTotalProducts(
            normalizedTotal > itemsPerPage && safe.length >= itemsPerPage
                ? itemsPerPage + 1
                : normalizedTotal
        );
        setHasMore(normalizedTotal > itemsPerPage && safe.length >= itemsPerPage);

        const u = new URLSearchParams();
        u.set('page', '1');
        navigate(`/products?${u.toString()}`);
        try {
            window.scrollTo({ top: 0, behavior: 'auto' });
        } catch {
            //
        }
    };

    const queryKey = useMemo(() => {
        const u = new URLSearchParams(getQueryString());
        u.delete('page'); // clave: cambios de filtros sí, cambios de página no
        return u.toString();
    }, [getQueryString]);

    // Buscador: una sola fuente de verdad (URL), sin conservar productos abiertos.
    const applySearch = useCallback((rawValue) => {
        const value = String(rawValue || '').trim();
        const nextParams = productSearchParams(value, getQueryString());
        if (!nextParams || nextParams.toString() === new URLSearchParams(getQueryString()).toString()) return;

        // Cancelar cualquier petición o búsqueda anterior.
        controllerRef.current?.abort();

        // Una búsqueda nueva nunca debe conservar una modal o producto anterior.
        setModalOpen(false);
        setSelectedProduct(null);

        navigate(`/products?${nextParams.toString()}`, {
            replace: true,
        });
    }, [getQueryString, navigate]);

    const debouncedNavigateSearch = useMemo(
        () => debounce(applySearch, 450),
        [applySearch]
    );

    useEffect(() => {
        return () => {
            debouncedNavigateSearch.cancel();
        };
    }, [debouncedNavigateSearch]);

    const onChangeSearchInput = (e) => {
        const value = e.target.value;
        setSearchInput(value);

        const trimmedValue = value.trim();

        // FR debe poder buscarse con dos caracteres.
        if (trimmedValue.length > 0 && trimmedValue.length < 2) {
            debouncedNavigateSearch.cancel();
            return;
        }

        debouncedNavigateSearch(value);
    };

    const onKeyDownSearchInput = (e) => {
        if (e.key !== 'Enter') return;

        e.preventDefault();
        debouncedNavigateSearch.cancel();
        applySearch(searchInput);
    };

    // 2) paginación: reemplazar, no apilar
    const loadMore = () => {
        if (loading || !hasMore) return;

        const current = parseInt(
            new URLSearchParams(getQueryString()).get('page') || '1',
            10
        );

        const nxt = current + 1;

        if (nextPageRequestRef.current === nxt) return;

        nextPageRequestRef.current = nxt;

        setPage(nxt);

        const u = new URLSearchParams(getQueryString());
        u.set('page', String(nxt));

        navigate(`/products?${u.toString()}`);
    };

    useEffect(() => {
        if (fetchByIdParam) return;

        setProducts([]);
        setHasMore(false);
        setTotalProducts(0);

        nextPageRequestRef.current = null;

        try {
            observerRef.current?.disconnect();
            observerRef.current = null;
        } catch {
            //
        }

        // La entrada al catálogo o un cambio de filtros siempre empieza
        // desde la primera página.
        setPage(1);

        const currentParams = new URLSearchParams(getQueryString());
        const currentPage = parseInt(currentParams.get('page') || '1', 10);

        // Si hemos recargado estando en page > 1, normalizamos la URL,
        // pero la petición de página 1 se realiza igualmente aquí.
        if (currentPage !== 1) {
            currentParams.set('page', '1');

            navigate(`/products?${currentParams.toString()}`, {
                replace: true,
            });
        }

        const appliedFilters = buildAppliedFilters();
        fetchProducts(1, appliedFilters);

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [queryKey, fetchByIdParam]);

    // 3) dejar solo este efecto para page > 1
    useEffect(() => {
        if (fetchByIdParam) return;
        if (page <= 1) return;

        const ap = buildAppliedFilters();
        fetchProducts(page, ap);

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, fetchByIdParam]);

    useEffect(() => {
        nextPageRequestRef.current = null;
    }, [page]);

    // observer: solo si realmente hay más
    useEffect(() => {
        if (observerRef.current) {
            try {
                observerRef.current.disconnect();
            } catch {
                //
            }
            observerRef.current = null;
        }

        if (!(hasMore && !loading)) return;

        const obs = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && !loading && hasMore) {
                    loadMore();
                }
            },
            { root: null, rootMargin: '600px', threshold: 0 }
        );

        const el = sentinelRef.current;
        if (el) obs.observe(el);
        observerRef.current = obs;

        return () => {
            try {
                obs.disconnect();
            } catch {
                //
            }
            observerRef.current = null;
        };
    }, [hasMore, loading, page, getQueryString]);

    // dedup
    const uniqueProducts = products.filter(
        (p, i, arr) => arr.findIndex((x) => x.codprodu === p.codprodu) === i
    );

    const productsWithSaleInfo = useMemo(
        () =>
            uniqueProducts.map((p) => ({
                ...p,
                _saleInfo: resolveSaleInfo(p),
            })),
        [uniqueProducts]
    );

    // Los resultados ya llegan filtrados desde la API.
    // No se vuelven a filtrar con el texto local para evitar resultados antiguos
    // o cambios de listado antes de que termine la consulta.
    const displayed = [...productsWithSaleInfo];

    displayed.sort((a, b) => {
        if (sortOrder === 'alpha-asc') return (a.nombre || '').localeCompare(b.nombre || '');
        if (sortOrder === 'alpha-desc') return (b.nombre || '').localeCompare(a.nombre || '');
        return 0;
    });

    useEffect(() => {
        if (!searchInput.trim() && containerRef.current) {
            containerRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [searchInput]);

    const filterLabelMap = useMemo(
        () => ({
            brand: t('filters.brand', 'Marca'),
            color: t('filters.color', 'Color'),
            collection: t('filters.collection', 'Colección'),
            fabricType: t('filters.fabricType', 'Tipo de tejido'),
            fabricPattern: t('filters.fabricPattern', 'Diseño'),
            martindale: t('filters.martindale', 'Martindale'),
            martindaleRange: t('filters.martindaleRange', 'Resistencia'),
            uso: t('filters.usage', 'Uso'),
            mantenimiento: t('filters.maintenance', 'Mantenimiento'),
            search: t('filters.search', 'Búsqueda'),
            type: t('filters.type', 'Tipo'),
        }),
        [t]
    );

    const translateSummaryTitle = useCallback(
        (key, options, fallbackFactory) => {
            const translation = t(key, options ?? {});
            if (translation && translation !== key) {
                return translation;
            }
            if (typeof fallbackFactory === 'function') {
                return fallbackFactory();
            }
            return fallbackFactory;
        },
        [t]
    );

    const chipEntries = useMemo(() => {
        const entries = [];
        const currentParams = new URLSearchParams(getQueryString());

        const pushEntries = (key, values) => {
            values.forEach((value) => {
                if (value != null && String(value).trim()) {
                    entries.push({ key, value: String(value).trim() });
                }
            });
        };

        pushEntries('brand', currentParams.getAll('brand'));
        pushEntries('color', currentParams.getAll('color'));
        pushEntries('collection', currentParams.getAll('collection'));
        pushEntries('fabricType', currentParams.getAll('fabricType'));
        pushEntries('fabricPattern', currentParams.getAll('fabricPattern'));
        pushEntries('martindale', currentParams.getAll('martindale'));
        pushEntries('martindaleRange', currentParams.getAll('martindaleRange'));
        pushEntries('uso', currentParams.getAll('uso'));
        pushEntries('mantenimiento', currentParams.getAll('mantenimiento'));

        const searchTerm = currentParams.get('search');
        if (searchTerm) entries.push({ key: 'search', value: searchTerm });

        const typeValue = currentParams.get('type');
        if (typeValue) entries.push({ key: 'type', value: typeValue });

        return entries;
    }, [getQueryString]);

    const handleRemoveFilter = (key, value) => {
        const updated = new URLSearchParams(getQueryString());
        if (key === 'search') {
            debouncedNavigateSearch.cancel();
            controllerRef.current?.abort();
            setSearchInput('');
            setModalOpen(false);
            setSelectedProduct(null);
            updated.delete('search');
            updated.delete('pid');
            updated.delete('productId');
        } else {
            const values = updated.getAll(key).filter((v) => v !== value);
            updated.delete(key);
            values.forEach((v) => updated.append(key, v));
        }
        updated.set('page', '1');
        navigate(`/products?${updated.toString()}`);
    };

    const handleClearFilters = () => {
        debouncedNavigateSearch.cancel();
        controllerRef.current?.abort();
        setSearchInput('');
        setModalOpen(false);
        setSelectedProduct(null);

        const cleared = new URLSearchParams();
        cleared.set('page', '1');
        navigate(`/products?${cleared.toString()}`, { replace: true });
    };

    const BRAND_CODE_LABEL_MAP = {
        ARE: 'ARENA',
        BAS: 'BASSARI',
        FLA: 'FLAMENCO',
        CJM: 'CJM',
        HAR: 'HARBOUR',
    };

    const formatBrandValue = (value) => {
        const code = String(value || '').trim().toUpperCase();
        if (!code) return value;

        const label = BRAND_CODE_LABEL_MAP[code];
        return label ? `${label}` : value;
    };

    const contextSummary = useMemo(() => {
        const trimmedSearch = (searchQuery || '').trim();
        if (trimmedSearch) {
            return {
                badge: t('summary.badge.search', 'Búsqueda activa'),
                title: translateSummaryTitle(
                    'summary.title.search',
                    { value: trimmedSearch },
                    () => `${filterLabelMap.search}: "${trimmedSearch}"`
                ),
                description: t(
                    'summary.description.search',
                    'Puedes ajustar filtros para afinar la búsqueda.'
                ),
                icon: 'search',
            };
        }

        const [brandValue] = getArray('brand');
        if (brandValue) {
            const formattedBrand = formatBrandValue(brandValue);

            return {
                badge: t('summary.badge.brand', 'Marca seleccionada'),
                title: translateSummaryTitle(
                    'summary.title.brand',
                    { value: formattedBrand },
                    () => `${filterLabelMap.brand}: ${formattedBrand}`
                ),
                description: t(
                    'summary.description.brand',
                    'Combina esta marca con otros filtros para encontrar la pieza ideal.'
                ),
                icon: 'brand',
            };
        }

        const [collectionValue] = getArray('collection');
        if (collectionValue) {
            return {
                badge: t('summary.badge.collection', 'Colección activa'),
                title: translateSummaryTitle(
                    'summary.title.collection',
                    { value: collectionValue },
                    () => `${filterLabelMap.collection}: ${collectionValue}`
                ),
                description: t(
                    'summary.description.collection',
                    'Explora otras categorías para complementar esta colección.'
                ),
                icon: 'collection',
            };
        }

        const [typeValue] = getArray('fabricType');
        if (typeValue) {
            return {
                badge: t('summary.badge.fabricType', 'Tipo destacado'),
                title: translateSummaryTitle(
                    'summary.title.fabricType',
                    { value: typeValue },
                    () => `${filterLabelMap.fabricType}: ${typeValue}`
                ),
                description: t(
                    'summary.description.fabricType',
                    'Filtra por color o colección para perfilar la búsqueda.'
                ),
                icon: 'fabricType',
            };
        }

        const [patternValue] = getArray('fabricPattern');
        if (patternValue) {
            return {
                badge: t('summary.badge.fabricPattern', 'Diseño elegido'),
                title: translateSummaryTitle(
                    'summary.title.fabricPattern',
                    { value: patternValue },
                    () => `${filterLabelMap.fabricPattern}: ${patternValue}`
                ),
                description: t(
                    'summary.description.fabricPattern',
                    'Añade colores o colecciones para descubrir combinaciones nuevas.'
                ),
                icon: 'fabricPattern',
            };
        }

        const [usageValue] = getArray('uso');
        if (usageValue) {
            return {
                badge: t('summary.badge.usage', 'Uso seleccionado'),
                title: translateSummaryTitle(
                    'summary.title.usage',
                    { value: getSingleUsageDisplayValue(usageValue) },
                    () => `${filterLabelMap.uso}: ${getSingleUsageDisplayValue(usageValue)}`
                ),
                description: t(
                    'summary.description.usage',
                    'Suma filtros de material o mantenimiento para asegurar la elección.'
                ),
                icon: 'usage',
            };
        }

        const [maintenanceValue] = getArray('mantenimiento');
        if (maintenanceValue) {
            return {
                badge: t('summary.badge.maintenance', 'Cuidado preferido'),
                title: translateSummaryTitle(
                    'summary.title.maintenance',
                    { value: maintenanceValue },
                    () => `${filterLabelMap.mantenimiento}: ${maintenanceValue}`
                ),
                description: t(
                    'summary.description.maintenance',
                    'Añade tipo de tejido o color para reducir aún más los resultados.'
                ),
                icon: 'maintenance',
            };
        }

        if (typeParam) {
            return {
                badge: t('summary.badge.type', 'Tipo activo'),
                title: translateSummaryTitle(
                    'summary.title.type',
                    { value: typeParam },
                    () => `${filterLabelMap.type}: ${typeParam}`
                ),
                description: t(
                    'summary.description.type',
                    'Combina este tipo con filtros de diseño o uso para obtener mejores coincidencias.'
                ),
                icon: 'type',
            };
        }

        if (chipEntries.length > 0) {
            return {
                badge: t('summary.badge.filtered', 'Filtros aplicados'),
                title: t('summary.title.filtered', 'Vista personalizada'),
                description: t(
                    'summary.description.filtered',
                    'Revisa y quita etiquetas para ampliar tu búsqueda.'
                ),
                icon: 'filtered',
            };
        }

        return {
            badge: t('summary.badge.catalog', 'Catálogo activo'),
            title: t('summary.title.catalog', 'Explorando toda la colección'),
            description: t(
                'summary.description.catalog',
                'Selecciona una categoría o usa los filtros para comenzar.'
            ),
            icon: 'catalog',
        };
    }, [
        t,
        searchQuery,
        chipEntries.length,
        typeParam,
        getArray,
        filterLabelMap,
        translateSummaryTitle,
    ]);

    const contextTokens = useMemo(() => {
        const grouped = new Map();
        chipEntries.forEach(({ key, value }) => {
            if (!CONTEXT_TOKEN_KEYS.includes(key)) return;
            const trimmed = String(value).trim();
            if (!trimmed) return;
            if (!grouped.has(key)) grouped.set(key, new Set());
            grouped.get(key).add(trimmed);
        });

        const tokens = Array.from(grouped.entries()).map(([key, valuesSet]) => ({
            key,
            label: filterLabelMap[key] || key,
            values: Array.from(valuesSet),
        }));

        tokens.sort(
            (a, b) => TOKEN_ORDER.indexOf(a.key) - TOKEN_ORDER.indexOf(b.key)
        );

        return tokens;
    }, [chipEntries, filterLabelMap]);

    const detailFilterGroups = useMemo(() => {
        const grouped = new Map();
        chipEntries.forEach(({ key, value }) => {
            if (CONTEXT_TOKEN_KEYS.includes(key)) return;
            const trimmed = String(value).trim();
            if (!trimmed) return;
            if (!grouped.has(key)) grouped.set(key, new Set());
            grouped.get(key).add(trimmed);
        });

        return Array.from(grouped.entries())
            .map(([key, valuesSet]) => ({
                key,
                label: filterLabelMap[key] || key,
                values: Array.from(valuesSet),
            }))
            .sort((a, b) => (a.label || '').localeCompare(b.label || ''));
    }, [chipEntries, filterLabelMap]);

    const formatTokenValue = useCallback((key, value) => {
        if (key === 'search') {
            return `“${value}”`;
        }
        if (key === 'brand') {
            return formatBrandValue(value);
        }
        if (key === 'uso') {
            return getSingleUsageDisplayValue(value);
        }
        return value;
    }, []);

    const contextIconFor = useCallback((name) => {
        switch (name) {
            case 'search':
                return <Search className="h-6 w-6" aria-hidden="true" />;
            case 'brand':
                return <Tag className="h-6 w-6" aria-hidden="true" />;
            case 'collection':
                return <Layers className="h-6 w-6" aria-hidden="true" />;
            case 'fabricType':
                return <Type className="h-6 w-6" aria-hidden="true" />;
            case 'fabricPattern':
                return <LayoutGrid className="h-6 w-6" aria-hidden="true" />;
            case 'usage':
                return <Compass className="h-6 w-6" aria-hidden="true" />;
            case 'maintenance':
                return <Wrench className="h-6 w-6" aria-hidden="true" />;
            case 'type':
            case 'filtered':
                return <Filter className="h-6 w-6" aria-hidden="true" />;
            default:
                return <Layers className="h-6 w-6" aria-hidden="true" />;
        }
    }, []);

    const tokenIconFor = useCallback((key) => {
        switch (key) {
            case 'brand':
                return <Tag className="h-4 w-4" aria-hidden="true" />;
            case 'collection':
                return <Layers className="h-4 w-4" aria-hidden="true" />;
            case 'fabricType':
                return <Type className="h-4 w-4" aria-hidden="true" />;
            case 'fabricPattern':
                return <LayoutGrid className="h-4 w-4" aria-hidden="true" />;
            case 'uso':
                return <Compass className="h-4 w-4" aria-hidden="true" />;
            case 'mantenimiento':
                return <Wrench className="h-4 w-4" aria-hidden="true" />;
            case 'search':
                return <Search className="h-4 w-4" aria-hidden="true" />;
            case 'type':
            default:
                return <Filter className="h-4 w-4" aria-hidden="true" />;
        }
    }, []);

    const isListView = viewMode === 'grid2';

    const gridClassName = isListView
        ? 'grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3'
        : 'grid grid-cols-2 auto-rows-fr gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5';

    const baseCardContainerClass =
        'group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#26659E]/40 hover:shadow-lg';
    const cardContainerClass = isListView
        ? `${baseCardContainerClass} md:flex-row`
        : baseCardContainerClass;

    const cardImageWrapperClass = isListView
        ? 'relative w-full overflow-hidden aspect-[4/3] focus:outline-none md:w-60 md:flex-shrink-0 md:aspect-[3/4]'
        : 'relative w-full overflow-hidden aspect-[3/4] md:aspect-square lg:aspect-[4/3] focus:outline-none';

    const cardBodyClass = isListView
        ? 'flex flex-1 flex-col gap-3 px-6 pb-6 pt-5'
        : 'flex flex-1 flex-col gap-2 px-4 pb-4 pt-3';
    const metaPillClass = isListView
        ? 'inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs'
        : 'inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[0.7rem]';
    const saleStackClass = isListView
        ? 'flex flex-wrap items-center gap-2 text-xs font-semibold text-rose-600 sm:text-sm'
        : 'flex flex-wrap items-center gap-1.5 text-[0.7rem] font-semibold text-rose-600';

    const hasContextDetails =
        chipEntries.length > 0 ||
        !!(searchQuery || '').trim() ||
        !!typeParam;

    return (
        <div className="relative px-4 pb-16 pt-28 lg:px-10" ref={containerRef}>
            <div className="relative mx-auto max-w-[1800px] space-y-6">
                <ProductBreadcrumbs />
                <Filtro
                    setFilteredProducts={handleFilteredProducts}
                    page={page}
                    showFloatingButton={false}
                />

                <SubMenuCarousel
                    onFilterClick={(sel) => {
                        try {
                            observerRef.current?.disconnect();
                            observerRef.current = null;
                        } catch {
                            //
                        }

                        setFilters({});
                        setPage(1);

                        const u = new URLSearchParams();
                        u.set('page', '1');

                        if (!sel) {
                            navigate(`/products?${u.toString()}`);
                            return;
                        }

                        const { key, groupKey } =
                            typeof sel === 'string'
                                ? { key: sel, groupKey: 'patterns' }
                                : sel;

                        switch (groupKey) {
                            case 'types':
                                u.set('fabricType', key);
                                break;
                            case 'patterns':
                                u.set('fabricPattern', key);
                                break;
                            case 'usage':
                                u.set('uso', key);
                                break;
                            case 'maintenance':
                                u.set('mantenimiento', key);
                                break;
                            default:
                                u.set('fabricPattern', key);
                                break;
                        }

                        navigate(`/products?${u.toString()}`);
                    }}
                    type={typeParam}
                    activeCategory={activeCategory}
                />

                {hasContextDetails && (
                    <div className="rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-sm backdrop-blur lg:p-10">
                        <div className="flex flex-col gap-6">
                            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                                <div className="flex items-start gap-4">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#26659E]/10 text-[#26659E]">
                                        {contextIconFor(contextSummary.icon)}
                                    </div>
                                    <div className="space-y-2 lg:max-w-2xl">
                                        <span className="inline-flex text-xs font-semibold uppercase tracking-[0.35em] text-slate-500">
                                            {contextSummary.badge}
                                        </span>
                                        <h1 className="text-3xl font-semibold text-slate-900 sm:text-4xl">
                                            {contextSummary.title}
                                        </h1>
                                        <p className="text-sm text-slate-500 sm:text-base">
                                            {contextSummary.description}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 self-start">
                                    {chipEntries.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={handleClearFilters}
                                            className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition hover:border-[#26659E] hover:text-[#26659E]"
                                        >
                                            <span className="text-base leading-none">×</span>
                                            {t('clearFilters', 'Quitar filtros')}
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Bloque de chips comentado en tu original */}
                        </div>
                    </div>
                )}

                {/* BOTÓN FILTROS - MÓVIL */}
                <div className="lg:hidden">
                    <button
                        type="button"
                        onClick={() =>
                            setMobileFiltersOpen(
                                true
                            )
                        }
                        className="
            flex
            w-full
            items-center
            justify-center
            rounded-2xl
            border
            border-stone-200
            bg-white
            px-5
            py-3.5
            text-sm
            font-semibold
            text-stone-900
            transition
            active:scale-[0.99]
        "
                    >
                        Filtros
                    </button>
                </div>

                <div
                    className="
                        lg:grid
                        lg:grid-cols-[280px_minmax(0,1fr)]
                        lg:items-start
                        lg:gap-8
                    "
                >
                    <DesktopFiltersSidebar
                        mobileOpen={
                            mobileFiltersOpen
                        }
                        onMobileClose={() =>
                            setMobileFiltersOpen(
                                false
                            )
                        }
                    />


                    {/* CONTENIDO DEL CATÁLOGO */}
                    <div className="min-w-0 space-y-6">

                        {/* BUSCADOR + ORDEN + VISTA */}
                        <div
                            className="
                flex
                flex-col
                gap-4
                rounded-3xl
                border
                border-slate-200
                bg-white
                p-5
                shadow-sm
                md:flex-row
                md:items-center
                md:justify-between
            "
                        >
                            <div className="relative w-full md:max-w-md">
                                <input
                                    type="text"
                                    value={searchInput}
                                    onChange={onChangeSearchInput}
                                    onKeyDown={onKeyDownSearchInput}
                                    placeholder={t(
                                        "searchPlaceholder",
                                        "Busca por nombre, color o colección..."
                                    )}
                                    className="
                        w-full
                        rounded-2xl
                        border
                        border-slate-200
                        bg-slate-50
                        py-3
                        pl-11
                        pr-4
                        text-sm
                        text-slate-700
                        transition
                        focus:border-[#26659E]
                        focus:bg-white
                        focus:outline-none
                        focus:ring-2
                        focus:ring-[#26659E]/20
                    "
                                />

                                <svg
                                    className="
                        pointer-events-none
                        absolute
                        left-4
                        top-1/2
                        h-5
                        w-5
                        -translate-y-1/2
                        text-slate-400
                    "
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth="2"
                                        d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 1116.65 16.65z"
                                    />
                                </svg>

                                {searchInput &&
                                    searchInput.trim().length < 2 && (
                                        <div
                                            className="
                                absolute
                                left-3
                                top-full
                                mt-1
                                text-xs
                                text-slate-400
                            "
                                        >
                                            {t(
                                                "minChars",
                                                "Escribe al menos 2 caracteres para buscar"
                                            )}
                                        </div>
                                    )}
                            </div>


                            <div
                                className="
                    flex
                    w-full
                    flex-wrap
                    items-center
                    gap-3
                    md:w-auto
                    md:justify-end
                "
                            >
                                {/* ORDENAR */}
                                <div
                                    className="
                        flex
                        items-center
                        gap-2
                        rounded-full
                        border
                        border-slate-200
                        bg-slate-50
                        px-2
                        py-1
                        text-sm
                        text-slate-600
                    "
                                >
                                    <span
                                        className="
                            hidden
                            pl-1
                            font-medium
                            text-slate-700
                            sm:inline
                        "
                                    >
                                        {t(
                                            "sortBy",
                                            "Ordenar"
                                        )}
                                        :
                                    </span>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSortOrder(
                                                "alpha-asc"
                                            )
                                        }
                                        aria-pressed={
                                            sortOrder ===
                                            "alpha-asc"
                                        }
                                        className={`
                            inline-flex
                            items-center
                            gap-1
                            rounded-full
                            px-3
                            py-1.5
                            transition

                            ${sortOrder ===
                                                "alpha-asc"
                                                ? "bg-[#26659E] text-white shadow-sm"
                                                : "hover:bg-white hover:text-[#26659E]"
                                            }
                        `}
                                    >
                                        <ArrowDownAZ aria-hidden="true" />

                                        <span className="hidden sm:inline">
                                            {t(
                                                "sortAsc",
                                                "A → Z"
                                            )}
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSortOrder(
                                                "alpha-desc"
                                            )
                                        }
                                        aria-pressed={
                                            sortOrder ===
                                            "alpha-desc"
                                        }
                                        className={`
                            inline-flex
                            items-center
                            gap-1
                            rounded-full
                            px-3
                            py-1.5
                            transition

                            ${sortOrder ===
                                                "alpha-desc"
                                                ? "bg-[#26659E] text-white shadow-sm"
                                                : "hover:bg-white hover:text-[#26659E]"
                                            }
                        `}
                                    >
                                        <ArrowUpAZ aria-hidden="true" />

                                        <span className="hidden sm:inline">
                                            {t(
                                                "sortDesc",
                                                "Z → A"
                                            )}
                                        </span>
                                    </button>
                                </div>


                                {/* VISTA */}
                                <div
                                    className="
                        flex
                        items-center
                        gap-2
                        rounded-full
                        border
                        border-slate-200
                        bg-slate-50
                        px-2
                        py-1
                        text-sm
                        text-slate-600
                    "
                                >
                                    <span
                                        className="
                            hidden
                            pl-1
                            font-medium
                            text-slate-700
                            sm:inline
                        "
                                    >
                                        {t(
                                            "viewMode",
                                            "Vista"
                                        )}
                                        :
                                    </span>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setViewMode(
                                                "grid4"
                                            )
                                        }
                                        aria-pressed={
                                            viewMode ===
                                            "grid4"
                                        }
                                        className={`
                            inline-flex
                            items-center
                            gap-1
                            rounded-full
                            px-3
                            py-1.5
                            transition

                            ${viewMode ===
                                                "grid4"
                                                ? "bg-[#26659E] text-white shadow-sm"
                                                : "hover:bg-white hover:text-[#26659E]"
                                            }
                        `}
                                    >
                                        <LayoutGrid aria-hidden="true" />

                                        <span className="hidden sm:inline">
                                            {t(
                                                "gridView",
                                                "Cuadrícula"
                                            )}
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setViewMode(
                                                "grid2"
                                            )
                                        }
                                        aria-pressed={
                                            viewMode ===
                                            "grid2"
                                        }
                                        className={`
                            inline-flex
                            items-center
                            gap-1
                            rounded-full
                            px-3
                            py-1.5
                            transition

                            ${viewMode ===
                                                "grid2"
                                                ? "bg-[#26659E] text-white shadow-sm"
                                                : "hover:bg-white hover:text-[#26659E]"
                                            }
                        `}
                                    >
                                        <List aria-hidden="true" />

                                        <span className="hidden sm:inline">
                                            {t(
                                                "listView",
                                                "Listado"
                                            )}
                                        </span>
                                    </button>
                                </div>
                            </div>
                        </div>


                        {/* PRODUCTOS */}
                        <div className={gridClassName}>
                            {displayed.map(
                                (p, i) => {
                                    const saleInfo =
                                        p._saleInfo;

                                    const isChristmas =
                                        false;

                                    return (
                                        <div
                                            key={`${p.codprodu}-${i}`}
                                            className={
                                                cardContainerClass
                                            }
                                        >
                                            <div className={cardImageWrapperClass}>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedProduct(
                                                            p
                                                        );

                                                        setModalOpen(
                                                            true
                                                        );

                                                        preloadHighResInto(
                                                            p
                                                        );
                                                    }}
                                                    className="absolute inset-0 block h-full w-full focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#26659E]"
                                                >
                                                    <LazyImage
                                                        src={
                                                            p.imageBaja ||
                                                            defaultImageUrl
                                                        }
                                                        alt={
                                                            p.nombre
                                                        }
                                                        className="
                                            h-full
                                            w-full
                                            object-cover
                                            transition
                                            duration-500
                                            ease-out
                                            group-hover:scale-105
                                        "
                                                    />

                                                    {saleInfo.isOnSale && (
                                                        <span
                                                            className={`
                                                pointer-events-none
                                                absolute
                                                left-3
                                                top-3
                                                inline-flex
                                                items-center
                                                rounded-full
                                                px-3
                                                py-1
                                                text-xs
                                                font-semibold
                                                uppercase
                                                tracking-wide
                                                text-white
                                                shadow-sm

                                                ${isChristmas
                                                                    ? "bg-emerald-600"
                                                                    : "bg-rose-600"
                                                                }
                                            `}
                                                        >
                                                            {saleInfo.discount !=
                                                                null
                                                                ? t(
                                                                    "sale.discountBadge",
                                                                    {
                                                                        discount:
                                                                            saleInfo.discount,

                                                                        defaultValue: `-${saleInfo.discount}%`,
                                                                    }
                                                                )
                                                                : t(
                                                                    "sale.badge",
                                                                    "En oferta"
                                                                )}
                                                        </span>
                                                    )}

                                                    <div
                                                        className="
                                            pointer-events-none
                                            absolute
                                            inset-0
                                            bg-black/0
                                            transition
                                            duration-300
                                            group-hover:bg-black/10
                                        "
                                                    />


                                                </button>
                                                <ProductSpecialIcons product={p} language={i18n.resolvedLanguage || i18n.language} />
                                            </div>

                                            <div
                                                className={
                                                    cardBodyClass
                                                }
                                            >
                                                {p.coleccion && (
                                                    <span
                                                        className="
                                            text-[0.65rem]
                                            font-semibold
                                            uppercase
                                            tracking-[0.28em]
                                            text-[#26659E]/80
                                        "
                                                    >
                                                        {
                                                            p.coleccion
                                                        }
                                                    </span>
                                                )}

                                                <h3
                                                    className="
                                        text-base
                                        font-semibold
                                        leading-tight
                                        text-slate-900
                                        md:text-lg
                                    "
                                                    style={{
                                                        display:
                                                            "-webkit-box",

                                                        WebkitLineClamp:
                                                            2,

                                                        WebkitBoxOrient:
                                                            "vertical",

                                                        overflow:
                                                            "hidden",
                                                    }}
                                                >
                                                    {p.nombre}
                                                </h3>


                                                <div
                                                    className="
                                        flex
                                        flex-wrap
                                        items-center
                                        gap-2
                                        text-[0.7rem]
                                        text-slate-500
                                        sm:text-xs
                                    "
                                                >
                                                    {p.tonalidad && (
                                                        <span
                                                            className={
                                                                metaPillClass
                                                            }
                                                        >
                                                            <span
                                                                className="
                                                    h-2
                                                    w-2
                                                    rounded-full
                                                    border
                                                    border-slate-200
                                                "
                                                                style={{
                                                                    backgroundColor:
                                                                        p.hexcolor ||
                                                                        "#f1f5f9",
                                                                }}
                                                            />

                                                            {
                                                                p.tonalidad
                                                            }
                                                        </span>
                                                    )}

                                                    {p.marca && (
                                                        <span
                                                            className={
                                                                metaPillClass
                                                            }
                                                        >
                                                            <span
                                                                className="
                                                    text-[0.65rem]
                                                    font-semibold
                                                    uppercase
                                                    tracking-wide
                                                    text-slate-400
                                                "
                                                            >
                                                                {t(
                                                                    "filters.brand",
                                                                    "Marca"
                                                                )}
                                                                :
                                                            </span>

                                                            {
                                                                p.marca
                                                            }
                                                        </span>
                                                    )}
                                                </div>


                                                {saleInfo.isOnSale && (
                                                    <div
                                                        className={
                                                            saleStackClass
                                                        }
                                                    >
                                                        {saleInfo.salePrice && (
                                                            <span
                                                                className="
                                                    inline-flex
                                                    items-center
                                                    gap-1
                                                    rounded-full
                                                    bg-rose-50
                                                    px-2.5
                                                    py-1
                                                    text-rose-600
                                                "
                                                            >
                                                                {t(
                                                                    "sale.priceLabel",
                                                                    {
                                                                        price:
                                                                            saleInfo.salePrice,

                                                                        defaultValue:
                                                                            saleInfo.salePrice,
                                                                    }
                                                                )}
                                                            </span>
                                                        )}

                                                        {saleInfo.originalPrice && (
                                                            <span className="text-slate-400 line-through">
                                                                {t(
                                                                    "sale.originalLabel",
                                                                    {
                                                                        price:
                                                                            saleInfo.originalPrice,

                                                                        defaultValue:
                                                                            saleInfo.originalPrice,
                                                                    }
                                                                )}
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                }
                            )}
                        </div>


                        {/* SCROLL INFINITO */}
                        {hasMore && (
                            <div ref={sentinelRef} />
                        )}


                        {/* SIN RESULTADOS */}
                        {!loading && !hasMore && displayed.length === 0 && !error && (
                            <section role="status" className="my-10 flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center sm:my-14 sm:px-12">
                                <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                                    <Search size={30} strokeWidth={1.5} aria-hidden="true" />
                                </div>
                                <h2 className="text-xl font-medium text-slate-900 sm:text-2xl">
                                    {t('emptyResults.title', { defaultValue: emptyResultsFallback?.title || "No results found" })}
                                </h2>
                                <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-500">
                                    {t('emptyResults.description', { defaultValue: emptyResultsFallback?.description || "Try different search terms or clear the filters to explore our catalogue." })}
                                </p>
                                <button type="button" onClick={handleClearFilters}
                                    className="mt-6 rounded-2xl border border-slate-300 px-6 py-3 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">
                                    {t('emptyResults.action', { defaultValue: emptyResultsFallback?.action || "View all products" })}
                                </button>
                            </section>
                        )}


                        {/* ERROR */}
                        {!loading &&
                            error && (
                                <div className="mt-8 text-center text-red-500">
                                    {error}
                                </div>
                            )}


                        {/* MODAL */}
                        {selectedProduct && (
                            <Modal
                                isOpen={
                                    modalOpen
                                }
                                close={() =>
                                    setModalOpen(
                                        false
                                    )
                                }
                                product={
                                    selectedProduct
                                }
                                onApplyFilters={
                                    handleFilteredProducts
                                }
                            />
                        )}
                    </div>
                </div>
            </div>
            <ScrollToTopButton />
        </div>
    );
}