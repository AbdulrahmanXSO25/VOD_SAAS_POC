import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { mockVideos } from '@/lib/mockData';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Share2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useDataSource } from '@/hooks/useDataSource';
import { api } from '@/lib/api';
import { VideoJob } from '@/types/video';

// ✅ Import from xs-shaka-ui (the new player library)
import { VideoPlayer as ShakaUIPlayer, PlayerConfig } from 'xs-shaka-ui';

export const VideoPlayer = () => {
  const { videoId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { useMockData } = useDataSource();

  const [video, setVideo] = useState<VideoJob | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // ✅ Instead of <video>, we’ll render a container div for xs-shaka-ui
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<ShakaUIPlayer | null>(null);

  useEffect(() => {
    const fetchVideo = async () => {
      if (!videoId) return;
      setIsLoading(true);

      try {
        const fetchedVideo = useMockData
          ? mockVideos.find(v => v.id === videoId) || null
          : await api.getVideo(videoId);
        setVideo(fetchedVideo);
      } catch (error) {
        console.error('Failed to fetch video:', error);
        toast({
          title: 'Error',
          description: 'Failed to fetch video details',
          variant: 'destructive',
        });
        setVideo(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchVideo();
  }, [videoId, useMockData, toast]);

useEffect(() => {
  if (!video || !playerContainerRef.current || video.status !== 'complete') return;

  // Clean up previous instance
  playerRef.current?.destroy();

  const manifestUrl = useMockData
    ? video.manifest_url
    : `http://localhost:8080${video.manifest_url}`;
  console.log('Manifest URL:', manifestUrl);

  const config: PlayerConfig = {
    container: playerContainerRef.current,
    autoplay: false,
    onReady: async () => {
      console.log('Player ready — loading manifest...');
      try {
        await playerRef.current?.load(manifestUrl);
        console.log('Manifest loaded successfully');
      } catch (error) {
        console.error('Error loading manifest:', error);
        toast({
          title: 'Playback error',
          description: 'Could not load video stream',
          variant: 'destructive',
        });
      }
    },
    onError: (error) => {
      console.error('Player error:', error);
      toast({
        title: 'Playback error',
        description: 'Failed to initialize player',
        variant: 'destructive',
      });
    },
    onStateChange: (state) => console.log('Player state:', state),
  };

  // Instantiate AFTER defining callbacks
  const player = new ShakaUIPlayer(config);
  playerRef.current = player;

  return () => {
    player.destroy();
  };
}, [video, useMockData, toast]);

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({
      title: 'Link copied',
      description: 'Video link copied to clipboard',
    });
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-6 py-12 text-center">
        <p className="text-muted-foreground">Loading video...</p>
      </div>
    );
  }

  if (!video) {
    return (
      <div className="container mx-auto px-6 py-12 text-center">
        <h2 className="text-2xl font-bold mb-4">Video not found</h2>
        <Button onClick={() => navigate('/')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Videos
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-6 py-8 max-w-6xl">
      <Button variant="ghost" onClick={() => navigate('/')} className="mb-6">
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Videos
      </Button>

      <div className="space-y-6">
        {/* ✅ Player container for xs-shaka-ui */}
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="aspect-video bg-black">
            {video.status === 'complete' ? (
              <div
                ref={playerContainerRef}
                className="w-full h-full"
                id="player-container"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <div className="text-center space-y-4">
                  <StatusBadge status={video.status} />
                  <p className="text-muted-foreground">
                    Video is still processing. Please check back later.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Video Info */}
        <div className="glass-card rounded-2xl p-6 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <h1 className="text-3xl font-bold mb-2">{video.filename}</h1>
              <div className="flex items-center gap-3">
                <StatusBadge status={video.status} />
                <span className="text-sm text-muted-foreground">
                  Uploaded {new Date(video.uploaded_at).toLocaleDateString()}
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" size="icon" onClick={handleShare}>
                <Share2 className="w-4 h-4" />
              </Button>
              {video.status === 'complete' && (
                <Button variant="outline" size="icon">
                  <Download className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>

          {video.error && (
            <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20">
              <p className="text-sm text-destructive">{video.error}</p>
            </div>
          )}

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg bg-muted/50">
              <p className="text-xs text-muted-foreground mb-1">Duration</p>
              <p className="text-lg font-semibold">
                {video.duration
                  ? `${Math.floor(video.duration / 60)}m ${Math.floor(video.duration % 60)}s`
                  : 'N/A'}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-muted/50">
              <p className="text-xs text-muted-foreground mb-1">File Size</p>
              <p className="text-lg font-semibold">
                {(video.file_size / 1024 / 1024).toFixed(1)} MB
              </p>
            </div>
            <div className="p-4 rounded-lg bg-muted/50">
              <p className="text-xs text-muted-foreground mb-1">Uploaded</p>
              <p className="text-lg font-semibold">
                {new Date(video.uploaded_at).toLocaleDateString()}
              </p>
            </div>
            {video.completed_at && (
              <div className="p-4 rounded-lg bg-muted/50">
                <p className="text-xs text-muted-foreground mb-1">Completed</p>
                <p className="text-lg font-semibold">
                  {new Date(video.completed_at).toLocaleDateString()}
                </p>
              </div>
            )}
          </div>

          {video.manifest_url && (
            <div className="p-4 rounded-lg bg-muted/50">
              <p className="text-xs text-muted-foreground mb-2">Manifest URL</p>
              <code className="text-xs break-all">{video.manifest_url}</code>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
