import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Plus, 
  X, 
  Upload,
  Users,
  Calendar,
  Zap
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { TimelineArc, Character } from '@/types/database';

interface TimelineArcEditorProps {
  arc: TimelineArc | null;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const TimelineArcEditor = ({ arc, open, onClose, onSuccess }: TimelineArcEditorProps) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [formData, setFormData] = useState({
    title: '',
    period: '',
    description: '',
    summary: '',
    key_events: [''],
    outcome: '',
    power_levels_achieved: '',
    is_current_arc: false,
    status: 'upcoming' as 'upcoming' | 'ongoing' | 'completed',
    display_order: 0,
    start_date: '',
    end_date: '',
    image_url: ''
  });
  const [selectedCharacters, setSelectedCharacters] = useState<{character_id: string, role: string}[]>([]);
  const [imageFile, setImageFile] = useState<File | null>(null);

  useEffect(() => {
    if (open) {
      fetchCharacters();
      if (arc?.id) {
        loadArcData();
      } else {
        resetForm();
      }
    }
  }, [arc, open]);

  const fetchCharacters = async () => {
    try {
      const { data, error } = await supabase
        .from('characters')
        .select('*')
        .eq('approved', true)
        .order('name');
      
      if (error) throw error;
      setCharacters(data || []);
    } catch (error) {
      console.error('Error fetching characters:', error);
    }
  };

  const loadArcData = async () => {
    if (!arc?.id) return;
    
    try {
      const { data: arcData, error: arcError } = await supabase
        .from('timeline_arcs')
        .select(`
          *,
          characters:timeline_arc_characters(character_id, role)
        `)
        .eq('id', arc.id)
        .single();
      
      if (arcError) throw arcError;
      
      setFormData({
        title: arcData.title || '',
        period: arcData.period || '',
        description: arcData.description || '',
        summary: arcData.summary || '',
        key_events: arcData.key_events || [''],
        outcome: arcData.outcome || '',
        power_levels_achieved: arcData.power_levels_achieved || '',
        is_current_arc: arcData.is_current_arc || false,
        status: arcData.status || 'upcoming',
        display_order: arcData.display_order || 0,
        start_date: arcData.start_date || '',
        end_date: arcData.end_date || '',
        image_url: arcData.image_url || ''
      });
      
      setSelectedCharacters(arcData.characters?.map((c: any) => ({
        character_id: c.character_id,
        role: c.role || 'participant'
      })) || []);
    } catch (error) {
      console.error('Error loading arc data:', error);
      toast({
        title: "Error",
        description: "Failed to load arc data",
        variant: "destructive"
      });
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      period: '',
      description: '',
      summary: '',
      key_events: [''],
      outcome: '',
      power_levels_achieved: '',
      is_current_arc: false,
      status: 'upcoming',
      display_order: 0,
      start_date: '',
      end_date: '',
      image_url: ''
    });
    setSelectedCharacters([]);
    setImageFile(null);
  };

  const addKeyEvent = () => {
    setFormData(prev => ({
      ...prev,
      key_events: [...prev.key_events, '']
    }));
  };

  const updateKeyEvent = (index: number, value: string) => {
    setFormData(prev => ({
      ...prev,
      key_events: prev.key_events.map((event, i) => i === index ? value : event)
    }));
  };

  const removeKeyEvent = (index: number) => {
    setFormData(prev => ({
      ...prev,
      key_events: prev.key_events.filter((_, i) => i !== index)
    }));
  };

  const addCharacter = () => {
    setSelectedCharacters(prev => [...prev, { character_id: '', role: 'participant' }]);
  };

  const updateCharacter = (index: number, field: 'character_id' | 'role', value: string) => {
    setSelectedCharacters(prev => prev.map((char, i) => 
      i === index ? { ...char, [field]: value } : char
    ));
  };

  const removeCharacter = (index: number) => {
    setSelectedCharacters(prev => prev.filter((_, i) => i !== index));
  };

  const uploadImage = async (): Promise<string | null> => {
    if (!imageFile) return null;
    
    try {
      const fileExt = imageFile.name.split('.').pop();
      const fileName = `${Date.now()}.${fileExt}`;
      
      const { data, error } = await supabase.storage
        .from('timeline-images')
        .upload(fileName, imageFile);
      
      if (error) throw error;
      
      const { data: { publicUrl } } = supabase.storage
        .from('timeline-images')
        .getPublicUrl(fileName);
      
      return publicUrl;
    } catch (error) {
      console.error('Error uploading image:', error);
      throw error;
    }
  };

  const handleSubmit = async () => {
    if (!formData.title || !formData.period) {
      toast({
        title: "Validation Error",
        description: "Title and period are required",
        variant: "destructive"
      });
      return;
    }
    
    setLoading(true);
    try {
      let imageUrl = formData.image_url;
      
      if (imageFile) {
        imageUrl = await uploadImage();
      }
      
      const arcPayload = {
        title: formData.title,
        period: formData.period,
        description: formData.description || '',
        summary: formData.summary || '',
        key_events: formData.key_events.filter(event => event.trim() !== ''),
        outcome: formData.outcome || '',
        power_levels_achieved: formData.power_levels_achieved || '',
        is_current_arc: formData.is_current_arc,
        status: formData.status,
        display_order: formData.display_order,
        start_date: formData.start_date || null,
        end_date: formData.end_date || null,
        image_url: imageUrl || null
      };
      
      let arcId = arc?.id;
      const isNewArc = !arcId;
      
      if (arcId) {
        // Update existing arc
        const { error: updateError } = await supabase
          .from('timeline_arcs')
          .update(arcPayload)
          .eq('id', arcId);
        
        if (updateError) throw updateError;

        // Send Discord notification for arc edits
        try {
          await supabase.functions.invoke('discord-arc-announcement', {
            body: {
              arcTitle: `[UPDATED] ${formData.title}`,
              arcPeriod: formData.period,
              arcDescription: `This arc has been updated. ${formData.description}`
            }
          });
        } catch (notifError) {
          console.error('Failed to send Discord edit announcement:', notifError);
        }
        // Also notify via arc-notification (edit)
        try {
          await supabase.functions.invoke('discord-arc-notification', {
            body: {
              arcTitle: formData.title,
              arcPeriod: formData.period,
              arcDescription: formData.description,
              notificationType: 'edit'
            }
          });
        } catch (e) {
          console.error('Failed to invoke arc-notification (edit):', e);
        }
      } else {
        // Create new arc
        const { data: newArc, error: createError } = await supabase
          .from('timeline_arcs')
          .insert([arcPayload])
          .select()
          .single();
        
        if (createError) throw createError;
        arcId = newArc.id;
        
        // Send Discord announcement for new arcs
        try {
          await supabase.functions.invoke('discord-arc-announcement', {
            body: {
              arcTitle: formData.title,
              arcPeriod: formData.period,
              arcDescription: formData.description
            }
          });
        } catch (notifError) {
          console.error('Failed to send Discord announcement:', notifError);
        }
        // Also notify via arc-notification (new)
        try {
          await supabase.functions.invoke('discord-arc-notification', {
            body: {
              arcTitle: formData.title,
              arcPeriod: formData.period,
              arcDescription: formData.description,
              notificationType: 'edit'
            }
          });
        } catch (e) {
          console.error('Failed to invoke arc-notification (new):', e);
        }
      }
      
      // Update arc characters
      if (arcId) {
        // Delete existing character associations
        await supabase
          .from('timeline_arc_characters')
          .delete()
          .eq('arc_id', arcId);
        
        // Insert new character associations
        const characterPayload = selectedCharacters
          .filter(char => char.character_id)
          .map(char => ({
            arc_id: arcId,
            character_id: char.character_id,
            role: char.role
          }));
        
        if (characterPayload.length > 0) {
          const { error: characterError } = await supabase
            .from('timeline_arc_characters')
            .insert(characterPayload);
          
          if (characterError) throw characterError;
        }
      }
      
      toast({
        title: "Success",
        description: `Arc ${arc?.id ? 'updated' : 'created'} successfully`,
      });
      
      onSuccess();
    } catch (error) {
      console.error('Error saving arc:', error);
      toast({
        title: "Error",
        description: `Failed to ${arc?.id ? 'update' : 'create'} arc`,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            {arc?.id ? 'Edit Timeline Arc' : 'Create New Timeline Arc'}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Basic Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="title">Arc Title</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g., Saiyan Saga"
                  />
                </div>
                <div>
                  <Label htmlFor="period">Time Period</Label>
                  <Input
                    id="period"
                    value={formData.period}
                    onChange={(e) => setFormData(prev => ({ ...prev, period: e.target.value }))}
                    placeholder="e.g., Age 761"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="start_date">Start Date</Label>
                  <Input
                    id="start_date"
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData(prev => ({ ...prev, start_date: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="end_date">End Date</Label>
                  <Input
                    id="end_date"
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData(prev => ({ ...prev, end_date: e.target.value }))}
                  />
                </div>
              <div>
                <Label htmlFor="arc-status">Arc Status</Label>
                <Select value={formData.status} onValueChange={(value: 'upcoming' | 'ongoing' | 'completed') => setFormData(prev => ({ ...prev, status: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="upcoming">Upcoming</SelectItem>
                    <SelectItem value="ongoing">Ongoing</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="display_order">Display Order</Label>
                <Input
                  id="display_order"
                  type="number"
                  value={formData.display_order}
                  onChange={(e) => setFormData(prev => ({ ...prev, display_order: parseInt(e.target.value) || 0 }))}
                />
              </div>
            </div>
              
              <div className="flex items-center space-x-2">
                <Switch
                  id="is_current_arc"
                  checked={formData.is_current_arc}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_current_arc: checked }))}
                />
                <Label htmlFor="is_current_arc">Set as Current Arc</Label>
              </div>
            </CardContent>
          </Card>

          {/* Image Upload */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Arc Image</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="image">Upload Image</Label>
                  <Input
                    id="image"
                    type="file"
                    accept="image/*"
                    onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                  />
                </div>
                {(formData.image_url || imageFile) && (
                  <div className="w-full h-32 bg-muted rounded-lg flex items-center justify-center">
                    {imageFile ? (
                      <span className="text-sm text-muted-foreground">New image selected: {imageFile.name}</span>
                    ) : formData.image_url ? (
                      <img src={formData.image_url} alt="Arc" className="h-full object-cover rounded-lg" />
                    ) : null}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Content */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Arc Content</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="summary">Summary</Label>
                <Textarea
                  id="summary"
                  value={formData.summary}
                  onChange={(e) => setFormData(prev => ({ ...prev, summary: e.target.value }))}
                  placeholder="Brief summary of the arc..."
                  rows={3}
                />
              </div>
              
              <div>
                <Label htmlFor="description">Detailed Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Detailed description of events and storyline..."
                  rows={6}
                />
              </div>
              
              <div>
                <Label htmlFor="outcome">Outcome</Label>
                <Textarea
                  id="outcome"
                  value={formData.outcome}
                  onChange={(e) => setFormData(prev => ({ ...prev, outcome: e.target.value }))}
                  placeholder="How the arc concluded..."
                  rows={3}
                />
              </div>
              
              <div>
                <Label htmlFor="power_levels">Power Levels Achieved</Label>
                <Input
                  id="power_levels"
                  value={formData.power_levels_achieved}
                  onChange={(e) => setFormData(prev => ({ ...prev, power_levels_achieved: e.target.value }))}
                  placeholder="e.g., Vegeta: 18,000 | Goku: 8,000 (Kaio-ken x4: 32,000)"
                />
              </div>
            </CardContent>
          </Card>

          {/* Key Events */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Zap className="w-4 h-4" />
                Key Events
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {formData.key_events.map((event, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <Input
                      value={event}
                      onChange={(e) => updateKeyEvent(index, e.target.value)}
                      placeholder={`Event ${index + 1}...`}
                    />
                    {formData.key_events.length > 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => removeKeyEvent(index)}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
                <Button type="button" variant="outline" onClick={addKeyEvent}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Event
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Characters Involved */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Users className="w-4 h-4" />
                Characters Involved
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {selectedCharacters.map((char, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <Select
                      value={char.character_id}
                      onValueChange={(value) => updateCharacter(index, 'character_id', value)}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Select character..." />
                      </SelectTrigger>
                      <SelectContent>
                        {characters.map((character) => (
                          <SelectItem key={character.id} value={character.id}>
                            {character.name} ({character.race})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    <Select
                      value={char.role}
                      onValueChange={(value) => updateCharacter(index, 'role', value)}
                    >
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="major">Major</SelectItem>
                        <SelectItem value="supporting">Supporting</SelectItem>
                        <SelectItem value="minor">Minor</SelectItem>
                        <SelectItem value="participant">Participant</SelectItem>
                      </SelectContent>
                    </Select>
                    
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => removeCharacter(index)}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                <Button type="button" variant="outline" onClick={addCharacter}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Character
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={loading}>
              {loading ? 'Saving...' : (arc?.id ? 'Update Arc' : 'Create Arc')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TimelineArcEditor;