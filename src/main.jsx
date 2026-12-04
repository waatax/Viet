import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { ListeningDock } from './components/ListeningDock';
import { LanguageProvider } from './context/LanguageContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import './services/offlineAudioService';
import './index.css';
import './styles/hanami-theme.css';
import './styles/hanami-modules.css';

// Register Service Worker for offline audio caching
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const swUrl = `${import.meta.env.BASE_URL || '/'}sw.js`;
    navigator.serviceWorker.register(swUrl).catch((err) => {
      console.warn('SW registration skipped:', err);
    });
  });
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <LanguageProvider>
        <App />
        <ListeningDock />
      </LanguageProvider>
    </ErrorBoundary>
  </React.StrictMode>
);

