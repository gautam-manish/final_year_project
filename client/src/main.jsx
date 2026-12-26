import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Toaster } from 'react-hot-toast';
import { BrowserRouter } from 'react-router';
import { App } from './App.jsx';
import { AuthProvider } from './layout/auth.jsx';
import './index.css';

const TOAST_LOOK = {
  icon: null,
  style: {
    borderRadius: 4,
    background: 'var(--color-ink)',
    color: 'var(--color-paper)',
    boxShadow: 'none',
  },
  error: { style: { background: 'var(--color-danger)' }, duration: 6000 },
};

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
    <Toaster position="bottom-center" toastOptions={TOAST_LOOK} />
  </StrictMode>,
);
