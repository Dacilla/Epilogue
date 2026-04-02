import axios from 'axios';
import { PlexPinResponse, PlexUser } from '../types/plex';
import { getPlexHeaders } from '../utils/plexClient';

const PLEX_API_URL = 'https://plex.tv/api/v2';

export const PlexAuthService = {
  // 1. Get a Pin from Plex
  getPin: async (): Promise<PlexPinResponse> => {
    try {
      const response = await axios.post(
        `${PLEX_API_URL}/pins?strong=true`,
        {},
        { headers: getPlexHeaders() }
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching PIN:', error);
      throw error;
    }
  },

  // 2. Check if the Pin has been authorized
  checkPin: async (pinId: number): Promise<PlexPinResponse> => {
    try {
      const response = await axios.get(
        `${PLEX_API_URL}/pins/${pinId}`,
        { headers: getPlexHeaders() }
      );
      return response.data;
    } catch (error) {
      console.error('Error checking PIN:', error);
      throw error;
    }
  },

  // 3. Fetch User Details using the Auth Token
  getUser: async (token: string): Promise<PlexUser> => {
    try {
      const response = await axios.get(
        `${PLEX_API_URL}/user`,
        { headers: getPlexHeaders(token) }
      );
      return { ...response.data, authToken: token };
    } catch (error) {
      console.error('Error fetching user:', error);
      throw error;
    }
  }
};
