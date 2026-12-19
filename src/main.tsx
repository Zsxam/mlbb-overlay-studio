import React from 'react';
import ReactDOM from 'react-dom/client';
import { ControlPanelPage } from '@/pages/ControlPanelPage';
import { ScoreboardOverlayPage } from '@/pages/ScoreboardOverlayPage';
import './index.css';

function App() {
  const pathname = window.location.pathname;
  if (pathname.startsWith('/overlay/scoreboard')) {
    return <ScoreboardOverlayPage />;
  }
  return <ControlPanelPage />;
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
