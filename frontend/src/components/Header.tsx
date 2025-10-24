import { Video, Database, TestTube } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { useDataSource } from '@/hooks/useDataSource';

export const Header = () => {
  const { useMockData, toggleDataSource } = useDataSource();

  return (
    <header className="border-b border-white/10 bg-card/40 backdrop-blur-xl sticky top-0 z-50">
      <div className="container mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="p-2 rounded-xl gradient-bg group-hover:scale-110 transition-transform">
              <Video className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold gradient-text">StreamFlow</h1>
              <p className="text-xs text-muted-foreground">VOD Platform</p>
            </div>
          </Link>
          
          <nav className="flex items-center gap-6">
            <Link 
              to="/" 
              className="text-sm font-medium text-foreground/80 hover:text-foreground transition-colors"
            >
              Videos
            </Link>
            <Link 
              to="/analytics" 
              className="text-sm font-medium text-foreground/80 hover:text-foreground transition-colors"
            >
              Analytics
            </Link>
            
            <div className="flex items-center gap-3 ml-4">
              <Badge variant={useMockData ? "secondary" : "default"} className="gap-2">
                {useMockData ? <TestTube className="w-3 h-3" /> : <Database className="w-3 h-3" />}
                {useMockData ? 'Mock Data' : 'Live API'}
              </Badge>
              <Button
                onClick={toggleDataSource}
                variant="outline"
                size="sm"
                className="gap-2"
              >
                {useMockData ? (
                  <>
                    <Database className="w-4 h-4" />
                    Switch to API
                  </>
                ) : (
                  <>
                    <TestTube className="w-4 h-4" />
                    Switch to Mock
                  </>
                )}
              </Button>
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
};
