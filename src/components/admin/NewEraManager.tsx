import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Sparkles, Loader2 } from 'lucide-react';

export function NewEraManager() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [eraName, setEraName] = useState('');
  const [videoUrl, setVideoUrl] = useState('');

  const handleCreateEra = async () => {
    if (!eraName || !videoUrl) {
      toast({
        title: "Error",
        description: "Please provide both era name and video URL",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase
        .from('eras')
        .insert({
          name: eraName,
          video_url: videoUrl,
          created_by: user?.id
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: `New era "${eraName}" has been created! All users will see the announcement.`,
      });

      // Discord announcement
      try {
        await supabase.functions.invoke('discord-era-announcement', {
          body: { name: eraName, action: 'created', videoUrl }
        });
      } catch (e) {
        console.error('Failed to send era announcement:', e);
      }

      setEraName('');
      setVideoUrl('');
    } catch (error) {
      console.error('Error creating new era:', error);
      toast({
        title: "Error",
        description: "Failed to create new era",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="glass-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-ki" />
          Start New Era
        </CardTitle>
        <CardDescription>
          Create a new era that will be announced to all users
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="era-name">Era Name</Label>
          <Input
            id="era-name"
            placeholder="e.g., Age of Warriors"
            value={eraName}
            onChange={(e) => setEraName(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="era-video">Video URL</Label>
          <Input
            id="era-video"
            placeholder="Enter video URL or path (e.g., /era-video.mp4)"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Upload your video to the public folder and reference it here
          </p>
        </div>

        <Button 
          onClick={handleCreateEra} 
          disabled={loading}
          className="w-full bg-gradient-to-r from-primary to-energy"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Creating Era...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 mr-2" />
              Start New Era
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
