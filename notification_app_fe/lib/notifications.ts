import { Log } from "@campus/logging-middleware";

export type NotificationType = "Event" | "Result" | "Placement";

export interface CampusNotification {
  ID: string;
  Type: NotificationType;
  Message: string;
  Timestamp: string;
}

export interface NotificationsResponse {
  notifications: CampusNotification[];
}

export interface NotificationQueryOptions {
  limit?: number;
  page?: number;
  notificationType?: NotificationType;
}

const NOTIFICATIONS_API_URL =
  process.env.EVALUATION_NOTIFICATIONS_URL ||
  "http://4.224.186.213/evaluation-service/notifications";

const VALID_NOTIFICATION_TYPES = new Set<NotificationType>([
  "Event",
  "Result",
  "Placement"
]);

function getAuthHeaders() {
  const token = process.env.EVALUATION_ACCESS_TOKEN?.trim();

  if (!token) {
    throw new Error("Missing EVALUATION_ACCESS_TOKEN for protected notification API access.");
  }

  return {
    Authorization: `Bearer ${token}`
  };
}

function normalizeNotification(candidate: Record<string, unknown>): CampusNotification | null {
  const id = typeof candidate.ID === "string" ? candidate.ID.trim() : "";
  const type = typeof candidate.Type === "string" ? candidate.Type.trim() : "";
  const message = typeof candidate.Message === "string" ? candidate.Message.trim() : "";
  const timestamp = typeof candidate.Timestamp === "string" ? candidate.Timestamp.trim() : "";

  if (!id || !message || !timestamp || !VALID_NOTIFICATION_TYPES.has(type as NotificationType)) {
    return null;
  }

  return {
    ID: id,
    Type: type as NotificationType,
    Message: message,
    Timestamp: timestamp
  };
}

function buildNotificationsUrl(options: NotificationQueryOptions = {}) {
  const url = new URL(NOTIFICATIONS_API_URL);

  if (typeof options.limit === "number") {
    url.searchParams.set("limit", String(options.limit));
  }

  if (typeof options.page === "number") {
    url.searchParams.set("page", String(options.page));
  }

  if (options.notificationType) {
    url.searchParams.set("notification_type", options.notificationType);
  }

  return url;
}

export async function fetchNotifications(
  options: NotificationQueryOptions = {}
): Promise<CampusNotification[]> {
  const queryDescription = [
    options.limit ? `limit=${options.limit}` : "limit=default",
    options.page ? `page=${options.page}` : "page=default",
    options.notificationType ? `notification_type=${options.notificationType}` : "notification_type=all"
  ].join(", ");

  await Log(
    "frontend",
    "info",
    "api",
    `starting notification fetch with ${queryDescription}`
  ).catch(() => null);

  const response = await fetch(buildNotificationsUrl(options), {
    method: "GET",
    headers: {
      ...getAuthHeaders(),
      "Content-Type": "application/json"
    },
    cache: "no-store"
  });

  if (!response.ok) {
    const responseText = await response.text().catch(() => "");
    await Log(
      "frontend",
      "error",
      "api",
      `notification fetch failed with status ${response.status}: ${responseText || "no response body"}`
    );
    throw new Error(`Unable to fetch notifications. Server responded with ${response.status}.`);
  }

  const payload = (await response.json()) as Partial<NotificationsResponse>;
  const notifications = Array.isArray(payload.notifications)
    ? payload.notifications
        .map((candidate) => normalizeNotification(candidate as Record<string, unknown>))
        .filter((value): value is CampusNotification => value !== null)
    : [];

  await Log(
    "frontend",
    "info",
    "api",
    `notification fetch completed with ${notifications.length} normalized items`
  );

  return notifications;
}

export function parseTimestamp(timestamp: string): number {
  const [datePart, timePart] = timestamp.split(" ");

  if (!datePart || !timePart) {
    return 0;
  }

  const [year, month, day] = datePart.split("-").map(Number);
  const [hour, minute, second] = timePart.split(":").map(Number);

  if ([year, month, day, hour, minute, second].some((value) => Number.isNaN(value))) {
    return 0;
  }

  return new Date(year, month - 1, day, hour, minute, second).getTime();
}
