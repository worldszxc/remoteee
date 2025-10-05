import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { 
  Globe, 
  Users, 
  MapPin, 
  Activity,
  Zap,
  Eye,
  Plus,
  Edit,
  TrendingUp
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Planet, Character, CharacterLocation } from '@/types/database';
import { useAdmin } from '@/hooks/useAdmin';
import { useAuth } from '@/contexts/AuthContext';
import PlanetEditor from './PlanetEditor';
import CharacterLocationManager from './CharacterLocationManager';
import { PlanetActions } from './PlanetActions';

const WorldviewSystem = () => {
  const { user } = useAuth();
  const { isAdmin } = useAdmin();
  const { toast } = useToast();
  const [planets, setPlanets] = useState<Planet[]>([]);
  const [selectedPlanet, setSelectedPlanet] = useState<Planet | null>(null);
  const [loading, setLoading] = useState(true);
  const [editingPlanet, setEditingPlanet] = useState<Planet | null>(null);
  const [showLocationManager, setShowLocationManager] = useState(false);

  useEffect(() => {
    fetchPlanets();
  }, []);

  const fetchPlanets = async () => {
    try {
      const { data, error } = await supabase
        .from('planets')
        .select(`
          *,
          characters:character_locations(
            *,
            character:characters(*)
          )
        `)
        .order('name');
      
      if (error) throw error;
      setPlanets(data || []);
    } catch (error) {
      console.error('Error fetching planets:', error);
      toast({
        title: "Error",
        description: "Failed to load planets",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateUniverseMortalLevel = () => {
    if (planets.length === 0) return 0;
    
    const totalCharacters = planets.reduce((sum, planet) => 
      sum + (planet.characters?.length || 0), 0
    );
    
    if (totalCharacters === 0) return 0;
    
    const totalPowerLevel = planets.reduce((sum, planet) => 
      sum + (planet.characters?.reduce((planetSum, charLoc) => 
        planetSum + (charLoc.character?.power_level || 0), 0
      ) || 0), 0
    );
    
    const averagePowerLevel = totalPowerLevel / totalCharacters;
    const baseCitizenPower = 5; // Average citizen power level
    const scaledLevel = Math.log10((averagePowerLevel + baseCitizenPower) / 1000) + 3;
    
    return Math.min(Math.max(scaledLevel, 0), 10);
  };

  const getMortalLevelColor = (level: number) => {
    if (level >= 8) return 'text-energy';
    if (level >= 6) return 'text-ki';
    if (level >= 4) return 'text-primary';
    if (level >= 2) return 'text-orange-500';
    return 'text-destructive';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const universeMortalLevel = calculateUniverseMortalLevel();

  // Group planets by universe
  const planetsByUniverse = planets.reduce((acc, planet) => {
    const universe = planet.universe || 7;
    if (!acc[universe]) acc[universe] = [];
    acc[universe].push(planet);
    return acc;
  }, {} as Record<number, Planet[]>);

  const universeNumbers = Object.keys(planetsByUniverse).map(Number).sort((a, b) => a - b);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-energy bg-clip-text text-transparent">
            Universal Cosmology
          </h1>
          <p className="text-muted-foreground mt-2">Explore the planets and civilizations across the multiverse</p>
        </div>
        <div className="flex gap-3">
          {user && (
            <Button onClick={() => setShowLocationManager(true)} variant="outline">
              <MapPin className="w-4 h-4 mr-2" />
              Manage Location
            </Button>
          )}
          {isAdmin && (
            <Button onClick={() => setEditingPlanet({} as Planet)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Planet
            </Button>
          )}
        </div>
      </div>

      {/* Universe Stats */}
      <Card className="border-2 border-primary/30 bg-gradient-to-r from-primary/5 to-energy/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-primary to-energy rounded-full flex items-center justify-center">
              <Activity className="w-4 h-4 text-primary-foreground" />
            </div>
            Multiverse Statistics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">{planets.length}</div>
              <div className="text-sm text-muted-foreground">Catalogued Planets</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-ki">
                {planets.reduce((sum, p) => sum + (p.characters?.length || 0), 0)}
              </div>
              <div className="text-sm text-muted-foreground">Active Characters</div>
            </div>
            <div className="text-center">
              <div className={`text-2xl font-bold ${getMortalLevelColor(universeMortalLevel)}`}>
                {universeMortalLevel.toFixed(1)}
              </div>
              <div className="text-sm text-muted-foreground">Average Mortal Level</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-energy">
                {Math.floor(planets.reduce((sum, p) => sum + (p.population || 0), 0) / 1000000000)}B
              </div>
              <div className="text-sm text-muted-foreground">Total Population</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Universes */}
      {universeNumbers.map((universeNum) => (
        <div key={universeNum} className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-energy flex items-center justify-center text-primary-foreground font-bold text-lg">
              {universeNum}
            </div>
            <div>
              <h2 className="text-2xl font-bold">Universe {universeNum}</h2>
              <p className="text-sm text-muted-foreground">
                {planetsByUniverse[universeNum].length} planets • {' '}
                {planetsByUniverse[universeNum].reduce((sum, p) => sum + (p.characters?.length || 0), 0)} characters
              </p>
            </div>
          </div>

          {/* Planets Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {planetsByUniverse[universeNum].map((planet) => (
          <Card 
            key={planet.id} 
            className="group cursor-pointer transition-all duration-300 hover:shadow-lg hover:scale-105"
            onClick={() => setSelectedPlanet(planet)}
          >
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg group-hover:text-primary transition-colors">
                  {planet.name}
                </CardTitle>
                <Badge variant="outline" className="text-xs">
                  U{planet.universe}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              {planet.image_url && (
                <div className="w-full h-32 mb-4 rounded-lg overflow-hidden bg-gradient-to-br from-primary/10 to-energy/10">
                  <img 
                    src={planet.image_url} 
                    alt={planet.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Mortal Level</span>
                  <span className={`font-bold ${getMortalLevelColor(planet.mortal_level || 0)}`}>
                    {planet.mortal_level?.toFixed(1) || 'Unknown'}
                  </span>
                </div>
                
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Characters</span>
                  <span className="font-medium">{planet.characters?.length || 0}</span>
                </div>
                
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Dominant Species</span>
                  <span className="font-medium">{planet.dominant_species || 'Unknown'}</span>
                </div>
                
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Gravity</span>
                  <span className="font-medium">{planet.gravity?.toFixed(1)}x</span>
                </div>
              </div>
              
              <p className="text-muted-foreground text-sm mt-3 line-clamp-2">
                {planet.description}
              </p>
              
              {isAdmin && (
                <div className="flex gap-2 mt-3">
                  <Button 
                    size="sm" 
                    variant="outline"
                    className="flex-1"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingPlanet(planet);
                    }}
                  >
                    <Edit className="w-3 h-3 mr-1" />
                    Edit
                  </Button>
                  <PlanetActions planetId={planet.id} onDelete={fetchPlanets} />
                </div>
              )}
            </CardContent>
          </Card>
            ))}
          </div>
        </div>
      ))}

      {/* Planet Details Dialog */}
      <Dialog open={!!selectedPlanet} onOpenChange={() => setSelectedPlanet(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center gap-3">
              <Globe className="w-6 h-6" />
              {selectedPlanet?.name}
              <Badge variant="outline">Universe {selectedPlanet?.universe}</Badge>
            </DialogTitle>
          </DialogHeader>
          
          {selectedPlanet && (
            <div className="space-y-6">
              {/* Planet Image */}
              {selectedPlanet.image_url && (
                <div className="w-full h-64 rounded-lg overflow-hidden">
                  <img 
                    src={selectedPlanet.image_url} 
                    alt={selectedPlanet.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              
              {/* Planet Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Planetary Data</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Mortal Level</span>
                      <span className={`font-bold ${getMortalLevelColor(selectedPlanet.mortal_level || 0)}`}>
                        {selectedPlanet.mortal_level?.toFixed(1) || 'Unknown'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Population</span>
                      <span className="font-medium">
                        {selectedPlanet.population?.toLocaleString() || 'Unknown'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Dominant Species</span>
                      <span className="font-medium">{selectedPlanet.dominant_species || 'Unknown'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Gravity</span>
                      <span className="font-medium">{selectedPlanet.gravity?.toFixed(1)}x Earth</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Climate</span>
                      <span className="font-medium">{selectedPlanet.climate || 'Unknown'}</span>
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Notable Features</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {selectedPlanet.notable_features && selectedPlanet.notable_features.length > 0 ? (
                      <ul className="space-y-2">
                        {selectedPlanet.notable_features.map((feature, index) => (
                          <li key={index} className="flex items-start gap-2">
                            <div className="w-1.5 h-1.5 bg-primary rounded-full mt-2" />
                            <span className="text-sm">{feature}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-muted-foreground text-sm">No notable features recorded</p>
                    )}
                  </CardContent>
                </Card>
              </div>
              
              {/* Description */}
              {selectedPlanet.description && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Description</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground whitespace-pre-wrap">{selectedPlanet.description}</p>
                  </CardContent>
                </Card>
              )}
              
              {/* Characters on Planet */}
              {selectedPlanet.characters && selectedPlanet.characters.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      Characters Currently on {selectedPlanet.name} ({selectedPlanet.characters.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {selectedPlanet.characters.map((charLoc) => (
                        <Card key={charLoc.id} className="p-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="font-medium">{charLoc.character?.name}</h4>
                              <p className="text-sm text-muted-foreground">
                                {charLoc.character?.race} • PL: {charLoc.character?.power_level?.toLocaleString()}
                              </p>
                              {charLoc.location_details && (
                                <p className="text-xs text-muted-foreground mt-1">
                                  📍 {charLoc.location_details}
                                </p>
                              )}
                            </div>
                            <Badge 
                              variant="outline" 
                              className={`text-xs ${
                                charLoc.character?.alignment === 'Hero' ? 'border-ki text-ki' :
                                charLoc.character?.alignment === 'Villain' ? 'border-destructive text-destructive' :
                                'border-muted-foreground text-muted-foreground'
                              }`}
                            >
                              {charLoc.character?.alignment}
                            </Badge>
                          </div>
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

      {/* Planet Editor Dialog */}
      {editingPlanet && (
        <PlanetEditor
          planet={editingPlanet.id ? editingPlanet : null}
          open={!!editingPlanet}
          onClose={() => setEditingPlanet(null)}
          onSuccess={() => {
            setEditingPlanet(null);
            fetchPlanets();
          }}
        />
      )}

      {/* Character Location Manager */}
      {showLocationManager && (
        <CharacterLocationManager
          open={showLocationManager}
          onClose={() => setShowLocationManager(false)}
          onSuccess={() => {
            setShowLocationManager(false);
            fetchPlanets();
          }}
          planets={planets}
        />
      )}
    </div>
  );
};

export default WorldviewSystem;