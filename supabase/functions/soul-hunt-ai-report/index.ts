import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};

function reply(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply(405, { ok: false, error: "method_not_allowed" });

  const authHeader = req.headers.get("Authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) return reply(401, { ok: false, error: "missing_session" });

  const url = Deno.env.get("SUPABASE_URL") || "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!url || !anonKey || !serviceKey) return reply(500, { ok: false, error: "server_configuration_missing" });

  const authClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: authHeader } }
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user || authData.user.is_anonymous !== true) {
    return reply(401, { ok: false, error: "anonymous_session_required" });
  }

  let body: Record<string, unknown>;
  try { body = await req.json(); }
  catch { return reply(400, { ok: false, error: "invalid_json" }); }

  const matchId = typeof body.matchId === "string" ? body.matchId : "";
  const winner = body.winner === "survivors" ? "survivor" : body.winner;
  const ids = Array.isArray(body.aiAccounts) ? body.aiAccounts : [];
  const rawReport = body.report && typeof body.report === "object" ? body.report as Record<string, unknown> : {};
  if (!/^[a-zA-Z0-9_-]{8,80}$/.test(matchId)) return reply(400, { ok: false, error: "invalid_match_id" });
  if (!["survivor", "hunter", "draw"].includes(String(winner))) return reply(400, { ok: false, error: "invalid_winner" });
  if (ids.length !== 4 || ids.some((id) => typeof id !== "string" || !/^ai-\d{3}$/.test(id)) || new Set(ids).size !== 4) {
    return reply(400, { ok: false, error: "invalid_ai_roster" });
  }

  const rawParticipants = Array.isArray(rawReport.participants) ? rawReport.participants : [];
  if (rawParticipants.length !== 4) return reply(400, { ok: false, error: "invalid_participants" });
  const participants = rawParticipants.map((item) => {
    const p = item && typeof item === "object" ? item as Record<string, unknown> : {};
    return {
      id: typeof p.id === "string" ? p.id : "",
      role: p.role === "survivor" || p.role === "hunter" ? p.role : "",
      escaped: p.escaped === true,
      characterId: typeof p.characterId === "string" && /^[a-z_]{2,24}$/.test(p.characterId) ? p.characterId : (p.role === "hunter" ? "ivy" : "itako"),
      opponentId: typeof p.opponentId === "string" && /^[a-z_]{2,24}$/.test(p.opponentId) ? p.opponentId : (p.role === "hunter" ? "survivor_team" : "unknown"),
      tactical: p.tactical && typeof p.tactical === "object" ? {
        counters: Object.fromEntries(
          ["rescueAttempts","rescueSuccesses","rescueAborts","chaseSeconds","chaseDowns","decodeSeconds","decodeInterruptions","decodeCompleted","healsStarted","healsCompleted","stuckEvents","skillUses"]
            .map((key) => {
              const tactical = p.tactical as Record<string, unknown>;
              const counters = tactical.counters && typeof tactical.counters === "object" ? tactical.counters as Record<string, unknown> : {};
              const raw = Number(counters[key]);
              return [key, Number.isFinite(raw) ? Math.max(0, Math.min(36000, Math.floor(raw))) : 0];
            })
        ),
        recentEvents: (() => {
          const tactical = p.tactical as Record<string, unknown>;
          const events = Array.isArray(tactical.recentEvents) ? tactical.recentEvents.slice(-20) : [];
          const allowed = new Set(["rescue_attempt","rescue_success","rescue_aborted","chase_escaped","chase_down","decode_progress_lost","decode_completed","decode_interrupted","heal_started","heal_completed","heal_interrupted"]);
          return events.map((event) => {
            const item = event && typeof event === "object" ? event as Record<string, unknown> : {};
            return { type: typeof item.type === "string" && allowed.has(item.type) ? item.type : "unknown",
              at: Number.isFinite(Number(item.at)) ? Math.max(0, Math.min(Date.now(), Number(item.at))) : Date.now() };
          });
        })()
      } : { counters: {}, recentEvents: [] }
    };
  });
  if (new Set(participants.map((p) => p.id)).size !== 4 ||
      participants.some((p) => !ids.includes(p.id) || !p.role) ||
      ids.some((id) => !participants.some((p) => p.id === id))) {
    return reply(400, { ok: false, error: "participant_roster_mismatch" });
  }

  const eliminatedRaw = Number(rawReport.eliminated);
  const eliminated = Number.isFinite(eliminatedRaw) ? Math.max(0, Math.min(4, Math.floor(eliminatedRaw))) : 0;
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  const since = new Date(Date.now() - 60_000).toISOString();
  const { count, error: rateError } = await admin
    .from("soul_hunt_ai_player_match_reports")
    .select("id", { count: "exact", head: true })
    .eq("user_id", authData.user.id)
    .gte("created_at", since);
  if (rateError) return reply(500, { ok: false, error: "rate_check_failed" });
  if ((count || 0) >= 6) return reply(429, { ok: false, error: "rate_limited" });

  const { data, error } = await admin.rpc("apply_soul_hunt_ai_player_report", {
    p_user_id: authData.user.id,
    p_match_id: matchId,
    p_winner: winner,
    p_ai_accounts: ids,
    p_report: { participants, eliminated, received_from_client: true }
  });
  if (error) {
    if (error.code === "23505") return reply(409, { ok: false, error: "duplicate_match_report" });
    console.error("AI match report rejected", error.code, error.message);
    return reply(400, { ok: false, error: "report_rejected" });
  }

  return reply(200, { ok: true, processed: 4, result: data });
});