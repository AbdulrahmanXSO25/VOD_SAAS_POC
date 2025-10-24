import { VideoStatus } from '@/types/video';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Clock, Loader2, Package, XCircle } from 'lucide-react';

interface StatusBadgeProps {
  status: VideoStatus;
}

export const StatusBadge = ({ status }: StatusBadgeProps) => {
  const statusConfig = {
    uploaded: {
      label: 'Uploaded',
      icon: CheckCircle2,
      className: 'bg-muted text-foreground border-muted-foreground/20'
    },
    transcoding: {
      label: 'Transcoding',
      icon: Loader2,
      className: 'bg-processing/20 text-processing border-processing/30 animate-pulse'
    },
    packaging: {
      label: 'Packaging',
      icon: Package,
      className: 'bg-warning/20 text-warning border-warning/30'
    },
    complete: {
      label: 'Complete',
      icon: CheckCircle2,
      className: 'bg-success/20 text-success border-success/30'
    },
    failed: {
      label: 'Failed',
      icon: XCircle,
      className: 'bg-destructive/20 text-destructive border-destructive/30'
    }
  };

  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <Badge variant="outline" className={`${config.className} flex items-center gap-1.5`}>
      <Icon className={`w-3 h-3 ${status === 'transcoding' ? 'animate-spin' : ''}`} />
      {config.label}
    </Badge>
  );
};
