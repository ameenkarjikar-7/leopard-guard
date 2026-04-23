const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const GATEWAY_URL = "https://connector-gateway.lovable.dev/twilio";

// Multilingual warning message TwiML
// Plays English -> Hindi -> Marathi
const buildTwiML = () => {
  const en =
    "Warning! A leopard has been detected in your area. Please stay indoors and remain in a safe place. Do not go outside. This is an automated alert from Leopard Guard A I.";
  const hi =
    "चेतावनी! आपके क्षेत्र में एक तेंदुआ देखा गया है। कृपया घर के अंदर रहें और सुरक्षित स्थान पर रहें। बाहर न जाएं। यह लेपर्ड गार्ड ए आई से एक स्वचालित चेतावनी है।";
  const mr =
    "सावधान! तुमच्या परिसरात बिबट्या आढळला आहे. कृपया घरातच रहा आणि सुरक्षित ठिकाणी थांबा. बाहेर जाऊ नका. हा लेपर्ड गार्ड ए आय कडून स्वयंचलित इशारा आहे.";

  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Pause length="1"/>
  <Say voice="alice" language="en-IN">${en}</Say>
  <Pause length="1"/>
  <Say voice="alice" language="hi-IN">${hi}</Say>
  <Pause length="1"/>
  <Say voice="alice" language="mr-IN">${mr}</Say>
  <Pause length="1"/>
  <Say voice="alice" language="en-IN">Stay safe. Goodbye.</Say>
</Response>`;
};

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
      throw new Error(
        "TWILIO_FROM_NUMBER is not configured. Please add your Twilio phone number as a secret."
      );

    const body = await req.json().catch(() => ({}));
    const phoneNumbers: string[] = Array.isArray(body?.phoneNumbers)
      ? body.phoneNumbers
      : [];

    if (phoneNumbers.length === 0) {
      return new Response(
        JSON.stringify({ error: "No phone numbers provided" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Validate E.164 format
    const validNumbers = phoneNumbers.filter((n) =>
      /^\+[1-9]\d{6,14}$/.test(n.trim())
    );

    if (validNumbers.length === 0) {
      return new Response(
        JSON.stringify({
          error:
            "No valid phone numbers. Use E.164 format e.g. +919876543210",
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const twiml = buildTwiML();

    // Trigger calls in parallel — don't block detection loop
    const callPromises = validNumbers.map(async (to) => {
      const params = new URLSearchParams({
        To: to.trim(),
        From: TWILIO_FROM_NUMBER,
        Twiml: twiml,
      });

      const res = await fetch(`${GATEWAY_URL}/Calls.json`, {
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
        console.error(`Twilio call failed for ${to}:`, res.status, data);
        return { to, success: false, error: data?.message || `HTTP ${res.status}` };
      }
      return { to, success: true, sid: data?.sid };
    });

    const results = await Promise.all(callPromises);
    const successCount = results.filter((r) => r.success).length;

    return new Response(
      JSON.stringify({
        success: successCount > 0,
        totalCalls: results.length,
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
    console.error("trigger-call-alert error:", msg);
    return new Response(JSON.stringify({ success: false, error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});