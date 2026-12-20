export type User = {
  id: string;
  username: string;
  display_name: string;
  created_at: string;
  updated_at?: string;
};

export type SearchUser = {
  id: string;
  username: string;
  display_name: string;
  is_contact: boolean;
};

export type Contact = {
  id: number;
  user: User;
  created_at: string;
};

export type Recent = {
  id: number;
  user: User;
  last_meeting_id: string | null;
  last_meeting_status: string | null;
  last_activity: string;
  last_interacted_at: string;
};

export type Invitation = {
  id: number;
  status: string;
  created_at: string;
  expires_at: string;
  meeting_id: string;
  meeting_status: string;
  inviter: Pick<User, "id" | "username" | "display_name">;
  invitee: Pick<User, "id" | "username" | "display_name">;
};

export type NotificationItem = {
  id: number;
  type: string;
  payload: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
};

export type MeetingParticipant = {
  id: string;
  username: string;
  display_name: string;
  role: string;
  state: string;
};

export type Meeting = {
  id: string;
  host: Pick<User, "id" | "username" | "display_name">;
  status: string;
  max_participants: number;
  created_at: string;
  host_connection_state: string;
  participants: MeetingParticipant[];
  is_host: boolean;
};

export type ChatMessage = {
  id: string;
  sender_id: string;
  username: string;
  display_name: string;
  body: string;
  created_at: string;
};
