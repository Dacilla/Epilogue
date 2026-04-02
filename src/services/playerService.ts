import { getPlexHeaders } from '../utils/plexClient';

// Helper to get tracks for an album
// /library/metadata/{ratingKey}/children
export const PlexPlayerService = {
  fetchTracks: async (activeUri: string, token: string, ratingKey: string): Promise<any[]> => {
    try {
      const url = `${activeUri}/library/metadata/${ratingKey}/children`;
      console.log(`Fetching tracks from: ${url}`);
      
      // We assume direct fetch, but let's use standard fetch for now
      const response = await fetch(url, {
          method: 'GET',
          headers: getPlexHeaders(token) as any
      });
      
      if (!response.ok) throw new Error('Failed to fetch tracks');
      
      const data = await response.json();
      return data.MediaContainer?.Metadata || [];
    } catch (error) {
      console.error('Error fetching tracks:', error);
      throw error;
    }
  },

  getStreamUrl: (activeUri: string, token: string, partKey: string) => {
    // partKey usually looks like /library/parts/1234/12341234/file.mp3
    // We just need to append the token
    return `${activeUri}${partKey}?X-Plex-Token=${token}`;
  },

  reportTimeline: async (
      activeUri: string, 
      token: string, 
      ratingKey: string, 
      key: string, 
      sessionId: string,
      state: 'playing' | 'paused' | 'stopped', 
      time: number, 
      duration: number
  ) => {
      try {
          const params = new URLSearchParams({
              ratingKey,
              key,
              state,
              time: time.toString(),
              duration: duration.toString(),
              'X-Plex-Session-Identifier': sessionId,
              'X-Plex-Token': token
          });

          // Fire and forget
          fetch(`${activeUri}/:/timeline?${params.toString()}`, {
              method: 'GET',
              headers: getPlexHeaders(token) as any
          }).catch(e => console.warn("Timeline report failed", e));
      } catch (e) {
         // ignore
      }
  }
};
