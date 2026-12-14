const SESSION_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const headers = { "Cache-Control": "no-store" };

export async function onRequestPost({ request, env }) {
  const payload = await request.json().catch(() => null);
  const sessionId = payload?.sessionId;

  if (typeof sessionId !== "string" || !SESSION_ID.test(sessionId)) {
    return Response.json(
      { error: "Invalid session ID" },
      { status: 400, headers },
    );
  }

  if (!env.VISITS_DB) {
    return Response.json(
      { error: "Visitor counter is unavailable" },
      { status: 503, headers },
    );
  }

  const db = env.VISITS_DB;
  const [, total] = await db.batch([
    db.prepare("INSERT OR IGNORE INTO visit_sessions (session_id) VALUES (?)")
      .bind(sessionId.toLowerCase()),
    db.prepare("SELECT visits FROM visit_totals WHERE id = 1"),
  ]);

  return Response.json({ visits: total.results[0].visits }, { headers });
}