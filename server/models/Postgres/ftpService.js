// models/Postgres/ftpService.js
import path from "path";
import { Client } from "basic-ftp";

const FTP_BASE = process.env.FTP_BASE_PATH || "";
const IMG_BASE_URL = (process.env.IMG_BASE_URL || "").replace(/\/$/, "");

const brandMap = {
    ARE: "ARENA AMBIENTE",
    FLA: "FLAMENCO AMBIENTE",
    HAR: "HARBOUR AMBIENTE",
    BAS: "BASSARI AMBIENTE",
    CJM: "CJM AMBIENTE"
};

// genera variantes posibles de la carpeta de marca
function brandCandidates(marca) {
    const fromMap = Object.hasOwn(brandMap, marca) ? brandMap[marca] : marca;
    const plain = (fromMap || "").replace(/\s+AMBIENTE$/i, ""); // quita " AMBIENTE"
    const upper = (plain || "").toUpperCase();

    const uniq = new Set([
        fromMap,           // "ARENA AMBIENTE"
        plain,             // "ARENA"
        marca,             // "ARE"
        upper,             // "ARENA"
        `${upper} AMBIENTE`
    ].filter(Boolean));

    return Array.from(uniq);
}

// ftpService.js – reemplaza withFtp por esto
async function withFtp(callback) {
    const client = new Client(10_000);
    try {
        if (process.env.FTP_SECURE !== "true" && process.env.NODE_ENV === "production") {
            throw new Error("El acceso al catálogo FTP requiere TLS en producción.");
        }
        await client.access({
            host: process.env.FTP_HOST,
            port: Number(process.env.FTP_PORT) || 21,
            user: process.env.FTP_USER,
            password: process.env.FTP_PASS,
            secure: process.env.FTP_SECURE === "true", // FTPS explícito
            secureOptions: { rejectUnauthorized: true }
        });

        return await callback(client);
    } catch (error) {
        console.error("❌ Error de conexión FTP (access):", error?.message || error);
        return null;
    } finally {
        client.close();
    }
}


export function isFtpPathSegment(value) {
    return typeof value === 'string' && value.length <= 180 && value.trim() !== '' &&
        value !== '.' && value !== '..' && !/[\\/\r\n\0]/.test(value) && !value.startsWith('-');
}

export async function getRandomImageUrl({ marca, coleccion }) {
    if (![marca, coleccion].every(isFtpPathSegment)) return null;
    // cache simple opcional: comentado si prefieres ver los logs en pruebas
    // const cached = imageCache.get(`${marca}_${coleccion}`);
    // if (cached) return cached;

    const brandDirs = brandCandidates(marca);
    const safeColeccion = coleccion; // respeta mayúsculas/espacios reales

    return await withFtp(async (client) => {
        // probar candidatos de marca hasta encontrar una carpeta que contenga imágenes
        for (const brandDir of brandDirs) {
            const remotePath = path.posix.join(FTP_BASE, brandDir, safeColeccion);
            try {
                console.log(`📁 Probing FTP path: ${remotePath}`);
                const list = await client.list(remotePath);
                const images = list.filter(f => f.isFile && /\.(jpe?g|webp|png)$/i.test(f.name));
                if (images.length > 0) {
                    const picked = images[Math.floor(Math.random() * images.length)].name;

                    // construir URL pública final (OJO con encodeURIComponent por segmento)
                    const fullUrl = `${IMG_BASE_URL}/${encodeURIComponent(brandDir)}/${encodeURIComponent(safeColeccion)}/${encodeURIComponent(picked)}`;

                    console.log(`✅ Found image at: ${remotePath} -> ${picked}`);
                    // imageCache.set(`${marca}_${coleccion}`, fullUrl);
                    return fullUrl;
                } else {
                    console.warn(`⚠️ No images in: ${remotePath}`);
                }
            } catch (err) {
                console.warn(`⚠️ FTP list failed at ${remotePath}: ${err?.message || err}`);
            }
        }

        console.warn(`⚠️ No se encontraron imágenes para marca=${marca}, coleccion=${coleccion}`);
        return null;
    });
}
