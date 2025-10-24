import { VideoJob, VideosResponse } from '@/types/video';

const API_BASE_URL = 'http://localhost:8080';

export const api = {
  // List all videos
  async listVideos(): Promise<VideosResponse> {
    const response = await fetch(`${API_BASE_URL}/api/videos`);
    if (!response.ok) {
      throw new Error('Failed to fetch videos');
    }
    return response.json();
  },

  // Get video details
  async getVideo(videoId: string): Promise<VideoJob> {
    const response = await fetch(`${API_BASE_URL}/api/videos/${videoId}`);
    if (!response.ok) {
      throw new Error('Video not found');
    }
    return response.json();
  },

  // Upload video
  async uploadVideo(file: File): Promise<VideoJob> {
    const formData = new FormData();
    formData.append('video', file);

    const response = await fetch(`${API_BASE_URL}/api/videos/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error('Failed to upload video');
    }
    return response.json();
  },

  // Health check
  async healthCheck(): Promise<{ status: string; time: string }> {
    const response = await fetch(`${API_BASE_URL}/health`);
    if (!response.ok) {
      throw new Error('Health check failed');
    }
    return response.json();
  }
};
