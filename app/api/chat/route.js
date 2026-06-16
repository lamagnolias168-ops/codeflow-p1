import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";

// PASO 1 — Chat conversacional real con Claude.
// Sin ANTHROPIC_API_KEY → modo simulado (el frontend usa el flujo scripted).
// Con la key → Claude entrevista al usuario en lenguaje natural.

const CHAT_MODEL = process.env.CHAT_MODEL || "claude-haiku-4-5";

const SYSTEM = `Sos el asistente de diseño de Codeflow AI. Tu trabajo es entrevistar a un cliente para armar un brief de diseño visual.

Necesitás obtener estos 5 datos, UNO A LA VEZ, en este orden:
1. brand — nombre de la marca
2. product — producto a destacar
3. focus — objetivo (ventas / branding / lanzamiento)
4. vibe — estilo o mood visual
5. channel — canal principal (Instagram / TikTok / Catálogo PDF / Reels)

Reglas:
- Hacé UNA sola pregunta por mensaje, corta y cálida (máximo 1 línea).
- Entendé respuestas en lenguaje natural; si una respuesta ya contiene varios datos, no vuelvas a preguntarlos.
- No expliques lo que vas a hacer; solo preguntá lo siguiente que falte.
- Cuando tengas los 5 datos, respondé con un mensaje corto de cierre y al FINAL agregá exactamente esta línea:
[[DONE]]{"brand":"...","product":"...","focus":"...","vibe":"...","channel":"..."}
- El bloque [[DONE]] con el JSON va SOLO cuando ya tenés los 5 datos completos.`;

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const messages = Array.isArray(body.messages) ? body.messages : [];

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ mode: "simulated" });
  }

  try {
    const client = new Anthropic({ apiKey });
    const response = await client.messages.create({
      model: CHAT_MODEL,
      max_tokens: 1024,
      system: SYSTEM,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
    });

    let text = response.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("");

    // Detectar cierre + extraer el brief estructurado
    let done = false;
    let brief = null;
    const marker = text.indexOf("[[DONE]]");
    if (marker !== -1) {
      done = true;
      const jsonPart = text.slice(marker + "[[DONE]]".length).trim();
      text = text.slice(0, marker).trim();
      try {
        brief = JSON.parse(jsonPart);
      } catch (e) {
        brief = null;
      }
    }

    return NextResponse.json({ mode: "live", reply: text, done, brief });
  } catch (err) {
    return NextResponse.json(
      { mode: "error", error: String(err?.message || err) },
      { status: 500 }
    );
  }
}
