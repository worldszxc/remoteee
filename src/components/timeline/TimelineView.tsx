import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Calendar, 
  Users, 
  Zap, 
  Clock,
  Star,
  Flame,
  CheckCircle,
  Circle,
  PlayCircle
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { TimelineArc } from '@/types/database';
import { useAdmin } from '@/hooks/useAdmin';
import TimelineArcEditor from './TimelineArcEditor';
import { TimelineArcActions } from './TimelineArcActions';
import ArcLogDialog from './ArcLogDialog';

const TimelineView = () => {
  const { isAdmin } = useAdmin();
  const { toast } = useToast();
  const [arcs, setArcs] = useState<TimelineArc[]>([]);
const [loading, setLoading] = useState(true);
const [editingArc, setEditingArc] = useState<TimelineArc | null>(null);
const [activeArcId, setActiveArcId] = useState<string | null>(null);

  useEffect(() => {
    fetchArcs();
  }, []);

  const fetchArcs = async () => {
    try {
      const { data, error } = await supabase
        .from('timeline_arcs')
        .select(`
          *,
          characters:timeline_arc_characters(
            id,
            arc_id,
            character_id,
            role,
            created_at,
            character:characters(*)
          )
        `)
        .order('display_order');
      
      if (error) throw error;
      setArcs(data || []);
    } catch (error) {
      console.error('Error fetching arcs:', error);
      toast({
        title: "Error",
        description: "Failed to load timeline arcs",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSetCurrentArc = async (arcId: string) => {
    try {
      await supabase
        .from('timeline_arcs')
        .update({ is_current_arc: false })
        .neq('id', 'never-match');

      await supabase
        .from('timeline_arcs')
        .update({ is_current_arc: true })
        .eq('id', arcId);

      await supabase
        .from('admin_settings')
        .upsert({
          setting_key: 'current_arc_id',
          setting_value: JSON.stringify(arcId)
        });

      toast({
        title: "Current Arc Updated",
        description: "The current arc has been set successfully.",
      });

      fetchArcs();
    } catch (error) {
      console.error('Error setting current arc:', error);
      toast({
        title: "Error",
        description: "Failed to update current arc",
        variant: "destructive"
      });
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-secondary" />;
      case 'ongoing':
        return <PlayCircle className="w-4 h-4 text-primary" />;
      case 'upcoming':
        return <Circle className="w-4 h-4 text-muted-foreground" />;
      default:
        return <Circle className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getStatusBadge = (status: string, isCurrent: boolean) => {
    if (isCurrent) {
      return (
        <Badge className="bg-gradient-to-r from-primary to-energy text-primary-foreground animate-pulse">
          <Flame className="w-3 h-3 mr-1" />
          Current Arc
        </Badge>
      );
    }
    
    switch (status) {
      case 'completed':
        return <Badge variant="secondary">Completed</Badge>;
      case 'ongoing':
        return <Badge className="bg-primary/20 text-primary">Ongoing</Badge>;
      case 'upcoming':
        return <Badge variant="outline">Upcoming</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-gradient-dragon">
            Universal Timeline
          </h1>
          <p className="text-muted-foreground mt-2">Explore the history and major events of Universe 7</p>
        </div>
        {isAdmin && (
          <Button onClick={() => setEditingArc({} as TimelineArc)} className="bg-gradient-to-r from-primary to-energy hover:from-primary/90 hover:to-energy/90 animate-power-surge">
            <Calendar className="w-4 h-4 mr-2" />
            Add Arc
          </Button>
        )}
      </div>

      {/* Timeline Grid - Modern Card Layout */}
      <div className="grid grid-cols-1 gap-6">
        {arcs.map((arc, index) => (
          <Card 
            key={arc.id}
            className={`glass-card group hover:shadow-xl hover:shadow-primary/10 transition-all duration-500 hover:scale-[1.02] animate-fade-in-up ${
              arc.is_current_arc ? 'border-2 border-primary/50 shadow-lg shadow-primary/20' : ''
            }`}
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-3">
                    {getStatusIcon(arc.status || 'upcoming')}
                    <CardTitle className="text-2xl group-hover:text-primary transition-colors">
                      {arc.title}
                    </CardTitle>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {getStatusBadge(arc.status || 'upcoming', arc.is_current_arc || false)}
                    <Badge variant="outline" className="gap-1">
                      <Clock className="w-3 h-3" />
                      {arc.period}
                    </Badge>
                    {arc.start_date && (
                      <Badge variant="outline" className="gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(arc.start_date).toLocaleDateString()}
                      </Badge>
                    )}
                  </div>
                </div>
                
                {isAdmin && (
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      variant="outline"
                      className="hover:bg-primary/10"
                      onClick={() => setEditingArc(arc)}
                    >
                      Edit
                    </Button>
                    {!arc.is_current_arc && (
                      <Button 
                        size="sm"
                        className="bg-gradient-to-r from-primary to-energy"
                        onClick={() => handleSetCurrentArc(arc.id)}
                      >
                        Set Current
                      </Button>
                    )}
                    <TimelineArcActions arcId={arc.id} onDelete={fetchArcs} />
                  </div>
                )}
              </div>
            </CardHeader>

            <CardContent className="space-y-6">
              {/* Summary */}
              {arc.summary && (
                <p className="text-muted-foreground leading-relaxed">{arc.summary}</p>
              )}

              {/* Description */}
              {arc.description && (
                <div className="p-4 bg-muted/30 rounded-lg">
                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                    <Star className="w-4 h-4 text-primary" />
                    Arc Description
                  </h4>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">{arc.description}</p>
                </div>
              )}

              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex items-center gap-3 p-3 bg-muted/20 rounded-lg">
                  <Users className="w-5 h-5 text-secondary" />
                  <div>
                    <div className="text-sm text-muted-foreground">Characters</div>
                    <div className="text-lg font-bold">{arc.characters?.length || 0}</div>
                  </div>
                </div>
                
                {arc.key_events && arc.key_events.length > 0 && (
                  <div className="flex items-center gap-3 p-3 bg-muted/20 rounded-lg">
                    <Star className="w-5 h-5 text-ki" />
                    <div>
                      <div className="text-sm text-muted-foreground">Key Events</div>
                      <div className="text-lg font-bold">{arc.key_events.length}</div>
                    </div>
                  </div>
                )}
                
                {arc.power_levels_achieved && (
                  <div className="flex items-center gap-3 p-3 bg-muted/20 rounded-lg">
                    <Zap className="w-5 h-5 text-primary" />
                    <div>
                      <div className="text-sm text-muted-foreground">Power Era</div>
                      <div className="text-sm font-bold line-clamp-1">{arc.power_levels_achieved}</div>
                    </div>
                  </div>
                )}
              </div>

              {/* Key Events */}
              {arc.key_events && arc.key_events.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-semibold flex items-center gap-2">
                    <Star className="w-4 h-4 text-ki" />
                    Key Events
                  </h4>
                  <ul className="space-y-2">
                    {arc.key_events.slice(0, 5).map((event, index) => (
                      <li key={index} className="flex items-start gap-3 text-sm">
                        <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0" />
                        <span className="text-muted-foreground">{event}</span>
                      </li>
                    ))}
                    {arc.key_events.length > 5 && (
                      <li className="text-sm text-muted-foreground italic pl-5">
                        +{arc.key_events.length - 5} more events...
                      </li>
                    )}
                  </ul>
                </div>
              )}

              {/* Major Characters */}
              {arc.characters && arc.characters.length > 0 && (
                <div className="space-y-3">
                  <h4 className="font-semibold flex items-center gap-2">
                    <Users className="w-4 h-4 text-secondary" />
                    Major Characters
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {arc.characters.slice(0, 6).map((arcChar) => (
                      <div key={arcChar.id} className="flex items-center gap-2 p-2 bg-muted/20 rounded-lg hover:bg-muted/30 transition-colors">
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm truncate">{arcChar.character?.name}</div>
                          <div className="text-xs text-muted-foreground truncate">
                            {arcChar.character?.race}
                          </div>
                        </div>
                        {arcChar.role && (
                          <Badge variant="outline" className="text-xs flex-shrink-0">
                            {arcChar.role}
                          </Badge>
                        )}
                      </div>
                    ))}
                    {arc.characters.length > 6 && (
                      <div className="flex items-center justify-center p-2 bg-muted/20 rounded-lg text-sm text-muted-foreground">
                        +{arc.characters.length - 6} more
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Outcome */}
              {arc.outcome && (
                <div className="p-4 bg-secondary/10 border border-secondary/20 rounded-lg">
                  <h4 className="font-semibold mb-2 text-secondary">Outcome</h4>
                  <p className="text-sm text-muted-foreground">{arc.outcome}</p>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

{editingArc && (
  <TimelineArcEditor
    arc={editingArc.id ? editingArc : null}
    open={!!editingArc}
    onClose={() => setEditingArc(null)}
    onSuccess={() => {
      setEditingArc(null);
      fetchArcs();
    }}
  />
)}
{activeArcId && (
  <ArcLogDialog arcId={activeArcId} open={!!activeArcId} onClose={() => setActiveArcId(null)} />
)}
    </div>
  );
};

export default TimelineView;
