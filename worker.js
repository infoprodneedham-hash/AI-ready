export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // 1. Handle API scan requests
    if (url.pathname === "/api/scan") {
      const target = url.searchParams.get("url");
      if (!target) {
        return Response.json({ error: "Missing ?url= parameter" }, { status: 400 });
      }

      try {
        const parsed = new URL(target);
        if (!["http:", "https:"].includes(parsed.protocol)) {
          throw new Error("Invalid protocol");
        }

        const origin = parsed.origin;
        const fetchOpts = {
          headers: { "User-Agent": "AgentReadyDiagnosticBot/1.0" },
          redirect: "follow"
        };

        const [htmlRes, robotsRes, llmsRes] = await Promise.allSettled([
          fetch(parsed.toString(), fetchOpts),
          fetch(`${origin}/robots.txt`, fetchOpts),
          fetch(`${origin}/llms.txt`, fetchOpts)
        ]);

        return Response.json({
          url: parsed.toString(),
          html: htmlRes.status === "fulfilled" && htmlRes.value.ok ? (await htmlRes.value.text()).slice(0, 250000) : "",
          robotsTxt: robotsRes.status === "fulfilled" && robotsRes.value.ok ? (await robotsRes.value.text()).slice(0, 20000) : "",
          llmsTxt: llmsRes.status === "fulfilled" && llmsRes.value.ok ? (await llmsRes.value.text()).slice(0, 20000) : ""
        });
      } catch (err) {
        return Response.json({ error: err.message }, { status: 500 });
      }
    }

    // 2. Serve public/index.html for all normal page visits
    return env.ASSETS.fetch(request);
  }
};
