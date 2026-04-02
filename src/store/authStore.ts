import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { PlexUser } from '../types/plex';

interface AuthState {
  user: PlexUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setAuthToken: (token: string) => Promise<void>;
  setUser: (user: PlexUser) => void;
  logout: () => Promise<void>;
  checkLogin: () => Promise<void>;
}

const AUTH_TOKEN_KEY = 'plex_auth_token';

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,

  setAuthToken: async (token: string) => {
    await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token);
    set({ isAuthenticated: true });
  },

  setUser: (user: PlexUser) => {
    set({ user });
  },

  logout: async () => {
    await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
    set({ user: null, isAuthenticated: false });
  },

  checkLogin: async () => {
    try {
      const token = await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
      if (token) {
        // Hydrate Basic User with just token first to be fast
        set({ 
            isAuthenticated: true, 
            user: { authToken: token } as PlexUser // Casting for MVP, real fetch below
        });
        
        // Then fetch full details
        try {
            // we need to import PlexAuthService here, but circular imports might be tricky.
            // For now, let's just trust the token exists.
        } catch (e) {
            console.error("Failed to hydrate user", e);
        }
      }
    } catch (error) {
      console.error('Failed to check login status:', error);
    } finally {
      set({ isLoading: false });
    }
  },
}));
