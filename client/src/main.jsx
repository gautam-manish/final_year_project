import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Toaster } from 'react-hot-toast';
import { BrowserRouter } from 'react-router';
import { App } from './App.jsx';
import { AuthProvider } from './layout/auth.jsx';
import './index.css';

const TOAST_STYLE = { borderRadius: 4, background: '#1a211e', color: '#fff', boxShadow: 'none' };

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider><App /></AuthProvider>
    </BrowserRouter>
    <Toaster position="bottom-center" toastOptions={{ style: TOAST_STYLE }} />
  </StrictMode>,
);
