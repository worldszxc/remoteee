// discord-arc-announcement/index.ts
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const DISCORD_BOT_TOKEN = Deno.env.get("DISCORD_BOT_TOKEN")!;
const ANNOUNCE_CHANNEL_ID = "1422659434563244052";

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return new Response("Method Not Allowed", { status: 405, headers: corsHeaders });
  try {
    const payload = await req.json().catch(()=>({}));
    const { type="created", name="Untitled Arc", description="", extra } = payload;
    const embed = {
      title: `${type === "created" ? "New Arc:" : "Arc updated:"} ${name}`,
      description: description || "",
      timestamp: new Date().toISOString(),
      color: type === "created" ? 0x1abc9c : 0xf1c40f,
      fields: extra ? Object.keys(extra).map(k=>({name:k,value:String(extra[k]),inline:true})) : [],
    };
    const body = { embeds: [embed] };
    const res = await fetch(`https://discord.com/api/v10/channels/${ANNOUNCE_CHANNEL_ID}/messages`, {
      method: "POST",
      headers: { Authorization: `Bot ${DISCORD_BOT_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const txt = await res.text().catch(()=>"<no body>");
      console.error("Discord announce failed", res.status, txt);
      throw new Error("Discord announce failed");
    }
    return new Response(JSON.stringify({ success: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (err) {
    console.error("Arc announce error", err);
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
