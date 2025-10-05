import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { ChevronLeft, ChevronRight, Calendar, Zap, MapPin, BookOpen } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface Iteration {
  id: string;
  label: string;
  created_at: string;
  data: {
    power_level?: number;
    current_location?: string;
    status?: string;
    appearance?: string;
    backstory?: string;
    character_image_url?: string;
    techniques?: Array<{ name: string; description: string; type: string; image_url?: string }>;
    abilities?: Array<{ name: string; description: string; image_url?: string }>;
  };
}

interface CharacterIterationsGalleryProps {
  characterId: string;
  characterName: string;
  open: boolean;
  onClose: () => void;
}

export function CharacterIterationsGallery({ 
  characterId, 
  characterName, 
  open, 
  onClose 
}: CharacterIterationsGalleryProps) {
  const { toast } = useToast();
  const [iterations, setIterations] = useState<Iteration[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (open) {
      fetchIterations();
    }
  }, [open, characterId]);

  const fetchIterations = async () => {
    try {
      const { data, error } = await supabase
        .from('character_iterations')
        .select('*')
        .eq('character_id', characterId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setIterations((data || []) as Iteration[]);
      setCurrentIndex(0);
    } catch (error) {
      console.error('Error fetching iterations:', error);
      toast({
        title: "Error",
        description: "Failed to load arc iterations",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const currentIteration = iterations[currentIndex];

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : iterations.length - 1));
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev < iterations.length - 1 ? prev + 1 : 0));
  };

  if (loading) {
    return (
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl">
          <div className="flex items-center justify-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (iterations.length === 0) {
    return (
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle className="text-2xl bg-gradient-to-r from-primary to-energy bg-clip-text text-transparent">
              Arc History - {characterName}
            </DialogTitle>
          </DialogHeader>
          <div className="text-center py-8 text-muted-foreground">
            No arc updates have been recorded for this character yet.
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-2xl bg-gradient-to-r from-primary to-energy bg-clip-text text-transparent">
              Arc History - {characterName}
            </DialogTitle>
            <Badge variant="outline" className="text-sm">
              {currentIndex + 1} of {iterations.length}
            </Badge>
          </div>
        </DialogHeader>

        {currentIteration && (
          <div className="space-y-6">
            {/* Navigation and Arc Label */}
            <div className="flex items-center justify-between border-b border-border/50 pb-4">
              <Button
                variant="outline"
                size="sm"
                onClick={goToPrevious}
                disabled={iterations.length <= 1}
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Previous
              </Button>
              
              <div className="text-center">
                <h3 className="text-xl font-bold">{currentIteration.label}</h3>
                <p className="text-sm text-muted-foreground flex items-center gap-1 justify-center mt-1">
                  <Calendar className="w-3 h-3" />
                  {new Date(currentIteration.created_at).toLocaleDateString()}
                </p>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={goToNext}
                disabled={iterations.length <= 1}
              >
                Next
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>

            {/* Character Image */}
            {currentIteration.data.character_image_url && (
              <div className="w-full h-64 rounded-lg overflow-hidden border border-border/50">
                <img 
                  src={currentIteration.data.character_image_url} 
                  alt={characterName}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {currentIteration.data.power_level && (
                <Card className="border-primary/20">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Zap className="w-4 h-4 text-primary" />
                      <span className="text-sm text-muted-foreground">Power Level</span>
                    </div>
                    <p className="text-2xl font-bold text-primary">
                      {currentIteration.data.power_level.toLocaleString()}
                    </p>
                  </CardContent>
                </Card>
              )}

              {currentIteration.data.current_location && (
                <Card className="border-energy/20">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-2 mb-1">
                      <MapPin className="w-4 h-4 text-energy" />
                      <span className="text-sm text-muted-foreground">Location</span>
                    </div>
                    <p className="text-lg font-semibold">{currentIteration.data.current_location}</p>
                  </CardContent>
                </Card>
              )}

              {currentIteration.data.status && (
                <Card className="border-ki/20">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-2 mb-1">
                      <BookOpen className="w-4 h-4 text-ki" />
                      <span className="text-sm text-muted-foreground">Status</span>
                    </div>
                    <p className="text-lg font-semibold">{currentIteration.data.status}</p>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Appearance */}
            {currentIteration.data.appearance && (
              <Card className="border-primary/20">
                <CardContent className="pt-6 space-y-2">
                  <h4 className="font-semibold text-lg flex items-center gap-2">
                    <div className="w-1 h-5 bg-gradient-to-b from-primary to-energy rounded-full" />
                    Appearance
                  </h4>
                  <p className="text-muted-foreground whitespace-pre-wrap">{currentIteration.data.appearance}</p>
                </CardContent>
              </Card>
            )}

            {/* Backstory */}
            {currentIteration.data.backstory && (
              <Card className="border-energy/20">
                <CardContent className="pt-6 space-y-2">
                  <h4 className="font-semibold text-lg flex items-center gap-2">
                    <div className="w-1 h-5 bg-gradient-to-b from-energy to-ki rounded-full" />
                    Backstory Update
                  </h4>
                  <p className="text-muted-foreground whitespace-pre-wrap">{currentIteration.data.backstory}</p>
                </CardContent>
              </Card>
            )}

            {/* New Techniques */}
            {currentIteration.data.techniques && currentIteration.data.techniques.length > 0 && (
              <Card className="border-ki/20">
                <CardContent className="pt-6 space-y-4">
                  <h4 className="font-semibold text-lg flex items-center gap-2">
                    <div className="w-1 h-5 bg-gradient-to-b from-ki to-accent rounded-full" />
                    New Techniques Learned
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {currentIteration.data.techniques.map((tech, idx) => (
                      <Card key={idx} className="border-border/50">
                        <CardContent className="pt-4">
                          {tech.image_url && (
                            <div className="w-full h-32 rounded-md overflow-hidden mb-3">
                              <img src={tech.image_url} alt={tech.name} className="w-full h-full object-cover" />
                            </div>
                          )}
                          <div className="flex items-center justify-between mb-2">
                            <h5 className="font-semibold">{tech.name}</h5>
                            <Badge variant="outline" className="text-xs">{tech.type}</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">{tech.description}</p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* New Abilities */}
            {currentIteration.data.abilities && currentIteration.data.abilities.length > 0 && (
              <Card className="border-accent/20">
                <CardContent className="pt-6 space-y-4">
                  <h4 className="font-semibold text-lg flex items-center gap-2">
                    <div className="w-1 h-5 bg-gradient-to-b from-accent to-primary rounded-full" />
                    New Abilities Gained
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {currentIteration.data.abilities.map((ability, idx) => (
                      <Card key={idx} className="border-border/50">
                        <CardContent className="pt-4">
                          {ability.image_url && (
                            <div className="w-full h-32 rounded-md overflow-hidden mb-3">
                              <img src={ability.image_url} alt={ability.name} className="w-full h-full object-cover" />
                            </div>
                          )}
                          <h5 className="font-semibold mb-2">{ability.name}</h5>
                          <p className="text-sm text-muted-foreground">{ability.description}</p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
