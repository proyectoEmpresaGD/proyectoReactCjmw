import "./App.css";
import { Route, Routes, useLocation } from "react-router-dom";
import Home from "./app/paginaPrincipal.jsx";
import About from "./app/about/about.jsx";
import Contacto from "./app/contact/contactanos.jsx";
import HarbourHome from "./app/harbour/pageHarbour.jsx";
import ArenaHome from "./app/arena/pageArena.jsx";
import CjmHome from "./app/cjm/pageCjm.jsx";
import BassariHome from "./app/bassari/pageBassari.jsx";
import AccountLibraryPage from "./components/account/AccountLibraryPage.jsx";
import FlamencoHome from "./app/flamenco/pageFlamenco.jsx";
import BlogHome from "./app/blog/pageBlog.jsx";
import Products from "./app/products/products.jsx";
import Usages from "./app/usages/page.jsx";
import Contract from "./app/contract/PaginaContract.jsx";
import MediaPage from "./app/media/pageMedia.jsx";
import ColeccionesMarcaPage from "./components/colecciones/pageColeccionesMarca.jsx";
import ColeccionPage from "./components/colecciones/pageColeccion.jsx";
import CookieConsent from "./components/ComponenetesCookies/CookieConsent.jsx";
import LoginPage from "./app/auth/LoginPage.jsx";
import RegisterPage from "./app/auth/RegisterPage.jsx";
import AccountProfilePage from "./components/account/AccountProfilePage.jsx";
import AccountInvoicesPage from "./components/account/AccountInvoicesPage.jsx";
import VerifyEmailPage from "./app/auth/VerifyEmailPage.jsx";
import ResetPasswordPage from "./app/auth/ResetPasswordPage";
import { lazy, Suspense, useEffect, useLayoutEffect, useRef } from "react";
import { trackPage } from "./services/analytics";
import AccountReturnsPage from "./components/account/AccountReturnsPage.jsx";
import AccountOrdersPage from "./components/account/AccountOrdersPage.jsx";
import ColeccionesPage from "./components/colecciones/pageColecciones.jsx";
import { isProductDetailPath } from "./utils/productDetailVariants";
import { ProductBreadcrumbProvider } from "./components/common/ProductBreadcrumbs";
import ScrollToTopButton from "./components/common/ScrollToTopButton.jsx";

const ProductDetailPage = lazy(() => import("./app/products/ProductDetailPage.jsx"));
const GeocodingService = lazy(() => import("./components/ComponentesContact/map.jsx"));
const Confeccion = lazy(() => import("./components/calculadora/confeccion.jsx"));
const AdminRequestsPage = lazy(() => import("./app/admin/AdminRequestsPage.jsx"));
const AccountInvoiceDetailPage = lazy(() => import("./components/account/AccountInvoiceDetailPage.jsx"));
const AccountInvoiceOrdersPage = lazy(() => import("./components/account/AccountInvoiceOrdersPage.jsx"));
const AccountOrderDetailPage = lazy(() => import("./components/account/AccountOrderDetailPage.jsx"));

function ScrollOnNavigation() {
  const { pathname, hash } = useLocation();

  const previousPath = useRef(null);
  useLayoutEffect(() => {
    const previous = previousPath.current;
    previousPath.current = pathname;
    // The detail page decides whether a product-to-product transition is a variant.
    if (hash || (isProductDetailPath(previous || '') && isProductDetailPath(pathname))) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname, hash]);

  return null;
}

function App() {
  const location = useLocation();

  useEffect(() => {
    trackPage(location.pathname);
  }, [location.pathname]);

  return (
    <>
      <ScrollOnNavigation />
      <ScrollToTopButton />
      <CookieConsent />
      <ProductBreadcrumbProvider>
      <Suspense fallback={<div aria-busy="true" className="min-h-[45vh]" />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contacto />} />
          <Route path="/harbourHome" element={<HarbourHome />} />
          <Route path="/cjmHome" element={<CjmHome />} />
          <Route
            path="/account/invoices/:ejercicio/:codserfacventa/:nfacventa/orders"
            element={<AccountInvoiceOrdersPage />}
          />


          <Route
            path="/account/orders/:ejercicio/:canal/:codserpedventa/:npedventa"
            element={<AccountOrderDetailPage />}
          />
          <Route path="/arenaHome" element={<ArenaHome />} />
          <Route path="/flamencoHome" element={<FlamencoHome />} />
          <Route path="/bassariHome" element={<BassariHome />} />
          <Route path="/eventos" element={<BlogHome />} />
          <Route path="/eventos/:newsId" element={<BlogHome />} />
          <Route path="/BlogHome/:newsId" element={<BlogHome />} />
          <Route path="/confeccion" element={<Confeccion />} />

          <Route path="/products" element={<Products />} />
          <Route path="/products/:productCode" element={<ProductDetailPage />} />
          <Route path="/usages" element={<Usages />} />
          <Route
            path="/mi-biblioteca"
            element={
              <AccountLibraryPage />
            }
          />
          <Route path="/map/:direccion" element={<GeocodingService />} />
          <Route path="/Contract" element={<Contract />} />
          <Route path="/media" element={<MediaPage />} />
          <Route path="/coleccion/:coleccion" element={<ColeccionPage />} />
          <Route path="/colecciones/:marca" element={<ColeccionesMarcaPage />} />
          <Route
            path="/colecciones"
            element={<ColeccionesPage />}
          />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/admin/solicitudes" element={<AdminRequestsPage />} />
          <Route path="/restablecer-password" element={<ResetPasswordPage />} />
          <Route path="/verificar-email" element={<VerifyEmailPage />} />
          <Route
            path="/account/invoices/:ejercicio/:codserfacventa/:nfacventa"
            element={<AccountInvoiceDetailPage />}
          />
          <Route path="/mis-datos" element={<AccountProfilePage />} />
          <Route
            path="/mis-pedidos"
            element={<AccountOrdersPage />}
          />
          <Route path="/mis-facturas" element={<AccountInvoicesPage />} />
          <Route path="/historial-devoluciones" element={<AccountReturnsPage />} />

        </Routes>
      </Suspense>
      </ProductBreadcrumbProvider>
    </>
  );
}

export default App;
