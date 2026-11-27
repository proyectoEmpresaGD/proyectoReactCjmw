const imageHosts = new Set([
  'bassari.eu', 'www.bassari.eu', 'img.bassari.eu', 'cjmw.eu', 'www.cjmw.eu',
]);
const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']);
const maxBytes = 10 * 1024 * 1024;

function parseImageUrl(value) {
  if (typeof value !== 'string' || value.length > 4096) return null;
  const url = URL.parse(value);
  if (!url || url.protocol !== 'https:' || url.port || url.username || url.password) return null;
  return imageHosts.has(url.hostname) ? url : null;
}

export async function serveImageProxy(req, res) {
  const value = req.query?.url ?? URL.parse(req.url, 'http://localhost')?.searchParams.get('url');
  const url = parseImageUrl(value);
  const fail = (status, message) => {
    res.statusCode = status;
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end(message);
  };

  if (!url) return fail(400, 'URL de imagen no permitida.');

  const timeout = AbortSignal.timeout(8000);
  const download = new AbortController();
  const abortDownload = () => download.abort();
  res.once('close', abortDownload);

  try {
    const upstream = await fetch(url, {
      redirect: 'manual',
      signal: AbortSignal.any([timeout, download.signal]),
    });
    if (upstream.status === 404) return fail(404, 'Imagen inexistente.');
    if (!upstream.ok || !upstream.body) return fail(502, 'Imagen no disponible.');

    const contentType = upstream.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
    if (!imageTypes.has(contentType)) return fail(415, 'Formato de imagen no admitido.');
    if (Number(upstream.headers.get('content-length')) > maxBytes) {
      return fail(413, 'La imagen supera el tamaño permitido.');
    }

    const chunks = [];
    let size = 0;
    for await (const chunk of upstream.body) {
      size += chunk.byteLength;
      if (size > maxBytes) return fail(413, 'La imagen supera el tamaño permitido.');
      chunks.push(chunk);
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.end(Buffer.concat(chunks, size));
  } catch {
    if (!res.destroyed) fail(timeout.aborted ? 504 : 502, 'Imagen no disponible.');
  } finally {
    download.abort();
    res.off('close', abortDownload);
  }
}
