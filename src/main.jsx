import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import './index.css';
import './i18n';               // debe importarse antes de <App />
import App from './App.jsx';
import { MarcaProvider } from './components/MarcaContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import LoadingScreen from "./components/LoadingScreen/LoadingScreen";
import { CartProvider } from './components/CartContext.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <HashRouter>
    <LoadingScreen />
    <MarcaProvider>
      <AuthProvider>
        <CartProvider>
          <App />
        </CartProvider>
      </AuthProvider>
    </MarcaProvider>
  </HashRouter>
);