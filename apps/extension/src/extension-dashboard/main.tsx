import React from 'react';
import ReactDOM from 'react-dom/client';
import { DashboardApp } from '../../../web-dashboard/src/DashboardApp';
import '../../../web-dashboard/src/index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <DashboardApp />
  </React.StrictMode>,
);