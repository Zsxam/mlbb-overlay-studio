import React from 'react';
import ReactDOM from 'react-dom/client';
import { ControlPanelPage } from '@/pages/ControlPanelPage';
import { DraftOverlayPage } from '@/pages/DraftOverlayPage';
import { MvpOverlayPage } from '@/pages/MvpOverlayPage';
import { PostDraftOverlayPage } from '@/pages/PostDraftOverlayPage';
import { PostGameOverlayPage } from '@/pages/PostGameOverlayPage';
import { ScheduleOverlayPage } from '@/pages/ScheduleOverlayPage';
import { ScoreboardOverlayPage } from '@/pages/ScoreboardOverlayPage';
import './index.css';

function App() {
  const pathname = window.location.pathname;
  if (pathname.startsWith('/overlay/scoreboard')) {
    return <ScoreboardOverlayPage />;
  }
  if (pathname.startsWith('/overlay/draft')) {
    return <DraftOverlayPage />;
  }
  if (pathname.startsWith('/overlay/postdraft')) {
    return <PostDraftOverlayPage />;
  }
  if (pathname.startsWith('/overlay/postgame')) {
    return <PostGameOverlayPage />;
  }
  if (pathname.startsWith('/overlay/mvp')) {
    return <MvpOverlayPage />;
  }
  if (pathname.startsWith('/overlay/schedule')) {
    return <ScheduleOverlayPage />;
  }
  return <ControlPanelPage />;
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
