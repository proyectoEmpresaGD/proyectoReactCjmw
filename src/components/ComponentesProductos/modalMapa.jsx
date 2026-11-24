import {
    useEffect,
} from "react";

import {
    useTranslation,
} from "react-i18next";

import {
    createPortal,
} from "react-dom";

import {
    MapPin,
    X,
} from "lucide-react";

import {
    defaultLogo,
} from "../../Constants/constants";

import GeocodingService from "../../components/ComponentesContact/map";


const ModalMapa = ({
    isOpen,
    close,
}) => {
    const {
        t,
    } = useTranslation(
        "geocodingService"
    );


    useEffect(() => {
        if (!isOpen) {
            return undefined;
        }

        const previousOverflow =
            document.body.style
                .overflow;

        document.body.style.overflow =
            "hidden";

        const handleKeyDown =
            (event) => {
                if (
                    event.key ===
                    "Escape"
                ) {
                    close();
                }
            };

        window.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {
            document.body.style.overflow =
                previousOverflow;

            window.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };
    }, [
        isOpen,
        close,
    ]);


    if (!isOpen) {
        return null;
    }

    return createPortal(
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cjmw-puntos-venta-dialog-title"
            className="
                fixed
                inset-0
                z-[99999]
                flex
                items-center
                justify-center
                overflow-hidden
                bg-black/35
                backdrop-blur-sm

                lg:p-5
                xl:p-7
            "
        >
            <div
                className="
                    flex
                    h-[100dvh]
                    w-full
                    min-h-0
                    flex-col
                    overflow-hidden
                    bg-[#f7f7f5]

                    lg:h-[calc(100dvh-2.5rem)]
                    lg:max-h-[980px]
                    lg:max-w-[1720px]
                    lg:rounded-[24px]
                    lg:border
                    lg:border-white/60
                    lg:bg-white
                    lg:shadow-[0_30px_100px_rgba(0,0,0,0.22)]
                "
            >
                {/* CABECERA */}
                <header
                    className="
                        relative
                        z-40
                        flex
                        h-[72px]
                        shrink-0
                        items-center
                        justify-between
                        border-b
                        border-stone-200
                        bg-white/95
                        px-4
                        backdrop-blur-xl

                        sm:px-5

                        lg:h-[78px]
                        lg:px-7
                    "
                >
                    <div
                        className="
                            flex
                            min-w-0
                            items-center
                            gap-3

                            lg:gap-5
                        "
                    >
                        <div
                            className="
                                hidden
                                h-10
                                shrink-0
                                items-center
                                border-r
                                border-stone-200
                                pr-5

                                lg:flex
                            "
                        >
                            <img
                                src={
                                    defaultLogo
                                }
                                alt="CJM Group"
                                className="
                                    max-h-8
                                    w-auto
                                    max-w-[150px]
                                    object-contain
                                "
                            />
                        </div>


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
                                    h-9
                                    w-9
                                    shrink-0
                                    items-center
                                    justify-center
                                    rounded-full
                                    bg-stone-950
                                    text-white

                                    lg:h-10
                                    lg:w-10
                                "
                            >
                                <MapPin
                                    className="
                                        h-4
                                        w-4

                                        lg:h-5
                                        lg:w-5
                                    "
                                />
                            </div>

                            <div
                                className="
                                    min-w-0
                                "
                            >
                                <div
                                    className="
                                        flex
                                        items-center
                                        gap-1.5
                                    "
                                >
                                    <span
                                        className="
                                            h-1.5
                                            w-1.5
                                            rounded-full
                                            bg-[#26659E]
                                        "
                                    />

                                    <p
                                        className="
                                            text-[8px]
                                            font-bold
                                            uppercase
                                            tracking-[0.24em]
                                            text-[#26659E]

                                            lg:text-[9px]
                                        "
                                    >
                                        Red oficial
                                    </p>
                                </div>


                                <h2
                                    id="cjmw-puntos-venta-dialog-title"
                                    className="
                                        mt-0.5
                                        truncate
                                        text-base
                                        font-semibold
                                        tracking-[-0.02em]
                                        text-stone-950

                                        sm:text-lg

                                        lg:text-xl
                                    "
                                >
                                    {t(
                                        "storeLocations",
                                        {
                                            defaultValue:
                                                "Puntos de venta",
                                        }
                                    )}
                                </h2>
                            </div>
                        </div>
                    </div>


                    <button
                        type="button"
                        onClick={
                            close
                        }
                        aria-label={t(
                            "closeStoreLocator",
                            {
                                defaultValue:
                                    "Cerrar mapa",
                            }
                        )}
                        className="
                            flex
                            h-10
                            w-10
                            shrink-0
                            items-center
                            justify-center
                            rounded-full
                            bg-stone-100
                            text-stone-600
                            transition

                            hover:bg-stone-950
                            hover:text-white

                            active:scale-95
                        "
                    >
                        <X
                            className="
                                h-4
                                w-4
                            "
                        />
                    </button>
                </header>


                {/* CONTENIDO */}
                <div
                    className="
                        min-h-0
                        flex-1
                        overflow-hidden
                        bg-[#f7f7f5]

                        lg:bg-white
                    "
                >
                    <GeocodingService
                        embedded
                        showAllStoresOnLoad
                    />
                </div>
            </div>
        </div>,
        document.body
    );
};


export default ModalMapa;