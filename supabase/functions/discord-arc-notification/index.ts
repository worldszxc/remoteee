import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const DISCORD_BOT_TOKEN = Deno.env.get('DISCORD_BOT_TOKEN');
const ANNOUNCEMENT_CHANNEL_ID = '1415103536879763476'; // Your announcements channel

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { arcTitle, arcPeriod, arcDescription, notificationType, startDate } = await req.json();
    
    console.log('Processing arc notification:', { arcTitle, notificationType });

    if (!DISCORD_BOT_TOKEN) {
      throw new Error('DISCORD_BOT_TOKEN not configured');
    }

    let embed: any;
    let content = '';

    if (notificationType === 'edit') {
      content = '📝 **Arc Updated**';
      embed = {
        title: arcTitle,
        description: `The arc "${arcTitle}" has been updated!\n\n${arcDescription || 'Check the timeline for details.'}`,
        fields: [
          {
            name: 'Period',
            value: arcPeriod,
          }
        ],
        color: 0xffa500, // Orange
        timestamp: new Date().toISOString(),
      };
    } else if (notificationType === 'upcoming') {
      content = '⏰ **Arc Starting Soon!**';
      embed = {
        title: `${arcTitle} - Starting Tomorrow!`,
        description: `The arc "${arcTitle}" begins tomorrow! Prepare yourselves!`,
        fields: [
          {
            name: 'Start Date',
            value: new Date(startDate).toLocaleDateString(),
          },
          {
            name: 'Period',
            value: arcPeriod,
          }
        ],
        color: 0xff0000, // Red
        timestamp: new Date().toISOString(),
      };
    }

    const messageResponse = await fetch(`https://discord.com/api/v10/channels/${ANNOUNCEMENT_CHANNEL_ID}/messages`, {
      method: 'POST',
      headers: {
        'Authorization': `Bot ${DISCORD_BOT_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        content,
        embeds: [embed]
      })
    });

    if (!messageResponse.ok) {
      const errorText = await messageResponse.text();
      console.error('Failed to send message:', errorText);
      throw new Error('Failed to send message');
    }

    console.log('Arc notification sent successfully');

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in discord-arc-notification:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});