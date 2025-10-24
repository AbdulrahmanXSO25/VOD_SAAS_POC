import { VideoJob } from '@/types/video';
import { VideoCard } from './VideoCard';

interface VideoGridProps {
  videos: VideoJob[];
}

export const VideoGrid = ({ videos }: VideoGridProps) => {
  if (videos.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">No videos yet. Upload your first video to get started!</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {videos.map((video) => (
        <VideoCard key={video.id} video={video} />
      ))}
    </div>
  );
};
