export default {
  async fetch(request) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*", // Lock down to your production domain once deployed
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const { searchParams } = new URL(request.url);
    const target = searchParams.get("url");

    if (!target) {
      return new Response(JSON.stringify({ error: "Missing ?url= parameter" }), {
        status: 400,
        headers: corsHeaders
      });
    }

    try {
      const parsed = new URL(target);
      if (!["http:", "https:"].includes(parsed.protocol)) {
        throw new Error("Invalid protocol");
      }

      const origin = parsed.origin;
      const fetchOpts = {
        headers: {
          "User-Agent": "AgentReadyDiagnosticBot/1.0 (+https://agentready.diy)"
        },
        redirect: "follow"
      };

      // Fetch HTML, robots.txt, and llms.txt in parallel
      const [htmlRes, robotsRes, llmsRes] = await Promise.allSettled([
        fetch(parsed.toString(), fetchOpts),
        fetch(`${origin}/robots.txt`, fetchOpts),
        fetch(`${origin}/llms.txt`, fetchOpts)
      ]);

      const html =
        htmlRes.status === "fulfilled" && htmlRes.value.ok
          ? await htmlRes.value.text()
          : "";
      const robotsTxt =
        robotsRes.status === "fulfilled" && robotsRes.value.ok
          ? await robotsRes.value.text()
          : "";
      const llmsTxt =
        llmsRes.status === "fulfilled" && llmsRes.value.ok
          ? await llmsRes.value.text()
          : "";

      return new Response(
        JSON.stringify({
          url: parsed.toString(),
          html: html.slice(0, 250000), // Cap payload size
          robotsTxt: robotsTxt.slice(0, 20000),
          llmsTxt: llmsTxt.slice(0, 20000)
        }),
        { status: 200, headers: corsHeaders }
      );
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: 500,
        headers: corsHeaders
      });
    }
  }
};
