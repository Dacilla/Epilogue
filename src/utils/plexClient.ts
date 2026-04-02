import { Platform } from 'react-native';
import * as Application from 'expo-application';

// Consistent Client ID
export const CLIENT_ID = 'Epilogue-' + (Platform.OS === 'android' ? 'Android' : 'Web') + '-' + Application.applicationId + '-' + Math.floor(Math.random() * 10000);

export const getPlexHeaders = (token?: string) => ({
  'Content-Type': 'application/json',
  'Accept': 'application/json',
  'X-Plex-Product': 'Epilogue',
  'X-Plex-Version': '1.0.0',
  'X-Plex-Client-Identifier': CLIENT_ID,
  'X-Plex-Platform': Platform.OS === 'ios' ? 'iOS' : 'Android',
  'X-Plex-Platform-Version': Platform.Version.toString(),
  'X-Plex-Device': Platform.OS === 'ios' ? 'iPhone' : 'Android Phone',
  'X-Plex-Device-Name': 'Epilogue',
  ...(token ? { 'X-Plex-Token': token } : {}),
});

export const getPlexImageUrl = (activeUri: string, thumbPath: string, width: number, height: number, token?: string) => {
  if (!activeUri || !thumbPath) return null;
  
  // Use Plex Transcoder for resizing
  const params = new URLSearchParams({
    width: width.toString(),
    height: height.toString(),
    minSize: '1',
    upscale: '1',
    url: thumbPath,
    'X-Plex-Token': token || ''
  });

  return `${activeUri}/photo/:/transcode?${params.toString()}`;
};
