# Epilogue

Epilogue is an Android audiobook client for Plex. It's an attempt to port [Prologue](https://prologue.audio/) (the excellent iOS audiobook client) to Android while respecting Android's design language (Material Design 3).

**This is early, in-progress work for Android audiobooks only.** The app is functional but missing features and has rough edges. iOS and web support may be added in the future, but are not currently a priority. See [What Works](#what-works) and [What Doesn't](#what-doesnt) below.

## What This Is

Epilogue connects to your Plex server and lets you browse and play audiobooks. It's built with:
- **Framework**: React Native + Expo (managed workflow)
- **UI**: React Native Paper (Material Design 3)
- **State Management**: Zustand
- **Secure Storage**: Device keychain via expo-secure-store
- **Language**: TypeScript with strict mode enabled

The goal is a lightweight, native-feeling Android client using Material Design 3. The Expo managed workflow allows for potential iOS and web support later, but development is currently Android-focused.

## What Works

- **Authentication**: Secure Plex server login via PIN-based OAuth flow
- **Server browsing**: Discover and connect to available Plex servers
- **Library browsing**: Browse audiobook libraries with cover art
- **Playback**: Play/pause audiobooks with seek support via slider
- **Mini player**: Compact player at bottom of screen; tap to expand detail view
- **Secure token storage**: Auth tokens stored in device secure storage, not in plaintext

## What Doesn't Work / Still Needed

- **Other media types**: Only supports audiobooks. Music, podcasts, TV, and movies are not supported
- **Advanced playback**: No speed control, bookmarks, or sleep timer
- **Sync across sessions**: Playback position not persisted to server; each session starts fresh
- **Offline playback**: No download/cache support
- **Search**: Can't search within libraries
- **Favorites/bookmarks**: No user-generated collections
- **Push notifications**: No server activity alerts
- **iOS and web support**: Currently built for Android only. Can be extended to other platforms later

## Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn
- Android emulator or physical Android device
- A Plex server (local network or remote access enabled)
- Plex account

### Installation

```bash
# Clone the repo
git clone https://github.com/Dacilla/Epilogue.git
cd epilogue

# Install dependencies
npm install

# Start the dev server
npm start
```

You'll see an interactive menu:
- `a` for Android (requires Android emulator running or device connected)
- `j` to open Expo Go on your Android device and scan the QR code
- Other options (iOS, web) are available but not currently supported

### Development Commands

```bash
npm start          # Interactive menu for platform selection
npm run android    # Start Android dev build directly
```

The app uses Expo's managed workflow—no native build step or native code changes needed for Android development.

## How to Use

1. **Launch and authenticate**: Open the app, tap "Connect to Plex", and sign in with your Plex account
2. **Select a library**: Once authenticated, you'll see a list of libraries on your server(s). Tap an audiobook library
3. **Browse books**: Audiobooks display in a grid. Tap one to view details
4. **Play**: Tap the "Play Audiobook" button. The player appears at the bottom (mini player). Tap it to expand for full controls
5. **Seek**: Use the slider to jump to a specific position
6. **Pause/play**: Use the button in the mini player or detail view

Logging out clears your auth token from secure storage.

## Architecture

### Directory Structure

```
App.tsx                    # Root component with navigation setup
src/
├── screens/
│   ├── LoginScreen.tsx   # Plex PIN-based OAuth flow
│   └── LibraryScreen.tsx # Main browsing + playback interface
├── store/
│   ├── authStore.ts      # Auth state (token, user, logout)
│   ├── libraryStore.ts   # Plex servers, libraries, books
│   └── playerStore.ts    # Playback state (playing, position, duration)
├── services/
│   ├── plexAuth.ts       # Plex auth API (PIN, token exchange)
│   ├── plexLibrary.ts    # Plex library/book browsing
│   └── playerService.ts  # Audio playback (expo-av)
├── utils/
│   └── plexClient.ts     # Axios instance + Plex headers + image URL helper
└── types/
    ├── plex.ts           # Auth response types
    ├── plexLibrary.ts    # Library/section types
    └── plexItems.ts      # Metadata types (books, metadata)
```

### Authentication Flow

1. User taps "Connect to Plex" → Get a PIN from Plex
2. App displays PIN code and opens Plex auth URL in browser
3. User authorizes in browser → Plex associates PIN with account
4. App polls Plex for PIN status every 2 seconds
5. Once authorized, app receives token and stores it securely in device keychain
6. Token is included in all subsequent API requests

### State Management

- **authStore**: Holds auth token, user info, and persists to secure storage on app startup
- **libraryStore**: Caches servers, libraries, and current book browsing state
- **playerStore**: Manages playback state (current book, position, duration)

## Known Limitations & Caveats

- **Client ID regeneration**: A unique Client ID is generated per app session (not persisted). This is fine for most use cases but may cause issues if you're tracking active devices on your Plex server
- **Single library at a time**: You can only browse one library per session; switching libraries clears the current selection
- **No pagination**: Large libraries may have performance issues when loading hundreds of books
- **Image URLs**: Cover art is generated via Plex Transcoder. Requires server connection (local or remote)
- **Polling interval**: Playback position is not continuously synced to the server. Position updates happen at start/pause/stop only

## Documentation

The `docs/` folder contains:
- `Plex_API_CheatSheet.md` — Quick reference for Plex API endpoints and common patterns
- `Plex_API_openapi.json` — Full OpenAPI spec for the Plex API