import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { GoogleGenAI } from "@google/genai";

const modelNames = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-3-flash-preview",
];

function loadEnvLocal() {
  if (process.env.GEMINI_API_KEY) {
    return;
  }

  const envPath = path.join(process.cwd(), ".env.local");

  if (!existsSync(envPath)) {
    return;
  }

  const file = readFileSync(envPath, "utf8");

  for (const line of file.split(/\r?\n/)) {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separatorIndex = trimmed.indexOf("=");

    if (separatorIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();

    if (!key || process.env[key]) {
      continue;
    }

    let value = trimmed.slice(separatorIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    process.env[key] = value;
  }
}

function sanitizeText(text) {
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

function getErrorDetails(error) {
  const parsed = parseGeminiErrorPayload(error?.message);

  return {
    status:
      typeof error?.status === "number"
        ? error.status
        : typeof parsed.status === "number"
          ? parsed.status
          : undefined,
    code:
      ["string", "number"].includes(typeof error?.code) ? error.code : parsed.code,
    message: sanitizeText(parsed.message || error?.message),
  };
}

async function testModels(ai) {
  const failures = [];

  for (const model of modelNames) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents:
          "Reply in one short sentence confirming that the Gemini integration test is working.",
      });

      console.log(`Gemini model succeeded: ${model}`);
      console.log((response.text || "No text returned by Gemini.").trim());
      return true;
    } catch (error) {
      const details = getErrorDetails(error);
      failures.push({ model, ...details });
      console.error("Gemini model attempt failed:", {
        model,
        status: details.status,
        code: details.code,
        message: details.message,
      });
    }
  }

  const blockedByAccountOrQuota =
    failures.length === modelNames.length &&
    failures.every(
      (failure) => failure.status === 403 || failure.status === 429
    );

  if (blockedByAccountOrQuota) {
    console.error(
      "All fallback models failed with project/account/quota-related Gemini errors."
    );
  } else {
    console.error("All fallback models failed.");
  }

  return false;
}

async function main() {
  loadEnvLocal();

  if (!process.env.GEMINI_API_KEY) {
    console.error("Gemini test failed:", {
      status: undefined,
      code: "missing_api_key",
      message: "GEMINI_API_KEY was not found in the environment or .env.local",
    });
    return false;
  }

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
  });

  try {
    return await testModels(ai);
  } catch (error) {
    console.error("Gemini test failed:", getErrorDetails(error));
    return false;
  }
}

const succeeded = await main();

if (!succeeded) {
  process.exitCode = 1;
}
