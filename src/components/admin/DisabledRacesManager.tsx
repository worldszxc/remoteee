import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Shield, Loader2 } from 'lucide-react';

const RACES = [
  'Saiyan',
  'Human',
  'Namekian',
  'Majin',
  'Android',
  'Acrosian',
  'Cerealian',
  'Heran',
  'Glind',
  'Berserker',
  'Hybrid',
  'Custom'
];

export function DisabledRacesManager() {
  const { toast } = useToast();
  const [disabledRaces, setDisabledRaces] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDisabledRaces();
  }, []);

  const fetchDisabledRaces = async () => {
    try {
      const { data, error } = await supabase
        .from('admin_settings')
        .select('setting_value')
        .eq('setting_key', 'disabled_races')
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      
      setDisabledRaces((data?.setting_value as string[]) || []);
    } catch (error) {
      console.error('Error fetching disabled races:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleRace = async (race: string) => {
    const newDisabledRaces = disabledRaces.includes(race)
      ? disabledRaces.filter(r => r !== race)
      : [...disabledRaces, race];

    try {
      const { error } = await supabase
        .from('admin_settings')
        .upsert(
          {
            setting_key: 'disabled_races',
            setting_value: newDisabledRaces,
            description: 'Races that are disabled for character creation'
          },
          { onConflict: 'setting_key' }
        );

      if (error) throw error;

      setDisabledRaces(newDisabledRaces);
      
      toast({
        title: "Success",
        description: `Race ${race} ${newDisabledRaces.includes(race) ? 'disabled' : 'enabled'}`,
      });
    } catch (error) {
      console.error('Error updating disabled races:', error);
      toast({
        title: "Error",
        description: "Failed to update race settings",
        variant: "destructive"
      });
    }
  };

  if (loading) {
    return (
      <Card className="glass-card">
        <CardContent className="py-8 text-center">
          <Loader2 className="w-6 h-6 animate-spin mx-auto" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="glass-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-accent" />
          Manage Available Races
        </CardTitle>
        <CardDescription>
          Enable or disable races for character creation
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {RACES.map((race) => (
            <div key={race} className="flex items-center space-x-2">
              <Checkbox
                id={`race-${race}`}
                checked={!disabledRaces.includes(race)}
                onCheckedChange={() => toggleRace(race)}
              />
              <Label
                htmlFor={`race-${race}`}
                className={`cursor-pointer ${disabledRaces.includes(race) ? 'text-muted-foreground line-through' : ''}`}
              >
                {race}
              </Label>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
