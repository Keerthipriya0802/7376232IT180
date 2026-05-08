import { Log, type LogLevel, type LogPackage, type LogStack } from "@campus/logging-middleware";
import { NextResponse } from "next/server";

const allowedStacks = new Set<LogStack>(["backend", "frontend"]);
const allowedLevels = new Set<LogLevel>(["debug", "info", "warn", "error", "fatal"]);
const allowedPackages = new Set<LogPackage>([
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

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as Record<string, unknown>;
    const stack = String(payload.stack || "").trim().toLowerCase() as LogStack;
    const level = String(payload.level || "").trim().toLowerCase() as LogLevel;
    const packageName = String(payload.package || "").trim().toLowerCase() as LogPackage;
    const message = String(payload.message || "").trim();

    if (!allowedStacks.has(stack) || !allowedLevels.has(level) || !allowedPackages.has(packageName) || !message) {
      return NextResponse.json({ message: "Invalid log payload." }, { status: 400 });
    }

    const result = await Log(stack, level, packageName, message);

    if (!result) {
      return NextResponse.json({ message: "Log forwarding failed." }, { status: 502 });
    }

    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json({ message: "Invalid log request." }, { status: 400 });
  }
}
