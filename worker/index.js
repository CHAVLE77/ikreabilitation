import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT, nowLine } from "./prompt.js";
import { MAX_MESSAGE, MAX_TURNS } from "../data/chatLimits.js";
import { keepAlive } from "./keepAlive.js";

const MODEL = "claude-opus-5-6";
const MAX_BODY = 64 * 1024;
const MAX_REPLY = 6000;

const fail = (status, code) =>
  Response.json({ error: code }, { status, headers: { "Cache-Control": "no-store" } });

// ბოლომდე არ ვკითხულობთ, თუ ვინმე ძალიან დიდ მოთხოვნას გამოგზავნის
async function readLimited(request) {
  if (!request.body) return "";
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  for await (const chunk of request.body) {
    size += chunk.byteLength;
    if (size > MAX_BODY) return null;
    text += decoder.decode(chunk, { stream: true });
  }
  return text + decoder.decode();
}

export function parseMessages(raw) {
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(body?.messages) || body.messages.length === 0) return null;

  let messages = body.messages.slice(-MAX_TURNS);
  for (const m of messages) {
    if (m?.role !== "user" && m?.role !== "assistant") return null;
    if (typeof m.content !== "string" || !m.content.trim()) return null;
    if (m.content.length > (m.role === "user" ? MAX_MESSAGE : MAX_REPLY)) return null;
  }
  messages = messages.slice(messages.findIndex((m) => m.role === "user"));
  if (messages[0].role !== "user" || messages.at(-1).role !== "user") return null;
  return messages.map(({ role, content }) => ({ role, content }));
}

function errorCode(error) {
  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) return "unavailable";
  if (error instanceof Anthropic.RateLimitError) return "busy";
  return "failed";
}

async function chat(request, env) {
  if (request.method !== "POST") return fail(405, "method");
  // მხოლოდ ჩვენი საიტიდან
  if (request.headers.get("Origin") !== new URL(request.url).origin) return fail(403, "origin");

  const ip = request.headers.get("CF-Connecting-IP") ?? "local";
  const perVisitor = await env.CHAT_VISITOR_LIMIT.limit({ key: ip });
  if (!perVisitor.success) return fail(429, "slow_down");

  const raw = await readLimited(request);
  if (raw === null) return fail(413, "too_long");
  const messages = parseMessages(raw);
  if (!messages) return fail(400, "bad_request");

  if (!env.ANTHROPIC_API_KEY) {
    console.error(JSON.stringify({ message: "chat: ANTHROPIC_API_KEY is not set" }));
    return fail(503, "unavailable");
  }
  const everyone = await env.CHAT_TOTAL_LIMIT.limit({ key: "all" });
  if (!everyone.success) return fail(429, "busy");

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 60_000 });
  const stream = client.beta.messages.stream({
    model: MODEL,
    max_tokens: 6000, // ფიქრიც აქ ითვლება; ხარჯის ზედა ზღვარი ერთ პასუხზე
    output_config: { effort: "medium" },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: [
      { type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } },
      { type: "text", text: nowLine() },
    ],
    messages,
  });

  const encoder = new TextEncoder();
  // თითო ხაზი ერთი JSON: {text} ... და ბოლოს {done} ან {error}
  const body = new ReadableStream({
    async start(controller) {
      const send = (data) => controller.enqueue(encoder.encode(JSON.stringify(data) + "\n"));
      try {
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            send({ text: event.delta.text });
          }
        }
        const final = await stream.finalMessage();
        // საუბრის ტექსტს არსად ვწერთ, მხოლოდ რაოდენობებს
        console.log(JSON.stringify({
          message: "chat reply",
          model: final.model,
          stop: final.stop_reason,
          input: final.usage.input_tokens,
          cached: final.usage.cache_read_input_tokens,
          output: final.usage.output_tokens,
        }));
        send(final.stop_reason === "refusal" ? { error: "refused" } : { done: true });
      } catch (error) {
        if (stream.aborted) return;
        console.error(JSON.stringify({ message: "chat failed", type: error?.name, status: error?.status }));
        send({ error: errorCode(error) });
      }
      controller.close();
    },
    cancel() {
      stream.abort();
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/chat") return chat(request, env);
    if (pathname.startsWith("/api/")) return fail(404, "not_found");
    return env.ASSETS.fetch(request);
  },
  async scheduled() {
    await keepAlive();
  },
};
