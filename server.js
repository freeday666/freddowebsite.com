export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/callback") {
      return new Response("OK", { status: 200 });
    }

    const code = url.searchParams.get("code");
    if (!code) {
      return Response.redirect("https://freeday666.github.io/freddowebsite.com/?error=missing_code", 302);
    }

    // 1. Code omwisselen voor access_token
    const tokenRes = await fetch("https://discord.com/api/v10/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: env.CLIENT_ID,
        client_secret: env.CLIENT_SECRET,
        grant_type: "authorization_code",
        code,
        redirect_uri: env.REDIRECT_URI,
      }),
    });

    if (!tokenRes.ok) {
      return Response.redirect("https://freeday666.github.io/freddowebsite.com/?error=token_failed", 302);
    }
    const tokenData = await tokenRes.json();

    // 2. Gebruiker ophalen
    const userRes = await fetch("https://discord.com/api/v10/users/@me", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const user = await userRes.json();

    // 3. Members rol geven (met bot token)
    await fetch(
      `https://discord.com/api/v10/guilds/${env.GUILD_ID}/members/${user.id}/roles/${env.ROLE_ID}`,
      {
        method: "PUT",
        headers: { Authorization: `Bot ${env.BOT_TOKEN}` },
      }
    );

    // 4. Ping in #verify kanaal sturen
    await fetch(`https://discord.com/api/v10/channels/${env.VERIFY_CHANNEL_ID}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bot ${env.BOT_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        content: `<@${user.id}> is geverifieerd en heeft de <@&${env.ROLE_ID}> rol gekregen!`,
        allowed_mentions: { users: [user.id], roles: [env.ROLE_ID] },
      }),
    });

    return Response.redirect(env.SUCCESS_REDIRECT, 302);
  },
};
