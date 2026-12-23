import React from 'react';
import { createRoot } from 'react-dom/client';
import '@shared/styles/tokens.css';
import '@shared/styles/motion.css';
import '@shared/styles/primitives.css';
import './admin.css';
import AdminApp from './AdminApp.jsx';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AdminApp />
  </React.StrictMode>,
);
