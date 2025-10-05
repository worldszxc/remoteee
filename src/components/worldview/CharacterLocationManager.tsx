import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  MapPin,
  Calendar,
  User
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Planet, Character, CharacterLocation } from '@/types/database';
import { useAuth } from '@/contexts/AuthContext';
import { useAdmin } from '@/hooks/useAdmin';

interface CharacterLocationManagerProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  planets: Planet[];
}

const CharacterLocationManager = ({ open, onClose, onSuccess, planets }: CharacterLocationManagerProps) => {
  const { user } = useAuth();
  const { isAdmin } = useAdmin();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [currentLocation, setCurrentLocation] = useState<CharacterLocation | null>(null);
  const [formData, setFormData] = useState({
    character_id: '',
    planet_id: '',
    location_details: '',
    arrival_date: ''
  });

  useEffect(() => {
    if (open) {
      fetchCharacters();
      if (user) {
        fetchCurrentLocation();
      }
    }
  }, [open, user]);

  const fetchCharacters = async () => {
    try {
      let query = supabase
        .from('characters')
        .select('*')
        .eq('approved', true)
        .order('name');

      // If not admin, only show user's characters
      if (!isAdmin && user) {
        query = query.eq('user_id', user.id);
      }

      const { data, error } = await query;
      
      if (error) throw error;
      setCharacters(data || []);
    } catch (error) {
      console.error('Error fetching characters:', error);
    }
  };

  const fetchCurrentLocation = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('character_locations')
        .select(`
          *,
          character:characters(*),
          planet:planets(*)
        `)
        .eq('character.user_id', user.id)
        .single();
      
      if (error && error.code !== 'PGRST116') {
        throw error;
      }
      
      setCurrentLocation(data);
      
      if (data) {
        setFormData({
          character_id: data.character_id,
          planet_id: data.planet_id,
          location_details: data.location_details || '',
          arrival_date: data.arrival_date || ''
        });
      }
    } catch (error) {
      console.error('Error fetching current location:', error);
    }
  };

  const handleSubmit = async () => {
    if (!formData.character_id || !formData.planet_id) {
      toast({
        title: "Validation Error",
        description: "Please select both a character and planet",
        variant: "destructive"
      });
      return;
    }

    // Check if user owns the character (unless admin)
    if (!isAdmin) {
      const selectedCharacter = characters.find(c => c.id === formData.character_id);
      if (!selectedCharacter || selectedCharacter.user_id !== user?.id) {
        toast({
          title: "Permission Error",
          description: "You can only manage locations for your own characters",
          variant: "destructive"
        });
        return;
      }
    }
    
    setLoading(true);
    try {
      const locationPayload = {
        character_id: formData.character_id,
        planet_id: formData.planet_id,
        location_details: formData.location_details || null,
        arrival_date: formData.arrival_date || null
      };
      
      if (currentLocation) {
        // Update existing location
        const { error: updateError } = await supabase
          .from('character_locations')
          .update(locationPayload)
          .eq('id', currentLocation.id);
        
        if (updateError) throw updateError;
      } else {
        // Create new location
        const { error: createError } = await supabase
          .from('character_locations')
          .insert([locationPayload]);
        
        if (createError) throw createError;
      }
      
      toast({
        title: "Success",
        description: "Character location updated successfully",
      });
      
      onSuccess();
    } catch (error) {
      console.error('Error saving location:', error);
      toast({
        title: "Error",
        description: "Failed to update character location",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const removeLocation = async () => {
    if (!currentLocation) return;
    
    setLoading(true);
    try {
      const { error } = await supabase
        .from('character_locations')
        .delete()
        .eq('id', currentLocation.id);
      
      if (error) throw error;
      
      toast({
        title: "Success",
        description: "Character location removed successfully",
      });
      
      onSuccess();
    } catch (error) {
      console.error('Error removing location:', error);
      toast({
        title: "Error",
        description: "Failed to remove character location",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="w-5 h-5" />
            Manage Character Location
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Current Location Display */}
          {currentLocation && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Current Location
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Character:</span>
                    <span className="font-medium">{currentLocation.character?.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Planet:</span>
                    <span className="font-medium">{currentLocation.planet?.name}</span>
                  </div>
                  {currentLocation.location_details && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Specific Location:</span>
                      <span className="font-medium">{currentLocation.location_details}</span>
                    </div>
                  )}
                  {currentLocation.arrival_date && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Arrived:</span>
                      <span className="font-medium">
                        {new Date(currentLocation.arrival_date).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Location Form */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                {currentLocation ? 'Update Location' : 'Set Location'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="character_id">Character</Label>
                <Select 
                  value={formData.character_id} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, character_id: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select character..." />
                  </SelectTrigger>
                  <SelectContent>
                    {characters.map((character) => (
                      <SelectItem key={character.id} value={character.id}>
                        {character.name} ({character.race})
                        {!isAdmin && character.user_id === user?.id && ' - Yours'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="planet_id">Planet</Label>
                <Select 
                  value={formData.planet_id} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, planet_id: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select planet..." />
                  </SelectTrigger>
                  <SelectContent>
                    {planets.map((planet) => (
                      <SelectItem key={planet.id} value={planet.id}>
                        {planet.name} (Universe {planet.universe})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="location_details">Specific Location (Optional)</Label>
                <Input
                  id="location_details"
                  value={formData.location_details}
                  onChange={(e) => setFormData(prev => ({ ...prev, location_details: e.target.value }))}
                  placeholder="e.g., West City, Capsule Corp, etc."
                />
              </div>

              <div>
                <Label htmlFor="arrival_date">Arrival Date (Optional)</Label>
                <Input
                  id="arrival_date"
                  type="date"
                  value={formData.arrival_date}
                  onChange={(e) => setFormData(prev => ({ ...prev, arrival_date: e.target.value }))}
                />
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex justify-end gap-3">
            {currentLocation && (
              <Button 
                variant="destructive" 
                onClick={removeLocation} 
                disabled={loading}
              >
                Remove Location
              </Button>
            )}
            <Button variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={loading}>
              {loading ? 'Saving...' : (currentLocation ? 'Update Location' : 'Set Location')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CharacterLocationManager;