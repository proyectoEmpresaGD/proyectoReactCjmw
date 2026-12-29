import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import ProductDetailPage from '../../../src/app/products/ProductDetailPage';

const { a, b, c } = vi.hoisted(() => {
    const a = { codprodu: 'A', nombre: 'JEWEL', codfamil: 'F1', codmarca: 'BAS', coleccion: 'C1', tonalidad: 'IVORY', ancho: 140 };
    return {
        a,
        b: { ...a, codprodu: 'B', tonalidad: 'BLUE', ancho: 300 },
        c: { ...a, codprodu: 'C', nombre: 'OTHER' },
    };
});
vi.mock('../../../src/components/header', () => ({ Header: () => <div data-testid="header" /> }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: 'es' } }) }));
vi.mock('../../../src/Constants/constants', () => ({ apiUrl: 'https://test.invalid' }));
vi.mock('../../../src/components/ComponentesProductos/modal', () => ({
    ProductDetail: ({ product, onSelectProduct }) => <section data-testid="detail">
        <p>{product.codprodu} {product.tonalidad} {product.ancho}</p>
        <button onClick={() => onSelectProduct(b)}>Blue</button>
        <button onClick={() => onSelectProduct(a)}>Ivory</button>
        <button onClick={() => onSelectProduct(c)}>Other</button>
    </section>,
}));
function HistoryProbe() {
    const location = useLocation();
    const navigate = useNavigate();
    return <><output data-testid="route">{location.pathname}</output><button onClick={() => navigate(-1)}>Back</button></>;
}
function renderPage(path = '/products/A') {
    return render(<MemoryRouter initialEntries={[path]}>
        <HistoryProbe />
        <Routes><Route path="/products/:productCode" element={<ProductDetailPage />} /></Routes>
    </MemoryRouter>);
}
const response = product => ({ ok: true, json: async () => product });

describe('Product detail variant navigation', () => {
    beforeEach(() => {
        vi.stubGlobal('scrollTo', vi.fn());
    });
    afterEach(() => vi.unstubAllGlobals());

    it('updates route/data without remounting or scrolling; back uses verified cache', async () => {
        const fetchMock = vi.fn(async url => response({ A: a, B: b, C: c }[url.split('/').pop()]));
        vi.stubGlobal('fetch', fetchMock);
        renderPage();
        await screen.findByText('A IVORY 140');
        const detail = screen.getByTestId('detail');
        const header = screen.getByTestId('header');
        window.scrollTo.mockClear();
        fireEvent.click(screen.getByText('Blue'));
        await screen.findByText('B BLUE 300');
        expect(screen.getByTestId('route')).toHaveTextContent('/products/B');
        expect(screen.getByTestId('detail')).toBe(detail);
        expect(screen.getByTestId('header')).toBe(header);
        expect(window.scrollTo).not.toHaveBeenCalled();
        await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
        fireEvent.click(screen.getByText('Back'));
        await screen.findByText('A IVORY 140');
        expect(screen.getByTestId('detail')).toBe(detail);
        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(window.scrollTo).not.toHaveBeenCalled();
        fireEvent.click(screen.getByText('Other'));
        await screen.findByText('C IVORY 140');
        expect(screen.getByTestId('detail')).not.toBe(detail);
        expect(window.scrollTo).toHaveBeenCalled();
    });

    it('ignores a delayed response for a variant that has already been left', async () => {
        let finishBlue;
        const fetchMock = vi.fn(url => url.endsWith('/B')
            ? new Promise(resolve => { finishBlue = resolve; })
            : Promise.resolve(response(a)));
        vi.stubGlobal('fetch', fetchMock);
        renderPage();
        await screen.findByText('A IVORY 140');
        fireEvent.click(screen.getByText('Blue'));
        await screen.findByText('B BLUE 300');
        await waitFor(() => expect(finishBlue).toBeTypeOf('function'));
        fireEvent.click(screen.getByText('Ivory'));
        await screen.findByText('A IVORY 140');
        finishBlue(response(b));
        await waitFor(() => expect(screen.getByTestId('route')).toHaveTextContent('/products/A'));
        expect(screen.getByText('A IVORY 140')).toBeInTheDocument();
        expect(fetchMock.mock.calls[1][1].signal.aborted).toBe(true);
    });

    it('loads a direct variant URL independently', async () => {
        vi.stubGlobal('fetch', vi.fn(async () => response(b)));
        renderPage('/products/B');
        await screen.findByText('B BLUE 300');
        expect(screen.getByTestId('route')).toHaveTextContent('/products/B');
    });
});
