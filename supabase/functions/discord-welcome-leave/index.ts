import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const DISCORD_BOT_TOKEN = Deno.env.get('DISCORD_BOT_TOKEN');
const WELCOME_CHANNEL_ID = '1422659394436337764';

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { eventType, username, userId } = await req.json();
    
    console.log('Processing member event:', { eventType, username, userId });

    if (!DISCORD_BOT_TOKEN) {
      throw new Error('DISCORD_BOT_TOKEN not configured');
    }

    let embed = null;

    if (eventType === 'join') {
      embed = {
        title: '🎉 Welcome!',
        description: `Welcome <@${userId}> to the Dragon Ball RPG server!`,
        color: 0x00ff00, // Green
        timestamp: new Date().toISOString(),
        thumbnail: {
          url: `https://cdn.discordapp.com/avatars/${userId}/avatar.png`
        }
      };
    } else if (eventType === 'leave') {
      embed = {
        title: '👋 Goodbye',
        description: `${username} has left the server. Farewell!`,
        color: 0xff0000, // Red
        timestamp: new Date().toISOString(),
      };
    }

    const messageResponse = await fetch(`https://discord.com/api/v10/channels/${WELCOME_CHANNEL_ID}/messages`, {
      method: 'POST',
      headers: {
        'Authorization': `Bot ${DISCORD_BOT_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        embeds: [embed]
      })
    });

    if (!messageResponse.ok) {
      const errorText = await messageResponse.text();
      console.error('Failed to send welcome/leave message:', errorText);
      throw new Error('Failed to send message');
    }

    console.log('Welcome/leave message sent successfully');

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in discord-welcome-leave:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
