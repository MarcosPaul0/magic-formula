import '@fontsource-variable/inter';
import './styles/globals.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

const container = document.getElementById('root');
if (!container) throw new Error('Elemento #root ausente no index.html.');

createRoot(container).render(
  <StrictMode>
    <main />
  </StrictMode>,
);
