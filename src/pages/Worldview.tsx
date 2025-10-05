import { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { 
  Globe, 
  Users, 
  MapPin, 
  Activity,
  Plus,
  Edit,
  Star
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Planet, Character, CharacterLocation } from '@/types/database';
import { useAdmin } from '@/hooks/useAdmin';
import { useAuth } from '@/contexts/AuthContext';
import { formatPowerLevel } from '@/lib/powerLevel';
import PlanetEditor from '@/components/worldview/PlanetEditor';
import CharacterLocationManager from '@/components/worldview/CharacterLocationManager';
import { PlanetActions } from '@/components/worldview/PlanetActions';

const Worldview = () => {
  const { user } = useAuth();
  const { isAdmin } = useAdmin();
  const { toast } = useToast();
  const [planets, setPlanets] = useState<Planet[]>([]);
  const [selectedPlanet, setSelectedPlanet] = useState<Planet | null>(null);
  const [loading, setLoading] = useState(true);
  const [editingPlanet, setEditingPlanet] = useState<Planet | null>(null);
  const [showLocationManager, setShowLocationManager] = useState(false);
  const [selectedUniverse, setSelectedUniverse] = useState<number>(7);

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

  const getMortalLevelColor = (level: number) => {
    if (level >= 8) return 'text-energy';
    if (level >= 6) return 'text-ki';
    if (level >= 4) return 'text-primary';
    if (level >= 2) return 'text-orange-500';
    return 'text-destructive';
  };

  const calculateUniverseMortalLevel = (universeNum: number) => {
    const universePlanets = planets.filter(p => p.universe === universeNum);
    if (universePlanets.length === 0) return 0;
    
    // Count all characters with locations in this universe
    const allCharacters = universePlanets.flatMap(p => p.characters || []);
    const totalCharacters = allCharacters.length;
    
    if (totalCharacters === 0) return 0;
    
    // Sum all character power levels
    const totalPowerLevel = allCharacters.reduce((sum, charLoc) => 
      sum + (charLoc.character?.power_level || 0), 0
    );
    
    const averagePowerLevel = totalPowerLevel / totalCharacters;
    const baseCitizenPower = 5;
    const scaledLevel = Math.log10((averagePowerLevel + baseCitizenPower) / 1000) + 3;
    
    return Math.min(Math.max(scaledLevel, 0), 10);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const planetsByUniverse = planets.reduce((acc, planet) => {
    const universe = planet.universe || 7;
    if (!acc[universe]) acc[universe] = [];
    acc[universe].push(planet);
    return acc;
  }, {} as Record<number, Planet[]>);

  const universeNumbers = Object.keys(planetsByUniverse).map(Number).sort((a, b) => a - b);
  const godInfo = selectedUniverse === 7 ? "The Universe where the main story takes place, vast things inside of it remain a mystery..." : `Universe ${selectedUniverse}`;

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="text-center space-y-4 relative">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-energy/10 to-ki/10 blur-3xl -z-10 animate-pulse" />
        <h1 className="text-5xl font-bold bg-gradient-to-r from-primary via-energy to-ki bg-clip-text text-transparent animate-gradient-shift bg-[length:200%_auto]">
          Worldview
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          The universes, and planets that are present in DBD:Z, some things are still left unexplored...
        </p>
      </div>

      {/* Admin Controls */}
      {(user || isAdmin) && (
        <div className="flex justify-end gap-3">
          {user && (
            <Button onClick={() => setShowLocationManager(true)} variant="outline">
              <MapPin className="w-4 h-4 mr-2" />
              Manage Location
            </Button>
          )}
          {isAdmin && (
            <Button onClick={() => setEditingPlanet({} as Planet)} className="bg-gradient-to-r from-primary to-energy hover:from-primary/90 hover:to-energy/90">
              <Plus className="w-4 h-4 mr-2" />
              Add Planet
            </Button>
          )}
        </div>
      )}

      {/* Universe Tabs */}
      <Tabs value={selectedUniverse.toString()} onValueChange={(v) => setSelectedUniverse(parseInt(v))} className="w-full">
        <TabsList className="grid w-full max-w-2xl mx-auto" style={{ gridTemplateColumns: `repeat(${universeNumbers.length}, 1fr)` }}>
          {universeNumbers.map((num) => (
            <TabsTrigger 
              key={num} 
              value={num.toString()}
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-energy"
            >
              Universe {num}
            </TabsTrigger>
          ))}
        </TabsList>

        {universeNumbers.map((universeNum) => {
          const universeMortalLevel = calculateUniverseMortalLevel(universeNum);
          const universePlanets = planetsByUniverse[universeNum] || [];
          
          return (
            <TabsContent key={universeNum} value={universeNum.toString()} className="space-y-6 mt-8">
              {/* Universe Header Card */}
              <Card className="border-2 border-primary/30 bg-gradient-to-r from-primary/5 to-energy/5 shadow-lg">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-energy flex items-center justify-center">
                        <Star className="w-8 h-8 text-primary-foreground" />
                      </div>
                      <div>
                        <CardTitle className="text-3xl">Universe {universeNum}</CardTitle>
                        <p className="text-sm text-muted-foreground mt-1">{godInfo}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`text-4xl font-bold ${getMortalLevelColor(universeMortalLevel)}`}>
                        {universeMortalLevel.toFixed(2)}
                      </div>
                      <div className="text-sm text-muted-foreground">Mortal Level</div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="flex items-center gap-2">
                      <Globe className="w-5 h-5 text-primary" />
                      <div>
                        <div className="text-2xl font-bold">{universePlanets.length}</div>
                        <div className="text-sm text-muted-foreground">Planets</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="w-5 h-5 text-ki" />
                      <div>
                        <div className="text-2xl font-bold">
                          {universePlanets.reduce((sum, p) => sum + (p.characters?.length || 0), 0)}
                        </div>
                        <div className="text-sm text-muted-foreground">Characters</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Activity className="w-5 h-5 text-energy" />
                      <div>
                        <div className="text-2xl font-bold">
                          {Math.floor(universePlanets.reduce((sum, p) => sum + (p.population || 0), 0) / 1000000000)}B
                        </div>
                        <div className="text-sm text-muted-foreground">Population</div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Planets Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {universePlanets.map((planet) => (
                  <Card 
                    key={planet.id} 
                    className="group cursor-pointer transition-all duration-300 hover:shadow-lg hover:shadow-primary/20 hover:scale-105 border-primary/20 hover:border-primary/40"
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
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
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
                          <span className="font-medium truncate ml-2">{planet.dominant_species || 'Unknown'}</span>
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
                        <div className="flex gap-2 mt-4">
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="flex-1 hover:bg-primary/10"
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
            </TabsContent>
          );
        })}
      </Tabs>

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
              {selectedPlanet.image_url && (
                <div className="w-full h-64 rounded-lg overflow-hidden">
                  <img 
                    src={selectedPlanet.image_url} 
                    alt={selectedPlanet.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              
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
                                {charLoc.character?.race} • {formatPowerLevel(charLoc.character?.power_level || 0).formatted}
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

export default Worldview;
