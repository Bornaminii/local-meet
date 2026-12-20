export function browserNotificationsSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | "unsupported"> {
  if (!browserNotificationsSupported()) {
    return "unsupported";
  }
  if (Notification.permission === "granted" || Notification.permission === "denied") {
    return Notification.permission;
  }
  return Notification.requestPermission();
}

export function showBrowserNotification(title: string, body: string): boolean {
  if (!browserNotificationsSupported() || Notification.permission !== "granted") {
    return false;
  }
  new Notification(title, { body });
  return true;
}
