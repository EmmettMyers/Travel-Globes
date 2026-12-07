import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'leaflet/dist/leaflet.css';
import './styles/base.css';
import './styles/sidebar.css';
import './styles/map.css';
import './styles/gallery.css';
import './styles/popup.css';
import './styles/admin.css';
import './styles/responsive.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
