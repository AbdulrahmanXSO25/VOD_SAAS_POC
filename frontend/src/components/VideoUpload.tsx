import { useState, useCallback } from 'react';
import { Upload, X, FileVideo } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useDataSource } from '@/hooks/useDataSource';
import { api } from '@/lib/api';

interface VideoUploadProps {
  onVideoUploaded?: () => void;
}

export const VideoUpload = ({ onVideoUploaded }: VideoUploadProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const { toast } = useToast();
  const { useMockData } = useDataSource();

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('video/')) {
      setSelectedFile(file);
    } else {
      toast({
        title: 'Invalid file type',
        description: 'Please upload a video file',
        variant: 'destructive'
      });
    }
  }, [toast]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    if (useMockData) {
      toast({
        title: 'Mock mode',
        description: 'Switch to API mode to upload real videos'
      });
      setSelectedFile(null);
      return;
    }

    setIsUploading(true);
    
    try {
      toast({
        title: 'Upload started',
        description: `Uploading ${selectedFile.name}...`
      });

      await api.uploadVideo(selectedFile);

      toast({
        title: 'Upload complete',
        description: 'Video is now being processed'
      });
      
      setSelectedFile(null);
      onVideoUploaded?.();
    } catch (error) {
      toast({
        title: 'Upload failed',
        description: 'Failed to upload video. Make sure the server is running on localhost:8080',
        variant: 'destructive'
      });
      console.error('Upload error:', error);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="glass-card rounded-2xl p-8">
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-2">Upload Video</h2>
        <p className="text-muted-foreground">
          Upload your video to start processing and streaming
        </p>
      </div>

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          border-2 border-dashed rounded-xl p-12 text-center transition-all
          ${isDragging 
            ? 'border-primary bg-primary/5 scale-[1.02]' 
            : 'border-white/20 hover:border-primary/50 hover:bg-primary/5'
          }
        `}
      >
        {selectedFile ? (
          <div className="space-y-4">
            <div className="inline-flex items-center gap-3 bg-card px-6 py-4 rounded-xl">
              <FileVideo className="w-8 h-8 text-primary" />
              <div className="text-left">
                <p className="font-medium">{selectedFile.name}</p>
                <p className="text-sm text-muted-foreground">
                  {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSelectedFile(null)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            <Button 
              onClick={handleUpload} 
              className="gradient-bg"
              disabled={isUploading}
            >
              {isUploading ? 'Uploading...' : 'Start Upload'}
            </Button>
          </div>
        ) : (
          <div className="relative space-y-4">
            <input
              type="file"
              accept="video/*"
              onChange={handleFileSelect}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <div className="inline-flex p-4 rounded-full bg-primary/10 pointer-events-none">
              <Upload className="w-8 h-8 text-primary" />
            </div>
            <div className="pointer-events-none">
              <p className="text-lg font-semibold mb-1">
                Drop your video here or click to browse
              </p>
              <p className="text-sm text-muted-foreground">
                Supports MP4, AVI, MOV and more
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
