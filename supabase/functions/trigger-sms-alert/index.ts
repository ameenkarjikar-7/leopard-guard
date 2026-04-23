const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const GATEWAY_URL = "https://connector-gateway.lovable.dev/twilio";

const SMS_BODY =
  "WARNING ALERT - Leopard detected in your area. Stay safe, remain indoors and avoid going outside. - LeopardGuard AI";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const TWILIO_API_KEY = Deno.env.get("TWILIO_API_KEY");
    const TWILIO_FROM_NUMBER = Deno.env.get("TWILIO_FROM_NUMBER");

    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");
    if (!TWILIO_API_KEY) throw new Error("TWILIO_API_KEY is not configured");
    if (!TWILIO_FROM_NUMBER)
      throw new Error("TWILIO_FROM_NUMBER is not configured");

    const body = await req.json().catch(() => ({}));
    const phoneNumbers: string[] = Array.isArray(body?.phoneNumbers)
      ? body.phoneNumbers
      : [];
    const customMessage: string =
      typeof body?.message === "string" && body.message.trim()
        ? body.message.trim()
        : SMS_BODY;

    if (phoneNumbers.length === 0) {
      return new Response(
        JSON.stringify({ error: "No phone numbers provided" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const validNumbers = phoneNumbers.filter((n) =>
      /^\+[1-9]\d{6,14}$/.test(n.trim())
    );

    if (validNumbers.length === 0) {
      return new Response(
        JSON.stringify({
          error: "No valid phone numbers. Use E.164 format e.g. +919876543210",
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const smsPromises = validNumbers.map(async (to) => {
      const params = new URLSearchParams({
        To: to.trim(),
        From: TWILIO_FROM_NUMBER,
        Body: customMessage,
      });

      const res = await fetch(`${GATEWAY_URL}/Messages.json`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "X-Connection-Api-Key": TWILIO_API_KEY,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params,
      });

      const data = await res.json();
      if (!res.ok) {
        console.error(`Twilio SMS failed for ${to}:`, res.status, data);
        return {
          to,
          success: false,
          error: data?.message || `HTTP ${res.status}`,
        };
      }
      return { to, success: true, sid: data?.sid };
    });

    const results = await Promise.all(smsPromises);
    const successCount = results.filter((r) => r.success).length;

    return new Response(
      JSON.stringify({
        success: successCount > 0,
        totalSms: results.length,
        successCount,
        results,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    console.error("trigger-sms-alert error:", msg);
    return new Response(JSON.stringify({ success: false, error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
