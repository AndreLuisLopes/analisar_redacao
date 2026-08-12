import { NextResponse } from "next/server";
import { getSettings } from "@/lib/settings";

export const runtime = "nodejs";
export const maxDuration = 60;

const attempts = new Map<string, { count: number; reset: number }>();

function outputText(response: any): string {
  if (typeof response.output_text === "string") return response.output_text;
  return response.output
    ?.flatMap((item: any) => item.content || [])
    .find((part: any) => part.type === "output_text")?.text || "";
}

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] || "local";
    const now = Date.now();
    const bucket = attempts.get(ip);

    if (bucket && bucket.reset > now && bucket.count >= 8) {
      return NextResponse.json({ error: "Muitas análises em pouco tempo. Aguarde alguns minutos." }, { status: 429 });
    }
    attempts.set(ip, !bucket || bucket.reset < now
      ? { count: 1, reset: now + 10 * 60 * 1000 }
      : { ...bucket, count: bucket.count + 1 });

    const { image, theme } = await request.json();
    if (typeof image !== "string" || !image.startsWith("data:image/") || image.length > 6_000_000) {
      return NextResponse.json({ error: "Imagem inválida ou muito grande." }, { status: 400 });
    }
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({ error: "A chave da OpenAI ainda não foi configurada." }, { status: 503 });
    }

    const { prompt } = await getSettings();
    const schemaInstruction = `\n\nRetorne SOMENTE JSON válido, sem markdown, neste formato exato: {"score": número 0-1000, "summary": "resumo em 2 frases", "transcription": "texto transcrito", "competencies": [{"name":"nome curto", "score": número 0-200, "feedback":"2 frases objetivas"}], "strengths":["3 itens"], "corrections":["3 itens"], "nextSteps":["3 itens"]}. Inclua exatamente 5 competências e garanta que score seja a soma delas.`;

    const apiResponse = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-5-mini",
        store: false,
        instructions: prompt + schemaInstruction,
        input: [{
          role: "user",
          content: [
            {
              type: "input_text",
              text: theme
                ? `Tema informado: ${String(theme).slice(0, 180)}. Analise a redação da imagem.`
                : "Analise a redação da imagem. O tema não foi informado.",
            },
            { type: "input_image", image_url: image, detail: "low" },
          ],
        }],
        reasoning: { effort: "low" },
        text: { verbosity: "low" },
        max_output_tokens: 2200,
      }),
    });

    const response = await apiResponse.json();
    if (!apiResponse.ok) {
      const code = response?.error?.code;
      console.error("OpenAI error", code, response?.error?.message);

      if (code === "credit_balance_exhausted" || code === "insufficient_quota") {
        return NextResponse.json(
          { error: "Sua conta da OpenAI está sem créditos de API. Adicione saldo em platform.openai.com para continuar." },
          { status: 402 }
        );
      }
      if (code === "invalid_api_key") {
        return NextResponse.json(
          { error: "A chave da OpenAI é inválida. Confira OPENAI_API_KEY no arquivo .env e reinicie o servidor." },
          { status: 502 }
        );
      }
      if (code === "model_not_found") {
        return NextResponse.json(
          { error: "O modelo configurado não está disponível para esta conta. Confira OPENAI_MODEL no arquivo .env." },
          { status: 502 }
        );
      }
      if (code === "rate_limit_exceeded") {
        return NextResponse.json(
          { error: "O limite temporário da OpenAI foi atingido. Aguarde um minuto e tente novamente." },
          { status: 429 }
        );
      }
      return NextResponse.json({ error: "A OpenAI recusou a análise. Confira a configuração e tente novamente." }, { status: 502 });
    }

    const raw = outputText(response).replace(/^```json\s*|\s*```$/g, "").trim();
    const analysis = JSON.parse(raw);
    if (!Array.isArray(analysis.competencies) || analysis.competencies.length !== 5) {
      throw new Error("Formato inesperado");
    }
    return NextResponse.json(analysis);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Não conseguimos ler a resposta. Tente outra foto, com boa luz e sem sombras." },
      { status: 500 }
    );
  }
}
