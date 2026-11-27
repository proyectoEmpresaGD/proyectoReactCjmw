import Cookies from 'js-cookie';

const GA_ID = import.meta.env.VITE_GA_ID;

function initGA() {
    if (window.gtag) return;

    const script = document.createElement('script');
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
    script.async = true;
    document.head.appendChild(script);

    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, { send_page_view: false });
}

export function trackPage(path) {
    if (!GA_ID || Cookies.get('cookie-consent') !== 'accepted') return;

    initGA();
    window.gtag('event', 'page_view', {
        send_to: GA_ID,
        page_location: new URL(path, window.location.origin).href,
    });
}
