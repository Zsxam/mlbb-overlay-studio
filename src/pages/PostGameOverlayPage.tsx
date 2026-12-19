import React, { useEffect } from 'react';
import { PostGameRenderer } from '@/components/PostGameRenderer';
import { useHeroMedia } from '@/hooks/useHeroMedia';
import { useOverlayStore } from '@/hooks/useOverlayStore';

export const PostGameOverlayPage: React.FC = () => {
  const { state } = useOverlayStore();
  const { media } = useHeroMedia();

  useEffect(() => {
    document.body.classList.remove('studio-ui');
    document.body.classList.add('obs-overlay');
    return () => {
      document.body.classList.remove('obs-overlay');
    };
  }, []);

  return (
    <div className="w-screen h-screen bg-transparent overflow-hidden">
      <PostGameRenderer
        view="stats"
        match={state.match}
        draft={state.draft}
        postGame={state.postGame}
        heroMedia={media}
      />
    </div>
  );
};
