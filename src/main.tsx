import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

declare global {
  interface Window {
    __FOLIO_MOUNTED__?: boolean;
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  try {
    createRoot(rootEl).render(<App />);
    window.__FOLIO_MOUNTED__ = true;
  } catch (err) {
    console.error('Folio fatal mount error:', err);
    const msg = err instanceof Error ? err.message : String(err || 'Erro ao inicializar a aplicação.');
    rootEl.textContent = '';
    const box = document.createElement('div');
    box.style.cssText =
      'min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center;background:#111114;color:#f3f1ec;font-family:system-ui,sans-serif;';
    const title = document.createElement('h1');
    title.textContent = 'Não foi possível iniciar o Folio';
    title.style.cssText = 'font-size:20px;font-weight:700;margin:0;';
    const desc = document.createElement('p');
    desc.textContent = msg;
    desc.style.cssText = 'font-size:13px;color:#a8a29e;max-width:480px;margin:0;';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'Recarregar página';
    btn.style.cssText =
      'padding:10px 18px;font-size:13px;font-weight:600;background:#c93b3b;color:#fff;border:none;cursor:pointer;';
    btn.onclick = () => window.location.reload();
    box.append(title, desc, btn);
    rootEl.appendChild(box);
  }
}
