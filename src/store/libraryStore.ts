import { create } from 'zustand';
import { PlexLibraryService, PlexResource } from '../services/plexLibrary';
import { PlexLibrarySection } from '../types/plexLibrary';
import { PlexMetadata } from '../types/plexItems';

interface LibraryState {
  servers: PlexResource[];
  libraries: PlexLibrarySection[];
  books: PlexMetadata[];
  selectedServer: PlexResource | null;
  selectedLibrary: PlexLibrarySection | null;
  selectedBook: PlexMetadata | null; // New
  activeConnectionUri: string | null;
  isLoading: boolean;
  error: string | null;

  fetchServers: (token: string) => Promise<void>;
  selectServer: (server: PlexResource) => Promise<void>;
  selectLibrary: (library: PlexLibrarySection) => Promise<void>;
  selectBook: (book: PlexMetadata) => void; // New
  clearSelection: () => void;
  clearBookSelection: () => void; // New
}

export const useLibraryStore = create<LibraryState>((set, get) => ({
  servers: [],
  libraries: [],
  books: [],
  selectedServer: null,
  selectedLibrary: null,
  selectedBook: null, // New
  activeConnectionUri: null,
  // ... (fetchServers and selectServer stay same)

  fetchServers: async (token: string) => {
    set({ isLoading: true, error: null });
    try {
      const servers = await PlexLibraryService.fetchServers(token);
      set({ servers });
      
      // Auto-select first server if only one exists
      if (servers.length > 0) {
       await get().selectServer(servers[0]);
      }
    } catch (error) {
      set({ error: 'Failed to fetch servers' });
    } finally {
      set({ isLoading: false });
    }
  },

  selectServer: async (server: PlexResource) => {
    console.log(`Selecting server: ${server.name}`);
    set({ selectedServer: server, isLoading: true, error: null });
    
    let attempt = 1;
    const maxAttempts = 3;
    let success = false;

    while (attempt <= maxAttempts && !success) {
        try {
            console.log(`Connection attempt ${attempt}/${maxAttempts} for ${server.name}`);
            
            // Create a promise for each connection
            const connectionPromises = server.connections.map(async (connection) => {
                // Skip local loopback if we are not on the same device (heuristic could be better, but keeping simple)
                console.log(`Racing connection: ${connection.uri}`);
                const response = await PlexLibraryService.fetchLibraries(connection.uri, server.accessToken, 8000); // Increased timeout
                if (!response.MediaContainer?.Directory) {
                    throw new Error('Invalid response structure');
                }
                return { connection, libraries: response.MediaContainer.Directory };
            });

            // Race connections
            const winner = await Promise.any(connectionPromises);
            
            console.log(`Winner connection: ${winner.connection.uri}`);
            
            // Filter for Music/Audiobooks
            const allLibs = winner.libraries;
            const musicLibs = allLibs.filter((lib: PlexLibrarySection) => lib.type === 'artist');
            console.log(`Loaded ${allLibs.length} libraries. Filtered to ${musicLibs.length} audio libraries.`);
            
            set({ 
                libraries: musicLibs,
                activeConnectionUri: winner.connection.uri 
            });
            success = true;

        } catch (error: any) {
            console.warn(`Attempt ${attempt} failed:`, error);
            if (attempt === maxAttempts) {
                 set({ error: `Could not connect to ${server.name} after ${maxAttempts} attempts.` });
                 set({ libraries: [] });
            } else {
                 // Wait a bit before retrying
                 await new Promise(resolve => setTimeout(resolve, 1000));
            }
            attempt++;
        }
    }
    set({ isLoading: false });
  },

  selectBook: (book: PlexMetadata) => {
      set({ selectedBook: book });
      console.log(`Selected book: ${book.title}`);
  },

  clearBookSelection: () => {
      set({ selectedBook: null });
  },

  selectLibrary: async (library: PlexLibrarySection) => {
    const { selectedServer, activeConnectionUri } = get();
    if (!selectedServer || !activeConnectionUri) {
        console.error("Cannot select library: No server/connection active");
        return;
    }

    set({ selectedLibrary: library, isLoading: true, books: [], selectedBook: null }); // Clear book on lib change
    console.log(`Selecting library: ${library.title} (${library.key})`);

    try {
        const response = await PlexLibraryService.fetchLibraryItems(activeConnectionUri, selectedServer.accessToken, library.key);
        if (response.MediaContainer?.Metadata) {
            console.log(`Loaded ${response.MediaContainer.Metadata.length} books.`);
            set({ books: response.MediaContainer.Metadata });
        } else {
            console.log("No books found in library.");
            set({ books: [] });
        }
    } catch (error: any) {
        console.error("Failed to fetch books:", error);
        set({ error: `Failed to fetch books: ${error.message}` });
    } finally {
        set({ isLoading: false });
    }
  },

  clearSelection: () => {
      set({ selectedLibrary: null, books: [] });
  }
}));
