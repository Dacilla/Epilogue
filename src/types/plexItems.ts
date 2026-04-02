export interface PlexMetadata {
  ratingKey: string;
  key: string;
  parentRatingKey?: string;
  grandparentRatingKey?: string;
  guid: string;
  parentGuid?: string;
  grandparentGuid?: string;
  type: string;
  title: string;
  parentTitle?: string; // Artist
  grandparentTitle?: string;
  summary: string;
  index: number;
  parentIndex?: number;
  year?: number;
  thumb?: string;
  art?: string;
  parentThumb?: string;
  grandparentThumb?: string;
  addedAt: number;
  updatedAt: number;
  viewOffset?: number;
  lastViewedAt?: number;
  duration?: number;
}

export interface PlexItemsResponse {
  MediaContainer: {
    size: number;
    totalSize: number;
    offset: number;
    Metadata: PlexMetadata[];
  };
}
