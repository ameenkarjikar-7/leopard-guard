import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json();
    const { image } = body;

    if (!image) {
      return new Response(
        JSON.stringify({ error: "No image provided" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate image size - base64 images over ~4MB can cause issues
    if (image.length > 5_000_000) {
      return new Response(
        JSON.stringify({ error: "Image too large. Please reduce camera resolution." }),
        { status: 413, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 55000); // 55s timeout

    try {
      const response = await fetch(
        "https://ai.gateway.lovable.dev/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${LOVABLE_API_KEY}`,
            "Content-Type": "application/json",
          },
          signal: controller.signal,
          body: JSON.stringify({
            model: "google/gemini-2.5-flash",
            messages: [
              {
                role: "system",
                content: `You are a leopard detection specialist. Determine if there is a leopard (Panthera pardus) in the image. Respond ONLY with valid JSON: {"detected": true/false, "confidence": 0-100, "description": "Leopard Detected" or "Area Clear"}. Report detected as true ONLY for leopards. If detected, description MUST be "Leopard Detected". If not detected, description MUST be "Area Clear". No other descriptions allowed.`,
              },
              {
                role: "user",
                content: [
                  {
                    type: "text",
                    text: "Is there a leopard? JSON only.",
                  },
                  {
                    type: "image_url",
                    image_url: { url: image },
                  },
                ],
              },
            ],
            max_tokens: 150,
          }),
        }
      );

      clearTimeout(timeout);

      if (!response.ok) {
        const statusCode = response.status;
        const errorText = await response.text().catch(() => "Unknown error");
        console.error(`AI gateway error: ${statusCode}`, errorText);
        
        if (statusCode === 429) {
          return new Response(
            JSON.stringify({ error: "Rate limited. Please wait a moment and try again." }),
            { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        if (statusCode === 402) {
          return new Response(
            JSON.stringify({ error: "AI credits exhausted" }),
            { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        
        return new Response(
          JSON.stringify({ detected: false, confidence: 0, description: "Analysis temporarily unavailable. Please try again." }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || "";

      let result;
      try {
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        result = jsonMatch ? JSON.parse(jsonMatch[0]) : { detected: false, confidence: 0, description: "Could not parse AI response" };
      } catch {
        result = { detected: false, confidence: 0, description: "Could not parse AI response" };
      }

      return new Response(JSON.stringify(result), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (fetchError) {
      clearTimeout(timeout);
      if (fetchError instanceof DOMException && fetchError.name === "AbortError") {
        return new Response(
          JSON.stringify({ detected: false, confidence: 0, description: "Analysis timed out. Please try again." }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      throw fetchError;
    }
  } catch (e) {
    console.error("detect-leopard error:", e);
    return new Response(
      JSON.stringify({ detected: false, confidence: 0, description: "Service error. Please try again." }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
