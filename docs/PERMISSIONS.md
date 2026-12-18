# BETHEL — ROLES AND PERMISSIONS MATRIX

Ten roles from §21, expressed as **permission codes**, not role checks. Role assignment is data; enforcement is `private.has_permission('<code>')`.

Legend: `✔` full · `R` read · `A` approve/review · `O` own records only · `—` none · `S` scoped (assigned/limited fields)

---

## 1. Roles

| Code | Role | Purpose |
|---|---|---|
| `super_admin` | Super Admin | Platform owner. Never a pastor's default account. |
| `church_admin` | Church Admin | Runs the ministry's presence day to day. |
| `devotional_editor` | Devotional Editor | Publishes the daily word. |
| `media_admin` | Media Admin | Sermons, audio, video, hymns. |
| `prayer_team` | Prayer Team | Assigned prayer requests only. |
| `event_admin` | Event Admin | Events, registrations, event comms. |
| `discipleship_admin` | Discipleship Admin | Courses, lessons, quizzes. |
| `content_reviewer` | Content Reviewer | Moderation queue: testimonies, submissions. |
| `member` | Member | Registered app user. |
| `guest` | Guest | Anonymous session. Not a `user_roles` row — the absence of one. |

---

## 2. Permission catalogue

### Content
```
devotional:read            devotional:create        devotional:update
devotional:publish         devotional:schedule      devotional:archive
devotional:delete          devotional:review
bible_plan:read            bible_plan:create        bible_plan:update
bible_plan:publish         bible_content:manage
```

### Media & worship
```
sermon:read     sermon:create    sermon:update    sermon:publish
sermon:delete   sermon:review    media:upload     media:delete
media:manage    hymn:read        hymn:create      hymn:update
hymn:publish    hymn:delete
```

### Prayer
```
prayer_request:create        prayer_request:read_own
prayer_request:read_assigned prayer_request:read_all
prayer_request:assign        prayer_request:update_status
prayer_request:export        prayer_request:delete
prayer_journal:read_any      # exists as a code but is granted to NOBODY
```

### Testimonies
```
testimony:create   testimony:read_own   testimony:review
testimony:approve  testimony:reject     testimony:publish
testimony:delete
```

### Events & communication
```
event:read      event:create    event:update    event:publish
event:delete    event:export_registrations
announcement:read   announcement:create   announcement:update
announcement:publish   announcement:delete
notification:campaign_create   notification:campaign_send
notification:template_manage   notification:read_logs
```

### Learning
```
course:read     course:create   course:update   course:publish
course:delete   course:review   quiz:manage     progress:read_aggregate
```

### People & system
```
department:manage       department:approve    department:moderate
member:read         member:create         member:read_contact
member:update       member:delete         role:read
role:grant
role:revoke         permission:read       permission:assign
settings:read       settings:write        audit:read
analytics:read      home_blocks:write     media_assets:manage
payments:read       payments:refund
```

---

## 3. Matrix

| Permission | super | church | dev.editor | media | prayer | event | discip. | reviewer | member | guest |
|---|---|---|---|---|---|---|---|---|---|---|
| `devotional:read` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `devotional:create` | ✔ | ✔ | ✔ | — | — | — | — | — | — | — |
| `devotional:update` | ✔ | ✔ | ✔ | — | — | — | — | — | — | — |
| `devotional:publish` | ✔ | ✔ | ✔ | — | — | — | — | — | — | — |
| `devotional:schedule` | ✔ | ✔ | ✔ | — | — | — | — | — | — | — |
| `devotional:archive` | ✔ | ✔ | ✔ | — | — | — | — | — | — | — |
| `devotional:delete` | ✔ | ✔ | — | — | — | — | — | — | — | — |
| `devotional:review` | ✔ | ✔ | — | — | — | — | — | ✔ | — | — |
| `bible_plan:*` | ✔ | R | R | — | — | — | R | — | read | read |
| `bible_content:manage` | ✔ | R | — | — | — | — | — | — | — | — |
| `sermon:read` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `sermon:create/update` | ✔ | ✔ | — | ✔ | — | — | — | — | — | — |
| `sermon:publish` | ✔ | ✔ | — | ✔ | — | — | — | — | — | — |
| `sermon:delete` | ✔ | ✔ | — | ✔ | — | — | — | — | — | — |
| `sermon:review` | ✔ | ✔ | — | — | — | — | — | ✔ | — | — |
| `media:upload` | ✔ | ✔ | ✔ | ✔ | — | ✔ | ✔ | — | — | — |
| `media:delete` / `media:manage` | ✔ | ✔ | — | ✔ | — | — | — | — | — | — |
| `hymn:*` | ✔ | ✔ | — | ✔ | — | — | — | review | read | read |
| `prayer_journal:read_any` | — | — | — | — | — | — | — | — | — | — |
| `prayer_request:create` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `prayer_request:read_own` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | — |
| `prayer_request:read_assigned` | ✔ | ✔ | — | — | ✔ | — | — | — | — | — |
| `prayer_request:read_all` | ✔ | ✔ | — | — | — | — | — | — | — | — |
| `prayer_request:assign` | ✔ | ✔ | — | — | ✔ | — | — | — | — | — |
| `prayer_request:update_status` | ✔ | ✔ | — | — | ✔ | — | — | — | — | — |
| `prayer_request:export` | ✔ | ✔ | — | — | — | — | — | — | — | — |
| `testimony:create` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `testimony:read_own` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | — |
| `testimony:review` | ✔ | ✔ | — | — | — | — | — | ✔ | — | — |
| `testimony:approve/reject` | ✔ | ✔ | — | — | — | — | — | ✔ | — | — |
| `testimony:publish` | ✔ | ✔ | — | — | — | — | — | ✔ | — | — |
| `testimony:delete` | ✔ | ✔ | — | — | — | — | — | — | — | — |
| `event:read` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `event:create/update` | ✔ | ✔ | — | — | — | ✔ | — | — | — | — |
| `event:publish/delete` | ✔ | ✔ | — | — | — | ✔ | — | — | — | — |
| `event:export_registrations` | ✔ | ✔ | — | — | — | ✔ | — | — | — | — |
| `announcement:read` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `announcement:create/update` | ✔ | ✔ | — | — | — | ✔ | — | — | — | — |
| `announcement:publish` | ✔ | ✔ | — | — | — | ✔ | — | — | — | — |
| `notification:campaign_create` | ✔ | ✔ | — | ✔ | — | ✔ | — | — | — | — |
| `notification:campaign_send` | ✔ | ✔ | — | — | — | ✔ | — | — | — | — |
| `notification:template_manage` | ✔ | ✔ | — | — | — | — | — | — | — | — |
| `course:*` | ✔ | R | — | — | — | — | ✔ | review | read / own progress | read |
| `quiz:manage` | ✔ | — | — | — | — | — | ✔ | — | — | — |
| `progress:read_aggregate` | ✔ | ✔ | — | — | — | — | ✔ | — | — | — |
| `department:manage` | ✔ | ✔ | — | — | — | — | — | — | — | — |
| `department:approve` | ✔ | ✔ | — | — | — | — | — | — | — | — |
| `department:moderate` | ✔ | ✔ | — | — | — | — | — | — | — | — |
| department membership | — | — | — | — | — | — | — | — | own request/leave | read list |
| `member:read` | ✔ | S | — | — | — | S | — | — | own | — |
| `member:create` | ✔ | ✔ | — | — | — | — | — | — | — | — |
| `member:read_contact` | ✔ | S | — | — | — | — | — | — | own | — |
| `member:update/delete` | ✔ | S | — | — | — | — | — | — | own | — |
| `role:read` | ✔ | R | — | — | — | — | — | — | — | — |
| `role:grant/revoke` | ✔ | — | — | — | — | — | — | — | — | — |
| `permission:read/assign` | ✔ | — | — | — | — | — | — | — | — | — |
| `settings:read` | ✔ | ✔ | — | — | — | — | — | — | — | — |
| `settings:write` | ✔ | S | — | — | — | — | — | — | — | — |
| `home_blocks:write` | ✔ | ✔ | — | — | — | — | — | — | — | — |
| `audit:read` | ✔ | R | — | — | — | — | — | — | — | — |
| `analytics:read` | ✔ | ✔ | R | R | — | R | R | — | — | — |
| `payments:read` / `:refund` | ✔ | R | — | — | — | — | — | — | own | — |

---

## 4. Hard invariants

These can never be granted, by anyone, to anyone:

1. `prayer_journal:read_any` — exists only to be permanently unassigned, and is asserted in a test.
2. Cross-user read of `bible_notes`, `bible_highlights`, `personal_prayer_entries`.
3. `audit_logs` mutation of any kind.
4. Granting a permission the granter does not hold.
5. Reading `quiz_answers` from a client.
6. Setting `subscriptions.status` from a client or a client-confirmed payment.
7. Reading `payment_records` of another user.
8. Publishing content whose `author_id` is not the actor unless the actor holds `<resource>:publish`.

---

## 5. Enforcement points

| Point | Enforces |
|---|---|
| `middleware.ts` | Session presence, `/admin` redirect for pleasantly-unauthenticated users |
| `(admin)/layout.tsx` | `admin_users.is_active` + at least one staff role |
| Server action wrapper | `requirePermission(code)` + Zod + audit write |
| Route handler | `requirePermission` or `requireOwnership` |
| RLS policy | Final backstop; the only thing that survives a coding mistake |
| UI | Cosmetic only; never the control |

---

## 6. Seed role mappings (migration `0002`)

```
super_admin      → all permissions except prayer_journal:read_any
church_admin     → all content/event/comms/people(R)/settings(S)/audit(R)/analytics
devotional_editor→ devotional:*, bible_plan:read, media:upload, analytics:read
media_admin      → sermon:*, hymn:*, media:*, analytics:read, notification:campaign_create
prayer_team      → prayer_request:read_assigned, :assign, :update_status, devotional:read
event_admin      → event:*, announcement:create/update/publish, notification:campaign_*
discipleship_admin→ course:*, quiz:manage, progress:read_aggregate, analytics:read
content_reviewer → devotional:review, sermon:review, hymn:review, testimony:review/approve/reject/publish, course:review
member           → public reads + own records ONLY (no admin permissions at all)
guest            → no role row; RLS `to anon` policies govern
```

`member` must never be assigned an admin permission as a shortcut. If a feature needs it, the feature is designed wrong.
