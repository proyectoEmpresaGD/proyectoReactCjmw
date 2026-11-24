import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Crosshair,
  ExternalLink,
  Globe,
  Mail,
  Phone,
  X,
  MapPin,
  Navigation,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";

import {
  useTranslation,
} from "react-i18next";

import "maplibre-gl/dist/maplibre-gl.css";
import "./storeLocatorResponsive.css";

import {
  getPuntosVenta,
} from "../../services/puntosVentaApi.js";

import {
  useStoreLocatorController,
} from "../../components/hooks/useStoreLocatorController.js";

import StorePanel from "./StorePanel.jsx";

import {
  normalizeStores,
} from "../../utils/storeLocator.js";

import {
  availableCountries,
  availableProvinces,
} from "../../utils/storeRegions.js";


function StoreLocator({
  stores,
  embedded,
  showAllStoresOnLoad,
  t,
  language,
}) {
  const [
    isExpanded,
    setIsExpanded,
  ] = useState(false);

  const [
    selectedCountry,
    setSelectedCountry,
  ] = useState("");

  const [
    selectedProvince,
    setSelectedProvince,
  ] = useState("");

  const [
    mobileFiltersOpen,
    setMobileFiltersOpen,
  ] = useState(true);


  const validStores =
    useMemo(
      () =>
        normalizeStores(
          stores
        ),
      [
        stores,
      ]
    );


  const countries =
    useMemo(
      () =>
        availableCountries(
          validStores
        ),
      [
        validStores,
      ]
    );


  const provinces =
    useMemo(
      () =>
        availableProvinces(
          validStores,
          selectedCountry
        ),
      [
        validStores,
        selectedCountry,
      ]
    );


  const hasRegionFilter =
    Boolean(
      selectedCountry ||
      selectedProvince
    );


  const {
    mapContainerRef,
    mapReady,
    origin,
    nearbyStores,
    allStoresByDistance,
    filteredStores,
    clearStoreSelection,
    nearestStoreOutsideRadius,
    selectedStore,
    routeSummary,
    routeErrorCode,
    searchErrorKey,
    googleMapsUrl,
    isLocationLoading,
    isRouteLoading,
    isBusy,
    handleUseMyLocation,
    handleStoreSelection,
    resizeMap,
    setExpandedView,
  } =
    useStoreLocatorController({
      stores,
      t,
      showAllStoresOnLoad,
      selectedCountry,
      selectedProvince,
    });


  useEffect(() => {
    setExpandedView(
      isExpanded
    );

    let secondFrame =
      null;

    const firstFrame =
      requestAnimationFrame(
        () => {
          secondFrame =
            requestAnimationFrame(
              () => {
                resizeMap();
              }
            );
        }
      );

    return () => {
      cancelAnimationFrame(
        firstFrame
      );

      if (
        secondFrame !==
        null
      ) {
        cancelAnimationFrame(
          secondFrame
        );
      }
    };
  }, [
    isExpanded,
    resizeMap,
    setExpandedView,
  ]);


  useEffect(() => {
    if (
      typeof ResizeObserver ===
      "undefined"
    ) {
      return undefined;
    }

    const container =
      mapContainerRef.current;

    if (!container) {
      return undefined;
    }

    const observer =
      new ResizeObserver(
        () => {
          resizeMap();
        }
      );

    observer.observe(
      container
    );

    return () => {
      observer.disconnect();
    };
  }, [
    mapContainerRef,
    resizeMap,
  ]);


  const locationButtonText =
    isLocationLoading
      ? t(
        "locationLoading"
      )
      : t(
        "useMyLocationButton"
      );


  const routeErrorText =
    routeErrorCode ===
      "QUOTA_EXCEEDED"
      ? t(
        "quotaExceeded"
      )
      : routeErrorCode ===
        "ROUTE_ERROR"
        ? t(
          "routeError"
        )
        : routeErrorCode ===
          "SEARCH_LOCATION_FIRST"
          ? t(
            "searchLocationFirst"
          )
          : null;


  const hasNoNearbyStores =
    Boolean(origin) &&
    nearbyStores.length ===
    0 &&
    !hasRegionFilter;


  const onCountryChange =
    (event) => {
      clearStoreSelection();

      setSelectedCountry(
        event.target.value
      );

      setSelectedProvince(
        ""
      );
    };


  const onProvinceChange =
    (event) => {
      clearStoreSelection();

      setSelectedProvince(
        event.target.value
      );
    };


  const clearRegionFilters =
    () => {
      clearStoreSelection();

      setSelectedCountry(
        ""
      );

      setSelectedProvince(
        ""
      );
    };


  useEffect(() => {
    if (
      selectedCountry &&
      !countries.some(
        (country) =>
          country.value ===
          selectedCountry
      )
    ) {
      clearStoreSelection();

      setSelectedCountry(
        ""
      );

      setSelectedProvince(
        ""
      );
    } else if (
      selectedProvince &&
      !provinces.some(
        (province) =>
          province.value ===
          selectedProvince
      )
    ) {
      clearStoreSelection();

      setSelectedProvince(
        ""
      );
    }
  }, [
    countries,
    provinces,
    selectedCountry,
    selectedProvince,
    clearStoreSelection,
  ]);


  const compactPanelStores =
    nearbyStores.length >
      0
      ? nearbyStores
      : nearestStoreOutsideRadius
        ? [
          nearestStoreOutsideRadius,
        ]
        : [];


  const panelStores =
    hasRegionFilter
      ? allStoresByDistance
      : isExpanded
        ? allStoresByDistance
        : showAllStoresOnLoad &&
          !origin
          ? filteredStores
          : compactPanelStores;


  const showStoresPanel =
    isExpanded ||
    !embedded ||
    showAllStoresOnLoad;


  const selectedCountryLabel =
    countries.find(
      (country) =>
        country.value ===
        selectedCountry
    )?.label;


  const selectedProvinceLabel =
    provinces.find(
      (province) =>
        province.value ===
        selectedProvince
    )?.label;


  const regionLabel =
    selectedProvinceLabel ||
    selectedCountryLabel ||
    null;


  const renderFilters = () => (
    <>
      <label
        className="
                    block
                    min-w-0
                "
      >
        <span
          className="
                        mb-1.5
                        block
                        text-[9px]
                        font-semibold
                        uppercase
                        tracking-[0.18em]
                        text-stone-400
                    "
        >
          {t(
            "countryFilterLabel"
          )}
        </span>

        <select
          value={
            selectedCountry
          }
          onChange={
            onCountryChange
          }
          className="
                        h-11
                        w-full
                        min-w-0
                        appearance-none
                        rounded-full
                        border
                        border-stone-200
                        bg-stone-100
                        px-4
                        text-sm
                        text-stone-900
                        outline-none
                        transition

                        focus:border-stone-400
                        focus:bg-white
                        focus:ring-2
                        focus:ring-stone-950/5
                    "
        >
          <option value="">
            {t(
              "allCountries"
            )}
          </option>

          {countries.map(
            (
              country
            ) => (
              <option
                key={
                  country.value
                }
                value={
                  country.value
                }
              >
                {
                  country.label
                }
              </option>
            )
          )}
        </select>
      </label>


      <label
        className="
                    block
                    min-w-0
                "
      >
        <span
          className="
                        mb-1.5
                        block
                        text-[9px]
                        font-semibold
                        uppercase
                        tracking-[0.18em]
                        text-stone-400
                    "
        >
          {t(
            "provinceFilterLabel"
          )}
        </span>

        <select
          value={
            selectedProvince
          }
          onChange={
            onProvinceChange
          }
          disabled={
            !selectedCountry ||
            provinces.length ===
            0
          }
          className="
                        h-11
                        w-full
                        min-w-0
                        appearance-none
                        rounded-full
                        border
                        border-stone-200
                        bg-stone-100
                        px-4
                        text-sm
                        text-stone-900
                        outline-none
                        transition

                        focus:border-stone-400
                        focus:bg-white
                        focus:ring-2
                        focus:ring-stone-950/5

                        disabled:cursor-not-allowed
                        disabled:bg-stone-100
                        disabled:text-stone-400
                    "
        >
          <option value="">
            {t(
              "allProvinces"
            )}
          </option>

          {provinces.map(
            (
              province
            ) => (
              <option
                key={
                  province.value
                }
                value={
                  province.value
                }
              >
                {
                  province.label
                }
              </option>
            )
          )}
        </select>
      </label>
    </>
  );


  const locale = String(language || "es").split("-")[0].toLowerCase();
  const labels = {
    es: { selected: "Punto seleccionado", close: "Cerrar punto seleccionado", distance: "Distancia", route: "Ruta", approx: "Aprox.", website: "Página web" },
    en: { selected: "Selected store", close: "Close selected store", distance: "Distance", route: "Route", approx: "Approx.", website: "Website" },
    fr: { selected: "Point de vente sélectionné", close: "Fermer le point sélectionné", distance: "Distance", route: "Itinéraire", approx: "Env.", website: "Site web" },
  }[locale] || { selected: "Punto seleccionado", close: "Cerrar punto seleccionado", distance: "Distancia", route: "Ruta", approx: "Aprox.", website: "Página web" };

  const storeWebsite = (() => {
    const value = String(selectedStore?.web ?? "").trim();
    if (!value) return null;
    try {
      const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`);
      return ["http:", "https:"].includes(url.protocol) ? url.href : null;
    } catch {
      return null;
    }
  })();

  const directionsUrl = googleMapsUrl || (
    selectedStore && Number.isFinite(selectedStore.lat) && Number.isFinite(selectedStore.lng)
      ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${selectedStore.lat},${selectedStore.lng}`)}`
      : null
  );

  const selectedStoreCard = selectedStore ? (
    <div
      className={`absolute left-4 right-4 z-30 max-h-[calc(100%_-_4rem)] overflow-y-auto overscroll-contain rounded-2xl border border-white/80 bg-white/95 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.18)] backdrop-blur-xl lg:bottom-5 lg:left-5 lg:right-auto lg:w-[370px] lg:p-5 ${showAllStoresOnLoad ? "bottom-9" : "bottom-4"}`}
      onWheel={(event) => event.stopPropagation()}
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-stone-950 text-white">
          <MapPin className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-stone-400">
            {t("selectedStoreTitle", { defaultValue: labels.selected })}
          </p>
          <h3 className="mt-1 break-words text-base font-semibold leading-tight text-stone-950">
            {selectedStore.title}
          </h3>
          {selectedStore.description && (
            <p className="mt-1 break-words text-xs leading-5 text-stone-500">{selectedStore.description}</p>
          )}
          {(selectedStore.direccion || selectedStore.cp) && (
            <p className="mt-1 break-words text-xs leading-5 text-stone-500">
              {[selectedStore.direccion, selectedStore.cp].filter(Boolean).join(", ")}
            </p>
          )}
        </div>
        <button type="button" onClick={clearStoreSelection}
          aria-label={t("closeSelectedStore", { defaultValue: labels.close })}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone-100 text-stone-500 transition hover:bg-stone-200 hover:text-stone-950 focus-visible:ring-2 focus-visible:ring-stone-500">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {(selectedStore.telefono || selectedStore.correo || storeWebsite) && (
        <div className="mt-3 space-y-2 border-t border-stone-100 pt-3 text-xs text-stone-600">
          {selectedStore.telefono && (
            <a href={`tel:${selectedStore.telefono}`} className="flex items-center gap-2 hover:text-[#26659E]" aria-label={`${t("phone", { defaultValue: "Teléfono" })}: ${selectedStore.telefono}`}>
              <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-words">{selectedStore.telefono}</span>
            </a>
          )}
          {selectedStore.correo && (
            <a href={`mailto:${selectedStore.correo}`} className="flex items-center gap-2 hover:text-[#26659E]" aria-label={`${t("email", { defaultValue: "Email" })}: ${selectedStore.correo}`}>
              <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-all">{selectedStore.correo}</span>
            </a>
          )}
          {storeWebsite && (
            <a href={storeWebsite} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-[#26659E]">
              <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-all">{t("website", { defaultValue: labels.website })}</span>
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
            </a>
          )}
        </div>
      )}

      {(Number.isFinite(selectedStore.distanceKm) || routeSummary) && (
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 border-t border-stone-100 pt-3">
          {Number.isFinite(selectedStore.distanceKm) && (
            <div>
              <p className="text-sm font-bold text-stone-950">{selectedStore.distanceKm.toFixed(1)} km</p>
              <p className="text-[9px] uppercase tracking-wider text-stone-400">{t("distance", { defaultValue: labels.distance })}</p>
            </div>
          )}
          {routeSummary && (
            <>
              <div>
                <p className="text-sm font-bold text-stone-950">{routeSummary.distanceKm.toFixed(1)} km</p>
                <p className="text-[9px] uppercase tracking-wider text-stone-400">{labels.route}</p>
              </div>
              <div>
                <p className="text-sm font-bold text-stone-950">{Math.round(routeSummary.durationMinutes)} min</p>
                <p className="text-[9px] uppercase tracking-wider text-stone-400">{labels.approx}</p>
              </div>
            </>
          )}
        </div>
      )}
      {isRouteLoading && <p role="status" className="mt-3 text-xs font-medium text-[#26659E]">{t("routeLoading")}</p>}
      {routeErrorText && <p role="alert" className="mt-3 text-xs font-medium text-red-700">{routeErrorText}</p>}
      {directionsUrl && (
        <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-stone-950 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-stone-800">
          <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
          {t("openInGoogleMaps")}
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      )}
    </div>
  ) : null;

  /*
   * MODAL PUNTOS DE VENTA
   *
   * Un único mapa real.
   *
   * En móvil:
   * filtros -> mapa -> panel inferior.
   *
   * En escritorio:
   * filtros -> listado izquierda + mapa derecha.
   */
  if (
    showAllStoresOnLoad
  ) {
    return (
      <section
        className="
                    flex
                    h-full
                    min-h-0
                    w-full
                    flex-col
                    overflow-hidden
                    bg-[#f7f7f5]

                    lg:bg-white
                "
      >
        {/* ======================================
                    ZONA SUPERIOR
                ======================================= */}

        <div
          className="
                        shrink-0
                        border-b
                        border-stone-200
                        bg-white/95
                        px-4
                        pb-3
                        pt-3
                        backdrop-blur-xl

                        sm:px-5

                        lg:px-7
                        lg:pb-5
                        lg:pt-5
                    "
        >
          <div
            className="
                            flex
                            items-center
                            justify-between
                            gap-4
                        "
          >
            <div
              className="
                                min-w-0
                            "
            >
              <div
                className="
                                    flex
                                    items-center
                                    gap-2
                                "
              >
                <span
                  className="
                                        h-2
                                        w-2
                                        rounded-full
                                        bg-[#26659E]
                                    "
                />

                <p
                  className="
                                        text-[9px]
                                        font-semibold
                                        uppercase
                                        tracking-[0.22em]
                                        text-stone-500
                                    "
                >
                  {panelStores.length}{" "}
                  puntos de venta
                </p>
              </div>

              <h3
                className="
                                    mt-1
                                    hidden
                                    text-xl
                                    font-semibold
                                    tracking-[-0.03em]
                                    text-stone-950

                                    lg:block
                                "
              >
                Encuentra tu distribuidor
              </h3>
            </div>


            <button
              type="button"
              onClick={
                handleUseMyLocation
              }
              disabled={
                isBusy
              }
              className="
                                flex
                                shrink-0
                                items-center
                                gap-1.5
                                rounded-full
                                bg-stone-100
                                px-3
                                py-2
                                text-[11px]
                                font-semibold
                                text-stone-700
                                transition

                                hover:bg-stone-200

                                active:scale-95

                                disabled:cursor-not-allowed
                                disabled:opacity-50

                                sm:text-xs

                                lg:gap-2
                                lg:px-4
                                lg:py-2.5
                            "
            >
              <Crosshair
                className="
                                    h-4
                                    w-4
                                    text-[#26659E]
                                "
              />

              <span
                className="
                                    lg:hidden
                                "
              >
                {isLocationLoading
                  ? t(
                    "locationLoading"
                  )
                  : "Cerca de mí"
                }
              </span>

              <span
                className="
                                    hidden
                                    lg:inline
                                "
              >
                {
                  locationButtonText
                }
              </span>
            </button>
          </div>


          {/* BOTÓN FILTROS MÓVIL */}

          <div
            className="
                            mt-3
                            flex
                            items-center
                            justify-between

                            lg:hidden
                        "
          >
            <button
              type="button"
              onClick={() =>
                setMobileFiltersOpen(
                  (
                    current
                  ) =>
                    !current
                )
              }
              className="
                                flex
                                items-center
                                gap-2
                                rounded-full
                                bg-stone-100
                                px-3
                                py-2
                                text-[11px]
                                font-semibold
                                text-stone-700
                            "
            >
              <SlidersHorizontal
                className="
                                    h-3.5
                                    w-3.5
                                "
              />

              Filtros
            </button>


            {hasRegionFilter && (
              <button
                type="button"
                onClick={
                  clearRegionFilters
                }
                className="
                                    flex
                                    items-center
                                    gap-1.5
                                    text-[10px]
                                    font-medium
                                    text-stone-500
                                "
              >
                <RotateCcw
                  className="
                                        h-3
                                        w-3
                                    "
                />

                Limpiar
              </button>
            )}
          </div>


          {/* FILTROS MÓVIL */}

          {mobileFiltersOpen && (
            <div
              className="
                                mt-3
                                grid
                                grid-cols-2
                                gap-2
                                border-t
                                border-stone-100
                                pt-3

                                lg:hidden
                            "
            >
              {renderFilters()}
            </div>
          )}


          {/* FILTROS ESCRITORIO */}

          <div
            className="
                            mt-5
                            hidden
                            items-end
                            gap-3

                            lg:grid
                            lg:grid-cols-[minmax(180px,260px)_minmax(180px,260px)_auto_1fr]
                        "
          >
            {renderFilters()}


            <button
              type="button"
              onClick={
                clearRegionFilters
              }
              disabled={
                !hasRegionFilter
              }
              className="
                                flex
                                h-11
                                items-center
                                justify-center
                                gap-2
                                rounded-full
                                px-4
                                text-xs
                                font-semibold
                                text-stone-500
                                transition

                                hover:bg-stone-100
                                hover:text-stone-950

                                disabled:pointer-events-none
                                disabled:opacity-30
                            "
            >
              <RotateCcw
                className="
                                    h-3.5
                                    w-3.5
                                "
              />

              {t(
                "clearRegionFilters"
              )}
            </button>


            <div
              className="
                                flex
                                justify-end
                                pb-2
                            "
            >
              {regionLabel && (
                <div
                  className="
                                        flex
                                        items-center
                                        gap-1.5
                                        rounded-full
                                        bg-stone-100
                                        px-3
                                        py-1.5
                                        text-[10px]
                                        font-semibold
                                        uppercase
                                        tracking-wider
                                        text-stone-500
                                    "
                >
                  <MapPin
                    className="
                                            h-3
                                            w-3
                                            text-[#26659E]
                                        "
                  />

                  {
                    regionLabel
                  }
                </div>
              )}
            </div>
          </div>


          {searchErrorKey && (
            <div
              className="
                                mt-3
                                rounded-xl
                                border
                                border-red-100
                                bg-red-50
                                px-3
                                py-2
                                text-xs
                                font-medium
                                text-red-700
                            "
              role="alert"
            >
              {t(
                searchErrorKey
              )}
            </div>
          )}
        </div>


        {/* ======================================
                    MAPA + RESULTADOS
                ======================================= */}

        <div
          className="
                        flex
                        min-h-0
                        flex-1
                        flex-col
                        overflow-y-auto
                        bg-[#f7f7f5]

                        lg:grid
                        lg:grid-cols-[38%_62%]
                        lg:overflow-hidden
                    "
        >
          {/* ==================================
                        LISTADO

                        Móvil:
                        aparece después del mapa.

                        Desktop:
                        columna izquierda.
                    =================================== */}

          <aside
            className="
                            order-2
                            relative
                            z-30
                            -mt-7
                            shrink-0
                            rounded-t-[28px]
                            bg-white
                            px-3
                            pb-8
                            pt-2
                            shadow-[0_-15px_40px_rgba(0,0,0,0.10)]

                            sm:px-4

                            lg:order-1
                            lg:mt-0
                            lg:flex
                            lg:min-h-0
                            lg:flex-col
                            lg:rounded-none
                            lg:border-r
                            lg:border-stone-200
                            lg:bg-[#f7f7f5]
                            lg:px-0
                            lg:pb-0
                            lg:pt-0
                            lg:shadow-none
                        "
          >
            {/* ASA MÓVIL */}

            <div
              className="
                                flex
                                justify-center
                                pb-3
                                pt-1

                                lg:hidden
                            "
            >
              <div
                className="
                                    h-1.5
                                    w-10
                                    rounded-full
                                    bg-stone-200
                                "
              />
            </div>


            <div
              className="
                                flex
                                items-end
                                justify-between
                                gap-4
                                px-1
                                pb-4

                                lg:shrink-0
                                lg:border-b
                                lg:border-stone-200
                                lg:bg-white
                                lg:px-5
                                lg:py-4
                            "
            >
              <div>
                <p
                  className="
                                        hidden
                                        text-[9px]
                                        font-semibold
                                        uppercase
                                        tracking-[0.22em]
                                        text-stone-400

                                        lg:block
                                    "
                >
                  Resultados
                </p>

                <h3
                  className="
                                        text-base
                                        font-semibold
                                        text-stone-950

                                        lg:mt-1
                                        lg:text-sm
                                    "
                >
                  Puntos de venta
                </h3>

                <p
                  className="
                                        mt-0.5
                                        text-[10px]
                                        text-stone-400

                                        lg:hidden
                                    "
                >
                  Selecciona uno para
                  localizarlo en el mapa
                </p>
              </div>


              <span
                className="
                                    rounded-full
                                    bg-stone-100
                                    px-2.5
                                    py-1
                                    text-[10px]
                                    font-semibold
                                    text-stone-600
                                "
              >
                {
                  panelStores.length
                }{" "}
                resultados
              </span>
            </div>


            <div
              className="
                                min-h-0

                                lg:flex-1
                                lg:overflow-y-auto
                                lg:p-4
                            "
            >
              {showStoresPanel && (
                <StorePanel
                  stores={
                    panelStores
                  }
                  hasRegionFilter={
                    hasRegionFilter
                  }
                  origin={
                    origin
                  }
                  nearbyStores={
                    nearbyStores
                  }
                  nearestStoreOutsideRadius={
                    nearestStoreOutsideRadius
                  }
                  selectedStore={
                    selectedStore
                  }
                  onSelect={
                    handleStoreSelection
                  }
                  isExpanded={
                    false
                  }
                  t={
                    t
                  }
                />
              )}
            </div>
          </aside>


          {/* ==================================
                        MAPA
                    =================================== */}

          <div
            className="
                            order-1
                            relative
                            h-[390px]
                            shrink-0
                            overflow-hidden
                            bg-stone-200

                            sm:h-[440px]

                            lg:order-2
                            lg:h-auto
                            lg:min-h-0
                            lg:shrink
                        "
          >
            {!mapReady && (
              <div
                className="
                                    absolute
                                    inset-0
                                    z-20
                                    flex
                                    items-center
                                    justify-center
                                    bg-stone-100
                                    text-sm
                                    font-medium
                                    text-stone-500
                                "
              >
                {t(
                  "mapLoading"
                )}
              </div>
            )}


            <div
              ref={
                mapContainerRef
              }
              className="
                                h-full
                                w-full
                            "
              aria-label={t(
                "mapAriaLabel"
              )}
            />


            {regionLabel && (
              <div
                className="
                                    absolute
                                    left-3
                                    top-3
                                    z-20
                                    flex
                                    items-center
                                    gap-1.5
                                    rounded-full
                                    bg-white/90
                                    px-3
                                    py-1.5
                                    text-[9px]
                                    font-bold
                                    uppercase
                                    tracking-wider
                                    text-stone-600
                                    shadow-md
                                    backdrop-blur-xl

                                    lg:left-5
                                    lg:top-5
                                    lg:text-[10px]
                                "
              >
                <MapPin
                  className="
                                        h-3
                                        w-3
                                        text-[#26659E]
                                    "
                />

                {
                  regionLabel
                }
              </div>
            )}


            {hasNoNearbyStores &&
              nearestStoreOutsideRadius && (
                <div
                  className="
                                        absolute
                                        left-3
                                        right-3
                                        top-3
                                        z-20
                                        rounded-xl
                                        border
                                        border-amber-200
                                        bg-amber-50/95
                                        px-3
                                        py-2
                                        text-xs
                                        font-medium
                                        text-amber-900
                                        shadow-md
                                        backdrop-blur

                                        lg:left-5
                                        lg:right-auto
                                        lg:top-5
                                        lg:max-w-sm
                                        lg:px-4
                                        lg:py-3
                                    "
                >
                  {t(
                    "noNearbyStoresWithNearest",
                    {
                      store:
                        nearestStoreOutsideRadius.title,

                      distance:
                        nearestStoreOutsideRadius
                          .distanceKm
                          .toFixed(
                            1
                          ),
                    }
                  )}
                </div>
              )}


            {hasNoNearbyStores &&
              !nearestStoreOutsideRadius && (
                <div
                  className="
                                        absolute
                                        left-3
                                        right-3
                                        top-3
                                        z-20
                                        rounded-xl
                                        bg-white/95
                                        px-3
                                        py-2
                                        text-xs
                                        font-medium
                                        text-stone-700
                                        shadow-md
                                        backdrop-blur

                                        lg:left-5
                                        lg:right-auto
                                        lg:top-5
                                    "
                >
                  {t(
                    "noNearbyStores"
                  )}
                </div>
              )}


            {
              selectedStoreCard
            }
          </div>
        </div>
      </section>
    );
  }


  /*
   * ==================================================
   * COMPORTAMIENTO ANTIGUO
   *
   * Lo mantenemos para cualquier otro sitio de la web
   * que utilice GeocodingService sin showAllStoresOnLoad.
   * ==================================================
   */

  return (
    <section
      className={`
                cjmw-store-locator

                ${isExpanded
          ? `
                            fixed
                            inset-0
                            z-[9999]
                            overflow-hidden
                            bg-white
                            p-3
                        `
          : embedded
            ? `
                                w-full
                                overflow-hidden
                                rounded-2xl
                                border
                                border-stone-200
                                bg-white
                            `
            : `
                                mx-auto
                                w-full
                                bg-white
                            `
        }
            `}
    >
      <div
        className="
                    border-b
                    border-stone-200
                    bg-white
                    p-4
                "
      >
        <div
          className="
                        grid
                        gap-3

                        sm:grid-cols-2
                    "
        >
          {renderFilters()}
        </div>


        <div
          className="
                        mt-4
                        flex
                        flex-wrap
                        items-center
                        gap-3
                    "
        >
          <button
            type="button"
            onClick={
              handleUseMyLocation
            }
            disabled={
              isBusy
            }
            className="
                            flex
                            items-center
                            justify-center
                            gap-2
                            rounded-full
                            bg-stone-950
                            px-5
                            py-3
                            text-sm
                            font-semibold
                            text-white

                            disabled:opacity-50
                        "
          >
            <Crosshair
              className="
                                h-4
                                w-4
                            "
            />

            {
              locationButtonText
            }
          </button>


          {hasRegionFilter && (
            <button
              type="button"
              onClick={
                clearRegionFilters
              }
              className="
                                flex
                                items-center
                                gap-2
                                text-xs
                                font-semibold
                                text-stone-500
                            "
            >
              <RotateCcw
                className="
                                    h-3.5
                                    w-3.5
                                "
              />

              {t(
                "clearRegionFilters"
              )}
            </button>
          )}
        </div>
      </div>


      <div
        className="
                    grid
                    grid-cols-1

                    lg:grid-cols-[360px_minmax(0,1fr)]
                "
      >
        {showStoresPanel && (
          <div
            className="
                            max-h-[650px]
                            overflow-y-auto
                            border-r
                            border-stone-200
                            bg-stone-50
                            p-4
                        "
          >
            <StorePanel
              stores={
                panelStores
              }
              hasRegionFilter={
                hasRegionFilter
              }
              origin={
                origin
              }
              nearbyStores={
                nearbyStores
              }
              nearestStoreOutsideRadius={
                nearestStoreOutsideRadius
              }
              selectedStore={
                selectedStore
              }
              onSelect={
                handleStoreSelection
              }
              isExpanded={
                isExpanded
              }
              t={
                t
              }
            />
          </div>
        )}


        <div
          className="
                        relative
                        min-h-[520px]
                    "
        >
          {!mapReady && (
            <div
              className="
                                absolute
                                inset-0
                                z-10
                                flex
                                items-center
                                justify-center
                                bg-stone-100
                                text-sm
                                text-stone-500
                            "
            >
              {t(
                "mapLoading"
              )}
            </div>
          )}


          <div
            ref={
              mapContainerRef
            }
            className="
                            h-[650px]
                            w-full
                        "
            aria-label={t(
              "mapAriaLabel"
            )}
          />


          {
            selectedStoreCard
          }
        </div>
      </div>
    </section>
  );
}


const GeocodingService = ({
  embedded = false,
  showAllStoresOnLoad = false,
}) => {
  const {
    t,
    i18n,
  } = useTranslation(
    "geocodingService"
  );

  const [
    stores,
    setStores,
  ] = useState([]);

  const [
    storesLoading,
    setStoresLoading,
  ] = useState(true);


  useEffect(() => {
    const controller =
      new AbortController();


    const loadStores =
      async () => {
        setStoresLoading(
          true
        );

        try {
          const puntosVenta =
            await getPuntosVenta({
              signal:
                controller.signal,
            });

          if (
            controller.signal
              .aborted
          ) {
            return;
          }

          setStores(
            puntosVenta
          );
        } catch (error) {
          if (
            error?.name ===
            "AbortError"
          ) {
            return;
          }

          console.error(
            "Error cargando puntos de venta:",
            error
          );

          setStores(
            []
          );
        } finally {
          if (
            !controller.signal
              .aborted
          ) {
            setStoresLoading(
              false
            );
          }
        }
      };


    loadStores();


    return () => {
      controller.abort();
    };
  }, []);


  if (storesLoading) {
    return (
      <section
        className={`
                    flex
                    h-full
                    min-h-[420px]
                    w-full
                    items-center
                    justify-center
                    bg-[#f7f7f5]
                    text-sm
                    font-medium
                    text-stone-500

                    ${showAllStoresOnLoad
            ? "lg:bg-white"
            : ""
          }
                `}
        role="status"
      >
        <div
          className="
                        flex
                        flex-col
                        items-center
                        gap-3
                    "
        >
          <span
            className="
                            h-2
                            w-2
                            animate-pulse
                            rounded-full
                            bg-[#26659E]
                        "
          />

          {t(
            "mapLoading"
          )}
        </div>
      </section>
    );
  }


  return (
    <StoreLocator
      stores={
        stores
      }
      embedded={
        embedded
      }
      showAllStoresOnLoad={
        showAllStoresOnLoad
      }
      t={
        t
      }
      language={i18n.resolvedLanguage || i18n.language}
    />
  );
};


export default GeocodingService;