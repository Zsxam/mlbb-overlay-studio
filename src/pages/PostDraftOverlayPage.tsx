import React, { useEffect } from 'react';
import { PostDraftRenderer } from '@/components/PostDraftRenderer';
import { useHeroMedia } from '@/hooks/useHeroMedia';
import { useOverlayStore } from '@/hooks/useOverlayStore';

export const PostDraftOverlayPage: React.FC = () => {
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
      <PostDraftRenderer match={state.match} draft={state.draft} heroMedia={media} />
    </div>
  );
};
