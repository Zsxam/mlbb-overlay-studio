import React, { useEffect } from 'react';
import { ScheduleRenderer } from '@/components/ScheduleRenderer';
import { useOverlayStore } from '@/hooks/useOverlayStore';

export const ScheduleOverlayPage: React.FC = () => {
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
      <ScheduleRenderer
        schedule={state.schedule}
        centerLogoUrl={state.draft.style.centerLogoUrl}
      />
    </div>
  );
};
