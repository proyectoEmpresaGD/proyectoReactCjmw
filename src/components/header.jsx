import {
    useState,
    useEffect,
    useRef,
    useMemo,
    useCallback
} from "react";
import {
    AnimatePresence,
    motion,
} from "framer-motion";
import { useTranslation } from "react-i18next";
import {
    Menu,
    Search,
    User,
    BookOpen,
    ChevronDown,
    ChevronUp,
    SlidersHorizontal,
    ArrowRight,
    ArrowLeft,
    X,
    Globe,
    Mail,
    LogIn,
    LogOut,
    UserPlus,
    FileText,
    PackageCheck,
    History,
    ShieldCheck,
    UserRound,
} from "lucide-react";
import {
    Link,
    useNavigate,
    useLocation
} from "react-router-dom";

import "tailwindcss/tailwind.css";

import { createPortal } from "react-dom";
import SearchBar from "./SearchBar";
import FiltroButton from "./filters/buttonFiltro";
import "./headerProgressive.css";
import { useMarca } from "./MarcaContext";
import { useAuth } from "../context/AuthContext.jsx";
import ModalMapa from "./ComponentesProductos/modalMapa.jsx";

import {
    languageOptions,
    brandLogos,
    defaultLogo,
} from "../Constants/constants";


const getBrandCodeFromLocation = (
    location,
    pathToBrandMap,
    logosByBrand
) => {
    if (!location) {
        return null;
    }

    const params =
        new URLSearchParams(
            location.search || ""
        );

    const brandFromQuery =
        params.get("brand");

    if (
        brandFromQuery &&
        logosByBrand?.[brandFromQuery]
    ) {
        return brandFromQuery;
    }

    const brandFromPath =
        pathToBrandMap?.[
        location.pathname
        ];

    if (
        brandFromPath &&
        logosByBrand?.[brandFromPath]
    ) {
        return brandFromPath;
    }

    return null;
};


const getHeaderLogoSrc = (
    location,
    {
        pathToBrandMap,
        logosByBrand,
        fallbackLogo
    }
) => {
    const brandCode =
        getBrandCodeFromLocation(
            location,
            pathToBrandMap,
            logosByBrand
        );

    return brandCode
        ? logosByBrand[brandCode]
        : fallbackLogo;
};

const HeaderUserMenu = ({
    containerRef,
    open,
    onToggle,
    isAuthenticated,
    isAdmin,
    user,
    onNavigate,
    onLogout,
    t,
}) => {
    const customerName =
        user?.activeCustomer?.razclien ||
        user?.activeCustomer?.nomcomer ||
        user?.nif ||
        t(
            "customer",
            "Cliente"
        );


    const customerLinks = [
        {
            key: "data",
            label: t(
                "myData",
                "Mis datos"
            ),
            description: t(
                "userMenu.dataDescription",
                "Información de tu cuenta"
            ),
            path: "/mis-datos",
            icon: UserRound,
        },
        {
            key:
                "library",

            label:
                t(
                    "myLibrary",
                    "Mi biblioteca"
                ),

            description:
                t(
                    "userMenu.libraryDescription",
                    "Tus libros y perchas"
                ),

            path:
                "/mi-biblioteca",

            icon:
                BookOpen,
        },
        {
            key: "invoices",
            label: t(
                "myInvoices",
                "Mis facturas"
            ),
            description: t(
                "userMenu.invoicesDescription",
                "Consulta y descarga documentos"
            ),
            path: "/mis-facturas",
            icon: FileText,
        },
        {
            key: "orders",
            label: t(
                "myOrders",
                "Mis pedidos"
            ),
            description: t(
                "userMenu.ordersDescription",
                "Consulta el estado de tus pedidos"
            ),
            path: "/mis-pedidos",
            icon: PackageCheck,
        },
        {
            key: "returns",
            label: t(
                "myReturns",
                "Devoluciones"
            ),
            description: t(
                "userMenu.returnsDescription",
                "Historial de devoluciones"
            ),
            path:
                "/historial-devoluciones",
            icon: History,
        },
    ];


    return (
        <div
            ref={
                containerRef
            }
            className="
                relative
            "
        >
            {/*Boton de login activarlo cuando este preparado para utilizarlo*/}
            {/* <button
                type="button"
                onClick={
                    onToggle
                }
                aria-expanded={
                    open
                }
                aria-haspopup="menu"
                aria-label={
                    isAuthenticated
                        ? t(
                            "customerArea",
                            "Área de cliente"
                        )
                        : t(
                            "login",
                            "Iniciar sesión"
                        )
                }
                className={`
                    relative
                    flex
                    h-10
                    w-10
                    items-center
                    justify-center
                    rounded-full
                    transition-all
                    duration-300

                    ${open
                        ? `
                                bg-stone-950
                                text-white
                                shadow-[0_8px_24px_rgba(28,25,23,0.18)]
                            `
                        : `
                                text-stone-800

                                hover:bg-stone-100
                                hover:text-stone-950
                            `
                    }
                `}
            >
                <motion.div
                    animate={{
                        scale:
                            open
                                ? 0.92
                                : 1,
                    }}
                    transition={{
                        duration: 0.2,
                    }}
                >
                    <User
                        className="
                            h-5
                            w-5
                        "
                    />
                </motion.div>


                {isAuthenticated && (
                    <span
                        className="
                            absolute
                            right-0.5
                            top-0.5
                            h-2
                            w-2
                            rounded-full
                            border-2
                            border-white
                            bg-emerald-500
                        "
                    />
                )}
            </button> */}

            <AnimatePresence>
                {open && (
                    <motion.div
                        role="menu"
                        initial={{
                            opacity: 0,
                            y: -10,
                            scale: 0.97,
                        }}
                        animate={{
                            opacity: 1,
                            y: 0,
                            scale: 1,
                        }}
                        exit={{
                            opacity: 0,
                            y: -8,
                            scale: 0.98,
                        }}
                        transition={{
                            duration: 0.28,
                            ease: [
                                0.22,
                                1,
                                0.36,
                                1,
                            ],
                        }}
                        className="
                absolute
                right-0
                top-[calc(100%+14px)]
                z-[120]
                w-[calc(100vw-32px)]
                max-w-[370px]
                origin-top-right
                overflow-hidden
                rounded-[28px]
                border
                border-stone-200/80
                bg-[#fbfaf8]
                shadow-[0_28px_90px_rgba(28,25,23,0.18)]
            "
                    >
                        {isAuthenticated ? (
                            <>
                                <div
                                    className="
                            relative
                            overflow-hidden
                            bg-stone-950
                            px-6
                            py-6
                            text-white
                        "
                                >
                                    <div
                                        aria-hidden="true"
                                        className="
                                absolute
                                -right-16
                                -top-20
                                h-48
                                w-48
                                rounded-full
                                bg-white/5
                                blur-2xl
                            "
                                    />


                                    <div
                                        className="
                                relative
                            "
                                    >
                                        <div
                                            className="
                                    flex
                                    items-center
                                    justify-between
                                    gap-5
                                "
                                        >
                                            <div
                                                className="
                                        flex
                                        min-w-0
                                        items-center
                                        gap-3
                                    "
                                            >
                                                <div
                                                    className="
                                            flex
                                            h-11
                                            w-11
                                            shrink-0
                                            items-center
                                            justify-center
                                            rounded-full
                                            border
                                            border-white/15
                                            bg-white/10
                                        "
                                                >
                                                    <User
                                                        className="
                                                h-5
                                                w-5
                                            "
                                                    />
                                                </div>


                                                <div
                                                    className="
                                            min-w-0
                                        "
                                                >
                                                    <p
                                                        className="
                                                text-[9px]
                                                font-semibold
                                                uppercase
                                                tracking-[0.26em]
                                                text-white/45
                                            "
                                                    >
                                                        {t(
                                                            "customerArea",
                                                            "Área cliente"
                                                        )}
                                                    </p>

                                                    <p
                                                        className="
                                                mt-1
                                                truncate
                                                text-sm
                                                font-medium
                                                text-white
                                            "
                                                    >
                                                        {
                                                            customerName
                                                        }
                                                    </p>
                                                </div>
                                            </div>


                                            <span
                                                className="
                                        flex
                                        shrink-0
                                        items-center
                                        gap-1.5
                                        text-[10px]
                                        font-medium
                                        text-emerald-300
                                    "
                                            >
                                                <span
                                                    className="
                                            h-1.5
                                            w-1.5
                                            rounded-full
                                            bg-emerald-300
                                        "
                                                />

                                                {t(
                                                    "active",
                                                    "Activo"
                                                )}
                                            </span>
                                        </div>


                                        {user?.nif && (
                                            <p
                                                className="
                                        mt-5
                                        border-t
                                        border-white/10
                                        pt-4
                                        text-xs
                                        text-white/45
                                    "
                                            >
                                                {t(
                                                    "nifLabel",
                                                    "NIF:"
                                                )}{" "}

                                                <span
                                                    className="
                                            text-white/70
                                        "
                                                >
                                                    {
                                                        user.nif
                                                    }
                                                </span>
                                            </p>
                                        )}
                                    </div>
                                </div>


                                <div
                                    className="
                            px-3
                            py-3
                        "
                                >
                                    {customerLinks.map(
                                        (
                                            item
                                        ) => {
                                            const Icon =
                                                item.icon;

                                            return (
                                                <button
                                                    key={
                                                        item.key
                                                    }
                                                    type="button"
                                                    onClick={() =>
                                                        onNavigate(
                                                            item.path
                                                        )
                                                    }
                                                    className="
                                            group
                                            flex
                                            w-full
                                            items-center
                                            gap-3
                                            rounded-2xl
                                            px-3
                                            py-3
                                            text-left
                                            transition-colors
                                            duration-200

                                            hover:bg-white
                                        "
                                                >
                                                    <div
                                                        className="
                                                flex
                                                h-10
                                                w-10
                                                shrink-0
                                                items-center
                                                justify-center
                                                rounded-full
                                                bg-stone-100
                                                text-stone-500
                                                transition

                                                group-hover:bg-stone-950
                                                group-hover:text-white
                                            "
                                                    >
                                                        <Icon
                                                            className="
                                                    h-4
                                                    w-4
                                                "
                                                        />
                                                    </div>


                                                    <div
                                                        className="
                                                min-w-0
                                                flex-1
                                            "
                                                    >
                                                        <p
                                                            className="
                                                    text-sm
                                                    font-medium
                                                    text-stone-900
                                                "
                                                        >
                                                            {
                                                                item.label
                                                            }
                                                        </p>

                                                        <p
                                                            className="
                                                    mt-0.5
                                                    truncate
                                                    text-[11px]
                                                    text-stone-400
                                                "
                                                        >
                                                            {
                                                                item.description
                                                            }
                                                        </p>
                                                    </div>


                                                    <ArrowRight
                                                        className="
                                                h-4
                                                w-4
                                                shrink-0
                                                text-stone-300
                                                transition-transform
                                                duration-300

                                                group-hover:translate-x-1
                                                group-hover:text-stone-700
                                            "
                                                    />
                                                </button>
                                            );
                                        }
                                    )}


                                    {isAdmin && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onNavigate(
                                                    "/admin/solicitudes"
                                                )
                                            }
                                            className="
                                    group
                                    mt-2
                                    flex
                                    w-full
                                    items-center
                                    gap-3
                                    border-t
                                    border-stone-200
                                    px-3
                                    pb-2
                                    pt-4
                                    text-left
                                "
                                        >
                                            <ShieldCheck
                                                className="
                                        h-4
                                        w-4
                                        text-stone-400
                                    "
                                            />

                                            <span
                                                className="
                                        flex-1
                                        text-xs
                                        font-medium
                                        text-stone-600
                                        transition

                                        group-hover:text-stone-950
                                    "
                                            >
                                                {t(
                                                    "adminPanel",
                                                    "Administración"
                                                )}
                                            </span>

                                            <ArrowRight
                                                className="
                                        h-3.5
                                        w-3.5
                                        text-stone-300
                                        transition-transform

                                        group-hover:translate-x-1
                                    "
                                            />
                                        </button>
                                    )}
                                </div>


                                <div
                                    className="
                            border-t
                            border-stone-200
                            bg-white
                            px-4
                            py-3
                        "
                                >
                                    <button
                                        type="button"
                                        onClick={
                                            onLogout
                                        }
                                        className="
                                group
                                flex
                                w-full
                                items-center
                                justify-between
                                rounded-xl
                                px-2
                                py-2
                                text-xs
                                font-medium
                                text-stone-500
                                transition

                                hover:bg-red-50
                                hover:text-red-700
                            "
                                    >
                                        <span
                                            className="
                                    flex
                                    items-center
                                    gap-2
                                "
                                        >
                                            <LogOut
                                                className="
                                        h-4
                                        w-4
                                    "
                                            />

                                            {t(
                                                "logout",
                                                "Cerrar sesión"
                                            )}
                                        </span>

                                        <ArrowRight
                                            className="
                                    h-3.5
                                    w-3.5
                                    transition-transform

                                    group-hover:translate-x-1
                                "
                                        />
                                    </button>
                                </div>
                            </>
                        ) : (
                            <>
                                <div
                                    className="
                            relative
                            overflow-hidden
                            bg-stone-950
                            px-6
                            pb-7
                            pt-6
                            text-white
                        "
                                >
                                    <div
                                        aria-hidden="true"
                                        className="
                                absolute
                                -right-16
                                -top-16
                                h-52
                                w-52
                                rounded-full
                                bg-white/5
                                blur-2xl
                            "
                                    />


                                    <div
                                        className="
                                relative
                            "
                                    >
                                        <div
                                            className="
                                    flex
                                    h-11
                                    w-11
                                    items-center
                                    justify-center
                                    rounded-full
                                    border
                                    border-white/15
                                    bg-white/10
                                "
                                        >
                                            <User
                                                className="
                                        h-5
                                        w-5
                                    "
                                            />
                                        </div>


                                        <p
                                            className="
                                    mt-6
                                    text-[9px]
                                    font-semibold
                                    uppercase
                                    tracking-[0.3em]
                                    text-white/45
                                "
                                        >
                                            CJM Group
                                        </p>

                                        <h2
                                            className="
                                    mt-2
                                    text-2xl
                                    font-light
                                    tracking-[-0.035em]
                                "
                                        >
                                            {t(
                                                "userMenu.title",
                                                "Área profesional"
                                            )}
                                        </h2>

                                        <p
                                            className="
                                    mt-3
                                    max-w-[280px]
                                    text-xs
                                    leading-5
                                    text-white/55
                                "
                                        >
                                            {t(
                                                "userMenu.description",
                                                "Accede a tus datos, facturas, pedidos y documentación."
                                            )}
                                        </p>
                                    </div>
                                </div>


                                <div
                                    className="
                            p-5
                        "
                                >
                                    <button
                                        type="button"
                                        onClick={() =>
                                            onNavigate(
                                                "/login"
                                            )
                                        }
                                        className="
                                group
                                flex
                                w-full
                                items-center
                                justify-between
                                bg-stone-950
                                px-5
                                py-4
                                text-sm
                                font-medium
                                text-white
                                transition-colors

                                hover:bg-stone-800
                            "
                                    >
                                        <span
                                            className="
                                    flex
                                    items-center
                                    gap-3
                                "
                                        >
                                            <LogIn
                                                className="
                                        h-4
                                        w-4
                                    "
                                            />

                                            {t(
                                                "login",
                                                "Iniciar sesión"
                                            )}
                                        </span>

                                        <ArrowRight
                                            className="
                                    h-4
                                    w-4
                                    transition-transform
                                    duration-300

                                    group-hover:translate-x-1
                                "
                                        />
                                    </button>


                                    <div
                                        className="
                                my-5
                                flex
                                items-center
                                gap-3
                            "
                                    >
                                        <span
                                            className="
                                    h-px
                                    flex-1
                                    bg-stone-200
                                "
                                        />

                                        <span
                                            className="
                                    text-[10px]
                                    uppercase
                                    tracking-[0.16em]
                                    text-stone-350
                                "
                                        >
                                            {t(
                                                "userMenu.newCustomer",
                                                "Nuevo cliente"
                                            )}
                                        </span>

                                        <span
                                            className="
                                    h-px
                                    flex-1
                                    bg-stone-200
                                "
                                        />
                                    </div>


                                    <button
                                        type="button"
                                        onClick={() =>
                                            onNavigate(
                                                "/register"
                                            )
                                        }
                                        className="
                                group
                                flex
                                w-full
                                items-center
                                justify-between
                                border
                                border-stone-300
                                bg-white
                                px-5
                                py-4
                                text-sm
                                font-medium
                                text-stone-900
                                transition

                                hover:border-stone-950
                            "
                                    >
                                        <span
                                            className="
                                    flex
                                    items-center
                                    gap-3
                                "
                                        >
                                            <UserPlus
                                                className="
                                        h-4
                                        w-4
                                    "
                                            />

                                            {t(
                                                "register",
                                                "Solicitar acceso"
                                            )}
                                        </span>

                                        <ArrowRight
                                            className="
                                    h-4
                                    w-4
                                    text-stone-400
                                    transition-transform
                                    duration-300

                                    group-hover:translate-x-1
                                "
                                        />
                                    </button>


                                    <p
                                        className="
                                mt-5
                                text-center
                                text-[11px]
                                leading-5
                                text-stone-400
                            "
                                    >
                                        {t(
                                            "userMenu.professionalAccess",
                                            "Acceso reservado a clientes profesionales de CJM Group."
                                        )}
                                    </p>
                                </div>
                            </>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export const Header = () => {
    const { t, i18n } =
        useTranslation("header");

    const navigate = useNavigate();
    const location = useLocation();

    const {
        marcaActiva,
        setMarcaActiva
    } = useMarca();

    const {
        user,
        customers,
        isAuthenticated,
        isAdmin,
        logout
    } = useAuth();

    const [
        showUserDropdown,
        setShowUserDropdown
    ] = useState(false);

    /* ──────────────────────────────
       STATE
       ────────────────────────────── */

    const [
        showMenu,
        setShowMenu
    ] = useState(false);

    const [
        showBrandsDropdown,
        setShowBrandsDropdown
    ] = useState(false);

    const [
        showProductsDropdown,
        setShowProductsDropdown
    ] = useState(false);

    const [showClassicFilters, setShowClassicFilters] = useState(false);

    const [
        showFabricLayer,
        setShowFabricLayer
    ] = useState(false);

    const [
        showWallpaperLayer,
        setShowWallpaperLayer
    ] = useState(false);

    const [
        showCompanyDropdown,
        setShowCompanyDropdown
    ] = useState(false);

    const [
        showLanguageDropdown,
        setShowLanguageDropdown
    ] = useState(false);

    const [
        showSearchBar,
        setShowSearchBar
    ] = useState(false);

    const [
        showDrawerLinks,
        setShowDrawerLinks
    ] = useState(false);

    const [
        isHovered,
        setIsHovered
    ] = useState(false);

    const [
        showStoreLocator,
        setShowStoreLocator
    ] = useState(false);

    const [
        selectedLanguage,
        setSelectedLanguage
    ] = useState(
        languageOptions.find(
            (opt) =>
                opt.value ===
                i18n.language
        ) || languageOptions[0]
    );


    /* ──────────────────────────────
       REFS
       ────────────────────────────── */

    const searchRef = useRef(null);
    const desktopUserRef =
        useRef(null);

    const mobileUserRef =
        useRef(null);
    const languageRef = useRef(null);

    const menuRef = useRef(null);
    const mobileMenuRef = useRef(null);

    const brandsRef = useRef(null);
    const productsRef = useRef(null);
    const companyRef = useRef(null);

    const desktopDrawerRef =
        useRef(null);


    /* ──────────────────────────────
       BRAND
       ────────────────────────────── */

    const pathToBrand = {
        "/arenaHome": "ARE",
        "/harbourHome": "HAR",
        "/bassariHome": "BAS",
        "/cjmHome": "CJM",
        "/flamencoHome": "FLA",
    };

    const handleLogout = async () => {
        try {
            await logout();

            setShowUserDropdown(false);
            setShowMenu(false);

            navigate("/");
        } catch (error) {
            console.error(
                "Error cerrando sesión de cliente:",
                error
            );
        }
    };

    const handleUserNavigation = (
        path
    ) => {
        setShowUserDropdown(false);
        setShowMenu(false);

        navigate(path);
    };

    /* ──────────────────────────────
       LINKS
       ────────────────────────────── */

    const brandsLinks = useMemo(
        () =>
            [
                "arenaHome",
                "harbourHome",
                "cjmHome",
                "flamencoHome",
                "bassariHome"
            ].map((key) => ({
                key,

                label: t(
                    key
                        .replace(
                            "Home",
                            ""
                        )
                        .toLowerCase()
                ),

                path: `/${key}`,
            })),
        [t]
    );


    const productLinks = useMemo(
        () => [
            {
                key: "wallpaper",

                label: t(
                    "productMenu.wallpaper.title"
                ),

                hasSubmenu: true
            },
            {
                key: "fabric",

                label: t(
                    "fabric"
                ),

                hasSubmenu: true
            },
        ],
        [t]
    );


    const wallpaperMenu = useMemo(
        () => ({
            all: {
                key: "wallpaperAll",

                label: t(
                    "productMenu.viewAll"
                ),

                path:
                    "/products?type=wallpaper"
            },

            sectionLabel: t(
                "productMenu.type"
            ),

            items: [
                {
                    key: "raffia",

                    label: t(
                        "productMenu.wallpaper.raffia"
                    ),

                    path:
                        "/products?type=wallpaper&codtipo=103"
                },
                {
                    key: "wallpaperPaper",

                    label: t(
                        "productMenu.wallpaper.wallpaperPaper"
                    ),

                    path:
                        "/products?type=wallpaper&codtipo=111"
                },
                {
                    key: "vinylWallpaper",

                    label: t(
                        "productMenu.wallpaper.vinylWallpaper"
                    ),

                    path:
                        "/products?type=wallpaper&codtipo=112"
                },
            ]
        }),
        [t]
    );


    const fabricMenu = useMemo(
        () => ({
            all: {
                key: "fabricAll",

                label: t(
                    "productMenu.viewAll"
                ),

                path:
                    "/products?type=tela"
            },

            sections: [
                {
                    key: "fabricType",

                    label: t(
                        "productMenu.type"
                    ),

                    items: [
                        {
                            key: "velvet",

                            label: t(
                                "productMenu.fabric.velvet"
                            ),

                            path:
                                "/products?type=tela&fabricType=TERCIOPELO"
                        },
                        {
                            key: "sheer",

                            label: t(
                                "productMenu.fabric.sheer"
                            ),

                            path:
                                "/products?type=tela&fabricType=VISILLO"
                        },
                        {
                            key: "linen",

                            label: t(
                                "productMenu.fabric.linen"
                            ),

                            path:
                                "/products?type=tela&fabricType=LINO"
                        },
                        {
                            key: "printed",

                            label: t(
                                "productMenu.fabric.printed"
                            ),

                            path:
                                "/products?type=tela&fabricType=ESTAMPADO"
                        },
                        {
                            key: "cotton",

                            label: t(
                                "productMenu.fabric.cotton"
                            ),

                            path:
                                "/products?type=tela&fabricType=ALGODON"
                        },
                    ]
                },

                {
                    key: "fabricUsage",

                    label: t(
                        "productMenu.usage"
                    ),

                    items: [
                        {
                            key: "easyClean",

                            label: t(
                                "productMenu.fabric.easyClean"
                            ),

                            path:
                                "/products?type=tela&mantenimiento=EASYCLEAN"
                        },
                        {
                            key: "fireRetardant",

                            label: t(
                                "productMenu.fabric.fireRetardant"
                            ),

                            path:
                                "/products?type=tela&uso=FR"
                        },
                        {
                            key: "outdoor",

                            label: t(
                                "productMenu.fabric.outdoor"
                            ),

                            path:
                                "/products?type=tela&uso=OUTDOOR"
                        },
                        {
                            key: "imo",

                            label: t(
                                "productMenu.fabric.imo"
                            ),

                            path:
                                "/products?type=tela&uso=IMO"
                        },
                        {
                            key: "blackout",

                            label: t(
                                "productMenu.fabric.blackout"
                            ),

                            path:
                                "/products?type=tela&uso=100%25%20OPACIDAD"
                        },
                    ]
                }
            ]
        }),
        [t]
    );


    const companyLinks = useMemo(
        () => [
            {
                key: "about",
                label: t("about"),
                path: "/about"
            },
            {
                key: "contact",
                label: t("contact"),
                path: "/contact"
            },
            {
                key: "contract",
                label: t("contract"),
                path: "/contract"
            },
            {
                key: "brochures",
                label: t("brochures"),
                path: "/media"
            },
        ],
        [t]
    );


    /* ──────────────────────────────
       DESKTOP PANEL
       ────────────────────────────── */

    const activeDesktopPanel =
        useMemo(() => {
            if (showBrandsDropdown) {
                return {
                    title:
                        t("brands"),

                    description:
                        t(
                            "drawer.brandsDescription"
                        ),

                    links:
                        brandsLinks,
                };
            }

            if (showProductsDropdown) {
                return {
                    title:
                        t("products"),

                    description:
                        t(
                            "drawer.productsDescription"
                        ),

                    links:
                        productLinks,
                };
            }

            if (showCompanyDropdown) {
                return {
                    title:
                        t("company"),

                    description:
                        t(
                            "drawer.companyDescription"
                        ),

                    links:
                        companyLinks,
                };
            }

            return null;
        }, [
            brandsLinks,
            companyLinks,
            productLinks,
            showBrandsDropdown,
            showCompanyDropdown,
            showProductsDropdown,
            t
        ]);


    const activePanelKey =
        useMemo(() => {
            if (showBrandsDropdown) {
                return "brands";
            }

            if (showProductsDropdown) {
                return "products";
            }

            if (showCompanyDropdown) {
                return "company";
            }

            return "none";
        }, [
            showBrandsDropdown,
            showProductsDropdown,
            showCompanyDropdown
        ]);


    /* ──────────────────────────────
       LANGUAGE
       ────────────────────────────── */

    useEffect(() => {
        const found =
            languageOptions.find(
                (opt) =>
                    opt.value ===
                    i18n.language
            );

        if (found) {
            setSelectedLanguage(
                found
            );
        }
    }, [i18n.language]);


    /* ──────────────────────────────
       BRAND FROM LOCATION
       ────────────────────────────── */

    useEffect(() => {
        const code =
            getBrandCodeFromLocation(
                location,
                pathToBrand,
                brandLogos
            );

        if (
            marcaActiva !== code
        ) {
            setMarcaActiva(
                code
            );
        }
    }, [
        location.pathname,
        location.search
    ]); // eslint-disable-line react-hooks/exhaustive-deps


    const logoSrc =
        getHeaderLogoSrc(
            location,
            {
                pathToBrandMap:
                    pathToBrand,

                logosByBrand:
                    brandLogos,

                fallbackLogo:
                    defaultLogo,
            }
        );

    /* ──────────────────────────────
       CLOSE HELPERS
       ────────────────────────────── */

    const closeAllDropdowns =
        useCallback(() => {
            setShowBrandsDropdown(false);
            setShowProductsDropdown(false);
            setShowFabricLayer(false);
            setShowWallpaperLayer(false);
            setShowCompanyDropdown(false);

            setShowUserDropdown(false);

            setShowLanguageDropdown(false);
            setShowDrawerLinks(false);
        }, []);


    const closeMobileMenu =
        useCallback(() => {
            closeAllDropdowns();

            setShowSearchBar(
                false
            );

            setShowMenu(
                false
            );
        }, [
            closeAllDropdowns
        ]);


    /* ──────────────────────────────
       CLICK OUTSIDE
       ────────────────────────────── */

    useEffect(() => {
        const handleClickOutside =
            (event) => {
                const clickedInsideMenu =
                    mobileMenuRef.current
                        ?.contains(
                            event.target
                        );

                if (
                    clickedInsideMenu
                ) {
                    return;
                }

                const clickedInsideUser =
                    desktopUserRef.current
                        ?.contains(
                            event.target
                        ) ||
                    mobileUserRef.current
                        ?.contains(
                            event.target
                        );

                if (
                    !searchRef.current
                        ?.contains(
                            event.target
                        ) &&
                    !languageRef.current
                        ?.contains(
                            event.target
                        ) &&
                    !menuRef.current
                        ?.contains(
                            event.target
                        ) &&
                    !brandsRef.current
                        ?.contains(
                            event.target
                        ) &&
                    !productsRef.current
                        ?.contains(
                            event.target
                        ) &&
                    !clickedInsideUser &&
                    !companyRef.current
                        ?.contains(
                            event.target
                        ) &&
                    !desktopDrawerRef
                        .current
                        ?.contains(
                            event.target
                        )
                ) {
                    closeAllDropdowns();
                }


            };

        document.addEventListener(
            "mousedown",
            handleClickOutside
        );

        return () => {
            document.removeEventListener(
                "mousedown",
                handleClickOutside
            );
        };
    }, [
        closeAllDropdowns
    ]);


    /* ──────────────────────────────
       DRAWER ANIMATION
       ────────────────────────────── */

    useEffect(() => {
        let timeoutId;

        if (activeDesktopPanel) {
            setShowDrawerLinks(
                false
            );

            timeoutId =
                setTimeout(() => {
                    setShowDrawerLinks(
                        true
                    );
                }, 45);
        } else {
            setShowDrawerLinks(
                false
            );
        }

        return () => {
            if (timeoutId) {
                clearTimeout(
                    timeoutId
                );
            }
        };
    }, [
        activePanelKey,
        activeDesktopPanel
    ]);


    /* ──────────────────────────────
       DESKTOP TOGGLE
       ────────────────────────────── */

    const toggleDropdown =
        (dropdown) => {
            const isUserOpen =
                showUserDropdown;

            const isBrandsOpen =
                showBrandsDropdown;

            const isProductsOpen =
                showProductsDropdown;

            const isCompanyOpen =
                showCompanyDropdown;

            const isMenuOpen =
                showMenu;

            const isLanguageOpen =
                showLanguageDropdown;

            const isSearchOpen =
                showSearchBar;

            closeAllDropdowns();

            if (
                dropdown !== "search"
            ) {
                setShowSearchBar(
                    false
                );
            }

            switch (dropdown) {
                case "menu":
                    setShowMenu(
                        !isMenuOpen
                    );
                    break;

                case "brands":
                    setShowBrandsDropdown(
                        !isBrandsOpen
                    );
                    break;

                case "user":
                    setShowUserDropdown(
                        !isUserOpen
                    );
                    break;

                case "products":
                    setShowProductsDropdown(
                        !isProductsOpen
                    );
                    break;

                case "company":
                    setShowCompanyDropdown(
                        !isCompanyOpen
                    );
                    break;

                case "language":
                    setShowLanguageDropdown(
                        !isLanguageOpen
                    );
                    break;

                case "search":
                    setShowSearchBar(
                        !isSearchOpen
                    );
                    break;

                default:
                    break;
            }
        };


    /* ──────────────────────────────
   MOBILE NAVIGATION
   ────────────────────────────── */

    const openMobileBrands = () => {
        setShowProductsDropdown(false);
        setShowCompanyDropdown(false);
        setShowFabricLayer(false);
        setShowWallpaperLayer(false);

        setShowBrandsDropdown(true);
    };


    const openMobileProducts = () => {
        setShowBrandsDropdown(false);
        setShowCompanyDropdown(false);
        setShowFabricLayer(false);
        setShowWallpaperLayer(false);

        setShowProductsDropdown(true);
    };


    const openMobileCompany = () => {
        setShowBrandsDropdown(false);
        setShowProductsDropdown(false);
        setShowFabricLayer(false);
        setShowWallpaperLayer(false);

        setShowCompanyDropdown(true);
    };


    const openMobileFabric = () => {
        setShowWallpaperLayer(false);
        setShowFabricLayer(true);
    };


    const openMobileWallpaper = () => {
        setShowFabricLayer(false);
        setShowWallpaperLayer(true);
    };


    const backToMobileMain = () => {
        setShowBrandsDropdown(false);
        setShowProductsDropdown(false);
        setShowCompanyDropdown(false);
        setShowFabricLayer(false);
        setShowWallpaperLayer(false);
    };


    const backToMobileProducts = () => {
        setShowFabricLayer(false);
        setShowWallpaperLayer(false);
    };


    /* ──────────────────────────────
       STORE LOCATOR
       ────────────────────────────── */

    const openStoreLocator = () => {
        closeAllDropdowns();

        setShowSearchBar(
            false
        );

        setShowMenu(
            false
        );

        setShowStoreLocator(
            true
        );
    };


    /* ──────────────────────────────
       NAVIGATION
       ────────────────────────────── */

    const handleLinkClick =
        (path) => {
            if (
                typeof window
                    .closeModalGlobal ===
                "function"
            ) {
                window
                    .closeModalGlobal();
            }

            setTimeout(
                () =>
                    navigate(path),
                100
            );

            closeMobileMenu();
        };


    /* ──────────────────────────────
       ACTIVE FILTER
       ────────────────────────────── */

    const hasActiveFilters =
        useMemo(() => {
            if (
                !location.pathname
                    .startsWith(
                        "/products"
                    )
            ) {
                return false;
            }

            const params =
                new URLSearchParams(
                    location.search
                );

            const filterKeys = [
                "brand",
                "color",
                "collection",
                "fabricType",
                "fabricPattern",
                "martindale",
                "martindaleRange",
                "uso",
                "mantenimiento",
                "codtipo",
            ];

            return filterKeys.some(
                (key) =>
                    params
                        .getAll(key)
                        .length > 0
            );
        }, [
            location.pathname,
            location.search
        ]);


    /* ──────────────────────────────
       FILTERS
       ────────────────────────────── */

    const openFilters = useCallback(() => {
        closeAllDropdowns();
        setShowSearchBar(false);
        setShowMenu(false);

        // En escritorio, la modal clásica se abre sobre la página actual.
        if (window.matchMedia("(min-width: 1024px)").matches) {
            setShowClassicFilters(true);
            return;
        }

        // En móvil, solo el listado tiene el panel lateral del catálogo.
        if (/^\/products\/?$/i.test(location.pathname)) {
            window.dispatchEvent(new CustomEvent("openCatalogSidebarFilters"));
            return;
        }

        navigate("/products", { state: { openCatalogSidebarFilters: true } });
    }, [closeAllDropdowns, location.pathname, navigate]);

    const closeClassicFilters = useCallback(() => setShowClassicFilters(false), []);

    useEffect(() => {
        setShowClassicFilters(false);
    }, [location.key]);


    /* ──────────────────────────────
       LANGUAGE CHANGE
       ────────────────────────────── */

    const changeLanguage =
        (opt) => {
            i18n.changeLanguage(
                opt.value
            );

            setSelectedLanguage(
                opt
            );

            setShowLanguageDropdown(
                false
            );
        };


    /* ──────────────────────────────
       DESKTOP DRAWER LINKS
       ────────────────────────────── */

    const renderDrawerLinks =
        (links, isVisible) =>
            links.map(
                (
                    link,
                    index
                ) => {
                    const isFabric =
                        link.key ===
                        "fabric";

                    const isWallpaper =
                        link.key ===
                        "wallpaper";

                    const isBrand =
                        showBrandsDropdown &&
                        Boolean(link.path && brandLogos[link.path]);

                    const isActive =
                        showProductsDropdown &&
                        (
                            (
                                isFabric &&
                                showFabricLayer
                            ) ||
                            (
                                isWallpaper &&
                                showWallpaperLayer
                            )
                        );

                    return (
                        <button
                            key={
                                link.key
                            }
                            onClick={(
                                event
                            ) => {
                                event.preventDefault();
                                event.stopPropagation();

                                if (
                                    showProductsDropdown &&
                                    isFabric
                                ) {
                                    setShowWallpaperLayer(
                                        false
                                    );

                                    setShowFabricLayer(
                                        (
                                            current
                                        ) =>
                                            !current
                                    );

                                    return;
                                }

                                if (
                                    showProductsDropdown &&
                                    isWallpaper
                                ) {
                                    setShowFabricLayer(
                                        false
                                    );

                                    setShowWallpaperLayer(
                                        (
                                            current
                                        ) =>
                                            !current
                                    );

                                    return;
                                }

                                if (
                                    link.path
                                ) {
                                    handleLinkClick(
                                        link.path
                                    );
                                }
                            }}
                            type="button"
                            style={{
                                transitionDelay:
                                    isVisible
                                        ? `${index * 32}ms`
                                        : "0ms",
                            }}
                            className={`
                                group
                                flex w-full
                                items-center
                                justify-between
                                cjmw-nav__drawer-row
                                rounded-2xl
                                border
                                px-4 py-4
                                text-left
                                transition-all
                                duration-500
                                ease-out
                                hover:border-slate-200
                                hover:bg-white
                                hover:shadow-sm

                                ${isActive
                                    ? "border-slate-300 bg-white shadow-sm"
                                    : "border-transparent bg-white/70"
                                }

                                ${isVisible
                                    ? "translate-x-0 opacity-100"
                                    : "-translate-x-12 opacity-0 pointer-events-none"
                                }
                            `}
                        >
                            <span className={isBrand ? "cjmw-nav__brand-mark" : "cjmw-nav__drawer-label"}>
                                {isBrand ? (
                                    <>
                                        <img src={brandLogos[link.path]} alt="" loading="lazy" />
                                        <span className="sr-only">{link.label}</span>
                                    </>
                                ) : link.label}
                            </span>

                            <ArrowRight
                                className={`
                                    h-4 w-4
                                    transition
                                    group-hover:translate-x-1

                                    ${isActive
                                        ? "translate-x-1 text-slate-700"
                                        : "text-slate-400 group-hover:text-slate-700"
                                    }
                                `}
                            />
                        </button>
                    );
                }
            );


    return (
        <>
            {showClassicFilters && createPortal(
                <div className="fixed inset-0 z-[100]">
                    <FiltroButton showFloatingButton={false} modalOnly onPanelClose={closeClassicFilters} />
                </div>,
                document.body
            )}
            <AnimatePresence>
                {showSearchBar && (
                    <SearchBar
                        closeSearchBar={() =>
                            setShowSearchBar(
                                false
                            )
                        }
                    />
                )}
            </AnimatePresence>

            <header
                className={`cjmw-nav
                fixed
                left-0
                top-0
                z-[40]
                w-full
                bg-white
                transition-all
                duration-500
                ease-in-out

                ${isHovered ||
                        showSearchBar ||
                        showUserDropdown ||
                        showBrandsDropdown ||
                        showProductsDropdown ||
                        showCompanyDropdown ||
                        showLanguageDropdown ||
                        showMenu
                        ? "shadow-md"
                        : ""
                    }
            `}
            >

                {/* HEADER PRINCIPAL */}
                <div className="cjmw-nav__bar container mx-auto flex items-center justify-between px-4 py-2 lg:px-8">

                    {/* LOGO / MOBILE MENU */}
                    <div className="flex items-center">
                        <button
                            ref={menuRef}
                            type="button"
                            className="text-gray-800 focus:outline-none lg:hidden"
                            onClick={() =>
                                toggleDropdown(
                                    "menu"
                                )
                            }
                            aria-label={
                                t(
                                    "navigation"
                                )
                            }
                        >
                            {showMenu ? (
                                <ChevronUp className="h-6 w-6" />
                            ) : (
                                <Menu className="h-6 w-6" />
                            )}
                        </button>

                        <Link
                            to="/"
                            className="cjmw-nav__home flex items-center space-x-2 rounded-lg px-2 py-2 font-semibold text-gray-800"
                        >
                            <img
                                key={
                                    logoSrc
                                }
                                src={
                                    logoSrc
                                }
                                className="cjmw-nav__logo h-9 lg:h-14 xl:h-14"
                                alt="Logo"
                            />
                        </Link>
                    </div>


                    {/* DESKTOP NAV */}
                    <nav aria-label={t("navigation", "Navegación principal")} className="cjmw-nav__links hidden flex-grow items-center justify-center gap-2 lg:flex xl:gap-3">

                        {/* MARCAS */}
                        <div
                            ref={
                                brandsRef
                            }
                            className="relative"
                        >
                            <button
                                type="button"
                                onClick={() =>
                                    toggleDropdown(
                                        "brands"
                                    )
                                }
                                className={`
                                    cjmw-nav__trigger
                                    flex items-center
                                    rounded-full
                                    px-2 py-2.5
                                    font-semibold
                                    transition
                                    xl:px-4

                                    ${showBrandsDropdown
                                        ? "bg-slate-900 text-white shadow-md"
                                        : "text-gray-800 hover:bg-gray-200 hover:text-gray-900"
                                    }
                                `}
                            >
                                {t(
                                    "brands"
                                )}

                                {showBrandsDropdown ? (
                                    <ChevronUp className="ml-2 h-4 w-4" />
                                ) : (
                                    <ChevronDown className="ml-2 h-4 w-4" />
                                )}
                            </button>
                        </div>


                        {/* COLECCIONES */}
                        <Link
                            to="/colecciones"
                            className="cjmw-nav__link flex items-center rounded-full px-2 py-2.5 font-semibold text-gray-800 transition hover:bg-gray-200 hover:text-gray-900 xl:px-4"
                        >
                            {t(
                                "collections",
                                "Colecciones"
                            )}
                        </Link>


                        <Link to="/eventos" onClick={closeAllDropdowns} className="cjmw-nav__link flex items-center rounded-full px-2 py-2.5 font-semibold text-gray-800 transition hover:bg-gray-200 hover:text-gray-900 xl:px-4">{t("events")}</Link>
                        {/* PRODUCTOS */}
                        <div
                            ref={
                                productsRef
                            }
                            className="relative"
                        >
                            <button
                                type="button"
                                onClick={() =>
                                    toggleDropdown(
                                        "products"
                                    )
                                }
                                className={`
                                    cjmw-nav__trigger
                                    flex items-center
                                    rounded-full
                                    px-2 py-2.5
                                    font-semibold
                                    transition
                                    xl:px-4

                                    ${showProductsDropdown
                                        ? "bg-slate-900 text-white shadow-md"
                                        : "text-gray-800 hover:bg-gray-200 hover:text-gray-900"
                                    }
                                `}
                            >
                                {t(
                                    "products"
                                )}

                                {showProductsDropdown ? (
                                    <ChevronUp className="ml-2 h-4 w-4" />
                                ) : (
                                    <ChevronDown className="ml-2 h-4 w-4" />
                                )}
                            </button>
                        </div>


                        {/* PUNTOS DE VENTA */}
                        <button
                            type="button"
                            onClick={
                                openStoreLocator
                            }
                            className="cjmw-nav__link rounded-full px-2 py-2.5 font-semibold text-gray-800 transition hover:bg-gray-200 hover:text-gray-900 xl:px-4"
                        >
                            {t(
                                "storeLocations",
                                "Puntos de venta"
                            )}
                        </button>


                        {/* CONFECCIÓN */}
                        {isAuthenticated && (
                            <Link
                                to="/confeccion"
                                className="cjmw-nav__link rounded-full px-2 py-2.5 font-semibold text-gray-800 transition hover:bg-gray-200 hover:text-gray-900 xl:px-4"
                            >
                                {t(
                                    "tailoring"
                                )}
                            </Link>
                        )}


                        {/* EMPRESA */}
                        <div
                            ref={
                                companyRef
                            }
                            className="relative"
                        >
                            <button
                                type="button"
                                onClick={() =>
                                    toggleDropdown(
                                        "company"
                                    )
                                }
                                className={`
                                    cjmw-nav__trigger
                                    flex items-center
                                    rounded-full
                                    px-2 py-2.5
                                    font-semibold
                                    transition
                                    xl:px-4

                                    ${showCompanyDropdown
                                        ? "bg-slate-900 text-white shadow-md"
                                        : "text-gray-800 hover:bg-gray-200 hover:text-gray-900"
                                    }
                                `}
                            >
                                {t(
                                    "company"
                                )}

                                {showCompanyDropdown ? (
                                    <ChevronUp className="ml-2 h-4 w-4" />
                                ) : (
                                    <ChevronDown className="ml-2 h-4 w-4" />
                                )}
                            </button>
                        </div>
                    </nav>


                    {/* ICONOS DERECHA */}
                    <div className="cjmw-nav__actions flex items-center space-x-2 xl:space-x-4">

                        {/* FILTROS */}
                        <div className="group relative">
                            <button
                                type="button"
                                onClick={
                                    openFilters
                                }
                                className="cjmw-nav__icon-button relative text-gray-800 transition hover:text-[#26659E] focus:outline-none focus-visible:text-[#26659E]"
                                aria-label={t(
                                    "openFilters",
                                    "Abrir filtros"
                                )}
                            >
                                <SlidersHorizontal className="h-6 w-6" />

                                {hasActiveFilters && (
                                    <span className="absolute right-0 top-0 h-2 w-2 -translate-y-1/2 translate-x-1/2 rounded-full bg-[#26659E]" />
                                )}
                            </button>

                            <div
                                role="tooltip"
                                className="pointer-events-none absolute left-1/2 top-full z-[100] mt-2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100 lg:block"
                            >
                                {t(
                                    "openFilters",
                                    "Abrir filtros"
                                )}

                                <span className="absolute bottom-full left-1/2 -translate-x-1/2 border-x-4 border-b-4 border-x-transparent border-b-gray-900" />
                            </div>
                        </div>
                        {/* USUARIO DESKTOP - OCULTO */}
                        <div
                            className="
                                relative
                                hidden
                                lg:block
                            "
                        >
                            <HeaderUserMenu
                                containerRef={
                                    desktopUserRef
                                }
                                open={
                                    showUserDropdown
                                }
                                onToggle={() =>
                                    toggleDropdown(
                                        "user"
                                    )
                                }
                                isAuthenticated={
                                    isAuthenticated
                                }
                                isAdmin={
                                    isAdmin
                                }
                                user={
                                    user
                                }
                                onNavigate={
                                    handleUserNavigation
                                }
                                onLogout={
                                    handleLogout
                                }
                                t={
                                    t
                                }
                            />
                        </div>

                        {/* BUSCADOR */}
                        <div
                            ref={searchRef}
                            className="relative"
                        >
                            <button
                                type="button"
                                onClick={() =>
                                    toggleDropdown(
                                        "search"
                                    )
                                }
                                aria-label={t(
                                    "search",
                                    "Buscar"
                                )}
                                className="cjmw-nav__icon-button text-gray-800 transition hover:text-stone-500 focus:outline-none"
                            >
                                <Search className="h-6 w-6" />
                            </button>
                        </div>


                        {/* IDIOMA */}
                        <div
                            ref={
                                languageRef
                            }
                            className="relative"
                        >
                            <div className="group relative">
                                <button
                                    type="button"
                                    onClick={() =>
                                        toggleDropdown(
                                            "language"
                                        )
                                    }
                                    className="cjmw-nav__icon-button text-gray-800 transition hover:text-stone-500 focus:outline-none"
                                    aria-label={t(
                                        "changeLanguage",
                                        "Cambiar idioma"
                                    )}
                                >
                                    <Globe className="h-6 w-6" />
                                </button>

                                <div
                                    role="tooltip"
                                    className="pointer-events-none absolute left-1/2 top-full z-[100] mt-2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100 lg:block"
                                >
                                    {t(
                                        "changeLanguage",
                                        "Cambiar idioma"
                                    )}

                                    <span className="absolute bottom-full left-1/2 -translate-x-1/2 border-x-4 border-b-4 border-x-transparent border-b-gray-900" />
                                </div>
                            </div>

                            {showLanguageDropdown && (
                                <div className="absolute right-0 top-full z-50 mt-2 min-w-[180px] rounded-md bg-white py-2 shadow-lg">
                                    {languageOptions.map(
                                        (
                                            opt
                                        ) => {
                                            const isActive =
                                                selectedLanguage
                                                    ?.value ===
                                                opt.value;

                                            return (
                                                <button
                                                    key={
                                                        opt.value
                                                    }
                                                    type="button"
                                                    onClick={() =>
                                                        changeLanguage(
                                                            opt
                                                        )
                                                    }
                                                    className={`
                                                        block
                                                        w-full
                                                        px-4 py-2
                                                        text-left
                                                        text-sm
                                                        transition

                                                        ${isActive
                                                            ? "bg-stone-200 font-semibold text-stone-900"
                                                            : "text-stone-700 hover:bg-stone-100"
                                                        }
                                                    `}
                                                >
                                                    {
                                                        opt.label
                                                    }
                                                </button>
                                            );
                                        }
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>


                {/* OVERLAY DESKTOP */}
                <div
                    onClick={closeAllDropdowns}
                    data-open={Boolean(activeDesktopPanel)}
                    className={`cjmw-nav__scrim
                        pointer-events-none
                        fixed inset-0
                        top-[84px]
                        hidden
                        transition
                        duration-300
                        lg:block

                        ${activeDesktopPanel
                            ? "bg-slate-950/20 opacity-100"
                            : "opacity-0"
                        }
                    `}
                />


                {/* DRAWER PRINCIPAL DESKTOP */}
                <aside
                    ref={desktopDrawerRef}
                    data-open={Boolean(activeDesktopPanel)}
                    aria-hidden={!activeDesktopPanel}
                    className={`cjmw-nav__primary-panel
                        fixed
                        left-0
                        top-[84px]
                        z-50
                        hidden
                        h-[calc(100vh-84px)]
                        w-1/4
                        min-w-[300px]
                        overflow-auto
                        border-r
                        border-slate-200
                        bg-gradient-to-b
                        from-white
                        via-slate-50
                        to-slate-100
                        shadow-2xl
                        transition-all
                        duration-500
                        ease-out
                        lg:block

                        ${activeDesktopPanel
                            ? "translate-x-0"
                            : "-translate-x-full"
                        }
                    `}
                >
                    <div className="cjmw-nav__primary-inner flex min-h-full flex-col px-6 py-8">

                        <div className="mb-8 flex items-start justify-between gap-4">

                            <div>
                                <p className="cjmw-nav__eyebrow text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
                                    {t(
                                        "navigation"
                                    )}
                                </p>

                                <h2 className="cjmw-nav__panel-title mt-3 text-3xl font-semibold text-slate-900">
                                    {
                                        activeDesktopPanel
                                            ?.title
                                    }
                                </h2>

                                <p className="cjmw-nav__panel-description mt-3 max-w-sm text-sm leading-6 text-slate-600">
                                    {
                                        activeDesktopPanel
                                            ?.description
                                    }
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={
                                    closeAllDropdowns
                                }
                                className="rounded-full border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
                                aria-label={t(
                                    "closeMenu"
                                )}
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>


                        <div
                            key={
                                activePanelKey
                            }
                            className="space-y-3"
                        >
                            {renderDrawerLinks(
                                activeDesktopPanel
                                    ?.links ||
                                [],
                                showDrawerLinks
                            )}
                        </div>


                        <div
                            className={`
                                mt-8
                                border-t
                                border-slate-400
                                pt-6
                                transition-all
                                duration-500

                                ${showDrawerLinks
                                    ? "translate-y-0 opacity-100"
                                    : "translate-y-4 opacity-0"
                                }
                            `}
                        >
                            <button
                                type="button"
                                onMouseDown={() =>
                                    handleLinkClick(
                                        "/contact"
                                    )
                                }
                                className="group flex w-full items-center justify-between rounded-2xl px-4 py-4 text-left"
                            >
                                <div className="flex items-center gap-3">
                                    <Mail className="h-5 w-5 text-black" />

                                    <span className="font-semibold text-black">
                                        {t(
                                            "contact"
                                        )}
                                    </span>
                                </div>

                                <ArrowRight className="h-4 w-4 text-black transition group-hover:translate-x-1" />
                            </button>
                        </div>
                    </div>
                </aside>


                {/* TELAS DESKTOP */}
                <aside
                    data-open={Boolean(showProductsDropdown && showFabricLayer)}
                    className={`cjmw-nav__secondary-panel
                        fixed
                        left-1/4
                        top-[84px]
                        z-40
                        hidden
                        h-[calc(100vh-84px)]
                        w-[390px]
                        overflow-y-auto
                        border-r
                        border-stone-200/80
                        bg-[#FCFBF9]
                        shadow-[18px_0_45px_-28px_rgba(15,23,42,0.35)]
                        transition-all
                        duration-500
                        ease-out
                        lg:block

                        ${showProductsDropdown &&
                            showFabricLayer
                            ? "translate-x-0 opacity-100"
                            : "-translate-x-full opacity-0 pointer-events-none"
                        }
                    `}
                    aria-hidden={
                        !(
                            showProductsDropdown &&
                            showFabricLayer
                        )
                    }
                >
                    <div className="cjmw-nav__secondary-inner flex min-h-full flex-col px-8 py-9">

                        <div className="mb-9 flex items-start justify-between gap-5">
                            <div>
                                <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-stone-400">
                                    {t(
                                        "products"
                                    )}
                                </p>

                                <h3 className="mt-3 text-[30px] font-medium leading-none tracking-[-0.03em] text-stone-900">
                                    {t(
                                        "fabric"
                                    )}
                                </h3>

                                <div className="mt-4 h-px w-10 bg-stone-900" />
                            </div>

                            <button
                                type="button"
                                onClick={() =>
                                    setShowFabricLayer(
                                        false
                                    )
                                }
                                className="group flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-400 shadow-sm transition-all duration-300 hover:-rotate-90 hover:border-stone-300 hover:text-stone-900 hover:shadow-md"
                                aria-label={t(
                                    "closeMenu"
                                )}
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>


                        <button
                            type="button"
                            onMouseDown={() =>
                                handleLinkClick(
                                    fabricMenu
                                        .all
                                        .path
                                )
                            }
                            className="group relative mb-10 flex w-full items-center justify-between overflow-hidden border-y border-stone-200 py-4 text-left"
                        >
                            <span className="relative z-10 text-[13px] font-semibold tracking-[0.08em] text-stone-900 transition-transform duration-300 group-hover:translate-x-1">
                                {
                                    fabricMenu
                                        .all
                                        .label
                                }
                            </span>

                            <span className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full bg-stone-900 text-white transition-all duration-300 group-hover:translate-x-1 group-hover:bg-black">
                                <ArrowRight className="h-3.5 w-3.5" />
                            </span>

                            <span className="absolute inset-0 origin-left scale-x-0 bg-stone-100/80 transition-transform duration-500 ease-out group-hover:scale-x-100" />
                        </button>


                        <div className="space-y-10">
                            {fabricMenu
                                .sections
                                .map(
                                    (
                                        section
                                    ) => (
                                        <section
                                            key={
                                                section.key
                                            }
                                        >
                                            <div className="mb-4 flex items-center gap-4">
                                                <p className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.3em] text-stone-400">
                                                    {
                                                        section.label
                                                    }
                                                </p>

                                                <span className="h-px flex-1 bg-stone-200" />
                                            </div>

                                            <div>
                                                {section
                                                    .items
                                                    .map(
                                                        (
                                                            item
                                                        ) => (
                                                            <button
                                                                key={
                                                                    item.key
                                                                }
                                                                type="button"
                                                                onMouseDown={() =>
                                                                    handleLinkClick(
                                                                        item.path
                                                                    )
                                                                }
                                                                className="group relative flex w-full items-center justify-between border-b border-stone-100 py-3.5 text-left transition-all duration-300 last:border-b-0"
                                                            >
                                                                <span className="relative text-[14px] font-normal tracking-[0.015em] text-stone-600 transition-all duration-300 group-hover:translate-x-2 group-hover:font-medium group-hover:text-stone-950">
                                                                    {
                                                                        item.label
                                                                    }
                                                                </span>

                                                                <span className="flex h-7 w-7 translate-x-2 items-center justify-center rounded-full border border-transparent text-stone-300 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:border-stone-200 group-hover:bg-white group-hover:text-stone-800 group-hover:opacity-100">
                                                                    <ArrowRight className="h-3 w-3" />
                                                                </span>

                                                                <span className="absolute bottom-0 left-0 h-px w-0 bg-stone-800 transition-all duration-500 group-hover:w-full" />
                                                            </button>
                                                        )
                                                    )}
                                            </div>
                                        </section>
                                    )
                                )}
                        </div>


                        <div className="mt-auto pt-12">
                            <div className="border-t border-stone-200 pt-5">
                                <p className="max-w-[260px] text-[11px] leading-5 tracking-[0.04em] text-stone-400">
                                    {t(
                                        "productMenu.fabric.description"
                                    )}
                                </p>
                            </div>
                        </div>
                    </div>
                </aside>


                {/* WALLPAPERS DESKTOP */}
                <aside
                    data-open={Boolean(showProductsDropdown && showWallpaperLayer)}
                    className={`cjmw-nav__secondary-panel
                        fixed
                        left-1/4
                        top-[84px]
                        z-40
                        hidden
                        h-[calc(100vh-84px)]
                        w-[390px]
                        overflow-y-auto
                        border-r
                        border-stone-200/80
                        bg-[#FCFBF9]
                        shadow-[18px_0_45px_-28px_rgba(15,23,42,0.35)]
                        transition-all
                        duration-500
                        ease-out
                        lg:block

                        ${showProductsDropdown &&
                            showWallpaperLayer
                            ? "translate-x-0 opacity-100"
                            : "-translate-x-full opacity-0 pointer-events-none"
                        }
                    `}
                    aria-hidden={
                        !(
                            showProductsDropdown &&
                            showWallpaperLayer
                        )
                    }
                >
                    <div className="cjmw-nav__secondary-inner flex min-h-full flex-col px-8 py-9">

                        <div className="mb-9 flex items-start justify-between gap-5">
                            <div>
                                <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-stone-400">
                                    {t(
                                        "products"
                                    )}
                                </p>

                                <h3 className="mt-3 text-[30px] font-medium leading-none tracking-[-0.03em] text-stone-900">
                                    {t(
                                        "productMenu.wallpaper.title"
                                    )}
                                </h3>

                                <div className="mt-4 h-px w-10 bg-stone-900" />
                            </div>

                            <button
                                type="button"
                                onClick={() =>
                                    setShowWallpaperLayer(
                                        false
                                    )
                                }
                                className="group flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-400 shadow-sm transition-all duration-300 hover:-rotate-90 hover:border-stone-300 hover:text-stone-900 hover:shadow-md"
                                aria-label={t(
                                    "closeMenu"
                                )}
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>


                        <button
                            type="button"
                            onMouseDown={() =>
                                handleLinkClick(
                                    wallpaperMenu
                                        .all
                                        .path
                                )
                            }
                            className="group relative mb-10 flex w-full items-center justify-between overflow-hidden border-y border-stone-200 py-4 text-left"
                        >
                            <span className="relative z-10 text-[13px] font-semibold tracking-[0.08em] text-stone-900 transition-transform duration-300 group-hover:translate-x-1">
                                {
                                    wallpaperMenu
                                        .all
                                        .label
                                }
                            </span>

                            <span className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full bg-stone-900 text-white transition-all duration-300 group-hover:translate-x-1 group-hover:bg-black">
                                <ArrowRight className="h-3.5 w-3.5" />
                            </span>

                            <span className="absolute inset-0 origin-left scale-x-0 bg-stone-100/80 transition-transform duration-500 ease-out group-hover:scale-x-100" />
                        </button>


                        <section>
                            <div className="mb-4 flex items-center gap-4">
                                <p className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.3em] text-stone-400">
                                    {
                                        wallpaperMenu
                                            .sectionLabel
                                    }
                                </p>

                                <span className="h-px flex-1 bg-stone-200" />
                            </div>

                            <div>
                                {wallpaperMenu
                                    .items
                                    .map(
                                        (
                                            item
                                        ) => (
                                            <button
                                                key={
                                                    item.key
                                                }
                                                type="button"
                                                onMouseDown={() =>
                                                    handleLinkClick(
                                                        item.path
                                                    )
                                                }
                                                className="group relative flex w-full items-center justify-between border-b border-stone-100 py-3.5 text-left transition-all duration-300 last:border-b-0"
                                            >
                                                <span className="relative text-[14px] font-normal tracking-[0.015em] text-stone-600 transition-all duration-300 group-hover:translate-x-2 group-hover:font-medium group-hover:text-stone-950">
                                                    {
                                                        item.label
                                                    }
                                                </span>

                                                <span className="flex h-7 w-7 translate-x-2 items-center justify-center rounded-full border border-transparent text-stone-300 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:border-stone-200 group-hover:bg-white group-hover:text-stone-800 group-hover:opacity-100">
                                                    <ArrowRight className="h-3 w-3" />
                                                </span>

                                                <span className="absolute bottom-0 left-0 h-px w-0 bg-stone-800 transition-all duration-500 group-hover:w-full" />
                                            </button>
                                        )
                                    )}
                            </div>
                        </section>


                        <div className="mt-auto pt-12">
                            <div className="border-t border-stone-200 pt-5">
                                <p className="max-w-[260px] text-[11px] leading-5 tracking-[0.04em] text-stone-400">
                                    {t(
                                        "productMenu.wallpaper.description"
                                    )}
                                </p>
                            </div>
                        </div>
                    </div>
                </aside>


                {/* ─────────────────────────────
                    MOBILE MENU
                    ───────────────────────────── */}
                <div
                    ref={mobileMenuRef}
                    className={`cjmw-nav__mobile
                        fixed
                        left-0
                        top-0
                        z-50
                        h-[100dvh]
                        w-full
                        overflow-hidden
                        bg-white
                        transition-all
                        lg:hidden

                        ${showMenu
                            ? "block"
                            : "hidden"
                        }
                    `}
                >

                    {/* MENÚ PRINCIPAL MOBILE */}
                    <div className="cjmw-nav__mobile-main h-full overflow-y-auto bg-white px-6 py-4">

                        <div className="mb-6 flex items-center justify-between">

                            <Link
                                to="/"
                                onClick={
                                    closeMobileMenu
                                }
                                className="rounded-lg px-2 py-2"
                            >
                                <img
                                    src={
                                        logoSrc
                                    }
                                    className="h-10"
                                    alt="Logo Empresa"
                                />
                            </Link>

                            <button
                                type="button"
                                onClick={
                                    closeMobileMenu
                                }
                                className="flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 text-stone-600"
                                aria-label={t(
                                    "closeMenu"
                                )}
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* MARCAS MOBILE */}
                        <div
                            className={`cjmw-nav__mobile-layer
        absolute
        inset-0
        z-10
        h-full
        bg-gradient-to-b
        from-white
        via-slate-50
        to-slate-100
        transition-transform
        duration-500
        ease-out

        ${showBrandsDropdown
                                    ? "translate-x-0"
                                    : "translate-x-full pointer-events-none"
                                }
    `}
                        >
                            <div className="flex h-full flex-col overflow-y-auto px-6 py-7">

                                {/* CABECERA */}
                                <div className="mb-8">

                                    <div className="mb-6 flex items-center justify-between">
                                        <button
                                            type="button"
                                            onClick={backToMobileMain}
                                            className="flex items-center gap-2 text-sm font-medium text-slate-500"
                                        >
                                            <ArrowLeft className="h-4 w-4" />

                                            {t("navigation")}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={closeMobileMenu}
                                            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600"
                                            aria-label={t("closeMenu")}
                                        >
                                            <X className="h-4 w-4" />
                                        </button>
                                    </div>

                                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
                                        {t("navigation")}
                                    </p>

                                    <h2 className="mt-3 text-3xl font-semibold text-slate-900">
                                        {t("brands")}
                                    </h2>

                                    <p className="mt-3 max-w-sm text-sm leading-6 text-slate-600">
                                        {t("drawer.brandsDescription")}
                                    </p>
                                </div>


                                {/* MARCAS */}
                                <div className="cjmw-nav__mobile-choices space-y-3">
                                    {brandsLinks.map((link) => (
                                        <button
                                            key={link.key}
                                            type="button"
                                            onClick={() =>
                                                handleLinkClick(
                                                    link.path
                                                )
                                            }
                                            className="
                        group
                        flex w-full
                        items-center justify-between
                        rounded-2xl
                        border border-transparent
                        bg-white/70
                        px-4 py-4
                        text-left
                        transition-all
                        duration-300
                        hover:border-slate-200
                        hover:bg-white
                        hover:shadow-sm
                    "
                                        >
                                            <span className="cjmw-nav__brand-mark">
                                                <img src={brandLogos[link.path]} alt="" loading="lazy" />
                                                <span className="sr-only">{link.label}</span>
                                            </span>

                                            <ArrowRight className="h-4 w-4 text-slate-400" />
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>


                        {/* MARCAS MOBILE */}
                        <div className="cjmw-nav__mobile-link border-b border-stone-200 py-4">
                            <button
                                type="button"
                                onClick={openMobileBrands}
                                className="flex w-full items-center justify-between text-left font-semibold text-gray-800"
                            >
                                <span>
                                    {t("brands")}
                                </span>

                                <ArrowRight className="h-5 w-5 text-stone-400" />
                            </button>
                        </div>


                        {/* COLECCIONES MOBILE */}
                        <div className="cjmw-nav__mobile-link border-b border-stone-200 py-4">
                            <button
                                type="button"
                                onClick={() =>
                                    handleLinkClick(
                                        "/colecciones"
                                    )
                                }
                                className="block w-full text-left font-semibold text-gray-800"
                            >
                                {t(
                                    "collections",
                                    "Colecciones"
                                )}
                            </button>
                        </div>


                        <div className="cjmw-nav__mobile-link border-b border-stone-200 py-4">
                            <Link to="/eventos" onClick={closeMobileMenu} className="block w-full text-left font-semibold text-gray-800">{t("events")}</Link>
                        </div>
                        {/* PRODUCTOS MOBILE */}
                        <div className="cjmw-nav__mobile-link border-b border-stone-200 py-4">
                            <button
                                type="button"
                                onClick={
                                    openMobileProducts
                                }
                                className="flex w-full items-center justify-between text-left font-semibold text-gray-800"
                            >
                                <span>
                                    {t(
                                        "products"
                                    )}
                                </span>

                                <ArrowRight className="h-5 w-5 text-stone-400" />
                            </button>
                        </div>


                        {/* EMPRESA MOBILE */}
                        <div className="cjmw-nav__mobile-link border-b border-stone-200 py-4">
                            <button
                                type="button"
                                onClick={openMobileCompany}
                                className="flex w-full items-center justify-between text-left font-semibold text-gray-800"
                            >
                                <span>
                                    {t("company")}
                                </span>

                                <ArrowRight className="h-5 w-5 text-stone-400" />
                            </button>
                        </div>

                        {/* EMPRESA MOBILE */}
                        <div
                            className={`cjmw-nav__mobile-layer
        absolute
        inset-0
        z-10
        h-full
        bg-gradient-to-b
        from-white
        via-slate-50
        to-slate-100
        transition-transform
        duration-500
        ease-out

        ${showCompanyDropdown
                                    ? "translate-x-0"
                                    : "translate-x-full pointer-events-none"
                                }
    `}
                        >
                            <div className="flex h-full flex-col overflow-y-auto px-6 py-7">

                                {/* CABECERA */}
                                <div className="mb-8">

                                    <div className="mb-6 flex items-center justify-between">
                                        <button
                                            type="button"
                                            onClick={backToMobileMain}
                                            className="flex items-center gap-2 text-sm font-medium text-slate-500"
                                        >
                                            <ArrowLeft className="h-4 w-4" />

                                            {t("navigation")}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={closeMobileMenu}
                                            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600"
                                            aria-label={t("closeMenu")}
                                        >
                                            <X className="h-4 w-4" />
                                        </button>
                                    </div>

                                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
                                        {t("navigation")}
                                    </p>

                                    <h2 className="mt-3 text-3xl font-semibold text-slate-900">
                                        {t("company")}
                                    </h2>

                                    <p className="mt-3 max-w-sm text-sm leading-6 text-slate-600">
                                        {t("drawer.companyDescription")}
                                    </p>
                                </div>


                                {/* ENLACES EMPRESA */}
                                <div className="cjmw-nav__mobile-choices space-y-3">
                                    {companyLinks.map((link) => (
                                        <button
                                            key={link.key}
                                            type="button"
                                            onClick={() =>
                                                handleLinkClick(
                                                    link.path
                                                )
                                            }
                                            className="
                        group
                        flex w-full
                        items-center justify-between
                        rounded-2xl
                        border border-transparent
                        bg-white/70
                        px-4 py-4
                        text-left
                        transition-all
                        duration-300
                        hover:border-slate-200
                        hover:bg-white
                        hover:shadow-sm
                    "
                                        >
                                            <span className="font-medium text-slate-800">
                                                {link.label}
                                            </span>

                                            <ArrowRight className="h-4 w-4 text-slate-400" />
                                        </button>
                                    ))}
                                </div>


                                {/* CONTACTO INFERIOR */}
                                <div className="mt-auto border-t border-slate-300 pt-6">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleLinkClick(
                                                "/contact"
                                            )
                                        }
                                        className="flex w-full items-center justify-between rounded-2xl px-4 py-4 text-left"
                                    >
                                        <div className="flex items-center gap-3">
                                            <Mail className="h-5 w-5 text-black" />

                                            <span className="font-semibold text-black">
                                                {t("contact")}
                                            </span>
                                        </div>

                                        <ArrowRight className="h-4 w-4 text-black" />
                                    </button>
                                </div>
                            </div>
                        </div>


                        {/* PUNTOS DE VENTA MOBILE */}
                        <div className="cjmw-nav__mobile-link border-b border-stone-200 py-4">
                            <button
                                type="button"
                                onClick={
                                    openStoreLocator
                                }
                                className="block w-full text-left font-semibold text-gray-800"
                            >
                                {t(
                                    "storeLocations",
                                    "Puntos de venta"
                                )}
                            </button>
                        </div>


                        {/* FILTROS MOBILE */}
                        {/* <button
                            type="button"
                            onClick={
                                openFilters
                            }
                            className="mt-8 w-full rounded-xl bg-[#26659E] py-3 text-center font-semibold text-white shadow-md focus:outline-none focus:ring-2 focus:ring-[#26659E]/60"
                        >
                            {t(
                                "filtersButtonLabel",
                                "Filtros"
                            )}
                        </button> */}
                    </div>

                    {/* USUARIO MOBILE */}
                    <div
                        className="
                            relative
                            lg:hidden
                        "
                    >
                        <HeaderUserMenu
                            containerRef={
                                mobileUserRef
                            }
                            open={
                                showUserDropdown
                            }
                            onToggle={() =>
                                toggleDropdown(
                                    "user"
                                )
                            }
                            isAuthenticated={
                                isAuthenticated
                            }
                            isAdmin={
                                isAdmin
                            }
                            user={
                                user
                            }
                            onNavigate={
                                handleUserNavigation
                            }
                            onLogout={
                                handleLogout
                            }
                            t={
                                t
                            }
                        />
                    </div>


                    {/* PANEL PRODUCTOS MOBILE */}
                    <div
                        className={`cjmw-nav__mobile-layer
                            absolute
                            inset-0
                            z-10
                            h-full
                            bg-gradient-to-b
                            from-white
                            via-slate-50
                            to-slate-100
                            transition-transform
                            duration-500
                            ease-out

                            ${showProductsDropdown
                                ? "translate-x-0"
                                : "translate-x-full pointer-events-none"
                            }
                        `}
                    >
                        <div className="flex h-full flex-col overflow-y-auto px-6 py-7">

                            <div className="mb-8">

                                <div className="mb-6 flex items-center justify-between">

                                    <button
                                        type="button"
                                        onClick={
                                            backToMobileMain
                                        }
                                        className="flex items-center gap-2 text-sm font-medium text-slate-500"
                                    >
                                        <ArrowLeft className="h-4 w-4" />

                                        {t(
                                            "navigation"
                                        )}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={
                                            closeMobileMenu
                                        }
                                        className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600"
                                        aria-label={t(
                                            "closeMenu"
                                        )}
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                </div>


                                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
                                    {t(
                                        "navigation"
                                    )}
                                </p>

                                <h2 className="mt-3 text-3xl font-semibold text-slate-900">
                                    {t(
                                        "products"
                                    )}
                                </h2>

                                <p className="mt-3 max-w-sm text-sm leading-6 text-slate-600">
                                    {t(
                                        "drawer.productsDescription"
                                    )}
                                </p>
                            </div>


                            <div className="cjmw-nav__mobile-choices space-y-3">
                                {productLinks.map(
                                    (
                                        link
                                    ) => (
                                        <button
                                            key={
                                                link.key
                                            }
                                            type="button"
                                            onClick={() => {
                                                if (
                                                    link.key ===
                                                    "wallpaper"
                                                ) {
                                                    openMobileWallpaper();

                                                    return;
                                                }

                                                if (
                                                    link.key ===
                                                    "fabric"
                                                ) {
                                                    openMobileFabric();

                                                    return;
                                                }

                                                if (
                                                    link.path
                                                ) {
                                                    handleLinkClick(
                                                        link.path
                                                    );
                                                }
                                            }}
                                            className="group flex w-full items-center justify-between rounded-2xl border border-transparent bg-white/70 px-4 py-4 text-left transition-all duration-300 hover:border-slate-200 hover:bg-white hover:shadow-sm"
                                        >
                                            <span className="font-medium text-slate-800">
                                                {
                                                    link.label
                                                }
                                            </span>

                                            <ArrowRight className="h-4 w-4 text-slate-400" />
                                        </button>
                                    )
                                )}
                            </div>


                            <div className="mt-auto border-t border-slate-300 pt-6">
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleLinkClick(
                                            "/contact"
                                        )
                                    }
                                    className="flex w-full items-center justify-between rounded-2xl px-4 py-4 text-left"
                                >
                                    <div className="flex items-center gap-3">
                                        <Mail className="h-5 w-5 text-black" />

                                        <span className="font-semibold text-black">
                                            {t(
                                                "contact"
                                            )}
                                        </span>
                                    </div>

                                    <ArrowRight className="h-4 w-4 text-black" />
                                </button>
                            </div>
                        </div>
                    </div>


                    {/* WALLPAPERS MOBILE */}
                    <div
                        className={`cjmw-nav__mobile-layer
                            absolute
                            inset-0
                            z-20
                            h-full
                            bg-[#FCFBF9]
                            transition-transform
                            duration-500
                            ease-out

                            ${showProductsDropdown &&
                                showWallpaperLayer
                                ? "translate-x-0"
                                : "translate-x-full pointer-events-none"
                            }
                        `}
                    >
                        <div className="flex h-full flex-col overflow-y-auto px-8 py-8">

                            <div className="mb-7 flex items-center justify-between">

                                <button
                                    type="button"
                                    onClick={
                                        backToMobileProducts
                                    }
                                    className="flex items-center gap-2 text-sm font-medium text-stone-500"
                                >
                                    <ArrowLeft className="h-4 w-4" />

                                    {t(
                                        "products"
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={
                                        closeMobileMenu
                                    }
                                    className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-500"
                                    aria-label={t(
                                        "closeMenu"
                                    )}
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>


                            <div className="mb-9">
                                <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-stone-400">
                                    {t(
                                        "products"
                                    )}
                                </p>

                                <h3 className="mt-3 text-[30px] font-medium leading-none tracking-[-0.03em] text-stone-900">
                                    {t(
                                        "productMenu.wallpaper.title"
                                    )}
                                </h3>

                                <div className="mt-4 h-px w-10 bg-stone-900" />
                            </div>


                            <button
                                type="button"
                                onClick={() =>
                                    handleLinkClick(
                                        wallpaperMenu
                                            .all

                                            .path
                                    )
                                }
                                className="mb-10 flex w-full items-center justify-between border-y border-stone-200 py-4 text-left"
                            >
                                <span className="text-[13px] font-semibold tracking-[0.08em] text-stone-900">
                                    {
                                        wallpaperMenu
                                            .all
                                            .label
                                    }
                                </span>

                                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-900 text-white">
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </span>
                            </button>


                            <section>
                                <div className="mb-4 flex items-center gap-4">
                                    <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-stone-400">
                                        {
                                            wallpaperMenu
                                                .sectionLabel
                                        }
                                    </p>

                                    <span className="h-px flex-1 bg-stone-200" />
                                </div>

                                <div>
                                    {wallpaperMenu
                                        .items
                                        .map(
                                            (
                                                item
                                            ) => (
                                                <button
                                                    key={
                                                        item.key
                                                    }
                                                    type="button"
                                                    onClick={() =>
                                                        handleLinkClick(
                                                            item.path
                                                        )
                                                    }
                                                    className="flex w-full items-center justify-between border-b border-stone-100 py-4 text-left text-sm text-stone-600"
                                                >
                                                    <span>
                                                        {
                                                            item.label
                                                        }
                                                    </span>

                                                    <ArrowRight className="h-3.5 w-3.5 text-stone-400" />
                                                </button>
                                            )
                                        )}
                                </div>
                            </section>


                            <div className="mt-auto pt-12">
                                <div className="border-t border-stone-200 pt-5">
                                    <p className="max-w-[260px] text-[11px] leading-5 tracking-[0.04em] text-stone-400">
                                        {t(
                                            "productMenu.wallpaper.description"
                                        )}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>


                    {/* TELAS MOBILE */}
                    <div
                        className={`cjmw-nav__mobile-layer
                            absolute
                            inset-0
                            z-20
                            h-full
                            bg-[#FCFBF9]
                            transition-transform
                            duration-500
                            ease-out

                            ${showProductsDropdown &&
                                showFabricLayer
                                ? "translate-x-0"
                                : "translate-x-full pointer-events-none"
                            }
                        `}
                    >
                        <div className="flex h-full flex-col overflow-y-auto px-8 py-8">

                            <div className="mb-7 flex items-center justify-between">

                                <button
                                    type="button"
                                    onClick={
                                        backToMobileProducts
                                    }
                                    className="flex items-center gap-2 text-sm font-medium text-stone-500"
                                >
                                    <ArrowLeft className="h-4 w-4" />

                                    {t(
                                        "products"
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={
                                        closeMobileMenu
                                    }
                                    className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-500"
                                    aria-label={t(
                                        "closeMenu"
                                    )}
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>


                            <div className="mb-9">
                                <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-stone-400">
                                    {t(
                                        "products"
                                    )}
                                </p>

                                <h3 className="mt-3 text-[30px] font-medium leading-none tracking-[-0.03em] text-stone-900">
                                    {t(
                                        "fabric"
                                    )}
                                </h3>

                                <div className="mt-4 h-px w-10 bg-stone-900" />
                            </div>


                            <button
                                type="button"
                                onClick={() =>
                                    handleLinkClick(
                                        fabricMenu
                                            .all
                                            .path
                                    )
                                }
                                className="mb-10 flex w-full items-center justify-between border-y border-stone-200 py-4 text-left"
                            >
                                <span className="text-[13px] font-semibold tracking-[0.08em] text-stone-900">
                                    {
                                        fabricMenu
                                            .all
                                            .label
                                    }
                                </span>

                                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-900 text-white">
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </span>
                            </button>


                            <div className="space-y-10">
                                {fabricMenu
                                    .sections
                                    .map(
                                        (
                                            section
                                        ) => (
                                            <section
                                                key={
                                                    section.key
                                                }
                                            >
                                                <div className="mb-4 flex items-center gap-4">
                                                    <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-stone-400">
                                                        {
                                                            section.label
                                                        }
                                                    </p>

                                                    <span className="h-px flex-1 bg-stone-200" />
                                                </div>

                                                <div>
                                                    {section
                                                        .items
                                                        .map(
                                                            (
                                                                item
                                                            ) => (
                                                                <button
                                                                    key={
                                                                        item.key
                                                                    }
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleLinkClick(
                                                                            item.path
                                                                        )
                                                                    }
                                                                    className="flex w-full items-center justify-between border-b border-stone-100 py-4 text-left text-sm text-stone-600"
                                                                >
                                                                    <span>
                                                                        {
                                                                            item.label
                                                                        }
                                                                    </span>

                                                                    <ArrowRight className="h-3.5 w-3.5 text-stone-400" />
                                                                </button>
                                                            )
                                                        )}
                                                </div>
                                            </section>
                                        )
                                    )}
                            </div>


                            <div className="mt-auto pt-12">
                                <div className="border-t border-stone-200 pt-5">
                                    <p className="max-w-[260px] text-[11px] leading-5 tracking-[0.04em] text-stone-400">
                                        {t(
                                            "productMenu.fabric.description"
                                        )}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </header>


            <ModalMapa
                isOpen={
                    showStoreLocator
                }
                close={() =>
                    setShowStoreLocator(
                        false
                    )
                }
            />
        </>
    );
};


export default Header;