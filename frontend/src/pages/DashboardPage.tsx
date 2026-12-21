import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Bell,
  BellOff,
  Check,
  CheckCheck,
  Clock,
  Loader2,
  PhoneIncoming,
  Search,
  Send,
  Trash2,
  UserPlus,
  Users,
  Video,
  X,
} from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { Avatar } from "../components/Avatar";
import { EmptyState } from "../components/EmptyState";
import { Modal } from "../components/Modal";
import { useToast } from "../components/Toast";
import { api } from "../lib/api";
import { requestBrowserNotificationPermission, showBrowserNotification } from "../lib/notifications";
import type { Contact, Invitation, Meeting, NotificationItem, Recent, SearchUser } from "../lib/types";

type PeopleTab = "contacts" | "recents" | "outgoing";

function statusTone(status: string): string {
  switch (status) {
    case "accepted":
    case "joined":
      return "bg-[var(--color-success-soft)] text-[var(--color-success)]";
    case "pending":
    case "invited":
      return "bg-[var(--color-accent-soft)] text-[var(--color-accent)]";
    case "declined":
    case "removed":
      return "bg-[var(--color-danger-soft)] text-[var(--color-danger)]";
    default:
      return "bg-[var(--color-elevated)] text-[var(--color-muted)]";
  }
}

export function DashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchUser[]>([]);
  const [searched, setSearched] = useState(false);
  const [searching, setSearching] = useState(false);
  const [creatingMeeting, setCreatingMeeting] = useState(false);

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [recents, setRecents] = useState<Recent[]>([]);
  const [incoming, setIncoming] = useState<Invitation[]>([]);
  const [outgoing, setOutgoing] = useState<Invitation[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [activeMeeting, setActiveMeeting] = useState<Meeting | null>(null);
  const [invitePrompt, setInvitePrompt] = useState<Invitation | null>(null);
  const [permissionNote, setPermissionNote] = useState("");
  const [activeTab, setActiveTab] = useState<PeopleTab>("contacts");

  const load = async () => {
    try {
      const [contactData, recentData, incomingData, outgoingData, notificationData] =
        await Promise.all([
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
    } catch {
      // ignore initial transient load failure
    }
  };

  useEffect(() => {
    void load();
    void requestBrowserNotificationPermission().then((permission) => {
      if (permission === "denied") setPermissionNote(t("notificationsDenied"));
    });
  }, [t]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const socket = new WebSocket(`${protocol}://${window.location.host}/ws/notifications/`);
    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === "notification") {
        setNotifications((current) => [data.notification, ...current]);
        setUnread((count) => count + 1);
        showBrowserNotification(t("appName"), t(data.notification.type));
        toast(t(data.notification.type), "info");
        void load();
      }
    };
    return () => socket.close();
  }, [t, toast]);

  const search = async (event: FormEvent) => {
    event.preventDefault();
    if (!query.trim()) {
      setResults([]);
      setSearched(false);
      return;
    }
    setSearching(true);
    try {
      const data = await api<SearchUser[]>(
        `/api/users/search/?q=${encodeURIComponent(query.trim())}`,
      );
      setResults(data);
      setSearched(true);
    } catch {
      toast(t("errorGeneric"), "error");
    } finally {
      setSearching(false);
    }
  };

  const clearSearch = () => {
    setQuery("");
    setResults([]);
    setSearched(false);
  };

  const createMeeting = async () => {
    setCreatingMeeting(true);
    try {
      const meeting = await api<Meeting>("/api/meetings/", { method: "POST" });
      setActiveMeeting(meeting);
      navigate(`/meetings/${meeting.id}`);
    } catch {
      toast(t("errorGeneric"), "error");
      setCreatingMeeting(false);
    }
  };

  const invite = async (username: string) => {
    try {
      let meeting = activeMeeting;
      if (!meeting) {
        meeting = await api<Meeting>("/api/meetings/", { method: "POST" });
        setActiveMeeting(meeting);
      }
      await api(`/api/meetings/${meeting.id}/invitations/`, {
        method: "POST",
        body: JSON.stringify({ username }),
      });
      toast(t("inviteSent", { username }), "success");
      await load();
    } catch (err) {
      const detail = err as { detail?: string };
      toast(detail.detail || t("errorGeneric"), "error");
    }
  };

  const addContact = async (username: string) => {
    try {
      await api("/api/contacts/", {
        method: "POST",
        body: JSON.stringify({ username }),
      });
      toast(t("contactAdded", { username }), "success");
      setResults((curr) =>
        curr.map((u) => (u.username === username ? { ...u, is_contact: true } : u)),
      );
      await load();
    } catch {
      toast(t("errorGeneric"), "error");
    }
  };

  const removeContact = async (id: number) => {
    try {
      await api(`/api/contacts/${id}/`, { method: "DELETE" });
      toast(t("contactRemoved"), "info");
      await load();
    } catch {
      toast(t("errorGeneric"), "error");
    }
  };

  const pendingIncoming = useMemo(
    () => incoming.filter((item) => item.status === "pending"),
    [incoming],
  );

  return (
    <div className="animate-fade-in-up space-y-6">
      {/* Command Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-ink)] sm:text-3xl">
            {t("welcomeBack", { name: user?.display_name || user?.username || "" })}
          </h1>
          <p className="mt-1 text-sm text-[var(--color-muted)]">{t("dashboardSubtitle")}</p>
        </div>
        <button
          type="button"
          onClick={() => void createMeeting()}
          disabled={creatingMeeting}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--color-primary-ink)] shadow-sm transition hover:bg-[var(--color-primary-hover)] active:scale-[0.98] disabled:opacity-50"
        >
          {creatingMeeting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Video className="h-4 w-4" />
          )}
          <span>{t("createMeeting")}</span>
        </button>
      </header>

      {/* Browser notification subtle notice */}
      {permissionNote ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--color-line)] bg-[var(--color-panel)] px-3.5 py-2.5 text-xs text-[var(--color-muted)]">
          <div className="flex items-center gap-2">
            <BellOff className="h-3.5 w-3.5 shrink-0" />
            <span>{permissionNote}</span>
          </div>
          <button
            type="button"
            onClick={() => setPermissionNote("")}
            className="rounded-md p-1 transition hover:bg-[var(--color-hover)] hover:text-[var(--color-ink)]"
            aria-label={t("close")}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* Urgent Incoming Invitations Banner */}
      {pendingIncoming.length > 0 ? (
        <section className="overflow-hidden rounded-2xl border border-[var(--color-accent-border)] bg-[var(--color-accent-soft)]/50 p-4 backdrop-blur-sm">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wide text-[var(--color-accent)] uppercase">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--color-accent)] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--color-accent)]" />
            </span>
            <PhoneIncoming className="h-3.5 w-3.5" />
            <span>
              {t("incomingInvitations")} ({pendingIncoming.length})
            </span>
          </div>
          <div className="space-y-2">
            {pendingIncoming.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-line-strong)] bg-[var(--color-panel)] p-3"
              >
                <div className="flex items-center gap-3">
                  <Avatar name={item.inviter.display_name} size="sm" />
                  <div>
                    <p className="text-sm font-semibold text-[var(--color-ink)]">
                      {item.inviter.display_name}
                    </p>
                    <p className="font-mono text-xs text-[var(--color-muted)]">
                      @{item.inviter.username}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void api(`/api/invitations/${item.id}/decline/`, { method: "POST" }).then(
                        load,
                      )
                    }
                    className="rounded-lg border border-[var(--color-line-strong)] bg-transparent px-3 py-1.5 text-xs font-medium text-[var(--color-ink-secondary)] transition hover:bg-[var(--color-hover)] hover:text-[var(--color-ink)]"
                  >
                    {t("decline")}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void api(`/api/invitations/${item.id}/accept/`, { method: "POST" }).then(
                        () => {
                          setInvitePrompt(item);
                          return load();
                        },
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-primary-ink)] transition hover:bg-[var(--color-primary-hover)] active:scale-[0.98]"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{t("accept")}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Command Search Panel */}
      <section className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-panel)] p-4 sm:p-5">
        <form className="flex items-center gap-2" onSubmit={search}>
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
            <input
              ref={searchInputRef}
              className="w-full rounded-xl border border-[var(--color-line-strong)] bg-[var(--color-canvas)]/70 py-2.5 ps-10 pe-10 text-sm text-[var(--color-ink)] transition placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:bg-[var(--color-panel)] focus:outline-none"
              placeholder={t("searchPlaceholder")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query ? (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--color-muted)] transition hover:bg-[var(--color-hover)] hover:text-[var(--color-ink)]"
                aria-label={t("close")}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute end-3 top-1/2 hidden -translate-y-1/2 rounded border border-[var(--color-line-strong)] bg-[var(--color-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--color-muted)] sm:inline-block">
                /
              </kbd>
            )}
          </div>
          <button
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-line-strong)] bg-[var(--color-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--color-ink)] transition hover:bg-[var(--color-hover)] active:scale-[0.98] disabled:opacity-50"
            type="submit"
            disabled={searching}
          >
            {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : t("searchUsers")}
          </button>
        </form>

        {searched ? (
          <div className="mt-4 space-y-2 border-t border-[var(--color-line)] pt-4">
            {results.length === 0 ? (
              <EmptyState icon={<Search className="h-4 w-4" />} message={t("emptySearch")} />
            ) : (
              results.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-line)] bg-[var(--color-canvas)]/50 px-3.5 py-2.5 transition hover:border-[var(--color-line-strong)]"
                >
                  <div className="flex items-center gap-3">
                    <Avatar name={item.display_name} size="sm" />
                    <div>
                      <p className="text-sm font-medium text-[var(--color-ink)]">
                        {item.display_name}
                      </p>
                      <p className="font-mono text-xs text-[var(--color-muted)]">
                        @{item.username}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {!item.is_contact ? (
                      <button
                        type="button"
                        onClick={() => void addContact(item.username)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-line-strong)] bg-[var(--color-panel)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink-secondary)] transition hover:bg-[var(--color-hover)] hover:text-[var(--color-ink)]"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        <span>{t("addContact")}</span>
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => void invite(item.username)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--color-primary-ink)] transition hover:bg-[var(--color-primary-hover)] active:scale-[0.98]"
                    >
                      <Send className="h-3 w-3" />
                      <span>{t("invite")}</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : null}
      </section>

      {/* Bento Workspace Grid */}
      <div className="grid gap-5 lg:grid-cols-[1.45fr_1fr]">
        {/* People Hub (Tabbed: Contacts / Recents / Outgoing) */}
        <section className="flex flex-col rounded-2xl border border-[var(--color-line)] bg-[var(--color-panel)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold tracking-tight text-[var(--color-ink)]">
              {t("people")}
            </h2>
            <div
              role="tablist"
              className="inline-flex rounded-xl border border-[var(--color-line)] bg-[var(--color-canvas)]/70 p-1"
            >
              {(
                [
                  { id: "contacts", label: t("contacts"), count: contacts.length },
                  { id: "recents", label: t("recents"), count: recents.length },
                  { id: "outgoing", label: t("outgoingInvitations"), count: outgoing.length },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition ${
                      active
                        ? "bg-[var(--color-panel)] text-[var(--color-ink)] shadow-xs ring-1 ring-[var(--color-line-strong)]"
                        : "text-[var(--color-muted)] hover:text-[var(--color-ink)]"
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.count > 0 ? (
                      <span className="font-mono text-[10px] tabular-nums opacity-75">
                        {tab.count}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 flex-1 space-y-2">
            {activeTab === "contacts" ? (
              contacts.length === 0 ? (
                <EmptyState icon={<Users className="h-4 w-4" />} message={t("emptyContacts")} />
              ) : (
                contacts.map((item) => (
                  <div
                    key={item.id}
                    className="group flex items-center justify-between gap-3 rounded-xl border border-[var(--color-line)] bg-[var(--color-canvas)]/40 px-3.5 py-2.5 transition hover:border-[var(--color-line-strong)] hover:bg-[var(--color-elevated)]/60"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={item.user.display_name} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[var(--color-ink)]">
                          {item.user.display_name}
                        </p>
                        <p className="truncate font-mono text-xs text-[var(--color-muted)]">
                          @{item.user.username}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void invite(item.user.username)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-line-strong)] bg-[var(--color-panel)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-ink)] transition hover:bg-[var(--color-primary)] hover:text-[var(--color-primary-ink)]"
                      >
                        <Send className="h-3 w-3" />
                        <span>{t("invite")}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void removeContact(item.id)}
                        className="rounded-lg p-1.5 text-[var(--color-muted)] transition hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)]"
                        title={t("removeContact")}
                        aria-label={t("removeContact")}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )
            ) : null}

            {activeTab === "recents" ? (
              recents.length === 0 ? (
                <EmptyState icon={<Clock className="h-4 w-4" />} message={t("emptyRecents")} />
              ) : (
                recents.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--color-line)] bg-[var(--color-canvas)]/40 px-3.5 py-2.5 transition hover:border-[var(--color-line-strong)]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={item.user.display_name} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-medium text-[var(--color-ink)]">
                            {item.user.display_name}
                          </p>
                          <span
                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium ${statusTone(item.last_activity)}`}
                          >
                            {t(item.last_activity)}
                          </span>
                        </div>
                        <p className="mt-0.5 font-mono text-[11px] text-[var(--color-muted)] tabular-nums">
                          {new Date(item.last_interacted_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    {item.last_meeting_status === "active" && item.last_meeting_id ? (
                      <button
                        type="button"
                        onClick={() => navigate(`/meetings/${item.last_meeting_id}`)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--color-success-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--color-success)] transition hover:brightness-110"
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-success)]" />
                        <span>{t("join")}</span>
                      </button>
                    ) : null}
                  </div>
                ))
              )
            ) : null}

            {activeTab === "outgoing" ? (
              outgoing.length === 0 ? (
                <EmptyState icon={<Send className="h-4 w-4" />} message={t("emptyInvitations")} />
              ) : (
                outgoing.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--color-line)] bg-[var(--color-canvas)]/40 px-3.5 py-2.5 transition hover:border-[var(--color-line-strong)]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={item.invitee.display_name} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[var(--color-ink)]">
                          {item.invitee.display_name}
                        </p>
                        <span
                          className={`mt-0.5 inline-block rounded-md px-1.5 py-0.5 text-[10px] font-medium ${statusTone(item.status)}`}
                        >
                          {t(item.status)}
                        </span>
                      </div>
                    </div>
                    {item.status === "pending" ? (
                      <button
                        type="button"
                        onClick={() =>
                          void api(`/api/invitations/${item.id}/cancel/`, { method: "POST" }).then(
                            load,
                          )
                        }
                        className="shrink-0 rounded-lg border border-[var(--color-line-strong)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-muted)] transition hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)]"
                      >
                        {t("cancel")}
                      </button>
                    ) : item.status === "accepted" && item.meeting_status === "active" ? (
                      <button
                        type="button"
                        onClick={() => navigate(`/meetings/${item.meeting_id}`)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--color-primary-ink)] transition hover:bg-[var(--color-primary-hover)]"
                      >
                        <span>{t("join")}</span>
                      </button>
                    ) : null}
                  </div>
                ))
              )
            ) : null}
          </div>
        </section>

        {/* Activity / Notifications Panel */}
        <section className="flex flex-col rounded-2xl border border-[var(--color-line)] bg-[var(--color-panel)] p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold tracking-tight text-[var(--color-ink)]">
                {t("notifications")}
              </h2>
              {unread > 0 ? (
                <span className="inline-flex items-center rounded-full bg-[var(--color-accent-soft)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--color-accent)] tabular-nums">
                  {unread}
                </span>
              ) : null}
            </div>
            {unread > 0 ? (
              <button
                type="button"
                onClick={() => void api("/api/notifications/read-all/", { method: "POST" }).then(load)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--color-muted)] transition hover:bg-[var(--color-hover)] hover:text-[var(--color-ink)]"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>{t("markAllRead")}</span>
              </button>
            ) : null}
          </div>

          <div className="mt-4 flex-1 space-y-2">
            {notifications.length === 0 ? (
              <EmptyState icon={<Bell className="h-4 w-4" />} message={t("emptyNotifications")} />
            ) : (
              notifications.map((item) => {
                const isUnread = !item.read_at;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      void api(`/api/notifications/${item.id}/read/`, { method: "POST" }).then(load)
                    }
                    className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-2.5 text-start transition ${
                      isUnread
                        ? "border-[var(--color-accent-border)] bg-[var(--color-accent-soft)]/35 hover:bg-[var(--color-accent-soft)]/55"
                        : "border-[var(--color-line)] bg-[var(--color-canvas)]/35 hover:border-[var(--color-line-strong)]"
                    }`}
                  >
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        isUnread ? "bg-[var(--color-accent)]" : "bg-[var(--color-line-strong)]"
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs leading-relaxed ${
                          isUnread
                            ? "font-semibold text-[var(--color-ink)]"
                            : "font-medium text-[var(--color-ink-secondary)]"
                        }`}
                      >
                        {t(item.type)}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-[var(--color-muted)] tabular-nums">
                        {new Date(item.created_at).toLocaleString()}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Add to Contacts Prompt Modal */}
      <Modal
        open={Boolean(invitePrompt)}
        onClose={() => {
          if (!invitePrompt) return;
          const meetingId = invitePrompt.meeting_id;
          setInvitePrompt(null);
          navigate(`/meetings/${meetingId}`);
        }}
        title={
          invitePrompt
            ? t("addToContactsPrompt", { name: invitePrompt.inviter.display_name })
            : ""
        }
        description={t("addToContactsSub")}
        footer={
          invitePrompt ? (
            <>
              <button
                type="button"
                className="rounded-xl border border-[var(--color-line-strong)] px-3.5 py-2 text-xs font-medium text-[var(--color-ink-secondary)] transition hover:bg-[var(--color-hover)] hover:text-[var(--color-ink)]"
                onClick={() => {
                  const meetingId = invitePrompt.meeting_id;
                  setInvitePrompt(null);
                  navigate(`/meetings/${meetingId}`);
                }}
              >
                {t("skip")}
              </button>
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-xs font-semibold text-[var(--color-primary-ink)] transition hover:bg-[var(--color-primary-hover)]"
                onClick={() =>
                  void api("/api/contacts/", {
                    method: "POST",
                    body: JSON.stringify({ username: invitePrompt.inviter.username }),
                  }).then(() => {
                    const meetingId = invitePrompt.meeting_id;
                    setInvitePrompt(null);
                    navigate(`/meetings/${meetingId}`);
                  })
                }
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>{t("addContact")}</span>
              </button>
            </>
          ) : null
        }
      />
    </div>
  );
}
