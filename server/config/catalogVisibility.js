export const hiddenCollections = Object.freeze([
    "LES ARCHIVES DU MARCHAND",
    "LES TEXTURES D´AFRIQUE",
    "FARMHOUSE",
    "PICNIC",
    "PICNIC COLLECTION"
]);

export function normalizeCollectionName(value) {
    return String(value ?? '')
        .replace(/\s*['´’‘`ʼ＇]\s*/gu, "'")
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .replace(/\s+/gu, ' ')
        .trim()
        .toUpperCase();
}