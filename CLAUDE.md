# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Epilogue** is a React Native Expo-based Plex media client that allows users to authenticate with their Plex server and browse their media library. The app supports iOS, Android, and web platforms.

### Tech Stack
- **Framework**: React Native + Expo (v54)
- **UI Library**: React Native Paper (Material Design 3)
- **State Management**: Zustand
- **Navigation**: React Navigation
- **API Integration**: Axios
- **Secure Storage**: expo-secure-store
- **Language**: TypeScript

## Architecture

### High-Level Structure

```
App.tsx (root)
├── Theme configuration (Plex orange/gold + dark secondary)
├── Navigation setup (Stack Navigator with conditional routing)
└── Routes:
    ├── LoginScreen (unauthenticated)
    └── LibraryScreen (authenticated)

src/
├── screens/          # UI screens (LoginScreen, LibraryScreen)
├── store/            # Zustand stores (authStore, libraryStore, playerStore)
├── services/         # Business logic (plexAuth, plexLibrary, playerService)
├── utils/            # Helpers (plexClient for headers and image URLs)
└── types/            # TypeScript interfaces (plex, plexLibrary, plexItems)
```

### Key Design Patterns

**Authentication Flow**:
1. Auth token stored securely in device keychain via `expo-secure-store`
2. `authStore` checks for existing token on app startup and sets `isAuthenticated`
3. Navigation conditionally shows LoginScreen or LibraryScreen based on auth state
4. Token passed in Plex API headers for authenticated requests

**State Management**:
- Uses Zustand for global state (auth, library, player)
- Stores avoid circular imports - services are kept separate from stores
- Auth token is minimal requirement for API calls; user details fetched separately

**API Integration**:
- All Plex API requests go through axios
- Headers are centralized in `plexClient.getPlexHeaders()` - includes Client ID, device info, auth token
- Image URLs generated through Plex Transcoder for resizing/optimization

### Custom Client ID

The CLIENT_ID is dynamically generated per platform with format: `Epilogue-[Platform]-[AppId]-[Random]`
- Used for Plex API identification
- Regenerated on each app start (not persisted)

## Commands

### Development
```bash
npm start              # Start Expo dev server (interactive menu for iOS/Android/Web)
npm run android        # Start Android dev build
npm run ios            # Start iOS dev build
npm run web            # Start web build
```

### Building
- Uses Expo managed workflow - no native build commands
- Platform selection in interactive menu after `npm start`

## Documentation

**docs/ folder** contains:
- `Plex_API_openapi.json` — OpenAPI specification for the Plex API (authoritative schema reference)
- `Plex_API_CheatSheet.md` — High-level architectural overview and quick reference for common endpoints

Use `Plex_API_CheatSheet.md` for quick reference; refer to `Plex_API_openapi.json` for exact schemas and parameters.

## Important Notes

**Plex API Documentation**:
- Large documentation file (`Plex API Documentation.md`) exists in root but is very large
- Pin-based authentication flow: Get PIN → Show auth link to user → Poll for authorization → Exchange for token

**Secure Storage**:
- Auth token stored with key `plex_auth_token` in device secure storage
- Logout clears this token

**TypeScript Strict Mode**:
- tsconfig.json extends expo/tsconfig.base with `"strict": true`
- All code should follow strict type checking

**Platform-Specific Code**:
- Platform detection via React Native `Platform` module and Expo `Application`
- Currently uses conditional rendering for iOS/Android headers (web also supported)
