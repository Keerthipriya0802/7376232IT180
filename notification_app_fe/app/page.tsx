import { Log } from "@campus/logging-middleware";
import NotificationDashboard from "@/components/notification-dashboard";
import { fetchNotifications } from "@/lib/notifications";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let initialError: string | null = null;
  let notifications: Awaited<ReturnType<typeof fetchNotifications>> = [];

  try {
    notifications = await fetchNotifications({ limit: 100, page: 1 });
    await Log(
      "frontend",
      "info",
      "page",
      `all notifications page prepared with ${notifications.length} notifications`
    );
  } catch (error) {
    initialError = error instanceof Error ? error.message : "Unable to load notifications.";
    await Log("frontend", "error", "page", `all notifications page failed: ${initialError}`);
  }

  return <NotificationDashboard mode="all" notifications={notifications} initialError={initialError} />;
}
