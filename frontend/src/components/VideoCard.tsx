import { VideoJob } from '@/types/video';
import { StatusBadge } from './StatusBadge';
import { Play, Clock, HardDrive } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';

interface VideoCardProps {
  video: VideoJob;
}

export const VideoCard = ({ video }: VideoCardProps) => {
  const canPlay = video.status === 'complete' && video.manifest_url;
  
  const formatFileSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
    return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return '--:--';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const CardContent = (
    <div className="glass-card rounded-xl overflow-hidden group hover:scale-[1.02] transition-all duration-300 hover:shadow-xl hover:shadow-primary/20">
      <div className="relative aspect-video bg-muted overflow-hidden">
        {video.thumbnail_url ? (
          <img 
            src={video.thumbnail_url} 
            alt={video.filename}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-muted to-card">
            <Play className="w-16 h-16 text-muted-foreground/30" />
          </div>
        )}
        
        {canPlay && (
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <div className="p-4 rounded-full bg-primary text-primary-foreground">
              <Play className="w-8 h-8" fill="currentColor" />
            </div>
          </div>
        )}

        {video.duration && (
          <div className="absolute bottom-2 right-2 px-2 py-1 rounded bg-black/80 text-xs font-medium">
            {formatDuration(video.duration)}
          </div>
        )}
      </div>

      <div className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-sm line-clamp-1 flex-1">
            {video.filename}
          </h3>
          <StatusBadge status={video.status} />
        </div>

        {video.error && (
          <p className="text-xs text-destructive">{video.error}</p>
        )}

        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {formatDistanceToNow(new Date(video.uploaded_at), { addSuffix: true })}
          </div>
          <div className="flex items-center gap-1">
            <HardDrive className="w-3 h-3" />
            {formatFileSize(video.file_size)}
          </div>
        </div>
      </div>
    </div>
  );

  if (canPlay) {
    return <Link to={`/video/${video.id}`}>{CardContent}</Link>;
  }

  return CardContent;
};
