export type VideoStatus = 'uploaded' | 'transcoding' | 'packaging' | 'complete' | 'failed';

export interface VideoJob {
  id: string;
  filename: string;
  status: VideoStatus;
  uploaded_at: string;
  completed_at?: string;
  error?: string;
  manifest_url?: string;
  thumbnail_url?: string;
  duration?: number;
  file_size: number;
}

export interface VideosResponse {
  videos: VideoJob[];
  total: number;
}
