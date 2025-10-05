import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Plus, 
  X, 
  Globe,
  Users,
  TrendingUp
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Planet } from '@/types/database';

interface PlanetEditorProps {
  planet: Planet | null;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const PlanetEditor = ({ planet, open, onClose, onSuccess }: PlanetEditorProps) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    universe: 7,
    description: '',
    image_url: '',
    mortal_level: 0,
    population: 0,
    dominant_species: '',
    gravity: 1.0,
    climate: '',
    notable_features: ['']
  });
  const [imageFile, setImageFile] = useState<File | null>(null);

  useEffect(() => {
    if (open) {
      if (planet?.id) {
        setFormData({
          name: planet.name || '',
          universe: planet.universe || 7,
          description: planet.description || '',
          image_url: planet.image_url || '',
          mortal_level: planet.mortal_level || 0,
          population: planet.population || 0,
          dominant_species: planet.dominant_species || '',
          gravity: planet.gravity || 1.0,
          climate: planet.climate || '',
          notable_features: planet.notable_features?.length ? planet.notable_features : ['']
        });
      } else {
        resetForm();
      }
    }
  }, [planet, open]);

  const resetForm = () => {
    setFormData({
      name: '',
      universe: 7,
      description: '',
      image_url: '',
      mortal_level: 0,
      population: 0,
      dominant_species: '',
      gravity: 1.0,
      climate: '',
      notable_features: ['']
    });
    setImageFile(null);
  };

  const addNotableFeature = () => {
    setFormData(prev => ({
      ...prev,
      notable_features: [...prev.notable_features, '']
    }));
  };

  const updateNotableFeature = (index: number, value: string) => {
    setFormData(prev => ({
      ...prev,
      notable_features: prev.notable_features.map((feature, i) => i === index ? value : feature)
    }));
  };

  const removeNotableFeature = (index: number) => {
    setFormData(prev => ({
      ...prev,
      notable_features: prev.notable_features.filter((_, i) => i !== index)
    }));
  };

  const uploadImage = async (): Promise<string | null> => {
    if (!imageFile) return null;
    
    try {
      const fileExt = imageFile.name.split('.').pop();
      const fileName = `${Date.now()}.${fileExt}`;
      
      const { data, error } = await supabase.storage
        .from('planet-images')
        .upload(fileName, imageFile);
      
      if (error) throw error;
      
      const { data: { publicUrl } } = supabase.storage
        .from('planet-images')
        .getPublicUrl(fileName);
      
      return publicUrl;
    } catch (error) {
      console.error('Error uploading image:', error);
      throw error;
    }
  };

  const handleSubmit = async () => {
    if (!formData.name) {
      toast({
        title: "Validation Error",
        description: "Planet name is required",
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
      
      const planetPayload = {
        ...formData,
        image_url: imageUrl,
        notable_features: formData.notable_features.filter(feature => feature.trim() !== '')
      };
      
      if (planet?.id) {
        // Update existing planet
        const { error: updateError } = await supabase
          .from('planets')
          .update(planetPayload)
          .eq('id', planet.id);
        
        if (updateError) throw updateError;

        // Discord announcement
        try {
          await supabase.functions.invoke('discord-planet-announcement', {
            body: { name: formData.name, description: formData.description, action: 'updated' }
          });
        } catch (e) {
          console.error('Failed to send planet update announcement:', e);
        }
      } else {
        // Create new planet
        const { error: createError } = await supabase
          .from('planets')
          .insert([planetPayload]);
        
        if (createError) throw createError;

        // Discord announcement
        try {
          await supabase.functions.invoke('discord-planet-announcement', {
            body: { name: formData.name, description: formData.description, action: 'created' }
          });
        } catch (e) {
          console.error('Failed to send planet create announcement:', e);
        }
      }
      
      toast({
        title: "Success",
        description: `Planet ${planet?.id ? 'updated' : 'created'} successfully`,
      });
      
      onSuccess();
    } catch (error) {
      console.error('Error saving planet:', error);
      toast({
        title: "Error",
        description: `Failed to ${planet?.id ? 'update' : 'create'} planet`,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Globe className="w-5 h-5" />
            {planet?.id ? 'Edit Planet' : 'Add New Planet'}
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
                  <Label htmlFor="name">Planet Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g., Earth"
                  />
                </div>
                <div>
                  <Label htmlFor="universe">Universe</Label>
                  <Input
                    id="universe"
                    type="number"
                    min="1"
                    max="12"
                    value={formData.universe}
                    onChange={(e) => setFormData(prev => ({ ...prev, universe: parseInt(e.target.value) || 7 }))}
                  />
                </div>
              </div>
              
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Detailed description of the planet..."
                  rows={4}
                />
              </div>
            </CardContent>
          </Card>

          {/* Image Upload */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Planet Image</CardTitle>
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
                      <img src={formData.image_url} alt="Planet" className="h-full object-cover rounded-lg" />
                    ) : null}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Physical Properties */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Physical Properties
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="gravity">Gravity (Earth = 1.0)</Label>
                  <Input
                    id="gravity"
                    type="number"
                    step="0.1"
                    min="0"
                    value={formData.gravity}
                    onChange={(e) => setFormData(prev => ({ ...prev, gravity: parseFloat(e.target.value) || 1.0 }))}
                    placeholder="1.0"
                  />
                </div>
                <div>
                  <Label htmlFor="climate">Climate</Label>
                  <Input
                    id="climate"
                    value={formData.climate}
                    onChange={(e) => setFormData(prev => ({ ...prev, climate: e.target.value }))}
                    placeholder="e.g., Temperate, Desert, Frozen"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Civilization Data */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Users className="w-4 h-4" />
                Civilization Data
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="dominant_species">Dominant Species</Label>
                  <Input
                    id="dominant_species"
                    value={formData.dominant_species}
                    onChange={(e) => setFormData(prev => ({ ...prev, dominant_species: e.target.value }))}
                    placeholder="e.g., Human, Saiyan, Namekian"
                  />
                </div>
                <div>
                  <Label htmlFor="population">Population</Label>
                  <Input
                    id="population"
                    type="number"
                    min="0"
                    value={formData.population}
                    onChange={(e) => setFormData(prev => ({ ...prev, population: parseInt(e.target.value) || 0 }))}
                    placeholder="Total population"
                  />
                </div>
                <div>
                  <Label htmlFor="mortal_level">Mortal Level (0-10)</Label>
                  <Input
                    id="mortal_level"
                    type="number"
                    step="0.1"
                    min="0"
                    max="10"
                    value={formData.mortal_level}
                    onChange={(e) => setFormData(prev => ({ ...prev, mortal_level: parseFloat(e.target.value) || 0 }))}
                    placeholder="0.0"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Notable Features */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Notable Features</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {formData.notable_features.map((feature, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <Input
                      value={feature}
                      onChange={(e) => updateNotableFeature(index, e.target.value)}
                      placeholder={`Feature ${index + 1}...`}
                    />
                    {formData.notable_features.length > 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => removeNotableFeature(index)}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
                <Button type="button" variant="outline" onClick={addNotableFeature}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Feature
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
              {loading ? 'Saving...' : (planet?.id ? 'Update Planet' : 'Create Planet')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PlanetEditor;