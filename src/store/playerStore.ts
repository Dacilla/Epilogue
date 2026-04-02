import { create } from 'zustand';
import { Audio } from 'expo-av';
import { PlexMetadata } from '../types/plexItems';
import { PlexPlayerService } from '../services/playerService';

interface PlayerState {
  sound: Audio.Sound | null;
  isPlaying: boolean;
  currentBook: PlexMetadata | null;
  currentTrack: any | null; 
  activeUri: string | null;
  token: string | null;
  lastReportTime: number;
  playbackSessionId: string | null;
  position: number; // New
  duration: number; // New
  isLoading: boolean;
  error: string | null;
  currentTrackIndex: number; // New
  trackQueue: any[]; // New

  playBook: (book: PlexMetadata, activeUri: string, token: string) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  seekTo: (positionMillis: number) => Promise<void>;
  playNextTrack: () => Promise<void>; // New
  playPreviousTrack: () => Promise<void>; // New
  setupAudioAndPlay: (trackIndex: number, startPosition?: number) => Promise<void>; // Helper
  unload: () => Promise<void>;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  // Initial State
  sound: null,
  isPlaying: false,
  currentBook: null,
  currentTrack: null,
  currentTrackIndex: -1,
  trackQueue: [],
  activeUri: null,
  token: null,
  lastReportTime: 0,
  playbackSessionId: null,
  position: 0,
  duration: 0,
  isLoading: false,
  error: null,

  playBook: async (book: PlexMetadata, activeUri: string, token: string) => {
      const { unload } = get();
      await unload(); // Ensure clean state

      // Generate a new Session ID for this playback session
      const playbackSessionId = Math.random().toString(36).substring(2) + Date.now().toString(36);

      set({ isLoading: true, error: null, currentBook: book, isPlaying: false, activeUri, token, playbackSessionId });
      
      try {
          // 1. Fetch Tracks (Parts)
          const tracks = await PlexPlayerService.fetchTracks(activeUri, token, book.ratingKey);
          if (!tracks || tracks.length === 0) {
              throw new Error("No audio tracks found for this book.");
          }

          // Store queue
          set({ trackQueue: tracks });

          // Determine start track and position from viewOffset
          let startTrackIndex = 0;
          let startPosition = 0;

          // Logic to find resume point could be improved if viewOffset assumes single file vs multi-part
          // For now, check each track's viewOffset. The one > 0 is likely the resume point.
          const resumeTrackIndex = tracks.findIndex((t: any) => (t.viewOffset || 0) > 0);
          if (resumeTrackIndex !== -1) {
              startTrackIndex = resumeTrackIndex;
              startPosition = tracks[resumeTrackIndex].viewOffset;
              console.log(`Resuming from Track ${startTrackIndex + 1}, Position: ${startPosition}`);
          }

          await get().setupAudioAndPlay(startTrackIndex, startPosition);

      } catch (error: any) {
          console.error("Playback failed:", error);
          set({ error: error.message, isLoading: false });
      }
  },

  setupAudioAndPlay: async (trackIndex: number, initialPosition: number = 0) => {
      const { trackQueue, activeUri, token, playbackSessionId, sound: existingSound } = get();
      
      if (existingSound) {
          await existingSound.unloadAsync();
      }

      if (trackIndex < 0 || trackIndex >= trackQueue.length) {
          console.log("No more tracks to play.");
          set({ isPlaying: false, isLoading: false });
          return;
      }

      const track = trackQueue[trackIndex];
      set({ currentTrack: track, currentTrackIndex: trackIndex, isLoading: true });

      try {
        const part = track.Media?.[0]?.Part?.[0];
        if (!part) throw new Error("Invalid track structure");
        
        const streamUrl = PlexPlayerService.getStreamUrl(activeUri!, token!, part.key);
        console.log(`Loading Track ${trackIndex + 1}/${trackQueue.length}: ${streamUrl}`);

        await Audio.setAudioModeAsync({
            allowsRecordingIOS: false,
            staysActiveInBackground: true,
            playsInSilentModeIOS: true,
            shouldDuckAndroid: true,
            playThroughEarpieceAndroid: false,
        });

        const { sound: newSound } = await Audio.Sound.createAsync(
            { uri: streamUrl },
            { shouldPlay: true, progressUpdateIntervalMillis: 1000, positionMillis: initialPosition }
        );

        newSound.setOnPlaybackStatusUpdate((status) => {
            if (!status.isLoaded) return;

            const { isPlaying: wasPlaying, lastReportTime, activeUri, token, currentTrack, playbackSessionId } = get();
            const isPlaying = status.isPlaying;
            set({ isPlaying, position: status.positionMillis, duration: status.durationMillis || 0 });

            // Timeline Reporting (Same as before)
            const now = Date.now();
            if ((now - lastReportTime > 10000 && isPlaying) || (isPlaying !== wasPlaying)) {
                if (currentTrack && activeUri && token && playbackSessionId) {
                    const plexState = isPlaying ? 'playing' : 'paused';
                    PlexPlayerService.reportTimeline(activeUri, token, currentTrack.ratingKey, currentTrack.key, playbackSessionId, plexState, status.positionMillis, status.durationMillis || 0);
                    set({ lastReportTime: now });
                }
            }

            // Auto-Advance Logic
            if (status.didJustFinish) {
                console.log("Track finished. Advancing...");
                // Report 'stopped' for current track first
                if (currentTrack && activeUri && token && playbackSessionId) {
                     PlexPlayerService.reportTimeline(activeUri, token, currentTrack.ratingKey, currentTrack.key, playbackSessionId, 'stopped', status.positionMillis, status.durationMillis || 0);
                }
                get().playNextTrack();
            }
        });

        set({ sound: newSound, isLoading: false });
      } catch (e: any) {
          console.error("Failed to load track:", e);
          set({ error: "Failed to load track", isLoading: false });
      }
  },

  playNextTrack: async () => {
      const { currentTrackIndex, trackQueue } = get();
      const nextIndex = currentTrackIndex + 1;
      if (nextIndex < trackQueue.length) {
          await get().setupAudioAndPlay(nextIndex);
      } else {
          console.log("Playlist finished.");
          set({ isPlaying: false, position: 0, duration: 0 }); 
          // Could unload or reset here
      }
  },

  playPreviousTrack: async () => {
     // Stub: implement if needed
     const { currentTrackIndex } = get();
     if (currentTrackIndex > 0) {
         await get().setupAudioAndPlay(currentTrackIndex - 1);
     }
  },

  togglePlayPause: async () => {
      const { sound, isPlaying } = get();
      if (!sound) return;

      if (isPlaying) {
          await sound.pauseAsync();
      } else {
          await sound.playAsync();
      }
  },

  seekTo: async (positionMillis: number) => {
      const { sound } = get();
      if (sound) {
          await sound.setPositionAsync(positionMillis);
          set({ position: positionMillis });
      }
  },

  unload: async () => {
      const { sound, activeUri, token, currentTrack, playbackSessionId } = get();
      
      // Report 'stopped' before unloading
      if (sound && activeUri && token && currentTrack && playbackSessionId) {
           try {
               const status = await sound.getStatusAsync();
               if (status.isLoaded) {
                 PlexPlayerService.reportTimeline(
                     activeUri, 
                     token, 
                     currentTrack.ratingKey, 
                     currentTrack.key, 
                     playbackSessionId, 
                     'stopped', 
                     status.positionMillis, 
                     status.durationMillis || 0
                 );
               }
           } catch (e) {
               console.warn("Failed to report stop:", e);
           }
      }

      if (sound) {
          await sound.unloadAsync();
      }
      set({ sound: null, isPlaying: false, currentBook: null, currentTrack: null, playbackSessionId: null });
  }
}));
