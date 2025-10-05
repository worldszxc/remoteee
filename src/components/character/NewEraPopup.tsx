import { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export function NewEraPopup() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [eraData, setEraData] = useState<{ name: string; video_url: string; id: string } | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (user) {
      checkForNewEra();
    }
  }, [user]);

  const checkForNewEra = async () => {
    try {
      // Get latest era
      const { data: latestEra } = await supabase
        .from('eras')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (!latestEra) return;

      // Check if user has viewed this era
      const { data: profile } = await supabase
        .from('profiles')
        .select('last_era_viewed')
        .eq('user_id', user!.id)
        .single();

      if (!profile?.last_era_viewed || profile.last_era_viewed !== latestEra.id) {
        setEraData(latestEra);
        setOpen(true);
        
        // Auto-play video
        setTimeout(() => {
          if (videoRef.current) {
            videoRef.current.play().catch(console.error);
          }
        }, 100);
      }
    } catch (error) {
      console.error('Error checking for new era:', error);
    }
  };

  const handleClose = async () => {
    if (eraData && user) {
      // Mark era as viewed
      await supabase
        .from('profiles')
        .update({ last_era_viewed: eraData.id })
        .eq('user_id', user.id);
    }
    setOpen(false);
  };

  const handleVideoEnd = () => {
    setTimeout(handleClose, 2000);
  };

  if (!eraData) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl bg-black/95 border-primary/20 p-0 overflow-hidden">
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-b from-primary/20 via-transparent to-primary/20 pointer-events-none z-10" />
          
          <div className="text-center py-8 px-6 relative z-20">
            <h1 className="text-5xl font-bold bg-gradient-to-r from-primary via-energy to-ki bg-clip-text text-transparent animate-pulse mb-4">
              A New Era Begins
            </h1>
            <h2 className="text-3xl font-semibold text-white mb-6">
              {eraData.name}
            </h2>
          </div>

          <div className="relative">
            <video
              ref={videoRef}
              src={eraData.video_url}
              className="w-full h-auto"
              controls
              onEnded={handleVideoEnd}
            />
          </div>

          <div className="p-6 text-center">
            <p className="text-muted-foreground mb-4">
              Prepare yourself for what's to come...
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}