import { useCallback, useEffect, useState } from 'react';
import type { HeroMediaCatalog } from '@shared/types';

const EMPTY_MEDIA: HeroMediaCatalog = { portraits: {}, voicelines: {} };

export function useHeroMedia() {
  const [media, setMedia] = useState<HeroMediaCatalog>(EMPTY_MEDIA);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/hero-media');
      if (res.ok) {
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const data = (await res.json()) as HeroMediaCatalog;
          if (data?.portraits && data?.voicelines) {
            setMedia(data);
            return;
          }
        }
      }
    } catch {
      // fall through to static manifest for Vercel / static hosting
    }

    try {
      const res = await fetch('/hero-manifest.json');
      if (res.ok) {
        const data = (await res.json()) as HeroMediaCatalog;
        if (data?.portraits && data?.voicelines) {
          setMedia(data);
        }
      }
    } catch {
      // ignore if manifest not present
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const bulkUpload = useCallback(async (kind: 'portrait' | 'voiceline', files: FileList) => {
    const formData = new FormData();
    formData.append('kind', kind);
    Array.from(files).forEach((f) => formData.append('files', f));
    const res = await fetch('/api/hero-media/upload', { method: 'POST', body: formData });
    if (res.ok) {
      const data = (await res.json()) as { saved: number; media: HeroMediaCatalog };
      if (data.media) setMedia(data.media);
      return data.saved;
    }
    return 0;
  }, []);

  return { media, refresh, bulkUpload };
}
