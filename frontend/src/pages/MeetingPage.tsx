import { useEffect, useMemo, useState, type FormEvent } from "react";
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
import { api } from "../lib/api";
import type { ChatMessage, Meeting } from "../lib/types";
import { useAuth } from "../auth/AuthContext";
import { Avatar } from "../components/Avatar";

export function MeetingPage() {
  const { meetingId } = useParams();
  const { t } = useTranslation();
  const { user } = useAuth();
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

  useEffect(() => {
    if (!meetingId) return;
    let cancelled = false;
    const join = async () => {
      try {
        const payload = await api<{ meeting: Meeting; token: string; livekit_url: string }>(`/api/meetings/${meetingId}/join/`, { method: "POST" });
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
      if (data.type === "chat.message") setMessages((current) => [...current, data.message]);
      if (data.type === "meeting.event") {
        if (data.event.type === "meeting_ended") {
          setError(t("meetingEnded"));
          setToken("");
        }
        void api<Meeting>(`/api/meetings/${meetingId}/`).then(setMeeting).catch(() => undefined);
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

  const sendChat = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim() || !socket) return;
    socket.send(JSON.stringify({ type: "chat.send", body: draft.trim() }));
    setDraft("");
  };

  const leave = async () => {
    if (!meetingId) return;
    await api(`/api/meetings/${meetingId}/leave/`, { method: "POST" });
    navigate("/");
  };

  const endMeeting = async () => {
    if (!meetingId) return;
    await api(`/api/meetings/${meetingId}/end/`, { method: "POST" });
    navigate("/");
  };

  if (error) {
    return (
      <div className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-panel)] p-6">
        <p>{error}</p>
        <button className="mt-4 rounded-xl border border-[var(--color-line)] px-4 py-2" onClick={() => navigate("/")}>
          {t("dashboard")}
        </button>
      </div>
    );
  }

  if (!token || !meeting) {
    return <p>{t("connecting")}</p>;
  }

  return (
    <LiveKitRoom token={token} serverUrl={serverUrl} connect audio video className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div className="space-y-3">
        {meeting.host_connection_state === "reconnecting" ? (
          <p className="rounded-xl bg-[var(--color-accent-soft)] px-3 py-2 text-sm">{t("hostReconnecting")}</p>
        ) : null}
        <div className="min-h-[420px] overflow-hidden rounded-2xl bg-black">
          <MeetingStage />
        </div>
        <RoomAudioRenderer />
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--color-line)] bg-[var(--color-panel)] p-3">
          <ControlBar variation="minimal" controls={{ microphone: true, camera: true, screenShare: true, chat: false, leave: false }} />
          <div className="flex gap-2">
            <button className="rounded-xl border border-[var(--color-line)] px-3 py-2" onClick={() => void leave()}>{t("leave")}</button>
            {meeting.is_host ? (
              <button className="rounded-xl bg-[var(--color-danger)] px-3 py-2 text-white" onClick={() => void endMeeting()}>{t("endMeeting")}</button>
            ) : null}
          </div>
        </div>
      </div>
      <aside className="space-y-4">
        <section className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-panel)] p-4">
          <h2 className="mb-3 font-medium">{t("participants")}</h2>
          {actionError ? <p className="mb-3 text-sm text-[var(--color-danger)]">{actionError}</p> : null}
          <div className="space-y-2">
            {meeting.participants.map((participant) => (
              <div key={participant.id} className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Avatar name={participant.display_name} size="sm" />
                  <div>
                    <p className="text-sm">{participant.display_name}{participant.id === user?.id ? ` (${t("you")})` : ""}</p>
                    <p className="text-xs text-[var(--color-muted)]">{participant.role === "host" ? t("host") : t(participant.state)}</p>
                  </div>
                </div>
                {meeting.is_host && participant.role !== "host" ? (
                  <div className="flex gap-1">
                    <button className="text-xs" onClick={() => void api(`/api/meetings/${meeting.id}/participants/${participant.id}/mute/`, { method: "POST" }).then(() => setActionError("")).catch((err: { detail?: string }) => setActionError(err.detail || t("errorGeneric")))}>{t("mute")}</button>
                    <button className="text-xs text-[var(--color-danger)]" onClick={() => void api(`/api/meetings/${meeting.id}/participants/${participant.id}/remove/`, { method: "POST" }).then(() => setActionError("")).catch((err: { detail?: string }) => setActionError(err.detail || t("errorGeneric")))}>{t("remove")}</button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
          {meeting.is_host ? (
            <form
              className="mt-3 flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                void api(`/api/meetings/${meeting.id}/invitations/`, { method: "POST", body: JSON.stringify({ username: inviteName }) }).then(() => { setInviteName(""); setActionError(""); }).catch((err: { detail?: string }) => setActionError(err.detail || t("errorGeneric")));
              }}
            >
              <input className="flex-1 rounded-lg border border-[var(--color-line)] bg-transparent px-2 py-1 text-sm" placeholder={t("inviteUser")} value={inviteName} onChange={(e) => setInviteName(e.target.value)} />
              <button className="text-sm" type="submit">{t("invite")}</button>
            </form>
          ) : null}
        </section>
        <section className="flex h-[360px] flex-col rounded-2xl border border-[var(--color-line)] bg-[var(--color-panel)] p-4">
          <h2 className="mb-3 font-medium">{t("chat")}</h2>
          <div className="flex-1 space-y-2 overflow-auto">
            {messages.map((message) => (
              <div key={message.id}>
                <p className="text-xs text-[var(--color-muted)]">{message.username} · {new Date(message.created_at).toLocaleTimeString()}</p>
                <p className="text-sm">{message.body}</p>
              </div>
            ))}
          </div>
          <form className="mt-3 flex gap-2" onSubmit={sendChat}>
            <input className="flex-1 rounded-lg border border-[var(--color-line)] bg-transparent px-2 py-1 text-sm" placeholder={t("messagePlaceholder")} value={draft} onChange={(e) => setDraft(e.target.value)} />
            <button className="text-sm" type="submit">{t("send")}</button>
          </form>
        </section>
      </aside>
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
    <div className="relative h-full min-h-[420px]">
      {connectionState !== ConnectionState.Connected ? (
        <p className="absolute start-3 top-3 z-10 rounded bg-black/60 px-2 py-1 text-xs text-white">
          {connectionState === ConnectionState.Reconnecting ? t("reconnecting") : t("connecting")}
        </p>
      ) : null}
      <GridLayout tracks={visible} style={{ height: "100%" }}>
        <ParticipantTile />
      </GridLayout>
    </div>
  );
}
