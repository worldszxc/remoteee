// discord-character-notification/index.ts
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const DISCORD_BOT_TOKEN = Deno.env.get("DISCORD_BOT_TOKEN")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const GUILD_ID = "1423098893301842090";
const THREAD_CHANNEL_ID = "1423098893301842090";
const LORE_WRITER_ROLE_ID = "1423421851039957122";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function discordFetch(endpoint: string, method: string = "GET", body?: any) {
  const res = await fetch(`https://discord.com/api/v10${endpoint}`, {
    method,
    headers: {
      Authorization: `Bot ${DISCORD_BOT_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const txt = await res.text().catch(()=>"<no body>");
    console.error("Discord API error", res.status, txt);
    throw new Error(`Discord API error ${res.status}: ${txt}`);
  }
  return res.json().catch(() => null);
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const payload = await req.json().catch(()=>({}));
    const { action, characterId, characterName, race, discordUserId, userId, isDeleted } = payload;

    if (!action) {
      return new Response(JSON.stringify({ error: "Missing action" }), { status: 400, headers: corsHeaders });
    }

    if (action === "approved") {
      if (!characterId || !characterName || !race || !discordUserId) {
        return new Response(JSON.stringify({ error: "Missing fields for approved action" }), { status: 400, headers: corsHeaders });
      }

      const roleName = `㊝┊${characterName} - ${race}`.slice(0, 100);

      // 1) create role
      const role = await discordFetch(`/guilds/${GUILD_ID}/roles`, "POST", {
        name: roleName,
        permissions: "0",
        mentionable: true,
      });

      // 2) assign role to user
      await fetch(`https://discord.com/api/v10/guilds/${GUILD_ID}/members/${discordUserId}/roles/${role.id}`, {
        method: "PUT",
        headers: { Authorization: `Bot ${DISCORD_BOT_TOKEN}` },
      });

      // 3) create private thread
      const thread = await discordFetch(`/channels/${THREAD_CHANNEL_ID}/threads`, "POST", {
        name: `${characterName} discussion`.slice(0,100),
        type: 12,
        auto_archive_duration: 10080,
      });

      // 4) add approved user to thread
      await fetch(`https://discord.com/api/v10/channels/${thread.id}/thread-members/${discordUserId}`, {
        method: "PUT",
        headers: { Authorization: `Bot ${DISCORD_BOT_TOKEN}` },
      });

      // 5) fetch guild members and add lore writers
      let after = undefined;
      while (true) {
        const q = after ? `?limit=1000&after=${after}` : `?limit=1000`;
        const membersRes = await fetch(`https://discord.com/api/v10/guilds/${GUILD_ID}/members${q}`, {
          headers: { Authorization: `Bot ${DISCORD_BOT_TOKEN}` },
        });
        if (!membersRes.ok) break;
        const members = await membersRes.json();
        if (!Array.isArray(members) || members.length===0) break;
        for (const m of members) {
          if (Array.isArray(m.roles) && m.roles.includes(LORE_WRITER_ROLE_ID)) {
            await fetch(`https://discord.com/api/v10/channels/${thread.id}/thread-members/${m.user.id}`, {
              method: "PUT",
              headers: { Authorization: `Bot ${DISCORD_BOT_TOKEN}` },
            }).catch(()=>{});
          }
        }
        if (members.length < 1000) break;
        after = members[members.length-1].user.id;
      }

      // 6) persist
      await supabase.from("characters").update({ discord_role_id: role.id, discord_thread_id: thread.id }).eq("id", characterId);

      return new Response(JSON.stringify({ success: true, roleId: role.id, threadId: thread.id }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "deleted") {
      if (!characterId) return new Response(JSON.stringify({ error: "Missing characterId" }), { status: 400, headers: corsHeaders });
      const { data } = await supabase.from("characters").select("discord_role_id,discord_thread_id").eq("id", characterId).single();
      const roleId = data?.discord_role_id;
      const threadId = data?.discord_thread_id;

      if (threadId) {
        await fetch(`https://discord.com/api/v10/channels/${threadId}`, { method: "DELETE", headers: { Authorization: `Bot ${DISCORD_BOT_TOKEN}` } }).catch(()=>{});
      }
      if (roleId) {
        await fetch(`https://discord.com/api/v10/guilds/${GUILD_ID}/roles/${roleId}`, { method: "DELETE", headers: { Authorization: `Bot ${DISCORD_BOT_TOKEN}` } }).catch(()=>{});
      }

      await supabase.from("characters").update({ discord_role_id: null, discord_thread_id: null }).eq("id", characterId);

      return new Response(JSON.stringify({ success: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), { status: 400, headers: corsHeaders });
  } catch (err) {
    console.error("Error in function:", err);
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }), { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } });
  }
});
