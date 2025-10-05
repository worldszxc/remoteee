import { useState, useRef, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Volume2, VolumeX } from 'lucide-react';
import { FaDiscord } from 'react-icons/fa';
import logoPlaceholder from '@/assets/logo-placeholder.png';

export default function Auth() {
  const { user, signInWithDiscord, loading } = useAuth();
  const { toast } = useToast();
  const [authLoading, setAuthLoading] = useState(false);
  const [volume, setVolume] = useState(50);
  const [isMuted, setIsMuted] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [captionText, setCaptionText] = useState<string>('');

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = volume / 100;
    }
  }, [volume]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted]);

  // Initialize custom captions overlay (avoid blurring)
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onLoaded = () => {
      const tracks = video.textTracks;
      if (tracks && tracks[0]) {
        const track = tracks[0];
        track.mode = 'hidden';
        const onCueChange = () => {
          const active = track.activeCues && (track.activeCues[0] as any);
          setCaptionText(active ? active.text : '');
        };
        track.addEventListener('cuechange', onCueChange);
      }
    };
    video.addEventListener('loadedmetadata', onLoaded);
    return () => {
      video.removeEventListener('loadedmetadata', onLoaded);
    };
  }, []);

  // Redirect if already authenticated
  if (user) {
    return <Navigate to="/" replace />;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const handleDiscordSignIn = async () => {
    setAuthLoading(true);
    
    // Fade out video
    if (videoRef.current) {
      const fadeOutInterval = setInterval(() => {
        if (videoRef.current && videoRef.current.volume > 0) {
          videoRef.current.volume = Math.max(0, videoRef.current.volume - 0.1);
        } else {
          clearInterval(fadeOutInterval);
        }
      }, 100);
    }
    
    const { error } = await signInWithDiscord();
    
    if (error) {
      toast({
        title: "Sign in failed",
        description: error.message,
        variant: "destructive"
      });
      setAuthLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden p-4">
      {/* Background Video (blurred) */}
      <video
        ref={videoRef}
        autoPlay
        loop
        playsInline
        crossOrigin="anonymous"
        className="fixed inset-0 w-full h-full object-cover filter blur-sm brightness-75"
      >
        <source src="/auth-background.mp4" type="video/mp4" />
        <track kind="subtitles" src="/auth-captions.vtt" srcLang="en" label="English" />
      </video>

      {/* Gradient Overlay (no extra blur so captions remain sharp) */}
      <div className="absolute inset-0 bg-gradient-to-br from-background/70 via-background/60 to-accent/30" />

      {/* Custom Captions Overlay (sharp) */}
      {captionText && (
        <div className="pointer-events-none absolute bottom-10 left-1/2 -translate-x-1/2 z-40 max-w-[90vw]">
          <div className="px-4 py-2 rounded-md bg-black/60 text-white text-sm md:text-base shadow-elegant">
            {captionText}
          </div>
        </div>
      )}

      {/* Volume Control */}
      <div className="absolute top-4 right-4 z-50 flex items-center gap-2 bg-background/80 backdrop-blur-sm p-3 rounded-lg border border-border/50">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsMuted(!isMuted)}
          className="w-8 h-8"
        >
          {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </Button>
        <Slider
          value={[volume]}
          onValueChange={(val) => setVolume(val[0])}
          max={100}
          step={1}
          className="w-24"
        />
      </div>

      <Card className="w-full max-w-md border-primary/30 shadow-elegant relative z-10 bg-background/95 backdrop-blur-md animate-fade-in">
        <CardHeader className="text-center space-y-4">
          <div className="mx-auto w-24 h-24 rounded-full bg-gradient-to-br from-primary via-energy-blue to-ki-aura p-1 shadow-[0_0_30px_rgba(255,127,0,0.5)] animate-pulse overflow-hidden">
            <img src={logoPlaceholder} alt="Logo" className="w-full h-full object-cover rounded-full" />
          </div>
          <div>
            <CardTitle className="text-2xl font-bold bg-gradient-primary bg-clip-text text-transparent">
              Dragon Ball RPG
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              To be able to access this website, you need to sign in!
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="text-center space-y-2">
            <h3 className="text-lg font-semibold">Sign in with Discord</h3>
            <p className="text-sm text-muted-foreground">
              Sign in using your discord account, and join DBD:Z!
            </p>
          </div>

          <Button 
            onClick={handleDiscordSignIn}
            className="w-full bg-[#5865F2] hover:bg-[#4752C4] text-white flex items-center justify-center gap-2 py-6 transition-all duration-300 hover:shadow-[0_0_20px_rgba(88,101,242,0.5)] hover:scale-105"
            disabled={authLoading}
          >
            {authLoading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Connecting to Discord...</span>
              </>
            ) : (
              <>
                <FaDiscord className="h-5 w-5" />
                <span>Continue with Discord</span>
              </>
            )}
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            By signing in, you agree to not be a shitty member, and abide by the rules.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}