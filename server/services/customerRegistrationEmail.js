const escapeCharacters = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
};

export function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => escapeCharacters[character]);
}

export function getRegistrationFrontendUrl() {
    const fallback = process.env.NODE_ENV === 'production'
        ? 'https://www.cjmw.eu'
        : 'http://localhost:5173';
    const url = new URL(process.env.FRONTEND_URL?.trim() || fallback);
    url.hash = '';
    url.search = '';
    return url;
}

export function buildRegistrationReviewEmail(request) {
    const url = getRegistrationFrontendUrl();
    url.hash = `/admin/solicitudes?requestId=${encodeURIComponent(request.id)}`;

    const fields = [
        ['Nombre y apellidos', `${request.first_name} ${request.last_name}`],
        ['Correo electrónico', request.email],
        ['Código de cliente', request.codclien],
        ['Teléfono', request.phone],
        ['Móvil', request.mobile_phone],
        ['Dirección', request.street_address],
        ['Dirección adicional', request.address_line_2],
        ['Localidad', request.city],
        ['Provincia', request.state_province],
        ['Código postal', request.postcode],
        ['País', request.country],
        ['Fecha de solicitud', new Intl.DateTimeFormat('es-ES', {
            timeZone: 'Europe/Madrid', dateStyle: 'short', timeStyle: 'short',
        }).format(new Date(request.created_at))],
    ].filter(([, value]) => value);

    const details = fields.map(([label, value]) =>
        `<tr><th scope="row" style="text-align:left;padding:6px 16px 6px 0">${label}</th>` +
        `<td style="padding:6px 0">${escapeHtml(value)}</td></tr>`
    ).join('');

    return {
        subject: 'Nueva solicitud de acceso a CJMW',
        text: [
            'Hay una nueva solicitud de acceso de cliente.',
            ...fields.map(([label, value]) => `${label}: ${value}`),
            `Validar solicitud: ${url}`,
        ].join('\n'),
        html: `
            <div style="background:#f5f5f4;padding:24px;font:15px Arial,sans-serif;color:#292524">
                <div style="max-width:600px;margin:auto;background:#fff;border-radius:16px;padding:28px">
                    <h1 style="font-size:22px">Nueva solicitud de acceso a CJMW</h1>
                    <table style="width:100%;border-collapse:collapse">${details}</table>
                    <p style="margin:24px 0 0">
                        <a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 20px;
                            border-radius:8px;background:#1c1917;color:#fff;text-decoration:none">
                            Validar solicitud
                        </a>
                    </p>
                </div>
            </div>
        `,
    };
}
