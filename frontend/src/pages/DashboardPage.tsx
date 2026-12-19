import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Avatar } from "../components/Avatar";
import { api } from "../lib/api";
import { requestBrowserNotificationPermission, showBrowserNotification } from "../lib/notifications";
import type { Contact, Invitation, Meeting, NotificationItem, Recent, SearchUser } from "../lib/types";

export function DashboardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchUser[]>([]);
  const [searched, setSearched] = useState(false);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [recents, setRecents] = useState<Recent[]>([]);
  const [incoming, setIncoming] = useState<Invitation[]>([]);
  const [outgoing, setOutgoing] = useState<Invitation[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [activeMeeting, setActiveMeeting] = useState<Meeting | null>(null);
  const [invitePrompt, setInvitePrompt] = useState<Invitation | null>(null);
  const [permissionNote, setPermissionNote] = useState("");

  const load = async () => {
    const [contactData, recentData, incomingData, outgoingData, notificationData] = await Promise.all([
      api<Contact[]>("/api/contacts/"),
      api<Recent[]>("/api/recents/"),
      api<Invitation[]>("/api/invitations/incoming/"),
      api<Invitation[]>("/api/invitations/outgoing/"),
      api<{ unread_count: number; results: NotificationItem[] }>("/api/notifications/"),
    ]);
    setContacts(contactData);
    setRecents(recentData);
    setIncoming(incomingData);
    setOutgoing(outgoingData);
    setNotifications(notificationData.results);
    setUnread(notificationData.unread_count);
  };

  useEffect(() => {
    void load();
    void requestBrowserNotificationPermission().then((permission) => {
      if (permission === "denied") setPermissionNote(t("notificationsDenied"));
    });
  }, [t]);

  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const socket = new WebSocket(`${protocol}://${window.location.host}/ws/notifications/`);
    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === "notification") {
        setNotifications((current) => [data.notification, ...current]);
        setUnread((count) => count + 1);
        showBrowserNotification(t("appName"), t(data.notification.type));
        void load();
      }
    };
    return () => socket.close();
  }, [t]);

  const search = async (event: FormEvent) => {
    event.preventDefault();
    const data = await api<SearchUser[]>(`/api/users/search/?q=${encodeURIComponent(query)}`);
    setResults(data);
    setSearched(true);
  };

  const createMeeting = async () => {
    const meeting = await api<Meeting>("/api/meetings/", { method: "POST" });
    setActiveMeeting(meeting);
    navigate(`/meetings/${meeting.id}`);
  };

  const invite = async (username: string) => {
    let meeting = activeMeeting;
    if (!meeting) {
      meeting = await api<Meeting>("/api/meetings/", { method: "POST" });
      setActiveMeeting(meeting);
    }
    await api(`/api/meetings/${meeting.id}/invitations/`, {
      method: "POST",
      body: JSON.stringify({ username }),
    });
    await load();
  };

  const pendingIncoming = useMemo(() => incoming.filter((item) => item.status === "pending"), [incoming]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t("dashboard")}</h1>
          {permissionNote ? <p className="text-sm text-[var(--color-muted)]">{permissionNote}</p> : null}
        </div>
        <button className="rounded-xl bg-[var(--color-accent)] px-4 py-2 font-medium text-white" onClick={() => void createMeeting()}>
          {t("createMeeting")}
        </button>
      </div>

      <section className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-panel)] p-5">
        <form className="flex gap-2" onSubmit={search}>
          <input
            className="flex-1 rounded-xl border border-[var(--color-line)] bg-transparent px-3 py-2"
            placeholder={t("searchPlaceholder")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button className="rounded-xl border border-[var(--color-line)] px-4 py-2" type="submit">
            {t("searchUsers")}
          </button>
        </form>
        <div className="mt-4 space-y-2">
          {searched && results.length === 0 ? <p className="text-sm text-[var(--color-muted)]">{t("emptySearch")}</p> : null}
          {results.map((user) => (
            <div key={user.id} className="flex items-center justify-between rounded-xl border border-[var(--color-line)] px-3 py-2">
              <div className="flex items-center gap-3">
                <Avatar name={user.display_name} />
                <div>
                  <p className="font-medium">{user.display_name}</p>
                  <p className="text-sm text-[var(--color-muted)]">@{user.username}</p>
                </div>
              </div>
              <div className="flex gap-2">
                {!user.is_contact ? (
                  <button className="rounded-lg border border-[var(--color-line)] px-3 py-1 text-sm" onClick={() => void api("/api/contacts/", { method: "POST", body: JSON.stringify({ username: user.username }) }).then(load)}>
                    {t("addContact")}
                  </button>
                ) : null}
                <button className="rounded-lg bg-[var(--color-accent)] px-3 py-1 text-sm text-white" onClick={() => void invite(user.username)}>
                  {t("invite")}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <ListCard title={t("contacts")} empty={t("emptyContacts")} items={contacts.map((item) => ({
          key: String(item.id),
          name: item.user.display_name,
          subtitle: `@${item.user.username}`,
          action: (
            <div className="flex gap-2">
              <button className="text-sm" onClick={() => void invite(item.user.username)}>{t("invite")}</button>
              <button className="text-sm text-[var(--color-danger)]" onClick={() => void api(`/api/contacts/${item.id}/`, { method: "DELETE" }).then(load)}>{t("removeContact")}</button>
            </div>
          ),
        }))} />
        <ListCard title={t("recents")} empty={t("emptyRecents")} items={recents.map((item) => ({
          key: String(item.id),
          name: item.user.display_name,
          subtitle: `${t(item.last_activity)} · ${new Date(item.last_interacted_at).toLocaleString()}`,
          action: item.last_meeting_status === "active" && item.last_meeting_id ? (
            <button className="text-sm" onClick={() => navigate(`/meetings/${item.last_meeting_id}`)}>{t("join")}</button>
          ) : null,
        }))} />
        <ListCard title={t("incomingInvitations")} empty={t("emptyInvitations")} items={pendingIncoming.map((item) => ({
          key: String(item.id),
          name: item.inviter.display_name,
          subtitle: `@${item.inviter.username}`,
          action: (
            <div className="flex gap-2">
              <button className="text-sm" onClick={() => void api(`/api/invitations/${item.id}/accept/`, { method: "POST" }).then(() => { setInvitePrompt(item); return load(); })}>{t("accept")}</button>
              <button className="text-sm" onClick={() => void api(`/api/invitations/${item.id}/decline/`, { method: "POST" }).then(load)}>{t("decline")}</button>
            </div>
          ),
        }))} />
        <ListCard title={t("outgoingInvitations")} empty={t("emptyInvitations")} items={outgoing.map((item) => ({
          key: String(item.id),
          name: item.invitee.display_name,
          subtitle: t(item.status),
          action: item.status === "pending" ? (
            <button className="text-sm" onClick={() => void api(`/api/invitations/${item.id}/cancel/`, { method: "POST" }).then(load)}>{t("cancel")}</button>
          ) : item.status === "accepted" && item.meeting_status === "active" ? (
            <button className="text-sm" onClick={() => navigate(`/meetings/${item.meeting_id}`)}>{t("join")}</button>
          ) : null,
        }))} />
      </div>

      <section className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-panel)] p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-medium">{t("notifications")} {unread ? <span className="text-sm text-[var(--color-accent)]">({unread} {t("unread")})</span> : null}</h2>
          <button className="text-sm" onClick={() => void api("/api/notifications/read-all/", { method: "POST" }).then(load)}>{t("markAllRead")}</button>
        </div>
        {notifications.length === 0 ? <p className="text-sm text-[var(--color-muted)]">{t("emptyNotifications")}</p> : null}
        <div className="space-y-2">
          {notifications.map((item) => (
            <button key={item.id} className="block w-full rounded-xl border border-[var(--color-line)] px-3 py-2 text-start" onClick={() => void api(`/api/notifications/${item.id}/read/`, { method: "POST" }).then(load)}>
              <p className="text-sm font-medium">{t(item.type)}</p>
              <p className="text-xs text-[var(--color-muted)]">{new Date(item.created_at).toLocaleString()}</p>
            </button>
          ))}
        </div>
      </section>

      {invitePrompt ? (
        <div className="fixed inset-0 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[var(--color-panel)] p-5">
            <p>{t("addToContactsPrompt", { name: invitePrompt.inviter.display_name })}</p>
            <div className="mt-4 flex justify-end gap-2">
              <button className="rounded-lg border border-[var(--color-line)] px-3 py-1" onClick={() => { const meetingId = invitePrompt.meeting_id; setInvitePrompt(null); navigate(`/meetings/${meetingId}`); }}>{t("cancel")}</button>
              <button className="rounded-lg bg-[var(--color-accent)] px-3 py-1 text-white" onClick={() => void api("/api/contacts/", { method: "POST", body: JSON.stringify({ username: invitePrompt.inviter.username }) }).then(() => { const meetingId = invitePrompt.meeting_id; setInvitePrompt(null); navigate(`/meetings/${meetingId}`); })}>{t("addContact")}</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ListCard({
  title,
  empty,
  items,
}: {
  title: string;
  empty: string;
  items: { key: string; name: string; subtitle: string; action: ReactNode }[];
}) {
  return (
    <section className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-panel)] p-5">
      <h2 className="mb-3 font-medium">{title}</h2>
      {items.length === 0 ? <p className="text-sm text-[var(--color-muted)]">{empty}</p> : null}
      <div className="space-y-2">
        {items.map((item) => (
          <div key={item.key} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--color-line)] px-3 py-2">
            <div className="flex items-center gap-3">
              <Avatar name={item.name} size="sm" />
              <div>
                <p className="text-sm font-medium">{item.name}</p>
                <p className="text-xs text-[var(--color-muted)]">{item.subtitle}</p>
              </div>
            </div>
            {item.action}
          </div>
        ))}
      </div>
    </section>
  );
}
