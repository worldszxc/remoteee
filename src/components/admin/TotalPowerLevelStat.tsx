import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { formatPowerLevel } from '@/lib/powerLevel';
import { Loader2 } from 'lucide-react';

export function TotalPowerLevelStat() {
  const [totalPL, setTotalPL] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTotalPowerLevel();
  }, []);

  const fetchTotalPowerLevel = async () => {
    try {
      const { data, error } = await supabase
        .from('characters')
        .select('power_level')
        .eq('approved', true);

      if (error) throw error;

      const total = (data || []).reduce((sum, char) => sum + (char.power_level || 0), 0);
      setTotalPL(total);
    } catch (error) {
      console.error('Error calculating total power level:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center space-y-2">
        <Loader2 className="w-6 h-6 animate-spin text-energy mx-auto" />
        <div className="text-sm text-muted-foreground">Total Power Level</div>
      </div>
    );
  }

  return (
    <div className="text-center space-y-2">
      <div className="text-2xl font-bold text-energy">
        {formatPowerLevel(totalPL).formatted}
      </div>
      <div className="text-sm text-muted-foreground">Total Power Level</div>
    </div>
  );
}
