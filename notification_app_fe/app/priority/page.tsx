import { Log } from "@campus/logging-middleware";
import NotificationDashboard from "@/components/notification-dashboard";
import { fetchNotifications } from "@/lib/notifications";

export const dynamic = "force-dynamic";

export default async function PriorityPage() {
  let initialError: string | null = null;
  let notifications: Awaited<ReturnType<typeof fetchNotifications>> = [];

  try {
    notifications = await fetchNotifications({ limit: 100, page: 1 });
    await Log(
      "frontend",
      "info",
      "page",
      `priority inbox page prepared with ${notifications.length} notifications`
    );
  } catch (error) {
    initialError = error instanceof Error ? error.message : "Unable to load priority notifications.";
    await Log("frontend", "error", "page", `priority inbox page failed: ${initialError}`);
  }

  return <NotificationDashboard mode="priority" notifications={notifications} initialError={initialError} />;
}
