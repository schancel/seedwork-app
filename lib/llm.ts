import { guidePreamble, loadPrompt } from "./brain";

export function parseJsonObject(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  try {
    const value = JSON.parse(trimmed) as unknown;
    if (value && typeof value === "object" && !Array.isArray(value)) return value as Record<string, unknown>;
  } catch {
    /* try a slice */
  }
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start >= 0 && end > start) {
    try {
      const value = JSON.parse(trimmed.slice(start, end + 1)) as unknown;
      if (value && typeof value === "object" && !Array.isArray(value)) return value as Record<string, unknown>;
    } catch {
      return null;
    }
  }
  return null;
}

export function asStrings(value: unknown, max = 6): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, max);
}

/** Whether a live model is configured. The key itself never leaves this module. */
export function hasModel(): boolean {
  return Boolean(process.env.TFF_API_KEY?.trim());
}

export async function completeJson(task: string, user: string): Promise<Record<string, unknown> | null> {
  const key = process.env.TFF_API_KEY?.trim();
  if (!key) return null;
  const models = [process.env.LLM_MODEL?.trim() || "glm-5.3", ...(process.env.LLM_FALLBACK_MODELS ?? "").split(",").map((item) => item.trim()).filter(Boolean)];
  const base = (process.env.LLM_BASE_URL?.trim() || "https://gateway.trytokenfactory.dev/v1").replace(/\/$/, "");
  const system = `${guidePreamble()}\n\n${loadPrompt(task)}`;
  // A provider outage on one model (HTTP 5xx or 429) moves on to the next; any other failure stops.
  for (const model of models) {
    try {
      const response = await fetch(`${base}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          max_tokens: 2000,
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        }),
        signal: AbortSignal.timeout(25000),
      });
      if (response.status >= 500 || response.status === 429) continue;
      if (!response.ok) return null;
      const data = (await response.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const content = data.choices?.[0]?.message?.content ?? "";
      return parseJsonObject(content);
    } catch {
      continue;
    }
  }
  return null;
}
