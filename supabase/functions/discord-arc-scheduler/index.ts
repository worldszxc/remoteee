import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const DISCORD_BOT_TOKEN = Deno.env.get('DISCORD_BOT_TOKEN');
const ANNOUNCEMENT_CHANNEL_ID = '1423104090077130822';

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('Arc scheduler running...');

    if (!DISCORD_BOT_TOKEN) {
      throw new Error('DISCORD_BOT_TOKEN not configured');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    // Format dates as YYYY-MM-DD
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    // Find arcs starting tomorrow
    const { data: upcomingArcs, error: upcomingError } = await supabase
      .from('timeline_arcs')
      .select('*')
      .eq('start_date', tomorrowStr)
      .eq('status', 'upcoming');

    if (upcomingError) throw upcomingError;

    // Send notifications for upcoming arcs
    for (const arc of upcomingArcs || []) {
      const embed = {
        title: '📅 Arc Starting Tomorrow!',
        description: `**${arc.title}** begins tomorrow!`,
        fields: [
          {
            name: 'Period',
            value: arc.period || 'TBD',
            inline: true
          },
          {
            name: 'Start Date',
            value: arc.start_date || 'TBD',
            inline: true
          }
        ],
        color: 0xff7700,
        timestamp: new Date().toISOString(),
      };

      if (arc.description) {
        embed.fields.push({
          name: 'Description',
          value: arc.description.substring(0, 1000),
          inline: false
        });
      }

      await fetch(`https://discord.com/api/v10/channels/${ANNOUNCEMENT_CHANNEL_ID}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bot ${DISCORD_BOT_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          embeds: [embed]
        })
      });

      console.log(`Sent notification for upcoming arc: ${arc.title}`);
    }

    // Update arc status to ongoing if start date is today
    const todayStr = now.toISOString().split('T')[0];
    
    await supabase
      .from('timeline_arcs')
      .update({ status: 'ongoing' })
      .eq('start_date', todayStr)
      .eq('status', 'upcoming');

    // Update arc status to completed if end date is today
    await supabase
      .from('timeline_arcs')
      .update({ status: 'completed' })
      .eq('end_date', todayStr)
      .eq('status', 'ongoing');

    return new Response(JSON.stringify({ success: true, notified: upcomingArcs?.length || 0 }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in discord-arc-scheduler:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
