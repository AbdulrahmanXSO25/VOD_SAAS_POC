import { VideoJob } from '@/types/video';

export const mockVideos: VideoJob[] = [
  {
    id: '1729698026000000000',
    filename: 'product-demo-2024.mp4',
    status: 'complete',
    uploaded_at: '2025-10-23T18:40:26Z',
    completed_at: '2025-10-23T18:45:30Z',
    manifest_url: '/videos/1729698026000000000/packaged_output/manifest.mpd',
    file_size: 52428800,
    duration: 245.5,
    thumbnail_url: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=800&h=450&fit=crop'
  },
  {
    id: '1729698100000000000',
    filename: 'customer-testimonial.mp4',
    status: 'transcoding',
    uploaded_at: '2025-10-23T18:41:40Z',
    file_size: 104857600,
    thumbnail_url: 'https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=800&h=450&fit=crop'
  },
  {
    id: '1729698200000000000',
    filename: 'team-meeting-recording.mp4',
    status: 'complete',
    uploaded_at: '2025-10-23T17:30:15Z',
    completed_at: '2025-10-23T17:38:22Z',
    manifest_url: '/videos/1729698200000000000/packaged_output/manifest.mpd',
    file_size: 89478485,
    duration: 1823.2,
    thumbnail_url: 'https://images.unsplash.com/photo-1553877522-43269d4ea984?w=800&h=450&fit=crop'
  },
  {
    id: '1729698300000000000',
    filename: 'training-module-1.mp4',
    status: 'packaging',
    uploaded_at: '2025-10-23T16:20:00Z',
    file_size: 157286400,
    thumbnail_url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&h=450&fit=crop'
  },
  {
    id: '1729698400000000000',
    filename: 'webinar-q1-2024.mp4',
    status: 'complete',
    uploaded_at: '2025-10-22T14:15:30Z',
    completed_at: '2025-10-22T14:28:45Z',
    manifest_url: '/videos/1729698400000000000/packaged_output/manifest.mpd',
    file_size: 209715200,
    duration: 3615.8,
    thumbnail_url: 'https://images.unsplash.com/photo-1591115765373-5207764f72e7?w=800&h=450&fit=crop'
  },
  {
    id: '1729698500000000000',
    filename: 'event-highlights.mp4',
    status: 'failed',
    uploaded_at: '2025-10-22T10:05:12Z',
    error: 'Transcoding failed: invalid codec',
    file_size: 73400320,
    thumbnail_url: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=800&h=450&fit=crop'
  }
];
