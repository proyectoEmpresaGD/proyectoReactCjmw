// src/components/colecciones/ColeccionesMarcas.jsx

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { CartProvider } from "../CartContext";
import { coleccionesPorMarca } from "../../Constants/constants";
import { cdnUrl } from "../../Constants/cdn";
import { fetchCollectionPreviewsByBrand } from "../../services/collectionPreviewsClient";
import collectionPreviews from "../../../server/models/Postgres/data/collectionPreviews.json";

const normalizeKey = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, "AND")
    .replace(/[^A-Za-z0-9]/g, "")
    .toUpperCase();

function getImageCandidates(apiImage, previews) {
  const originals = (Array.isArray(previews) ? previews : [previews])
    .filter((url) => typeof url === "string" && url.trim())
    .map((url) => url.trim());

  return [...new Set([apiImage, ...originals.flatMap((url) => [cdnUrl(url), url])].filter(Boolean))];
}

function CarruselColecciones({ candidates, collectionName }) {
  const [imageIndex, setImageIndex] = useState(0);
  const imageUrl = candidates[imageIndex];

  return (
    <div className="relative w-full h-[35vh] sm:h-[45vh] bg-gray-100 rounded-xl overflow-hidden shadow-md group">
      {imageUrl && (
        <img
          key={imageUrl}
          src={imageUrl}
          alt={collectionName}
          loading="lazy"
          decoding="async"
          onError={() => setImageIndex(imageIndex + 1)}
          className="object-cover w-full h-full"
        />
      )}
    </div>
  );
}

function ColeccionesMarcas({ marca }) {
  const { t } = useTranslation("coleccionesMarcas");
  const navigate = useNavigate();
  const [previews, setPreviews] = useState(null);
  const colecciones = coleccionesPorMarca[marca] || [];
  const defaultPreviews = useMemo(() => new Map(
    Object.entries(collectionPreviews[marca] || {}).map(([name, urls]) => [normalizeKey(name), urls])
  ), [marca]);

  useEffect(() => {
    if (!marca) return;
    const controller = new AbortController();

    fetchCollectionPreviewsByBrand({ brand: marca, signal: controller.signal })
      .then((images) => {
        if (controller.signal.aborted) return;
        setPreviews({ brand: marca, images: new Map(
          Object.entries(images).filter(([, url]) => url).map(([name, url]) => [normalizeKey(name), url])
        ) });
      })
      .catch((error) => {
        if (!controller.signal.aborted) console.warn(`Error cargando previews de ${marca}:`, error);
      });

    return () => controller.abort();
  }, [marca]);

  const handleClick = (coleccion) => {
    navigate(
      `/coleccion/${encodeURIComponent(
        coleccion
      )}?brand=${encodeURIComponent(
        marca
      )}`
    );
  };

  return (
    <CartProvider>
      <div className="mt-[20%] md:mt-[10%] lg:mt-[5%] xl:mt-[3%] px-5">
        <div className="flex items-center justify-center h-full pt-7">
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-black mx-auto">
            {t("title")}
          </h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 py-5">
          {colecciones.map((coleccion) => {
            const name = normalizeKey(coleccion);
            const apiImage = previews?.brand === marca ? previews.images.get(name) : null;
            const candidates = getImageCandidates(apiImage, defaultPreviews.get(name));
            return (
              <div
                key={coleccion}
                onClick={() =>
                  handleClick(coleccion)
                }
                className="relative group cursor-pointer transition-transform duration-300 ease-in-out transform hover:scale-105 hover:shadow-lg rounded-lg overflow-hidden w-full"
              >
                <div className="absolute inset-0 z-20 flex items-center justify-center group-hover:bg-black/10 transition duration-300">
                  <h2 className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold text-white text-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] transition-transform duration-300 group-hover:scale-105">
                    {coleccion}
                  </h2>
                </div>

                <CarruselColecciones
                  key={JSON.stringify(candidates)}
                  candidates={candidates}
                  collectionName={coleccion}
                />
              </div>
            );
          })}
        </div>
      </div>
    </CartProvider>
  );
}

export default ColeccionesMarcas;
