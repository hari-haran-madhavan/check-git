import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/600.css';
import '@fontsource/poppins/700.css';
import { App } from './app/App';

/**
 * Starts the MSW mock API (dev only). Returns an error message if the mock can't intercept
 * requests, so we fail loudly instead of letting every API call 404 against the Vite server.
 */
async function enableMocking(): Promise<string | null> {
  if (import.meta.env.VITE_API_MOCK !== 'true') return null;
  if (!('serviceWorker' in navigator)) {
    return 'This browser (or embedded preview) does not allow service workers, so the mock API cannot run.';
  }
  try {
    const { worker } = await import('./mocks/browser');
    await worker.start({ onUnhandledRequest: 'bypass' });
  } catch (err) {
    return `The mock API service worker failed to start: ${err instanceof Error ? err.message : String(err)}`;
  }
  if (!navigator.serviceWorker.controller) {
    return 'The mock API service worker is registered but is not controlling this page, so API requests will not be mocked.';
  }
  return null;
}

/** Plain-DOM error screen (no React) so it works even if the app itself can't boot. */
function renderMockError(root: HTMLElement, message: string): void {
  root.innerHTML = `
    <main style="max-width:640px;margin:10vh auto;padding:24px;font-family:Poppins,Segoe UI,sans-serif;color:#1A1A1A">
      <h1 style="font-size:1.5rem;margin:0 0 8px">Mock API is not running</h1>
      <p data-msg style="color:#5F5F5F;margin:0 0 16px"></p>
      <ol style="line-height:1.8;padding-left:20px;margin:0 0 16px">
        <li>Open this app in a regular Chrome/Edge/Firefox window at <code>http://localhost:&lt;port&gt;</code> (not an embedded preview).</li>
        <li>In DevTools → Application → Service workers, untick <b>Bypass for network</b>, or click <b>Unregister</b>.</li>
        <li>Reload the page normally.</li>
      </ol>
      <button type="button" style="font:inherit;font-weight:600;padding:8px 16px;border:0;border-radius:8px;background:#BF4A0B;color:#fff;cursor:pointer">Reload</button>
    </main>`;
  root.querySelector('[data-msg]')!.textContent = message;
  root.querySelector('button')!.addEventListener('click', () => location.reload());
}

void enableMocking().then((mockError) => {
  const root = document.getElementById('root');
  if (!root) throw new Error('Missing #root element');
  if (mockError) {
    console.error(`[mock] ${mockError}`);
    renderMockError(root, mockError);
    return;
  }
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
