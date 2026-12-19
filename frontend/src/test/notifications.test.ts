import { describe, expect, it, vi } from "vitest";
import { showBrowserNotification } from "../lib/notifications";

describe("browser notification fallback", () => {
  it("does not throw when permission is denied", () => {
    vi.stubGlobal("Notification", {
      permission: "denied",
    });
    expect(showBrowserNotification("Invite", "Join now")).toBe(false);
  });
});
