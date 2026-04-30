import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { personas } from "../../../lib/personas";

export const runtime = "nodejs";

const allowedRoles = new Set(["user", "assistant"]);
const modelNames = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-3-flash-preview",
];

function sanitizeErrorText(text) {
  if (typeof text !== "string" || !text) {
    return "Unknown Gemini error";
  }

  let sanitized = text;
  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey) {
    sanitized = sanitized.split(apiKey).join("[REDACTED]");
  }

  sanitized = sanitized.replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED_GEMINI_KEY]");
  sanitized = sanitized.replace(/sk-[0-9A-Za-z_-]{10,}/g, "[REDACTED_OPENAI_KEY]");

  return sanitized;
}

function parseGeminiErrorPayload(text) {
  if (typeof text !== "string") {
    return {};
  }

  try {
    const parsed = JSON.parse(text);
    const apiError = parsed?.error;

    if (!apiError || typeof apiError !== "object") {
      return {};
    }

    return {
      status: typeof apiError.code === "number" ? apiError.code : undefined,
      code:
        typeof apiError.status === "string"
          ? apiError.status
          : typeof apiError.code === "string"
            ? apiError.code
            : undefined,
      message:
        typeof apiError.message === "string" ? apiError.message : undefined,
    };
  } catch {
    return {};
  }
}

function getGeminiErrorDetails(error) {
  const parsed = parseGeminiErrorPayload(error?.message);
  const status =
    typeof error?.status === "number"
      ? error.status
      : typeof parsed.status === "number"
        ? parsed.status
        : undefined;
  const code =
    ["string", "number"].includes(typeof error?.code)
      ? error.code
      : parsed.code;
  const message = sanitizeErrorText(parsed.message || error?.message);

  return { status, code, message };
}

function logGeminiError(error) {
  const details = getGeminiErrorDetails(error);
  console.error("Gemini API error:", details);
  return details;
}

function logGeminiModelError(model, error) {
  const details = getGeminiErrorDetails(error);
  console.error("Gemini model attempt failed:", {
    model,
    status: details.status,
    code: details.code,
    message: details.message,
  });
  return details;
}

async function generateWithFallback(ai, request) {
  const failures = [];

  for (const model of modelNames) {
    try {
      const response = await ai.models.generateContent({
        model,
        ...request,
      });
      const reply = response.text?.trim();

      if (reply) {
        return { reply, model };
      }

      failures.push({
        model,
        status: 502,
        code: "EMPTY_RESPONSE",
        message: "The model did not return a usable reply.",
      });

      console.error("Gemini model attempt failed:", {
        model,
        status: 502,
        code: "EMPTY_RESPONSE",
        message: "The model did not return a usable reply.",
      });
    } catch (error) {
      failures.push({
        model,
        ...logGeminiModelError(model, error),
      });
    }
  }

  const fallbackError = new Error("All Gemini model attempts failed.");
  fallbackError.name = "GeminiAllModelsFailed";
  fallbackError.failures = failures;
  throw fallbackError;
}

function createFriendlyGeminiMessage(failures) {
  const statuses = failures
    .map((failure) => failure?.status)
    .filter((status) => typeof status === "number");

  if (statuses.length && statuses.every((status) => status === 403)) {
    return {
      status: 403,
      error:
        "The Gemini request was denied. Please check the server API key, model access, or project permissions.",
    };
  }

  if (statuses.length && statuses.every((status) => status === 429)) {
    return {
      status: 429,
      error:
        "The Gemini API quota or rate limit was reached for this project. Please check Gemini usage limits, billing, or wait and try again.",
    };
  }

  if (statuses.some((status) => status === 401)) {
    return {
      status: 401,
      error:
        "The Gemini API key was rejected. Please verify your GEMINI_API_KEY value.",
    };
  }

  if (statuses.some((status) => status >= 500)) {
    return {
      status: 503,
      error: "The AI service is temporarily unavailable. Please try again shortly.",
    };
  }

  return {
    status: 500,
    error: "Something went wrong while generating the response. Please try again.",
  };
}

function normalizeMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0) {
    return null;
  }

  const normalized = messages
    .map((message) => {
      if (!message || typeof message !== "object") {
        return null;
      }

      const role = typeof message.role === "string" ? message.role : "";
      const content = typeof message.content === "string" ? message.content.trim() : "";

      if (!allowedRoles.has(role) || !content) {
        return null;
      }

      return { role, content };
    })
    .filter(Boolean);

  return normalized.length ? normalized : null;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const personaId =
      typeof body?.personaId === "string" ? body.personaId.trim().toLowerCase() : "";
    const persona = personas[personaId];

    if (!persona) {
      return NextResponse.json(
        { error: "Please choose a valid mentor persona before sending a message." },
        { status: 400 }
      );
    }

    const messages = normalizeMessages(body?.messages);

    if (!messages) {
      return NextResponse.json(
        { error: "Please send at least one valid chat message." },
        { status: 400 }
      );
    }

    const hasUserMessage = messages.some((message) => message.role === "user");
    const endsWithUserMessage = messages[messages.length - 1]?.role === "user";

    if (!hasUserMessage || !endsWithUserMessage) {
      return NextResponse.json(
        {
          error:
            "The chat request must include a user message as the latest turn before generating a reply.",
        },
        { status: 400 }
      );
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        {
          error:
            "The server is missing a Gemini API key. Add GEMINI_API_KEY to your local environment and try again.",
        },
        { status: 500 }
      );
    }

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });

    const conversationText = messages
      .map((message) => {
        const speaker = message.role === "assistant" ? "Assistant" : "User";
        return `${speaker}: ${message.content}`;
      })
      .join("\n\n");

    const result = await generateWithFallback(ai, {
      contents: `Conversation so far:

${conversationText}

Respond only to the latest user message as the selected AI persona simulation. Follow the persona rules, constraints, and output style exactly.`,
      config: {
        systemInstruction: persona.systemPrompt,
        temperature: 0.7,
      },
    });

    return NextResponse.json({ reply: result.reply });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "The request payload was invalid. Please try again." },
        { status: 400 }
      );
    }

    if (error?.name === "AbortError") {
      return NextResponse.json(
        { error: "The request was cancelled before completion." },
        { status: 499 }
      );
    }

    if (error?.name === "GeminiAllModelsFailed") {
      const friendly = createFriendlyGeminiMessage(error.failures || []);
      return NextResponse.json({ error: friendly.error }, { status: friendly.status });
    }

    const details = logGeminiError(error);
    const status = details.status ?? 500;
    const message =
      status === 401
        ? "The Gemini API key was rejected. Please verify your GEMINI_API_KEY value."
        : status === 403
          ? "The Gemini request was denied. Please check the server API key, model access, or project permissions."
        : status === 429
          ? "The Gemini API quota or rate limit was reached for this project. Please check Gemini usage limits, billing, or wait and try again."
          : status >= 500
            ? "The AI service is temporarily unavailable. Please try again shortly."
            : "Something went wrong while generating the response. Please try again.";

    return NextResponse.json({ error: message }, { status });
  }
}
