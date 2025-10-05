import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2, Save, Upload } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { CharacterImageUpload } from './CharacterImageUpload';
import { useAdminSettings } from '@/hooks/useAdminSettings';
import { parsePowerLevelInput, formatPowerLevel, convertToPLi, convertToMPLi } from '@/lib/powerLevel';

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

const OcSubmissionForm = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { settings } = useAdminSettings();
  const [planets, setPlanets] = useState<any[]>([]);
  const [powerLevelUnit, setPowerLevelUnit] = useState<'PLi' | 'PL' | 'MPLi'>('PL');

  const [formData, setFormData] = useState({
    name: '',
    race: '',
    powerLevel: 1000,
    alignment: 'Neutral',
    status: 'Alive',
    currentLocation: '',
    personality: '',
    backstory: '',
    appearance: '',
    extraNotes: '',
    
    characterImageUrl: '',
    
    // Custom race fields
    customRaceDetails: '',
    customRaceImageUrl: '',
    
    // New fields
    isCanon: false,
    hybridRace1: '',
    hybridRace2: '',
  });

  const [techniques, setTechniques] = useState<TechniqueEntry[]>([]);
  const [abilities, setAbilities] = useState<AbilityEntry[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [disabledRaces, setDisabledRaces] = useState<string[]>([]);

  useEffect(() => {
    fetchPlanets();
    fetchDisabledRaces();
  }, []);

  const fetchDisabledRaces = async () => {
    try {
      const { data } = await supabase
        .from('admin_settings')
        .select('setting_value')
        .eq('setting_key', 'disabled_races')
        .single();
      
      if (data?.setting_value) {
        setDisabledRaces(data.setting_value as string[]);
      }
    } catch (error) {
      console.error('Error fetching disabled races:', error);
    }
  };

  const fetchPlanets = async () => {
    try {
      const { data, error } = await supabase
        .from('planets')
        .select('id, name, universe')
        .order('universe')
        .order('name');
      
      if (error) throw error;
      setPlanets(data || []);
    } catch (error) {
      console.error('Error fetching planets:', error);
    }
  };

  const addTechnique = () => {
    setTechniques([...techniques, { name: '', description: '', type: 'Offensive', image_url: '' }]);
  };

  const removeTechnique = (index: number) => {
    setTechniques(techniques.filter((_, i) => i !== index));
  };

  const updateTechnique = (index: number, field: keyof TechniqueEntry, value: string) => {
    setTechniques(techniques.map((tech, i) => i === index ? { ...tech, [field]: value } : tech));
  };

  const addAbility = () => {
    setAbilities([...abilities, { name: '', description: '', image_url: '' }]);
  };

  const removeAbility = (index: number) => {
    setAbilities(abilities.filter((_, i) => i !== index));
  };

  const updateAbility = (index: number, field: keyof AbilityEntry, value: string) => {
    setAbilities(abilities.map((ability, i) => i === index ? { ...ability, [field]: value } : ability));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!formData.name || !formData.race) {
      toast({
        title: "Missing Required Fields",
        description: "Please fill in Name and Race fields.",
        variant: "destructive",
      });
      return;
    }

      // Validate custom race
      if (formData.race === 'Custom' && !formData.customRaceDetails) {
        toast({
          title: "Missing Custom Race Details",
          description: "Please provide details about your custom race.",
          variant: "destructive",
        });
        return;
      }

      // Validate hybrid races
      if (formData.race === 'Hybrid' && (!formData.hybridRace1 || !formData.hybridRace2)) {
        toast({
          title: "Missing Hybrid Race Details",
          description: "Please select both races for your hybrid character.",
          variant: "destructive",
        });
        return;
      }

    if (formData.powerLevel > settings.max_power_level) {
      toast({
        title: "Power Level Too High",
        description: `Maximum allowed power level is ${settings.max_power_level.toLocaleString()}`,
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Prepare extra notes with custom race info if applicable
      let finalExtraNotes = formData.extraNotes;
      if (formData.race === 'Custom' && formData.customRaceDetails) {
        finalExtraNotes = `**Custom Race Details:**\n${formData.customRaceDetails}\n\n${formData.extraNotes}`;
      }
      if (formData.race === 'Hybrid' && formData.hybridRace1 && formData.hybridRace2) {
        finalExtraNotes = `**Hybrid:** ${formData.hybridRace1} x ${formData.hybridRace2}\n\n${formData.extraNotes}`;
      }

      const { data: character, error: characterError } = await supabase
        .from('characters')
        .insert({
          user_id: user.id,
          name: formData.name,
          race: formData.race === 'Hybrid' ? `${formData.hybridRace1} x ${formData.hybridRace2}` : formData.race,
          power_level: formData.powerLevel,
          alignment: formData.alignment,
          status: formData.status,
          current_location: formData.currentLocation,
          personality: formData.personality,
          backstory: formData.backstory,
          appearance: formData.appearance,
          extra_notes: finalExtraNotes,
          character_image_url: formData.characterImageUrl,
          abilities_image_url: formData.race === 'Custom' ? formData.customRaceImageUrl : null,
          creator: user?.email?.split('@')[0] || user?.user_metadata?.name || user?.user_metadata?.full_name || 'Anonymous',
          approved: settings.auto_approve_characters,
          is_canon: formData.isCanon,
          hybrid_race_1: formData.race === 'Hybrid' ? formData.hybridRace1 : null,
          hybrid_race_2: formData.race === 'Hybrid' ? formData.hybridRace2 : null,
        })
        .select()
        .single();

      if (characterError) throw characterError;

      // Insert techniques with images
      if (techniques.length > 0) {
        const { error: techniquesError } = await supabase
          .from('techniques')
          .insert(techniques.map(tech => ({
            character_id: character.id,
            name: tech.name,
            type: tech.type,
            description: tech.description,
            image_url: tech.image_url
          })));
        if (techniquesError) throw techniquesError;
      }

      // Insert abilities with images
      if (abilities.length > 0) {
        const { error: abilitiesError } = await supabase
          .from('abilities')
          .insert(abilities.map(ability => ({
            character_id: character.id,
            name: ability.name,
            description: ability.description,
            image_url: ability.image_url
          })));
        if (abilitiesError) throw abilitiesError;
      }

      toast({
        title: "Character Submitted!",
        description: settings.auto_approve_characters 
          ? "Your character has been created and approved!"
          : "Your character has been submitted for review.",
      });

      // Reset and redirect
      window.location.href = '/characters';

    } catch (error) {
      console.error('Error submitting character:', error);
      toast({
        title: "Error",
        description: "Failed to submit character. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl mx-auto animate-fade-in-up">
      <div className="text-center space-y-4 relative">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-energy/10 to-ki/10 blur-3xl -z-10 animate-pulse" />
        <h1 className="text-5xl font-bold bg-gradient-to-r from-primary via-energy to-ki bg-clip-text text-transparent animate-gradient-shift bg-[length:200%_auto]">
          Submit Your Character
        </h1>
        <p className="text-lg text-muted-foreground">
          Create your original character and join the Dragon Ball universe
        </p>
      </div>

      {/* Basic Information */}
      <Card className="border-primary/20 hover:border-primary/40 transition-all duration-300 hover:shadow-lg hover:shadow-primary/10">
        <CardContent className="pt-6 space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <div className="w-1 h-6 bg-gradient-to-b from-primary to-energy rounded-full" />
            Basic Information
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Character Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter character name"
                required
              />
            </div>

            <div>
              <Label>Character Type</Label>
              <div className="flex items-center gap-4 mt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    checked={!formData.isCanon}
                    onChange={() => setFormData({ ...formData, isCanon: false })}
                    className="w-4 h-4"
                  />
                  <span>Original Character</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    checked={formData.isCanon}
                    onChange={() => setFormData({ ...formData, isCanon: true })}
                    className="w-4 h-4"
                  />
                  <span>Canon Character</span>
                </label>
              </div>
            </div>

            <div>
              <Label htmlFor="race">Race *</Label>
              <Select value={formData.race} onValueChange={(value) => setFormData({ ...formData, race: value, hybridRace1: '', hybridRace2: '' })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select race" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Saiyan" disabled={disabledRaces.includes('Saiyan')}>Saiyan {disabledRaces.includes('Saiyan') && '(Disabled)'}</SelectItem>
                  <SelectItem value="Human" disabled={disabledRaces.includes('Human')}>Human {disabledRaces.includes('Human') && '(Disabled)'}</SelectItem>
                  <SelectItem value="Namekian" disabled={disabledRaces.includes('Namekian')}>Namekian {disabledRaces.includes('Namekian') && '(Disabled)'}</SelectItem>
                  <SelectItem value="Majin" disabled={disabledRaces.includes('Majin')}>Majin {disabledRaces.includes('Majin') && '(Disabled)'}</SelectItem>
                  <SelectItem value="Android" disabled={disabledRaces.includes('Android')}>Android {disabledRaces.includes('Android') && '(Disabled)'}</SelectItem>
                  <SelectItem value="Acrosian" disabled={disabledRaces.includes('Acrosian')}>Acrosian {disabledRaces.includes('Acrosian') && '(Disabled)'}</SelectItem>
                  <SelectItem value="Cerealian" disabled={disabledRaces.includes('Cerealian')}>Cerealian {disabledRaces.includes('Cerealian') && '(Disabled)'}</SelectItem>
                  <SelectItem value="Heran" disabled={disabledRaces.includes('Heran')}>Heran {disabledRaces.includes('Heran') && '(Disabled)'}</SelectItem>
                  <SelectItem value="Glind" disabled={disabledRaces.includes('Glind')}>Glind {disabledRaces.includes('Glind') && '(Disabled)'}</SelectItem>
                  <SelectItem value="Berserker" disabled={disabledRaces.includes('Berserker')}>Berserker {disabledRaces.includes('Berserker') && '(Disabled)'}</SelectItem>
                  <SelectItem value="Hybrid" disabled={disabledRaces.includes('Hybrid')}>Hybrid {disabledRaces.includes('Hybrid') && '(Disabled)'}</SelectItem>
                  <SelectItem value="Custom" disabled={disabledRaces.includes('Custom')}>Custom {disabledRaces.includes('Custom') && '(Disabled)'}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="powerLevel">Power Level</Label>
              <div className="flex gap-2">
                <Input
                  id="powerLevel"
                  type="number"
                  step="any"
                  value={
                    powerLevelUnit === 'PLi' ? convertToPLi(formData.powerLevel) :
                    powerLevelUnit === 'MPLi' ? convertToMPLi(formData.powerLevel) :
                    formData.powerLevel
                  }
                  onChange={(e) => {
                    const value = parseFloat(e.target.value) || 0;
                    let plValue = value;
                    if (powerLevelUnit === 'PLi') {
                      plValue = value / 100;
                    } else if (powerLevelUnit === 'MPLi') {
                      plValue = value * 100000;
                    }
                    setFormData({ ...formData, powerLevel: plValue });
                  }}
                  className="flex-1"
                />
                <Select value={powerLevelUnit} onValueChange={(value: 'PLi' | 'PL' | 'MPLi') => setPowerLevelUnit(value)}>
                  <SelectTrigger className="w-24 bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-background border-border z-50">
                    <SelectItem value="PLi">PLi</SelectItem>
                    <SelectItem value="PL">PL</SelectItem>
                    <SelectItem value="MPLi">MPLi</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Current: {formatPowerLevel(formData.powerLevel).formatted}
                {settings.max_power_level && ` (Max: ${formatPowerLevel(settings.max_power_level).formatted})`}
              </p>
            </div>

            <div>
              <Label htmlFor="alignment">Alignment</Label>
              <Select value={formData.alignment} onValueChange={(value) => setFormData({ ...formData, alignment: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Hero">Hero</SelectItem>
                  <SelectItem value="Villain">Villain</SelectItem>
                  <SelectItem value="Anti-Hero">Anti-Hero</SelectItem>
                  <SelectItem value="Neutral">Neutral</SelectItem>
                </SelectContent>
              </Select>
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

            <div>
              <Label htmlFor="location">Current Location</Label>
              <Select value={formData.currentLocation} onValueChange={(value) => setFormData({ ...formData, currentLocation: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a planet" />
                </SelectTrigger>
                <SelectContent>
                  {planets.map((planet) => (
                    <SelectItem key={planet.id} value={planet.name}>
                      {planet.name} (U{planet.universe})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

        </CardContent>
      </Card>

      {/* Custom Race Details (conditional) */}
      {formData.race === 'Custom' && (
        <Card className="border-accent/30 hover:border-accent/50 transition-all duration-300 hover:shadow-lg hover:shadow-accent/10 animate-fade-in-up">
          <CardContent className="pt-6 space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <div className="w-1 h-6 bg-gradient-to-b from-accent to-ki rounded-full" />
              Custom Race Details
            </h3>
            
            <div>
              <Label htmlFor="customRaceDetails">Race Information *</Label>
              <Textarea
                id="customRaceDetails"
                value={formData.customRaceDetails}
                onChange={(e) => setFormData({ ...formData, customRaceDetails: e.target.value })}
                placeholder="Describe your custom race: racial abilities, background, homeworld, unique characteristics, etc."
                rows={6}
                className="resize-none"
                required={formData.race === 'Custom'}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Include racial abilities, homeworld, culture, physical traits, and any special characteristics
              </p>
            </div>

            <div>
              <Label>Race Reference Image</Label>
              <CharacterImageUpload
                onImageUpload={(url) => setFormData({ ...formData, customRaceImageUrl: url })}
                currentImage={formData.customRaceImageUrl}
                bucketName="character-images"
                maxFiles={1}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Upload an image that represents your custom race
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Hybrid Race Selection */}
      {formData.race === 'Hybrid' && (
        <Card className="border-accent/30 hover:border-accent/50 transition-all duration-300 hover:shadow-lg hover:shadow-accent/10 animate-fade-in-up">
          <CardContent className="pt-6 space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <div className="w-1 h-6 bg-gradient-to-b from-accent to-ki rounded-full" />
              Hybrid Race Selection
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="hybridRace1">First Race *</Label>
                <Select value={formData.hybridRace1} onValueChange={(value) => setFormData({ ...formData, hybridRace1: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select first race" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Saiyan">Saiyan</SelectItem>
                    <SelectItem value="Human">Human</SelectItem>
                    <SelectItem value="Namekian">Namekian</SelectItem>
                    <SelectItem value="Majin">Majin</SelectItem>
                    <SelectItem value="Android">Android</SelectItem>
                    <SelectItem value="Acrosian">Acrosian</SelectItem>
                    <SelectItem value="Cerealian">Cerealian</SelectItem>
                    <SelectItem value="Heran">Heran</SelectItem>
                    <SelectItem value="Glind">Glind</SelectItem>
                    <SelectItem value="Berserker">Berserker</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="hybridRace2">Second Race *</Label>
                <Select value={formData.hybridRace2} onValueChange={(value) => setFormData({ ...formData, hybridRace2: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select second race" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Saiyan">Saiyan</SelectItem>
                    <SelectItem value="Human">Human</SelectItem>
                    <SelectItem value="Namekian">Namekian</SelectItem>
                    <SelectItem value="Majin">Majin</SelectItem>
                    <SelectItem value="Android">Android</SelectItem>
                    <SelectItem value="Acrosian">Acrosian</SelectItem>
                    <SelectItem value="Cerealian">Cerealian</SelectItem>
                    <SelectItem value="Heran">Heran</SelectItem>
                    <SelectItem value="Glind">Glind</SelectItem>
                    <SelectItem value="Berserker">Berserker</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Character Images */}
      <Card className="border-primary/20 hover:border-primary/40 transition-all duration-300 hover:shadow-lg hover:shadow-primary/10">
        <CardContent className="pt-6 space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <div className="w-1 h-6 bg-gradient-to-b from-primary to-energy rounded-full" />
            Character Images
          </h3>
          <p className="text-sm text-muted-foreground">Upload up to 5 images of your character</p>
          <CharacterImageUpload
            onImageUpload={(url) => setFormData({ ...formData, characterImageUrl: url })}
            currentImage={formData.characterImageUrl}
            bucketName="character-images"
            maxFiles={5}
          />
        </CardContent>
      </Card>

      {/* Backstory & Personality */}
      <Card className="border-primary/20 hover:border-primary/40 transition-all duration-300 hover:shadow-lg hover:shadow-primary/10">
        <CardContent className="pt-6 space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <div className="w-1 h-6 bg-gradient-to-b from-primary to-energy rounded-full" />
            Character Details
          </h3>
          
          <div>
            <Label htmlFor="backstory">Backstory</Label>
            <Textarea
              id="backstory"
              value={formData.backstory}
              onChange={(e) => setFormData({ ...formData, backstory: e.target.value })}
              placeholder="Tell us about your character's history..."
              rows={4}
            />
          </div>

          <div>
            <Label htmlFor="personality">Personality</Label>
            <Textarea
              id="personality"
              value={formData.personality}
              onChange={(e) => setFormData({ ...formData, personality: e.target.value })}
              placeholder="Describe your character's personality..."
              rows={3}
            />
          </div>

          <div>
            <Label htmlFor="appearance">Appearance</Label>
            <Textarea
              id="appearance"
              value={formData.appearance}
              onChange={(e) => setFormData({ ...formData, appearance: e.target.value })}
              placeholder="Describe your character's appearance..."
              rows={3}
            />
          </div>

          <div>
            <Label htmlFor="extraNotes">Extra Notes</Label>
            <Textarea
              id="extraNotes"
              value={formData.extraNotes}
              onChange={(e) => setFormData({ ...formData, extraNotes: e.target.value })}
              placeholder="Any additional information..."
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      {/* Techniques */}
      <Card className="border-primary/20 hover:border-primary/40 transition-all duration-300 hover:shadow-lg hover:shadow-primary/10">
        <CardContent className="pt-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <div className="w-1 h-6 bg-gradient-to-b from-primary to-energy rounded-full" />
              Techniques
            </h3>
            <Button type="button" variant="outline" size="sm" onClick={addTechnique} className="hover:bg-primary/10 hover:border-primary">
              <Plus className="w-4 h-4 mr-2" />
              Add Technique
            </Button>
          </div>

          <div className="space-y-4">
            {techniques.map((tech, index) => (
              <Card key={index} className="p-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium">Technique {index + 1}</h4>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeTechnique(index)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <Label>Name</Label>
                      <Input
                        value={tech.name}
                        onChange={(e) => updateTechnique(index, 'name', e.target.value)}
                        placeholder="Technique name"
                      />
                    </div>
                    <div>
                      <Label>Type</Label>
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
                  </div>

                  <div>
                    <Label>Description</Label>
                    <Textarea
                      value={tech.description}
                      onChange={(e) => updateTechnique(index, 'description', e.target.value)}
                      placeholder="Describe the technique..."
                      rows={2}
                    />
                  </div>

                  <div>
                    <Label>Technique Images (Optional)</Label>
                    <CharacterImageUpload
                      onImageUpload={(url) => updateTechnique(index, 'image_url', url)}
                      currentImage={tech.image_url}
                      bucketName="character-images"
                      maxFiles={3}
                    />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Abilities */}
      <Card className="border-primary/20 hover:border-primary/40 transition-all duration-300 hover:shadow-lg hover:shadow-primary/10">
        <CardContent className="pt-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <div className="w-1 h-6 bg-gradient-to-b from-primary to-energy rounded-full" />
              Abilities
            </h3>
            <Button type="button" variant="outline" size="sm" onClick={addAbility} className="hover:bg-primary/10 hover:border-primary">
              <Plus className="w-4 h-4 mr-2" />
              Add Ability
            </Button>
          </div>

          <div className="space-y-4">
            {abilities.map((ability, index) => (
              <Card key={index} className="p-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium">Ability {index + 1}</h4>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeAbility(index)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>

                  <div>
                    <Label>Name</Label>
                    <Input
                      value={ability.name}
                      onChange={(e) => updateAbility(index, 'name', e.target.value)}
                      placeholder="Ability name"
                    />
                  </div>

                  <div>
                    <Label>Description</Label>
                    <Textarea
                      value={ability.description}
                      onChange={(e) => updateAbility(index, 'description', e.target.value)}
                      placeholder="Describe the ability..."
                      rows={2}
                    />
                  </div>

                  <div>
                    <Label>Ability Images (Optional)</Label>
                    <CharacterImageUpload
                      onImageUpload={(url) => updateAbility(index, 'image_url', url)}
                      currentImage={ability.image_url}
                      bucketName="character-images"
                      maxFiles={3}
                    />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Submit Button */}
      <div className="flex justify-center">
        <Button 
          type="submit" 
          size="lg"
          disabled={isSubmitting}
          className="min-w-[250px] bg-gradient-to-r from-primary to-energy hover:from-primary/90 hover:to-energy/90 text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
        >
          {isSubmitting ? (
            <>
              <Save className="w-5 h-5 mr-2 animate-spin" />
              Submitting Your Warrior...
            </>
          ) : (
            <>
              <Save className="w-5 h-5 mr-2" />
              Submit Character
            </>
          )}
        </Button>
      </div>
    </form>
  );
};

export default OcSubmissionForm;
