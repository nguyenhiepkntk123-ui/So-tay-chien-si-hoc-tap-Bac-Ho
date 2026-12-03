import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './index.css';
import App from './App.jsx';

// Tự động đăng ký và cập nhật Service Worker PWA (hỗ trợ hoạt động Offline)
registerSW({
  immediate: true,
  onOfflineReady() {
    console.info('[PWA] Sổ Tay Chiến Sĩ đã sẵn sàng hoạt động ngoại tuyến (Offline).');
  },
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
