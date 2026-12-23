import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@livekit/components-styles';
import App from './App.jsx';
import './styles.css';
import './motion.css';
import './colors.css';
import './typography.css';
import { consumeSsoHandoff } from './services/ssoHandoff.js';

consumeSsoHandoff();

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);
