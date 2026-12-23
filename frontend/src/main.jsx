import React from 'react';
import { createRoot } from 'react-dom/client';
import '@shared/styles/tokens.css';
import '@shared/styles/motion.css';
import '@shared/styles/primitives.css';
import './styles.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
