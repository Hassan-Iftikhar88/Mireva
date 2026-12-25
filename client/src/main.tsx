import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import Policy from './components/Policy';
import './index.css';
import Dashboard from './seller/Dashboard';

// Some addresses have their own page; every other address opens the store.
const pages: Record<string, () => React.JSX.Element> = {
  '/seller': Dashboard,
  '/delivery': () => <Policy page="delivery" />,
  '/returns': () => <Policy page="returns" />,
};
const Page = pages[window.location.pathname] ?? App;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Page />
  </StrictMode>,
);