import React, { useEffect } from 'react';
import { PostDraftRenderer } from '@/components/PostDraftRenderer';
import { useOverlayStore } from '@/hooks/useOverlayStore';

export const PostDraftOverlayPage: React.FC = () => {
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
      <PostDraftRenderer match={state.match} draft={state.draft} />
    </div>
  );
};
