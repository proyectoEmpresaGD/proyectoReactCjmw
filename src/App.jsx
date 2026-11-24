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
import GeocodingService from "./components/ComponentesContact/map.jsx";
import Contract from "./app/contract/PaginaContract.jsx";
import MediaPage from "./app/media/pageMedia.jsx";
import ColeccionesMarcaPage from "./components/colecciones/pageColeccionesMarca.jsx";
import Confeccion from "./components/calculadora/confeccion.jsx";
import ColeccionPage from "./components/colecciones/pageColeccion.jsx";
import CookieConsent from "./components/ComponenetesCookies/CookieConsent.jsx";
import LoginPage from "./app/auth/LoginPage.jsx";
import RegisterPage from "./app/auth/RegisterPage.jsx";
import AccountProfilePage from "./components/account/AccountProfilePage.jsx";
import AccountInvoicesPage from "./components/account/AccountInvoicesPage.jsx";
import AdminRequestsPage from "./app/admin/AdminRequestsPage.jsx";
import VerifyEmailPage from "./app/auth/VerifyEmailPage.jsx";
import ResetPasswordPage from "./app/auth/ResetPasswordPage";
import ProtectedRoute from "./app/auth/ProtectedRoute.jsx";
import LoadingScreen from "./components/LoadingScreen/LoadingScreen.jsx";
import { useEffect } from "react";
import { initGA, trackPage } from "./services/analytics";
import AccountInvoiceDetailPage from "./components/account/AccountInvoiceDetailPage.jsx"
import AccountReturnsPage from "./components/account/AccountReturnsPage.jsx";
import AccountInvoiceOrdersPage from "./components/account/AccountInvoiceOrdersPage.jsx";
import AccountOrderDetailPage from './components/account/AccountOrderDetailPage.jsx';
import AccountOrdersPage from "./components/account/AccountOrdersPage.jsx";
import ColeccionesPage from "./components/colecciones/pageColecciones.jsx";
import ScrollToTopButton from "./components/common/ScrollToTopButton.jsx";
function App() {
  const location = useLocation();

  // 👇 INICIALIZA GOOGLE ANALYTICS (una vez)
  useEffect(() => {
    initGA();
  }, []);

  // 👇 TRACKEA CADA CAMBIO DE RUTA (IMPORTANTE EN REACT)
  useEffect(() => {
    trackPage(location.pathname);
  }, [location]);
  return (
    <>
      {/*Activar para que aparezca la animacion de navidad al entrar a la web */}
      {/* <LoadingScreen /> */}
      <ScrollToTopButton />
      <CookieConsent />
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
        <Route
          path="/confeccion"
          element={
            <ProtectedRoute>
              <Confeccion />
            </ProtectedRoute>
          }
        />

        <Route path="/products" element={<Products />} />
        <Route path="/usages" element={<Usages />} />
        <Route path="/mis-datos" element={<AccountProfilePage />} />
        <Route
          path="/mi-biblioteca"
          element={
            <AccountLibraryPage />
          }
        />
        <Route path="/mis-facturas" element={<AccountInvoicesPage />} />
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
    </>
  );
}

export default App;
