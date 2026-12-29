import { createContext, useContext, useLayoutEffect, useMemo, useRef } from 'react';
import { Link, useLocation, useNavigationType } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { buildProductTrail } from '../../utils/productBreadcrumbs';

const TrailContext = createContext(null);

// Track the relevant committed routes, including full catalogue filter URLs.
// Router entry keys restore the original trail on browser back/forward.
export function ProductBreadcrumbProvider({ children }) {
    const location = useLocation();
    const navigationType = useNavigationType();
    const previous = useRef([]);
    const history = useRef(new Map());
    const trail = useMemo(() => {
        if (navigationType === 'POP') {
            return history.current.get(location.key) || buildProductTrail(location);
        }
        return buildProductTrail(location, previous.current);
    }, [location, navigationType]);

    useLayoutEffect(() => {
        previous.current = trail;
        history.current.delete(location.key);
        history.current.set(location.key, trail);
        if (history.current.size > 100) history.current.delete(history.current.keys().next().value);
    }, [location.key, trail]);

    return <TrailContext.Provider value={trail}>{children}</TrailContext.Provider>;
}

const LABELS = {
    es: { nav: 'Ruta de navegación', home: 'Inicio', products: 'Productos', collections: 'Colecciones' },
    en: { nav: 'Breadcrumb', home: 'Home', products: 'Products', collections: 'Collections' },
    fr: { nav: 'Fil d’Ariane', home: 'Accueil', products: 'Produits', collections: 'Collections' },
};

export default function ProductBreadcrumbs({ productName, className = '' }) {
    const location = useLocation();
    const context = useContext(TrailContext);
    const { i18n } = useTranslation();
    const labels = LABELS[i18n?.language?.split('-')[0]] || LABELS.en;
    const trail = context || buildProductTrail(location);
    const label = item => {
        if (item.kind === 'product') return productName || item.name;
        if (item.kind === 'brandCollections') return `${labels.collections} ${item.name}`;
        return labels[item.kind] || item.name;
    };
    if (trail.length < 2) return null;
    return (
        <nav aria-label={labels.nav} className={`min-w-0 ${className}`}>
            <ol className="flex flex-wrap items-center gap-x-2 gap-y-2 text-xs sm:text-sm text-stone-500">
                {trail.map((item, index) => {
                    const last = index === trail.length - 1;
                    return (
                        <li key={item.kind + item.to} className="flex min-w-0 max-w-full items-center gap-2">
                            {index > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-stone-400" aria-hidden="true" />}
                            {last ? (
                                <span aria-current="page" className="min-w-0 break-words font-medium text-stone-800">{label(item)}</span>
                            ) : (
                                <Link to={item.to} className="min-w-0 break-words rounded-sm hover:text-stone-900 hover:underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-600">
                                    {label(item)}
                                </Link>
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}
