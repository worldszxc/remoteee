import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card } from '@/components/ui/card';
import { Plus, Trash2, Save } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Character } from '@/types/database';
import { CharacterImageUpload } from './CharacterImageUpload';

interface CharacterArcUpdateProps {
  character: Character;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface TechniqueEntry {
  name: string;
  description: string;
  type: string;
  image_url?: string;
}

interface AbilityEntry {
  name: string;
  description: string;
  image_url?: string;
}

export function CharacterArcUpdate({ character, open, onClose, onSuccess }: CharacterArcUpdateProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [label, setLabel] = useState('');
  
  const [formData, setFormData] = useState({
    powerLevel: character.power_level,
    currentLocation: character.current_location || '',
    status: character.status,
    appearance: character.appearance || '',
    personality: character.personality || '',
    backstory: character.backstory || '',
    extraNotes: character.extra_notes || '',
    characterImageUrl: character.character_image_url || '',
  });

  const [newTechniques, setNewTechniques] = useState<TechniqueEntry[]>([]);
  const [newAbilities, setNewAbilities] = useState<AbilityEntry[]>([]);

  const addTechnique = () => {
    setNewTechniques([...newTechniques, { name: '', description: '', type: 'Offensive', image_url: '' }]);
  };

  const removeTechnique = (index: number) => {
    setNewTechniques(newTechniques.filter((_, i) => i !== index));
  };

  const updateTechnique = (index: number, field: keyof TechniqueEntry, value: string) => {
    setNewTechniques(newTechniques.map((tech, i) => i === index ? { ...tech, [field]: value } : tech));
  };

  const addAbility = () => {
    setNewAbilities([...newAbilities, { name: '', description: '', image_url: '' }]);
  };

  const removeAbility = (index: number) => {
    setNewAbilities(newAbilities.filter((_, i) => i !== index));
  };

  const updateAbility = (index: number, field: keyof AbilityEntry, value: string) => {
    setNewAbilities(newAbilities.map((ability, i) => i === index ? { ...ability, [field]: value } : ability));
  };

  const handleSubmit = async () => {
    if (!label.trim()) {
      toast({
        title: "Label Required",
        description: "Please provide a label for this arc update (e.g., 'Post-Tournament of Power')",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      // Save iteration snapshot
      const iterationData = {
        character_id: character.id,
        label: label,
        data: JSON.parse(JSON.stringify({
          ...formData,
          techniques: newTechniques.filter(t => t.name),
          abilities: newAbilities.filter(a => a.name),
          timestamp: new Date().toISOString()
        }))
      };

      const { error: iterationError } = await supabase
        .from('character_iterations')
        .insert([iterationData]);

      if (iterationError) throw iterationError;

      // Update character
      const { error: updateError } = await supabase
        .from('characters')
        .update({
          power_level: formData.powerLevel,
          current_location: formData.currentLocation,
          status: formData.status,
          appearance: formData.appearance,
          personality: formData.personality,
          backstory: formData.backstory,
          extra_notes: formData.extraNotes,
          character_image_url: formData.characterImageUrl,
          updated_at: new Date().toISOString()
        })
        .eq('id', character.id);

      if (updateError) throw updateError;

      // Add new techniques
      if (newTechniques.length > 0) {
        const validTechniques = newTechniques.filter(t => t.name.trim());
        if (validTechniques.length > 0) {
          const { error: techError } = await supabase
            .from('techniques')
            .insert(validTechniques.map(tech => ({
              character_id: character.id,
              name: tech.name,
              type: tech.type,
              description: tech.description,
              image_url: tech.image_url
            })));
          if (techError) throw techError;
        }
      }

      // Add new abilities
      if (newAbilities.length > 0) {
        const validAbilities = newAbilities.filter(a => a.name.trim());
        if (validAbilities.length > 0) {
          const { error: abilityError } = await supabase
            .from('abilities')
            .insert(validAbilities.map(ability => ({
              character_id: character.id,
              name: ability.name,
              description: ability.description,
              image_url: ability.image_url
            })));
          if (abilityError) throw abilityError;
        }
      }

      toast({
        title: "Character Updated!",
        description: "Your character has been updated for the new arc.",
      });

      onSuccess();
    } catch (error) {
      console.error('Error updating character:', error);
      toast({
        title: "Error",
        description: "Failed to update character",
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
          <DialogTitle>Update {character.name} for New Arc</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Arc Label */}
          <div>
            <Label htmlFor="arcLabel">Arc/Update Label *</Label>
            <Input
              id="arcLabel"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g., Post-Tournament of Power, After Training Arc"
            />
          </div>

          {/* Basic Updates */}
          <Card className="p-4 space-y-4">
            <h3 className="font-semibold">Character Updates</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="powerLevel">Power Level</Label>
                <Input
                  id="powerLevel"
                  type="number"
                  value={formData.powerLevel}
                  onChange={(e) => setFormData({ ...formData, powerLevel: parseInt(e.target.value) })}
                />
              </div>

              <div>
                <Label htmlFor="location">Current Location</Label>
                <Input
                  id="location"
                  value={formData.currentLocation}
                  onChange={(e) => setFormData({ ...formData, currentLocation: e.target.value })}
                />
              </div>

              <div>
                <Label htmlFor="status">Status</Label>
                <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Alive">Alive</SelectItem>
                    <SelectItem value="Deceased">Deceased</SelectItem>
                    <SelectItem value="Missing">Missing</SelectItem>
                    <SelectItem value="Unknown">Unknown</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="appearance">Appearance Changes</Label>
              <Textarea
                id="appearance"
                value={formData.appearance}
                onChange={(e) => setFormData({ ...formData, appearance: e.target.value })}
                placeholder="Describe any appearance changes..."
                rows={2}
              />
            </div>

            <div>
              <Label htmlFor="backstory">Backstory Updates</Label>
              <Textarea
                id="backstory"
                value={formData.backstory}
                onChange={(e) => setFormData({ ...formData, backstory: e.target.value })}
                placeholder="Add to the character's story..."
                rows={3}
              />
            </div>

            <div>
              <Label>Updated Character Image (Optional)</Label>
              <CharacterImageUpload
                onImageUpload={(url) => setFormData({ ...formData, characterImageUrl: url })}
                currentImage={formData.characterImageUrl}
                bucketName="character-images"
                maxFiles={1}
              />
            </div>
          </Card>

          {/* New Techniques */}
          <Card className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Add New Techniques</h3>
              <Button type="button" variant="outline" size="sm" onClick={addTechnique}>
                <Plus className="w-4 h-4 mr-2" />
                Add Technique
              </Button>
            </div>

            <div className="space-y-3">
              {newTechniques.map((tech, index) => (
                <Card key={index} className="p-3">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-medium">New Technique {index + 1}</h4>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeTechnique(index)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        value={tech.name}
                        onChange={(e) => updateTechnique(index, 'name', e.target.value)}
                        placeholder="Technique name"
                      />
                      <Select
                        value={tech.type}
                        onValueChange={(value) => updateTechnique(index, 'type', value)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Offensive">Offensive</SelectItem>
                          <SelectItem value="Defensive">Defensive</SelectItem>
                          <SelectItem value="Support">Support</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <Textarea
                      value={tech.description}
                      onChange={(e) => updateTechnique(index, 'description', e.target.value)}
                      placeholder="Description..."
                      rows={2}
                    />

                    <CharacterImageUpload
                      onImageUpload={(url) => updateTechnique(index, 'image_url', url)}
                      currentImage={tech.image_url}
                      bucketName="character-images"
                      maxFiles={1}
                    />
                  </div>
                </Card>
              ))}
            </div>
          </Card>

          {/* New Abilities */}
          <Card className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Add New Abilities</h3>
              <Button type="button" variant="outline" size="sm" onClick={addAbility}>
                <Plus className="w-4 h-4 mr-2" />
                Add Ability
              </Button>
            </div>

            <div className="space-y-3">
              {newAbilities.map((ability, index) => (
                <Card key={index} className="p-3">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-medium">New Ability {index + 1}</h4>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeAbility(index)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>

                    <Input
                      value={ability.name}
                      onChange={(e) => updateAbility(index, 'name', e.target.value)}
                      placeholder="Ability name"
                    />

                    <Textarea
                      value={ability.description}
                      onChange={(e) => updateAbility(index, 'description', e.target.value)}
                      placeholder="Description..."
                      rows={2}
                    />

                    <CharacterImageUpload
                      onImageUpload={(url) => updateAbility(index, 'image_url', url)}
                      currentImage={ability.image_url}
                      bucketName="character-images"
                      maxFiles={1}
                    />
                  </div>
                </Card>
              ))}
            </div>
          </Card>

          {/* Actions */}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={loading}>
              {loading ? (
                <>
                  <Save className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save Arc Update
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
