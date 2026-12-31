import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import '@fontsource-variable/figtree';
import './styles/globals.css';
import { router } from './router';
import { startSync } from './shared/data/sync';
import { ToastProvider } from './shared/ui';

// Keep every open tab in step with the shared mock backend (SDD §10.5).
startSync();

// Accessibility checks in development only (SDD §11): axe logs issues to the browser console.
// The dynamic import sits behind import.meta.env.DEV, so production builds never include it.
if (import.meta.env.DEV) {
  void Promise.all([import('@axe-core/react'), import('react'), import('react-dom')]).then(
    ([{ default: axe }, React, ReactDOM]) => axe(React, ReactDOM, 1000),
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>
  </StrictMode>,
);
