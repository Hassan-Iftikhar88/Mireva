import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import Dashboard from './seller/Dashboard';

// /seller opens the dashboard; every other address opens the store.
const Page = window.location.pathname === '/seller' ? Dashboard : App;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Page />
  </StrictMode>,
);