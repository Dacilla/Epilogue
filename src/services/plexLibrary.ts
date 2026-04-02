import axios from 'axios'; // Still used for resources for now
import { PlexLibraryResponse } from '../types/plexLibrary';
import { getPlexHeaders } from '../utils/plexClient';

export interface PlexResource {
   // ... (interfaces stay same)
   name: string;
   product: string;
   productVersion: string;
   platform: string;
   platformVersion: string;
   device: string;
   clientIdentifier: string;
   createdAt: string;
   lastSeenAt: string;
   provides: string;
   ownerId: number;
   sourceTitle: string | null;
   publicAddress: string;
   accessToken: string;
   owned: boolean;
   home: boolean;
   synced: boolean;
   relay: boolean;
   presence: boolean;
   httpsRequired: boolean;
   publicAddressMatches: boolean;
   dnsRebindingProtection: boolean;
   natLoopbackSupported: boolean;
   connections: PlexConnection[];
}

export interface PlexConnection {
  protocol: string;
  address: string;
  port: number;
  uri: string;
  local: boolean;
  relay: boolean;
  ipv6: boolean;
}

export const PlexLibraryService = {
  // 1. Fetch available servers (resources)
  fetchServers: async (token: string): Promise<PlexResource[]> => {
    try {
      console.log('Fetching servers with token:', token.substring(0, 5) + '...');
      const response = await axios.get('https://plex.tv/api/v2/resources', {
        headers: getPlexHeaders(token),
        params: {
          includeHttps: 1,
          includeRelay: 1,
          includeIPv6: 1
        }
      });
      
      const servers = response.data;
      console.log("Found Resources:", servers.length);
      return servers;
    } catch (error) {
      console.error('Error fetching servers:', error);
      throw error;
    }
  },

  // 2. Fetch Libraries from a specific Server URI
  // Switched to fetch() to avoid Axios Network Error obscurification
  fetchLibraries: async (serverUri: string, serverToken: string, timeoutMs: number = 10000): Promise<PlexLibraryResponse> => {
    console.log(`Fetching libraries from ${serverUri}`);
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(`${serverUri}/library/sections`, {
        method: 'GET',
        headers: getPlexHeaders(serverToken) as any,
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      console.log(`Libraries Found on ${serverUri}:`, data.MediaContainer?.Directory?.length);
      return data;

    } catch (error: any) {
      // Improve error message
      let errorMsg = error.message;
      if (error.name === 'AbortError') {
         errorMsg = 'Timeout';
      }
      // console.warn(`Fetch failed for ${serverUri}: ${errorMsg}`);
      throw new Error(errorMsg);
    }
  },

  // 3. Fetch Items (Books/Albums) from a Library Section
  fetchLibraryItems: async (serverUri: string, serverToken: string, sectionId: string, timeoutMs: number = 10000): Promise<any> => {
    console.log(`Fetching items for section ${sectionId} from ${serverUri}`);
    
    // Type 9 = Albums (which is what Audiobooks are usually stored as in Music libraries)
    const url = `${serverUri}/library/sections/${sectionId}/all?type=9`;
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: getPlexHeaders(serverToken) as any,
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      console.log(`Items Found:`, data.MediaContainer?.Metadata?.length);
      return data;
    } catch (error: any) {
        let errorMsg = error.message;
        if (error.name === 'AbortError') errorMsg = 'Timeout';
        throw new Error(errorMsg);
    }
  }
};
