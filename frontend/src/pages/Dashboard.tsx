import { useState, useEffect } from 'react';
import { Header } from '@/components/Header';
import { VideoUpload } from '@/components/VideoUpload';
import { VideoGrid } from '@/components/VideoGrid';
import { mockVideos } from '@/lib/mockData';
import { Video, TrendingUp } from 'lucide-react';
import { useDataSource } from '@/hooks/useDataSource';
import { api } from '@/lib/api';
import { VideoJob } from '@/types/video';
import { useToast } from '@/hooks/use-toast';

export const Dashboard = () => {
  const { useMockData } = useDataSource();
  const [videos, setVideos] = useState<VideoJob[]>(mockVideos);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (!useMockData) {
      fetchVideos();
    } else {
      setVideos(mockVideos);
    }
  }, [useMockData]);

  const fetchVideos = async () => {
    setIsLoading(true);
    try {
      const response = await api.listVideos();
      setVideos(response.videos);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch videos from API. Make sure the server is running on localhost:8080',
        variant: 'destructive'
      });
      console.error('Failed to fetch videos:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVideoUploaded = () => {
    if (!useMockData) {
      fetchVideos();
    }
  };

  const stats = [
    {
      label: 'Total Videos',
      value: videos.length,
      icon: Video,
      color: 'text-primary'
    },
    {
      label: 'Processing',
      value: videos.filter(v => v.status === 'transcoding' || v.status === 'packaging').length,
      icon: TrendingUp,
      color: 'text-warning'
    },
    {
      label: 'Complete',
      value: videos.filter(v => v.status === 'complete').length,
      icon: Video,
      color: 'text-success'
    }
  ];

  return (
    <div className="min-h-screen">
      <Header />
      
      <main className="container mx-auto px-6 py-8 space-y-8">
        {/* Hero Section */}
        <div className="text-center space-y-4 py-8">
          <h1 className="text-5xl font-bold">
            <span className="gradient-text">Video Processing</span> Platform
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Upload, transcode, and stream your videos with enterprise-grade quality
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {stats.map((stat) => (
            <div key={stat.label} className="glass-card rounded-xl p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">{stat.label}</p>
                  <p className="text-3xl font-bold">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-lg bg-muted/50 ${stat.color}`}>
                  <stat.icon className="w-6 h-6" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Upload Section */}
        <VideoUpload onVideoUploaded={handleVideoUploaded} />

        {/* Video Library */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-3xl font-bold">Video Library</h2>
            <p className="text-muted-foreground">{videos.length} videos</p>
          </div>
          {isLoading ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Loading videos...</p>
            </div>
          ) : (
            <VideoGrid videos={videos} />
          )}
        </div>
      </main>
    </div>
  );
};
