export interface PlexLibrarySection {
  key: string;
  type: string;
  title: string;
  language: string;
  agent: string;
  scanner: string;
  uuid: string;
  updatedAt: number;
  createdAt: number;
  scannedAt: number;
  content: boolean;
  directory: boolean;
  contentChangedAt: number;
  hidden: number;
  Location: {
    id: number;
    path: string;
  }[];
}

export interface PlexLibraryResponse {
  MediaContainer: {
    size: number;
    allowSync: boolean;
    title1: string;
    Directory: PlexLibrarySection[];
  };
}
