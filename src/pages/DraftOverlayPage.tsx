import React, { useEffect } from 'react';
import { DraftRenderer } from '@/components/DraftRenderer';
import { useOverlayStore } from '@/hooks/useOverlayStore';

export const DraftOverlayPage: React.FC = () => {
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
      <DraftRenderer match={state.match} draft={state.draft} />
    </div>
  );
};
