const LOG_API_URL = process.env.EVALUATION_LOGS_URL || "http://4.224.186.213/evaluation-service/logs";
const DEFAULT_TOKEN = process.env.EVALUATION_ACCESS_TOKEN || "";

const allowedStacks = new Set(["backend", "frontend"]);
const allowedLevels = new Set(["debug", "info", "warn", "error", "fatal"]);
const allowedPackages = new Set([
  "cache",
  "controller",
  "cron_job",
  "db",
  "domain",
  "handler",
  "repository",
  "route",
  "service",
  "api",
  "component",
  "hook",
  "page",
  "state",
  "style",
  "auth",
  "config",
  "middleware",
  "utils"
]);

function normalizeValue(value) {
  return String(value || "").trim().toLowerCase();
}

function buildHeaders() {
  const headers = {
    "Content-Type": "application/json"
  };

  if (DEFAULT_TOKEN) {
    headers.Authorization = `Bearer ${DEFAULT_TOKEN}`;
  }

  return headers;
}

export async function Log(stack, level, packageName, message) {
  const normalizedStack = normalizeValue(stack);
  const normalizedLevel = normalizeValue(level);
  const normalizedPackage = normalizeValue(packageName);
  const normalizedMessage = String(message || "").trim();

  if (!allowedStacks.has(normalizedStack)) {
    return null;
  }

  if (!allowedLevels.has(normalizedLevel)) {
    return null;
  }

  if (!allowedPackages.has(normalizedPackage)) {
    return null;
  }

  if (!normalizedMessage) {
    return null;
  }

  try {
    const response = await fetch(LOG_API_URL, {
      method: "POST",
      headers: buildHeaders(),
      body: JSON.stringify({
        stack: normalizedStack,
        level: normalizedLevel,
        package: normalizedPackage,
        message: normalizedMessage
      }),
      cache: "no-store"
    });

    if (!response.ok) {
      return null;
    }

    return await response.json();
  } catch {
    return null;
  }
}
