# Graph Report - local-meet  (2026-12-19)

## Corpus Check
- 122 files · ~13,996 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 512 nodes · 1001 edges · 65 communities (53 shown, 12 thin omitted)
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 122 edges (avg confidence: 0.57)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `42d21604`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 24|Community 24]]
- [[_COMMUNITY_Community 25|Community 25]]
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 28|Community 28]]
- [[_COMMUNITY_Community 29|Community 29]]
- [[_COMMUNITY_Community 32|Community 32]]
- [[_COMMUNITY_Community 33|Community 33]]
- [[_COMMUNITY_Community 34|Community 34]]
- [[_COMMUNITY_Community 35|Community 35]]
- [[_COMMUNITY_Community 36|Community 36]]

## God Nodes (most connected - your core abstractions)
1. `User` - 42 edges
2. `Meeting` - 29 edges
3. `login()` - 21 edges
4. `create_meeting()` - 19 edges
5. `compilerOptions` - 18 edges
6. `Notification` - 16 edges
7. `UserProfileSerializer` - 14 edges
8. `create_invitation()` - 14 edges
9. `ContactSerializer` - 13 edges
10. `end_meeting()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `Meta` --uses--> `User`  [INFERRED]
  backend/accounts/serializers.py → backend/accounts/models.py
- `UserAdmin` --uses--> `User`  [INFERRED]
  backend/accounts/admin.py → backend/accounts/models.py
- `LoginSerializer` --uses--> `User`  [INFERRED]
  backend/accounts/serializers.py → backend/accounts/models.py
- `PasswordChangeSerializer` --uses--> `User`  [INFERRED]
  backend/accounts/serializers.py → backend/accounts/models.py
- `RegisterSerializer` --uses--> `User`  [INFERRED]
  backend/accounts/serializers.py → backend/accounts/models.py

## Import Cycles
- None detected.

## Communities (65 total, 12 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.10
Nodes (33): APIClient, alice(), api_client(), bob(), carol(), login(), user_factory(), accept_invitation() (+25 more)

### Community 1 - "Community 1"
Cohesion: 0.07
Nodes (53): AbstractBaseUser, User, record_recent(), record_recent_pair(), _api_client(), browser_livekit_url(), create_room(), delete_room() (+45 more)

### Community 2 - "Community 2"
Cohesion: 0.18
Nodes (20): UserPublicSerializer, Activity, Contact, Meta, RecentInteraction, AddContactSerializer, ContactSerializer, Meta (+12 more)

### Community 3 - "Community 3"
Cohesion: 0.14
Nodes (19): UserAdmin, Meta, LoginSerializer, Meta, PasswordChangeSerializer, RegisterSerializer, UserProfileSerializer, change_password() (+11 more)

### Community 4 - "Community 4"
Cohesion: 0.12
Nodes (18): AuthContext, AuthContextValue, AuthProvider(), useAuth(), Avatar(), initials(), Props, sizes (+10 more)

### Community 5 - "Community 5"
Cohesion: 0.06
Nodes (30): dependencies, i18next, livekit-client, @livekit/components-react, @livekit/components-styles, react, react-dom, react-i18next (+22 more)

### Community 6 - "Community 6"
Cohesion: 0.14
Nodes (19): APIView, Invitation, Meta, Status, CreateInvitationSerializer, cancel_invitation(), create_invitation(), decline_invitation() (+11 more)

### Community 7 - "Community 7"
Cohesion: 0.14
Nodes (12): AsyncJsonWebsocketConsumer, NotificationConsumer, Meta, Notification, Meta, NotificationSerializer, mark_all_read(), mark_read() (+4 more)

### Community 8 - "Community 8"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection, moduleResolution (+11 more)

### Community 9 - "Community 9"
Cohesion: 0.13
Nodes (8): AccountsConfig, AppConfig, ChatConfig, ContactsConfig, InvitationsConfig, LivekitConfig, MeetingsConfig, NotificationsConfig

### Community 10 - "Community 10"
Cohesion: 0.29
Nodes (6): Firewall (host), HAProxy integration, Headers, LiveKit path rewrite, Local all-in-one example, Published ports (same host as HAProxy)

### Community 12 - "Community 12"
Cohesion: 0.15
Nodes (12): compilerOptions, allowImportingTsExtensions, lib, module, moduleDetection, moduleResolution, noEmit, skipLibCheck (+4 more)

### Community 13 - "Community 13"
Cohesion: 0.17
Nodes (9): MeetingConsumer, append_message(), delete_messages(), _key(), list_messages(), _redis(), reset_memory_store(), _reset_chat() (+1 more)

### Community 14 - "Community 14"
Cohesion: 0.20
Nodes (9): Chat, Contact, Database design, Invitation, Meeting, MeetingParticipant, Notification, RecentInteraction (+1 more)

### Community 15 - "Community 15"
Cohesion: 0.25
Nodes (7): API documentation, Auth, Invitations and notifications, LiveKit webhook, Meetings, Users, contacts, recents, WebSockets

### Community 16 - "Community 16"
Cohesion: 0.25
Nodes (7): Deployment, Future WebRTC connectivity, Iran-oriented notes, LAN access from another device, Local development, Published ports, Server (production)

### Community 17 - "Community 17"
Cohesion: 0.25
Nodes (7): Backend tests, Creating users, Development guide, Frontend tests, LAN sharing, Start the stack, Useful URLs

### Community 19 - "Community 19"
Cohesion: 0.33
Nodes (5): Completed, Current status, Notes, Progress, Verified locally

### Community 20 - "Community 20"
Cohesion: 0.33
Nodes (5): Architecture, Docker networking vs WebRTC, Realtime paths, Runtime components, Trust boundaries

### Community 36 - "Community 36"
Cohesion: 0.50
Nodes (3): Local development, Local Meet, Server deploy

## Knowledge Gaps
- **125 isolated node(s):** `Migration`, `Meta`, `Migration`, `Meta`, `Activity` (+120 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `User` connect `Community 1` to `Community 0`, `Community 2`, `Community 3`, `Community 6`, `Community 18`?**
  _High betweenness centrality (0.069) - this node is a cross-community bridge._
- **Why does `Notification` connect `Community 7` to `Community 6`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **Why does `create_meeting()` connect `Community 0` to `Community 1`, `Community 13`?**
  _High betweenness centrality (0.016) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `User` (e.g. with `UserAdmin` and `LoginSerializer`) actually correct?**
  _`User` has 7 INFERRED edges - model-reasoned connections that need verification._
- **Are the 10 inferred relationships involving `Meeting` (e.g. with `MeetingChatHistoryView` and `MeetingCreateView`) actually correct?**
  _`Meeting` has 10 INFERRED edges - model-reasoned connections that need verification._
- **Are the 19 inferred relationships involving `login()` (e.g. with `login_user()` and `test_password_change()`) actually correct?**
  _`login()` has 19 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Migration`, `Meta`, `Migration` to the rest of the system?**
  _125 weakly-connected nodes found - possible documentation gaps or missing edges._