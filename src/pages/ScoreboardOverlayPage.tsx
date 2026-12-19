import React, { useEffect } from 'react';
import { ScoreboardRenderer } from '@/components/ScoreboardRenderer';
import { useOverlayStore } from '@/hooks/useOverlayStore';

export const ScoreboardOverlayPage: React.FC = () => {
  const { state } = useOverlayStore();

  useEffect(() => {
    document.body.classList.remove('studio-ui');
    document.body.classList.add('obs-overlay');
    return () => {
      document.body.classList.remove('obs-overlay');
    };
  }, []);

  return (
    <div className="w-screen h-screen bg-transparent overflow-hidden">
      <ScoreboardRenderer match={state.match} theme={state.theme} />
    </div>
  );
};
