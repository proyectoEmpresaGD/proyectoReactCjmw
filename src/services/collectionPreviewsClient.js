import {
    cdnUrl,
} from "../Constants/cdn";


const collectionPreviewCache =
    new Map();


export const normalizeCollectionName = (
    value = ""
) =>
    String(
        value
    )
        .trim()
        .toUpperCase();


export async function fetchCollectionPreviewsByBrand({
    brand,
    signal,
} = {}) {
    if (
        !brand
    ) {
        return {};
    }


    if (
        collectionPreviewCache.has(
            brand
        )
    ) {
        return collectionPreviewCache.get(
            brand
        );
    }


    const base = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '') || '';
    const response =
        await fetch(
            `${base}/api/collections/previews/${encodeURIComponent(
                brand
            )}`,
            {
                signal,
            }
        );


    if (
        !response.ok
    ) {
        throw new Error(
            `Error ${response.status} al cargar previews de ${brand}`
        );
    }


    const data =
        await response.json();


    if (!data?.collections || typeof data.collections !== 'object' || Array.isArray(data.collections)) {
        throw new Error(`Respuesta de previews no válida para ${brand}`);
    }

    const previews =
        Object.fromEntries(
            Object.entries(
                data?.collections ||
                {}
            ).map(
                ([
                    collectionName,
                    imageUrl,
                ]) => [
                        normalizeCollectionName(
                            collectionName
                        ),
                        typeof imageUrl ===
                            "string" &&
                            imageUrl.trim()
                            ? cdnUrl(
                                imageUrl.trim()
                            )
                            : null,
                    ]
            )
        );


    if (Object.values(previews).some(Boolean)) {
        collectionPreviewCache.set(brand, previews);
    }


    return previews;
}