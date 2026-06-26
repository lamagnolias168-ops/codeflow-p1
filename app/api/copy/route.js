import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

export const maxDuration = 30;

const client = new Anthropic();

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const { helmetModel, brand, style, colors, canal, product } = body;

  const context = [
    helmetModel && `Modelo de casco: ${helmetModel}`,
    brand && `Marca / referencia: ${brand}`,
    style && `Estilo de diseño: ${style}`,
    colors && `Paleta de colores: ${colors}`,
    canal && `Canal destino: ${canal}`,
    product && `Producto: ${product}`,
  ]
    .filter(Boolean)
    .join("\n");

  const prompt = `Eres un experto en marketing de productos físicos de moto y accesorios.
Con base en este brief de diseño:
${context}

Generá EXACTAMENTE 3 opciones de copy para LinkedIn/Instagram. Cada una debe ser diferente en tono:
- Opción A: técnica + profesional (para compradores B2B, distribuidores)
- Opción B: lifestyle + aspiracional (para motociclistas)
- Opción C: proceso + innovación (muestra cómo se hizo con IA)

Cada opción: máximo 3 líneas + 3 hashtags relevantes. Sin emojis excesivos.
Respondé SOLO con JSON válido, sin texto extra:
{
  "copies": [
    { "label": "A · Técnica", "text": "...", "hashtags": "#x #y #z" },
    { "label": "B · Lifestyle", "text": "...", "hashtags": "#x #y #z" },
    { "label": "C · Proceso IA", "text": "...", "hashtags": "#x #y #z" }
  ]
}`;

  try {
    const msg = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 600,
      messages: [{ role: "user", content: prompt }],
    });

    const raw = msg.content[0]?.text || "{}";
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : { copies: [] };
    return NextResponse.json({ ...parsed, costUsd: 0.001 });
  } catch (err) {
    return NextResponse.json({ error: String(err?.message || err) }, { status: 500 });
  }
}
