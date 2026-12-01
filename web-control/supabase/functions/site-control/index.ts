import { createClient } from "https://esm.sh/@supabase/supabase-js@2.117.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
    status, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Sign-in required" }, 401);
    const token = authHeader.slice(7);
    const url = Deno.env.get("SUPABASE_URL")!;
    const publishableKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const authClient = createClient(url, publishableKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error: authError } = await authClient.auth.getUser(token);
    if (authError || !user) return json({ error: "Invalid or expired session" }, 401);

    // Only an administrator explicitly assigned in app_metadata can manage sites.
    if (user.app_metadata?.role !== "owner") return json({ error: "Administrator access required" }, 403);

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const body = await req.json();
    if (body.action === "list") {
      const { data, error } = await admin.from("managed_sites")
        .select("id,name,website_url,status,pause_message,created_at,updated_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return json({ sites: data });
    }

    if (!["suspend", "activate"].includes(body.action) || typeof body.site_id !== "string") {
      return json({ error: "Invalid action or website ID" }, 400);
    }
    const status = body.action === "suspend" ? "paused" : "active";
    const { data, error } = await admin.from("managed_sites")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", body.site_id)
      .select("id,name,status")
      .single();
    if (error) throw error;
    return json({ success: true, site: data });
  } catch (error) {
    console.error("site-control error:", error);
    return json({ error: "The request could not be completed." }, 500);
  }
});
