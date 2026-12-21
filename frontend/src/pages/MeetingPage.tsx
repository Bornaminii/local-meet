import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  GridLayout,
  LiveKitRoom,
  ParticipantTile,
  RoomAudioRenderer,
  useTracks,
  ControlBar,
  useConnectionState,
} from "@livekit/components-react";
import { Track, ConnectionState } from "livekit-client";
import "@livekit/components-styles";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Loader2,
  MessageSquare,
  MicOff,
  PanelRightClose,
  PhoneOff,
  Send,
  UserPlus,
  Users,
  UserX,
  WifiOff,
  X,
} from "lucide-react";
import { api } from "../lib/api";
import type { ChatMessage, Meeting } from "../lib/types";
import { useAuth } from "../auth/AuthContext";
import { Avatar } from "../components/Avatar";
import { Logo } from "../components/Logo";
import { Modal } from "../components/Modal";
import { useToast } from "../components/Toast";

type DrawerTab = "participants" | "chat";

function formatElapsed(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function MeetingPage() {
  const { meetingId } = useParams();
  const { t } = useTranslation();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [token, setToken] = useState("");
  const [serverUrl, setServerUrl] = useState("");
  const [error, setError] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [actionError, setActionError] = useState("");

  const [drawerOpen, setDrawerOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true,
  );
  const [drawerTab, setDrawerTab] = useState<DrawerTab>("participants");
  const [unreadChat, setUnreadChat] = useState(0);
  const [copied, setCopied] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const drawerStateRef = useRef({ open: drawerOpen, tab: drawerTab });

  useEffect(() => {
    drawerStateRef.current = { open: drawerOpen, tab: drawerTab };
  }, [drawerOpen, drawerTab]);

  useEffect(() => {
    if (!token) return;
    const timer = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [token]);

  useEffect(() => {
    if (!meetingId) return;
    let cancelled = false;
    const join = async () => {
      try {
        const payload = await api<{ meeting: Meeting; token: string; livekit_url: string }>(
          `/api/meetings/${meetingId}/join/`,
          { method: "POST" },
        );
        if (cancelled) return;
        setMeeting(payload.meeting);
        setToken(payload.token);
        setServerUrl(payload.livekit_url);
      } catch (err) {
        const detail = err as { detail?: string };
        setError(detail.detail || t("errorGeneric"));
      }
    };
    void join();
    return () => {
      cancelled = true;
    };
  }, [meetingId, t]);

  useEffect(() => {
    if (!meetingId || !token) return;
    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${protocol}://${window.location.host}/ws/meetings/${meetingId}/`);
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === "chat.history") setMessages(data.messages);
      if (data.type === "chat.message") {
        setMessages((current) => [...current, data.message]);
        if (!drawerStateRef.current.open || drawerStateRef.current.tab !== "chat") {
          setUnreadChat((c) => c + 1);
        }
      }
      if (data.type === "meeting.event") {
        if (data.event.type === "meeting_ended") {
          setError(t("meetingEnded"));
          setToken("");
        }
        void api<Meeting>(`/api/meetings/${meetingId}/`)
          .then(setMeeting)
          .catch(() => undefined);
      }
    };
    const heartbeat = window.setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "meeting.heartbeat" }));
      }
    }, 10000);
    setSocket(ws);
    return () => {
      window.clearInterval(heartbeat);
      ws.close();
    };
  }, [meetingId, token, t]);

  useEffect(() => {
    if (drawerOpen && drawerTab === "chat") {
      setUnreadChat(0);
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, drawerOpen, drawerTab]);

  const openDrawerTab = (tab: DrawerTab) => {
    if (drawerOpen && drawerTab === tab) {
      setDrawerOpen(false);
    } else {
      setDrawerTab(tab);
      setDrawerOpen(true);
      if (tab === "chat") setUnreadChat(0);
    }
  };

  const copyMeetingLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast(t("linkCopied"), "success");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast(t("errorGeneric"), "error");
    }
  };

  const sendChat = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim() || !socket) return;
    socket.send(JSON.stringify({ type: "chat.send", body: draft.trim() }));
    setDraft("");
  };

  const leave = async () => {
    if (!meetingId) return;
    try {
      await api(`/api/meetings/${meetingId}/leave/`, { method: "POST" });
    } finally {
      navigate("/");
    }
  };

  const endMeeting = async () => {
    if (!meetingId) return;
    setConfirmEndOpen(false);
    try {
      await api(`/api/meetings/${meetingId}/end/`, { method: "POST" });
    } finally {
      navigate("/");
    }
  };

  if (error) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#070709] p-6 text-zinc-100">
        <div className="animate-scale-in w-full max-w-sm rounded-2xl border border-white/10 bg-[#111114] p-7 text-center shadow-2xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/15 text-red-400">
            <WifiOff className="h-5 w-5" />
          </div>
          <p className="mt-4 text-base font-semibold tracking-tight">{error}</p>
          <button
            type="button"
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-50 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200 active:scale-[0.98]"
            onClick={() => navigate("/")}
          >
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
            <span>{t("backToDashboard")}</span>
          </button>
        </div>
      </div>
    );
  }

  if (!token || !meeting) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-[#070709] text-zinc-100">
        <div className="flex items-center gap-3">
          <Logo size={34} />
          <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
        </div>
        <p className="text-sm font-medium text-zinc-400">{t("connecting")}</p>
      </div>
    );
  }

  const shortId = meeting.id.slice(0, 8);

  return (
    <LiveKitRoom
      token={token}
      serverUrl={serverUrl}
      connect
      audio
      video
      className="lk-room-studio flex h-dvh flex-col overflow-hidden bg-[#070709] text-zinc-100"
    >
      {/* Top Studio Header */}
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-white/8 bg-[#0b0b0e]/90 px-4 py-2.5 backdrop-blur-xl">
        <div className="flex min-w-0 items-center gap-3">
          <Logo size={26} />
          <div className="flex items-center gap-2">
            <span className="hidden text-sm font-semibold tracking-tight sm:inline">
              {t("appName")}
            </span>
            <span className="hidden text-white/20 sm:inline">/</span>
            <button
              type="button"
              onClick={() => void copyMeetingLink()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-xs text-zinc-300 transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
              title={t("copyLink")}
            >
              <span>{shortId}</span>
              {copied ? (
                <Check className="h-3 w-3 text-emerald-400" />
              ) : (
                <Copy className="h-3 w-3 text-zinc-400" />
              )}
            </button>
          </div>

          <div className="hidden items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-400 tabular-nums sm:inline-flex">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            <span>{formatElapsed(elapsed)}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openDrawerTab("participants")}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              drawerOpen && drawerTab === "participants"
                ? "border-indigo-400/40 bg-indigo-500/15 text-indigo-300"
                : "border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08] hover:text-white"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t("participants")}</span>
            <span className="font-mono text-[11px] tabular-nums opacity-80">
              {meeting.participants.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => openDrawerTab("chat")}
            className={`relative inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              drawerOpen && drawerTab === "chat"
                ? "border-indigo-400/40 bg-indigo-500/15 text-indigo-300"
                : "border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08] hover:text-white"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t("chat")}</span>
            {unreadChat > 0 ? (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-500 px-1 font-mono text-[10px] font-semibold text-white tabular-nums">
                {unreadChat}
              </span>
            ) : null}
          </button>
        </div>
      </header>

      {/* Main Stage + Right Drawer */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <div className="relative flex min-w-0 flex-1 flex-col">
          {meeting.host_connection_state === "reconnecting" ? (
            <div className="absolute inset-x-0 top-3 z-20 flex justify-center px-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/15 px-3.5 py-1.5 text-xs font-medium text-amber-200 shadow-lg backdrop-blur-md">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{t("hostReconnecting")}</span>
              </div>
            </div>
          ) : null}

          <div className="min-h-0 flex-1">
            <MeetingStage />
          </div>
          <RoomAudioRenderer />

          {/* Bottom Floating Control Dock */}
          <div className="shrink-0 px-4 pb-4 pt-2">
            <div className="mx-auto flex w-fit max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#111114]/90 p-2 shadow-2xl backdrop-blur-xl">
              <ControlBar
                variation="minimal"
                controls={{
                  microphone: true,
                  camera: true,
                  screenShare: true,
                  chat: false,
                  leave: false,
                }}
              />
              <div className="mx-1 hidden h-6 w-px bg-white/10 sm:block" />
              <button
                type="button"
                onClick={() => void leave()}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-zinc-800/90 px-3.5 text-xs font-semibold text-zinc-100 transition hover:bg-zinc-700 active:scale-95"
              >
                <PhoneOff className="h-3.5 w-3.5" />
                <span>{t("leave")}</span>
              </button>
              {meeting.is_host ? (
                <button
                  type="button"
                  onClick={() => setConfirmEndOpen(true)}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-red-500 px-3.5 text-xs font-semibold text-white transition hover:bg-red-600 active:scale-95"
                >
                  <span>{t("endMeeting")}</span>
                </button>
              ) : null}
            </div>
          </div>
        </div>

        {/* Collapsible Side Drawer */}
        {drawerOpen ? (
          <aside className="animate-fade-in absolute inset-y-0 end-0 z-30 flex w-full max-w-[340px] flex-col border-s border-white/8 bg-[#0e0e12]/95 shadow-2xl backdrop-blur-xl lg:static lg:shadow-none">
            <div className="flex items-center justify-between border-b border-white/8 px-4 py-3">
              <div className="inline-flex rounded-lg border border-white/8 bg-white/[0.03] p-0.5">
                <button
                  type="button"
                  onClick={() => setDrawerTab("participants")}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                    drawerTab === "participants"
                      ? "bg-white/10 text-white"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {t("participants")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerTab("chat");
                    setUnreadChat(0);
                  }}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                    drawerTab === "chat"
                      ? "bg-white/10 text-white"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {t("chat")}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white"
                aria-label={t("close")}
              >
                <PanelRightClose className="h-4 w-4 rtl:rotate-180" />
              </button>
            </div>

            {drawerTab === "participants" ? (
              <div className="flex min-h-0 flex-1 flex-col">
                {actionError ? (
                  <div className="mx-4 mt-3 flex items-center justify-between gap-2 rounded-xl border border-red-500/30 bg-red-500/15 px-3 py-2 text-xs text-red-300">
                    <span>{actionError}</span>
                    <button type="button" onClick={() => setActionError("")}>
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : null}

                <div className="flex-1 space-y-1.5 overflow-y-auto p-4">
                  {meeting.participants.map((participant) => (
                    <div
                      key={participant.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-white/6 bg-white/[0.025] px-3 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar name={participant.display_name} size="sm" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-xs font-semibold text-zinc-100">
                              {participant.display_name}
                            </p>
                            {participant.id === user?.id ? (
                              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-zinc-300">
                                {t("you")}
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-zinc-400">
                            {participant.role === "host" ? (
                              <>
                                <Crown className="h-3 w-3 text-amber-400" />
                                <span>{t("host")}</span>
                              </>
                            ) : (
                              <span>{t(participant.state)}</span>
                            )}
                          </p>
                        </div>
                      </div>

                      {meeting.is_host && participant.role !== "host" ? (
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            title={t("mute")}
                            aria-label={t("mute")}
                            onClick={() =>
                              void api(
                                `/api/meetings/${meeting.id}/participants/${participant.id}/mute/`,
                                { method: "POST" },
                              )
                                .then(() => setActionError(""))
                                .catch((err: { detail?: string }) =>
                                  setActionError(err.detail || t("errorGeneric")),
                                )
                            }
                            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white"
                          >
                            <MicOff className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title={t("remove")}
                            aria-label={t("remove")}
                            onClick={() =>
                              void api(
                                `/api/meetings/${meeting.id}/participants/${participant.id}/remove/`,
                                { method: "POST" },
                              )
                                .then(() => setActionError(""))
                                .catch((err: { detail?: string }) =>
                                  setActionError(err.detail || t("errorGeneric")),
                                )
                            }
                            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-red-500/20 hover:text-red-400"
                          >
                            <UserX className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>

                {meeting.is_host ? (
                  <form
                    className="flex gap-2 border-t border-white/8 p-3"
                    onSubmit={(event) => {
                      event.preventDefault();
                      if (!inviteName.trim()) return;
                      const target = inviteName.trim();
                      void api(`/api/meetings/${meeting.id}/invitations/`, {
                        method: "POST",
                        body: JSON.stringify({ username: target }),
                      })
                        .then(() => {
                          setInviteName("");
                          setActionError("");
                          toast(t("inviteSent", { username: target }), "success");
                        })
                        .catch((err: { detail?: string }) =>
                          setActionError(err.detail || t("errorGeneric")),
                        );
                    }}
                  >
                    <input
                      className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-indigo-400 focus:outline-none"
                      placeholder={t("inviteUser")}
                      value={inviteName}
                      onChange={(e) => setInviteName(e.target.value)}
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200 active:scale-95"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      <span>{t("invite")}</span>
                    </button>
                  </form>
                ) : null}
              </div>
            ) : (
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="flex-1 space-y-3 overflow-y-auto p-4">
                  {messages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center">
                      <MessageSquare className="h-6 w-6 text-zinc-600" />
                      <p className="mt-2 text-xs text-zinc-500">{t("emptyChat")}</p>
                    </div>
                  ) : (
                    messages.map((message) => {
                      const isMine = message.sender_id === user?.id;
                      return (
                        <div
                          key={message.id}
                          className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                        >
                          <div className="mb-1 flex items-center gap-1.5 px-1 text-[10px] text-zinc-500">
                            <span className="font-medium text-zinc-400">
                              {isMine ? t("you") : message.display_name || message.username}
                            </span>
                            <span className="font-mono tabular-nums">
                              {new Date(message.created_at).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                          <div
                            className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                              isMine
                                ? "rounded-ee-sm bg-indigo-500/25 text-indigo-50 ring-1 ring-indigo-400/30"
                                : "rounded-es-sm bg-white/[0.06] text-zinc-100 ring-1 ring-white/8"
                            }`}
                          >
                            {message.body}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={chatEndRef} />
                </div>

                <form className="flex gap-2 border-t border-white/8 p-3" onSubmit={sendChat}>
                  <input
                    className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-indigo-400 focus:outline-none"
                    placeholder={t("messagePlaceholder")}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim()}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-50 text-zinc-950 transition hover:bg-zinc-200 active:scale-95 disabled:opacity-40"
                    aria-label={t("send")}
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>
              </div>
            )}
          </aside>
        ) : null}
      </div>

      {/* Confirm End Meeting Modal */}
      <Modal
        open={confirmEndOpen}
        onClose={() => setConfirmEndOpen(false)}
        title={t("confirmEndMeeting")}
        description={t("confirmEndMeetingSub")}
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirmEndOpen(false)}
              className="rounded-xl border border-[var(--color-line-strong)] px-3.5 py-2 text-xs font-medium text-[var(--color-ink-secondary)] transition hover:bg-[var(--color-hover)] hover:text-[var(--color-ink)]"
            >
              {t("cancel")}
            </button>
            <button
              type="button"
              onClick={() => void endMeeting()}
              className="rounded-xl bg-[var(--color-danger)] px-4 py-2 text-xs font-semibold text-white transition hover:brightness-110"
            >
              {t("endMeeting")}
            </button>
          </>
        }
      />
    </LiveKitRoom>
  );
}

function MeetingStage() {
  const tracks = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: true },
      { source: Track.Source.ScreenShare, withPlaceholder: false },
    ],
    { onlySubscribed: false },
  );
  const connectionState = useConnectionState();
  const { t } = useTranslation();
  const visible = useMemo(() => tracks.slice(0, 6), [tracks]);

  return (
    <div className="relative h-full w-full">
      {connectionState !== ConnectionState.Connected ? (
        <div className="absolute start-4 top-4 z-10 inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/70 px-3 py-1.5 text-xs font-medium text-zinc-200 backdrop-blur-md">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400" />
          <span>
            {connectionState === ConnectionState.Reconnecting ? t("reconnecting") : t("connecting")}
          </span>
        </div>
      ) : null}
      <GridLayout tracks={visible} style={{ height: "100%" }}>
        <ParticipantTile />
      </GridLayout>
    </div>
  );
}
