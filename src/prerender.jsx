import React from 'react';
import { renderToString } from 'react-dom/server';
import App from './App';

// The first screen as HTML. Must match what main.jsx renders, or the browser has to build it again.
export const render = () => renderToString(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
