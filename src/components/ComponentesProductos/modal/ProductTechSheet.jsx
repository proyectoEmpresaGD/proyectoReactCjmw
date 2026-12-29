const ProductTechSheet = ({
    t,
    detailItems,
    selectedProduct,
    getUsoImages,
    getMantenimientoImages,
    getDireccionImage,
    onDownloadPdf,
    pdfReady = true,
}) => {
    return (
        <div className="space-y-6 sm:space-y-8 border-t border-gray-200 py-6 sm:py-8">
            <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
                <h2 className="text-xl sm:text-2xl font-semibold text-gray-900">{t('techSheet')}</h2>

                <button
                    onClick={onDownloadPdf}
                    disabled={!pdfReady}
                    aria-busy={!pdfReady}
                    className="inline-flex items-center gap-2 rounded-full border border-gray-300 bg-white/80 px-3 sm:px-4 py-2 text-sm font-semibold text-gray-800 shadow-sm transition hover:shadow-md hover:scale-[1.02] hover:ring-2 hover:ring-gray-200 active:scale-100 disabled:opacity-50 disabled:cursor-wait"
                    title={t('downloadPdf')}
                    type="button"
                >
                    <img
                        src="https://bassari.eu/ImagenesTelasCjmw/ICONOS/00_ICONOS_USADOS_EN_WEB/04_ICONOS_USADOS_EN_DIFERENTES_SITIOS/archivo.png"
                        alt={t('downloadPdfAlt')}
                        className="h-5 w-5 sm:h-6 sm:w-6"
                    />
                    <span>{t('downloadPdf')}</span>
                </button>
            </div>

            {/* Detalles */}
            <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                {detailItems.map((item) => (
                    <div
                        key={item.key}
                        className="rounded-2xl border-b border-gray-200 bg-gray-50 p-5 sm:p-6 min-w-0"
                    >
                        <p
                            title={item.label}
                            className="text-[11px] sm:text-xs uppercase tracking-[0.25em] text-gray-500 cursor-help"
                        >
                            {item.label}
                        </p>
                        <div className="mt-2 min-w-0 break-words whitespace-normal leading-snug text-gray-900 pb-1">
                            {item.value || t('notAvailable')}
                        </div>
                    </div>
                ))}
            </div>

            {/* Usos / Cuidado */}
            <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
                <div className="rounded-2xl border-b border-gray-200 bg-gray-50 p-5">
                    <p className="text-[11px] sm:text-xs uppercase tracking-[0.25em] text-gray-500">{t('usages')}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                        {getUsoImages(selectedProduct?.uso).length > 0 ? (
                            getUsoImages(selectedProduct?.uso)
                        ) : (
                            <span className="text-sm text-gray-400">{t('notAvailable')}</span>
                        )}
                    </div>
                </div>

                <div className="rounded-2xl border-b border-gray-200 bg-gray-50 p-5">
                    <p className="text-[11px] sm:text-xs uppercase tracking-[0.25em] text-gray-500">{t('cares')}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                        {getMantenimientoImages(selectedProduct?.mantenimiento).length > 0 ? (
                            getMantenimientoImages(selectedProduct?.mantenimiento)
                        ) : (
                            <span className="text-sm text-gray-400">{t('notAvailable')}</span>
                        )}
                    </div>
                </div>
            </div>

            {/* Dirección */}
            {getDireccionImage(selectedProduct?.direcciontela) && (
                <div className="pt-2">{getDireccionImage(selectedProduct?.direcciontela)}</div>
            )}
        </div>
    );
};

export default ProductTechSheet;
