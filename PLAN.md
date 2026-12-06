# Event Planner — Implementation Plan

**Status:** Frontend-first POC plan  
**Approach:** Mockup-driven interactive frontend → UX acceptance → NestJS/PostgreSQL backend → API integration → Docker Compose/AWS deployment  
**Execution:** Living checklist maintained by the coding agent  
**Sources:** `AGENTS.md` (engineering rules), `docs/PRD.md` (product behavior), `resources/mockups/README.md` (exact visual mapping)

## How to use this plan

1. Read `AGENTS.md`, the current active phase in `PLAN.md`, and the relevant sections of `docs/PRD.md` and `resources/mockups/README.md` for the task at hand.
2. Inspect the current repository and **preserve already implemented work**. Do not blindly scaffold over existing files.
3. Work through phases in order. A dependency-driven exception requires a note in the progress log; do not silently switch to a backend-first approach.
4. Complete one small, testable checklist unit at a time. Add missing tasks, discovered edge cases, and refinements in the relevant phase.
5. Mark `[x]` only when the implementation **and its validation** are complete. Never mark tasks complete on intent alone.
6. Update this file after each meaningful implementation unit. Record tests run, failures/limitations, decisions, and next tasks.
7. Ask for user review at the **Phase 12 frontend UX gate**. The agent can prepare further tasks, but must not treat visual approval as implicit or proceed to large-scale backend implementation before that gate is resolved.
8. Work within the approved MVP. If requirements or mockups conflict, document the conflict and ask instead of inventing a different product behavior.
9. A page is not complete because it looks right: test interactions, loading/empty/error states, mobile, English/LTR, Hebrew/RTL, and role/past-event restrictions.
10. Keep `CLAUDE.md` a small redirect to `AGENTS.md`; do not duplicate instructions across the two files.

**Definition of done for each UI feature:** exact mockups reviewed, reusable UI implemented, mock service works, state updates and persists as appropriate, critical edge cases tested, English/Hebrew and desktop/mobile checked, and plan updated.

**Definition of done for each backend feature:** API contract satisfied, validation/business rules and authorization enforced on server, schema/migration correct, relevant automated tests pass, documentation and plan updated.

## Key architecture and scope guardrails

- React + TypeScript frontend; `i18next` + `react-i18next`; responsive English/LTR and Hebrew/RTL.
- **Frontend first**: implement browser-based mock providers, generated demo data, and working UI before building NestJS APIs.
- Shared typed domain models and service interfaces. Presentation components must not directly read/write browser storage or call backend APIs.
- Permanent **public Demo Mode**, no login required. Deterministic fictional data, isolated browser persistence, reset, no real external messaging, and no real database access.
- Real app later: Node.js/NestJS, PostgreSQL, Prisma; server-enforced permission and RSVP/seating rules.
- Defer full Docker Compose integration until later. Design for a **single small, low-resource AWS EC2 VM** from the start: static React build via Nginx, NestJS, local PostgreSQL persistent volume, upload storage abstraction.
- No Redis, Kubernetes, microservices, managed RDS, or background workers for the POC unless justified and approved.
- The **visual venue Arrangement editor** remains post-MVP as previously specified; the MVP includes Tables and seating. Preserve its mobile/desktop mockups for later. If full interactive Arrangement is desired earlier, record a scope decision before moving it.
- Mockup mapping lives in `resources/mockups/README.md`. Never guess which tab's PNG to use when the mapping exists.
- **Mockups were created after the PRD.** Where a mockup differs from or adds to the PRD, build what the mockup shows; the PRD stays the source of truth for business rules and is updated in the same phase. Ask the owner when a mockup element's behavior is not evident.
- Features left out of the MVP are listed in `docs/FUTURE_FEATURES.md`; add to it whenever something is deferred.

---

## Phase 0 — Documentation, design references and project decisions

**Goal:** establish an unambiguous foundation without implementing product backend or Docker services.

### Checklist

- [x] Confirm root `AGENTS.md`, `CLAUDE.md`, and `PLAN.md` exist; ensure Claude redirects to AGENTS.
- [x] Confirm `docs/PRD.md` exists and includes Demo Mode, event permissions, guests, RSVP, WhatsApp, tables, exports, and past-event behavior.
- [x] Confirm `resources/mockups/README.md` indexes actual PNG filenames, pages, breakpoints, and tab variants.
- [x] Confirm all referenced PNG files exist. Note missing images explicitly rather than silently substituting designs.
- [x] Document MVP vs post-MVP visual Arrangement scope and any differences between PRD and mockups.
- [x] Record architecture decisions under `docs/` (React/TypeScript, NestJS, PostgreSQL, Prisma, i18next, mock/API providers, AWS single-VM constraints).
- [x] Document domain definitions and known open decisions without inventing requirements.
- [x] Establish expected repository structure; let scaffolding create `frontend/`, `backend/`, etc. when necessary.
- [x] Define code quality, tests, formatting and review workflow; create root `.gitignore` and safe `.env.example` when relevant.

### Validation and exit criteria

- [x] Instructions and requirements are consistent; conflicts are explicitly recorded.
- [x] Agent can map each planned page/tab to exact mockups.
- [x] No real customer data or secrets are committed.

---

## Phase 1 — Frontend scaffolding and development environment

**Goal:** run a local React + TypeScript application independently of backend, database and Docker.

### Checklist

- [x] Scaffold frontend using a lightweight React + TypeScript toolchain (prefer Vite unless existing code dictates otherwise).
- [x] Set up strict TypeScript, lint, formatting, unit/component test runner, and browser end-to-end testing strategy.
- [x] Set up frontend routing for Homepage/Events, Dashboard, Guests, Messages, RSVP Settings, Event Layout, Event Settings, Permissions, and public RSVP.
- [x] Create feature-oriented folders and typed domain model/service-contract locations.
- [x] Create local development startup scripts/README instructions.
- [x] Ensure the frontend can build static production assets.
- [x] Establish `.env.example` with a safe configuration switch for mock vs API providers (no secrets).

### Validation and exit criteria

- [x] `npm` scripts for dev, build, typecheck, lint and tests work.
- [x] App loads locally without NestJS, PostgreSQL or Docker.
- [x] Unimplemented routes have clear placeholders, not silent crashes.

---

## Phase 2 — Design system, mockups, responsive layout and i18n

**Goal:** establish one reusable visual language from the actual desktop/mobile mockups before creating feature pages.

### Checklist

- [x] Read `resources/mockups/README.md`; inspect all supplied screen types to extract common patterns.
- [x] Define design tokens: colors, typography, borders, radius, spacing, responsive breakpoints and semantic statuses.
- [x] Create accessible reusable components: buttons, inputs, selects, tables, mobile cards, tabs, headers, dialogs, drawers, KPI cards, badges, notices, toasts, empty/loading/error states.
- [x] Implement responsive application shell, event selector/header, desktop navigation and mobile navigation. Event navigation is identical on every event page, in this order: Dashboard, Guests, RSVP, Messages, Event Layout, Event Settings, Permissions (hidden for Viewers). The event selector is in the sidebar only. Do not build the notification bell, Profile or account Settings (the bell was later built at the owner's request, D95, 2026-10-15). Inside an event the avatar shows the user's role icon (crown Owner, shield Admin, people icon Viewer; Super User without membership shows the crown); no icon outside an event. Design and verify desktop and phone widths; tablets are not a separate target.
- [x] Add `i18next`/`react-i18next` with `en` and `he` translation resources and language persistence.
- [x] Move the hard-coded English strings left from Phase 1 (placeholder, not-found and error pages, event navigation labels) into translation resources.
- [x] Switch root `lang` and `dir` properly; use logical CSS properties and handle LTR phone/email/URL values inside RTL.
- [x] Add a fixed guest-facing RSVP language per event, distinct from the organizer UI language. Done as the `LocaleScope` primitive; the per-event language value arrives with the event model in Phase 3 and is applied to the public RSVP page in Phase 9.
- [x] Create reusable read-only/past-event and role-restricted UI primitives.
- [x] Build a representative layout/component showcase against the provided mockups.
- [x] Document any mockup gaps or conflicts; do not introduce unrelated visual patterns.

### Validation and exit criteria

- [x] Components render at desktop/mobile widths and in English LTR/Hebrew RTL.
- [x] Keyboard focus and labels work in common components.
- [x] UI foundation visually resembles the reference images.

---

## Phase 3 — Domain types, deterministic demo generator and mock services

**Goal:** build the interactive data engine once so every demo page uses consistent realistic data and behavior.

### Checklist

- [x] Define TypeScript contracts for User, Event, EventPermission, Guest, Unknown RSVP, RSVP Settings, WhatsApp Settings, Table, Assignment, analytics and relevant export models.
- [x] Define feature service interfaces for all CRUD and workflows, with Promise-based results and well-defined domain errors.
- [x] Build deterministic, seeded fictional dataset generator with coherent event dates, permissions, guests, RSVPs, counters, tables and assignments.
- [x] Include varied states: not sent, awaiting, approved, not sure, declined, unknown responses, repeated WhatsApp attempts, unassigned parties, full/over-capacity tables, past events.
- [x] Use synthetic non-routable contact details, not actual phone numbers or real user accounts.
- [x] Implement mock service provider behind typed contracts; keep it out of presentation components.
- [x] Implement browser persistence (localStorage or IndexedDB as appropriate) with schema/version migration or safe reset strategy.
- [x] Ensure multiple browser profiles independently mutate their own demo; do not use PostgreSQL for Demo Mode.
- [x] Implement Reset Demo with confirmation and repeatable initial state.
- [x] Implement mock create/update/soft-delete/restore, RSVP transitions, table assignment rules, derived metrics and permission checks.
- [x] Provide simulated WhatsApp send behavior without opening real recipient links or sending communications.
- [x] Simulate loading and error states deliberately; provide sample invalid/edge cases.
- [x] Add demo role-switching for Viewer/Admin/Owner and optionally Super User simulation, without granting real authorization.
- [x] Add provider selection at the app boundary; real API implementation will arrive later. Wire it to `parseDataProvider` in `frontend/src/services/providerConfig.ts`, which is defined and tested but not yet called.
- [x] Add basic fixture integrity and mock-service contract tests.
- [x] Add Playwright projects for a mobile viewport and for Hebrew/RTL once real UI exists (currently desktop Chromium only). Done in Phase 2: `desktop` and `mobile` projects; RTL covered by tests that switch the language.
- [x] Supply the application shell with real data from the services: current event and event list for the selector, and the user's role for the avatar icon and for hiding Permissions (the shell accepts these as props; real pages currently pass none).

### Validation and exit criteria

- [x] First Demo launch generates data without manual seeding.
- [x] Demo CRUD affects related views; refresh preserves changes; Reset recreates baseline. Proven at the service level (for example: adding a guest changes the dashboard figures, and both survive a reload) and on screen for what the frame shows. Create and edit screens arrive in Phases 4–10, where this is confirmed page by page.
- [x] Demo calculations and permissions follow approved product rules.
- [x] All demo side effects remain simulated and isolated.

---

## Phase 4 — Landing page, Homepage / Events and simulated authentication

**Goal:** make the first impression and event-selection flow fully interactive using mock services.

### Mockup mapping

- Landing page — desktop: `landing_page.png`; mobile: `landing_page_mobile.png` (added 2026-10-13).
- Homepage / My Events — desktop: `homepage.png`; mobile: `homepage_mobile.png`.

### Checklist

- [x] Build the landing page from the mapped mockups, with the three entry flows: Sign Up → account created → My Events; Sign In → My Events; Try Demo → the populated demo.
- [x] Build the Homepage/Events UI from the mapped mockups.
- [x] Show event cards with event name, date/time, active/past state and accessible role where relevant.
- [x] Provide prominent **Try Demo** entry without sign-in and clear Demo Mode indicator.
- [x] Implement simulated sign-up, sign-in/session and account UI for frontend prototyping; **never mistake it for secure production authentication**. Includes the user menu beside the avatar and Log out in the homepage sidebar. No password is stored or checked, and the forms say so.
- [x] Show the event cover as the thumbnail in the sidebar event selector. Covers are generated (a gradient with an icon) until image upload is built (`docs/FUTURE_FEATURES.md`).
- [x] Implement create/open/duplicate/delete event interactions in mock services subject to role and lifecycle rules (decision D3, `docs/DOMAIN.md`).
- [x] New event creator becomes Owner; support membership across multiple events.
- [x] Implement past-event read-only interactions and export availability. On this page: a past event is labelled Past, offers View Event, and opens read-only; it can still be duplicated or deleted by an Owner. Exports arrive with the pages that have them (Phases 6 and 10).
- [x] Build appropriate empty/loading/error and mobile states.

### Validation and exit criteria

- [x] Visitor can launch demo without credentials and open a prepopulated event.
- [x] Event create/open and role restrictions function with mock data.
- [x] Pages compared against the landing and homepage PNGs, desktop and phone, LTR and RTL, by the agent from screenshots. The owner's own visual review is still to come.

---

## Phase 5 — Dashboard interactive prototype

**Goal:** match Dashboard mockups while displaying computed statistics from demo state.

### Mockup mapping

- Desktop: `dashboard.png`; mobile: `dashboard_mobile.png`.

### Checklist

- [x] Build responsive KPI-card layout consistent with mockups.
- [x] Compute Total Guests (active only), Invitations Sent (distinct sent guests), Invitations Not Sent, Awaiting Response, RSVP Approved/Not Sure/Declined, Confirmed Attendees, Seating Capacity and Unassigned Confirmed Attendees.
- [x] Exclude Not Sure from confirmed/expected attendees and all soft-deleted guests from guest counts.
- [x] Add event maximum vs confirmed warning, chairs vs event maximum warning (either direction), and over-capacity table warning.
- [x] Reflect changes to RSVP, messages and tables immediately via shared mock state. Proven by tests that change data and reopen the Dashboard; the pages that make those changes on screen arrive in Phases 6, 8 and 10 and must refresh the event's data when they save.
- [x] Add loading/empty/error presentations.
- [x] Show Seating Capacity and Unassigned Confirmed Attendees as two more KPI cards after Confirmed Attendees (decision D28).
- [x] Name the header button "Event Settings" (drawn as "View Event") and open the Event Settings page; build the Quick Actions shortcuts as drawn (decision D12).
- [x] Show the warnings the mockup does not draw in the same style as its over-capacity warning (decision D29).
- [x] Build Recent Guest Activity from the message history and each guest's latest response (decisions D11, P5).

### Validation and exit criteria

- [x] Five sends to one guest count as one Invitations Sent guest.
- [x] Approved party counts vs approved attendee totals are clearly distinct.
- [x] Mobile/desktop mockups and Hebrew/RTL validated, by the agent from screenshots. The owner's own visual review is still to come.

---

## Phase 6 — Guests and Unknown Guests prototype

**Goal:** make both guest tabs functional with interactive data.

### Mockup mapping

- Desktop: `guests.png`; mobile: `guests_mobile.png`.
- Reuse visual language for Unknown Guests tab if separate mockup is unavailable.
- Decisions for the controls the mockups do not explain: D13, D14, D31–D36 in `docs/DOMAIN.md`.

### Checklist

- [x] Build desktop guest table and dedicated mobile card/list layout, with the KPI strip and the Guests / Unknown Guests tabs.
- [x] Implement guest create/edit/soft-delete, find/search, sort, the three filters (RSVP status, invitation status, table) and pagination with rows per page.
- [x] Enforce event-scoped normalized phone uniqueness; re-add soft-deleted phone restores its record.
- [x] Support First Name, Last Name, guest-entered Invitation Name, Allowed/Confirmed Attendees, RSVP status, Invitation Sent Count and Table.
- [x] Label a guest with no invitation sent and no response "Not Sent"; use "Awaiting Response" only after a send (D14).
- [x] Implement authorized manual RSVP edits and appropriate assignment clearing/state changes.
- [x] Provide editable Table selector for Approved guests; enforce mock table capacity rules.
- [x] Guest details panel, opened from the ">" arrow on a phone and the guest's name on desktop; "⋯" menu with Change RSVP and Delete (D33).
- [x] Bulk selection with Delete selected (confirmed) and Export selected (D13). On the desktop table; the phone cards have no checkboxes, as in the mobile mockup.
- [x] Column chooser on the desktop table: every column with a checkbox, Select all and Clear, Name and Phone always shown, choice remembered in the browser through the persistence adapter (D34).
- [x] Clear filters button (D35).
- [x] Show the per-row WhatsApp button disabled with a "Soon" hint (D36).
- [x] Implement Unknown Guests list and actions: review, add as guest, match/merge, reject. Rejected responses move to a Rejected list and can be restored (D31).
- [x] Prototype CSV/XLSX guest import with validation, mapping, preview, and error reporting.
- [x] Implement guest export as CSV and Excel, always with every field (D32).
- [x] Ensure Viewer may view/export but cannot modify.
- [x] Refresh the event's data after every change, so the Dashboard and the event list show it.

### Validation and exit criteria

- [x] Realistic guest CRUD, search, phone matching, restoration and Unknown Guest reconciliation work with mock data.
- [x] Import handles invalid/duplicate rows safely; export opens correctly.
- [x] Tab behavior, desktop/mobile and Hebrew/RTL validated, by the agent from screenshots and automated checks. The owner's own visual review is still to come.

---

## Phase 7 — Event Settings prototype

**Goal:** implement event settings interactions before wiring WhatsApp and RSVP pages.

### Mockup mapping

- Desktop: `event_settings.png`; mobile: `event_settings_mobile.png`.

### Checklist

- [x] Build Event Settings based on mapped mockups.
- [x] Support required name, date/time and event timezone, and an optional location (D39). The RSVP language is not edited here; it belongs to RSVP Settings (D19).
- [x] Enforce event max attendee integer minimum 50, default 300, maximum 3000.
- [x] Support default allowed attendees per guest: range 1–10, default 5; allow guest-specific overrides.
- [x] Warn but permit changes where configured table seats differ from maximum attendees.
- [x] Refuse moving the event's date and time into the past; keep the typed date and time when the time zone changes (D40).
- [x] Ensure past events and Viewers cannot save changes; other applicable roles may edit.
- [x] Persist edits in mock state across refresh.
- [x] "View Event Rules" opens a read-only rules dialog (D12). No Duplicate or Delete in the Danger Zone (D38).
- [x] Ask before leaving with unsaved changes, and only then (D41).
- [x] On a phone, put Save Changes in the pinned bottom action bar (`PageHeader` with `compactActions="bar"`), not beside the title as `event_settings_mobile.png` shows.

### Validation and exit criteria

- [x] All invalid bounds produce clear feedback; valid edits update other demo screens.
- [x] Mockups validated desktop/mobile, English/Hebrew RTL, by the agent from screenshots and automated checks. The owner's own visual review is still to come.

---

## Phase 8 — WhatsApp Message editor and preview prototype

**Goal:** implement a complete template editor and the WhatsApp send workflow.

### Mockup mapping

- Desktop: `whatsapp_message.png`.
- Mobile Editor tab: `whatsapp_message_editor_mobile.png`.
- Mobile Preview tab: `whatsapp_message_preview_mobile.png`.

### Checklist

- [x] Build desktop editor/preview layout and explicit mobile Editor and Preview tabs. On a phone the two actions of each tab go in the pinned bottom action bar, aligned with the content; do not reproduce the over-wide bar drawn in the mockups.
- [x] Support configured message template and approved event/guest placeholders; template limits and warnings (D48).
- [x] Formatting toolbar: Bold, Italic, Strikethrough, Emoji, as WhatsApp marks (D17); Reset to Default; Insert Variable.
- [x] Provide accurate preview substituting the chosen guest's values, or a sample guest's when the event has none.
- [x] Integrate WhatsApp action from Guests, with a confirmation showing the message (D47).
- [x] Open the real `wa.me` link on a send, in accounts and in the demo (D45, replacing "simulate in Demo Mode").
- [x] Increment guest `invitation_sent_count` exactly once per send; update last send timestamp.
- [x] Never decrement count; Dashboard Invitations Sent remains distinct per guest.
- [x] Send Test Message: WhatsApp with no recipient, nothing counted (D16).
- [x] Recent Sent Messages with View message and Send again (D46).
- [x] Include appropriate failures, empty template and restricted role states.
- [x] Enable the per-row WhatsApp button on the Guests page, which Phase 6 shows disabled (D36).

### Validation and exit criteria

- [x] Editor and preview stay synchronized; mobile tabs work.
- [x] Send attempts update counters, Dashboard and Awaiting Response state correctly.
- [x] English/Hebrew RTL and desktop/mobile mockups validated, by the agent from screenshots and automated checks. The owner's own visual review is still to come.

---

## Phase 9 — RSVP Settings and public RSVP prototype

**Goal:** allow demo visitors to configure and exercise the complete guest RSVP flow.

### Mockup mapping

- Desktop: `rsvp_settings.png`.
- Mobile Settings tab: `rsvp_settings_settings_mobile.png`.
- Mobile Preview tab: `rsvp_settings_preview_mobile.png`.
- The public RSVP experience may require additional visual guidance; follow the approved PRD and established design language.

### Checklist

- [x] Build desktop RSVP settings and mobile Settings/Preview tabs. On a phone the two actions of each tab go in the pinned bottom action bar, aligned with the content; do not reproduce the over-wide bar drawn in the mockups.
- [x] Configure Welcome, Approved, Declined, and Not Sure messages; background image and transparency/overlay.
- [x] Create one shared RSVP URL/identifier per event, not per guest; simulate deep links in mock mode.
- [x] Build public RSVP with guest name, phone, number of attendees and status selection. Number of attendees is always required; discard it for Declined and Not Sure.
- [x] Match known guests via normalized phone; store submitted Invitation Name without overwriting organizer First/Last Name.
- [x] Store unmatched responses as Unknown Guests.
- [x] Approved: positive integer from 1 through allowed attendees; Declined: 0; Not Sure: no confirmed count.
- [x] Allow guest changes until event starts; prevent changes once event is past.
- [x] Remove existing table assignment on Approved → Declined/Not Sure.
- [x] Accept Approved count increases even when resulting assignment becomes over capacity; display a conflict to organizer.
- [x] Provide optional Google Calendar and YouTube post-approval actions as specified, simulated safely when necessary.
- [x] RSVP Settings owns the event's default RSVP language (D19): add the selector there, and reword the create-event dialog's field as the default.
- [x] Give the public RSVP page a guest language switch, English / Hebrew, independent of the organizer's UI language. Organizer-written messages are shown as written.
- [x] Add the optional RSVP title to RSVP Settings (D39).
- [x] Preview should update when settings change.
- [x] Show a guest's answer given in another tab of the same browser without reloading the organizer's page.
- [x] Make the public RSVP link work for events of both browser-local workspaces (the demo and the preview accounts); the public page is outside any session.
- [x] The public RSVP form reads a phone by the same rule as the rest of the product (decision D37): local Israeli forms accepted, a number from abroad needs `+` and its country code; say so beside the field.

### Validation and exit criteria

- [x] Known/unknown flows, invalid counts, repeat RSVP, past event lock and seating conflicts work.
- [x] UI follows desktop/mobile mockups, including mobile tab separation, LTR and RTL.

---

## Phase 10 — Event Layout: Tables and seat assignment prototype

**Goal:** complete the MVP seating workflow with interactive tables and guest assignments.

### Mockup mapping

- Desktop: `event_layout.png`.
- Mobile Tables tab: `event_layout_tables_mobile.png`.
- Mobile Arrangements tab: `event_layout_arrangement_mobile.png` (visual guidance for future editor).

### Checklist

- [x] Build Event Layout navigation/tabs consistent with mockups.
- [x] Implement Table CRUD, unique number per event, positive chair capacity and Circle/Rectangle/Square shape. A table has no name (D52), although `event_layout.png` draws one. The tables list follows the table guidelines (D55).
- [x] Display table occupancy, remaining seats, assigned guest parties and conflicts. Status labels per D22.
- [x] Assign **Approved guests only**; keep each party together in MVP.
- [x] Block manual assignment exceeding capacity; allow overcapacity after RSVP count increases, and after a table's chairs are lowered (P4).
- [x] Edit guest assignment from Tables and Guests with consistent mock service logic.
- [x] Confirm deletion of populated tables and clear assignments without deleting guests.
- [x] Warn rather than block when total chairs differ from event maximum capacity.
- [x] Implement the venue-ready seating list export in CSV and XLSX. The table summary export was dropped by the owner (D70) and is listed in `docs/FUTURE_FEATURES.md`.
- [x] Show the Table Arrangement tab with a "Soon" badge, disabled and not selectable, on desktop and mobile. Do not build the Arrangement Preview panel. **Do not claim the full drag/drop editor is implemented**.

### Validation and exit criteria

- [x] Table rules, deletion, conflicts, assignments and exports work with demo state.
- [x] Responsive Tables UI and relevant desktop/mobile visuals validated.
- [x] Visual Arrangement full editor is explicitly tracked as a future phase (Phase 20, `docs/FUTURE_FEATURES.md`).

---

## Phase 11 — Permissions UI and simulated authorization

**Goal:** exercise all roles and permission workflows in the demo before enforcing them in backend.

### Mockup mapping

- Desktop: `permissions.png`; mobile: `permissions_mobile.png`.
- Follow `docs/PRD.md` for navigation order and scope; the desktop mockup's sidebar shows out-of-scope entries (see `docs/MOCKUP_NOTES.md`).

### Checklist

- [x] Build Permissions table with name, email, role and available actions, using shared visual design and the table guidelines (D55).
- [x] Invite User by email: a member at once for an existing account, a pending invitation otherwise, which becomes a membership at sign-up (D4). Change and cancel a pending invitation.
- [x] Implement Viewer: no Permissions page/API equivalents, read/export only, no mutations or WhatsApp actions.
- [x] Implement Admin: normal event editing; manage Viewer/Admin permissions but not Owners, self-permissions or event duplication/deletion.
- [x] Implement Owner: full event control; manage others including Owners but not own permission.
- [x] Implement Super User simulation: system-wide event access and Owner-equivalent actions, not assignable via event role UI. No demo event without a membership was added (P8); that case is covered by tests.
- [x] Preserve at least one Owner for each event. A pending Owner invitation does not count.
- [x] Support event-specific memberships; one user may have different roles across events.
- [x] Add demo-only role switcher where helpful, visibly labeled as a simulation. The Permissions page says which role is simulated.
- [x] Ensure past-event read-only rules override normal write privileges. Permissions of a past event are changed by an Owner or Super User only (P1).

### Validation and exit criteria

- [x] Full role/action matrix tested in mock layer; UI hides/restricts actions appropriately.
- [x] Permissions cannot be modified by a Viewer or unauthorized Admin.
- [x] English/Hebrew and desktop/mobile validated.

---

## Phase 12 — Frontend UX review and approval gate

**Goal:** finish a cohesive interactive prototype and obtain explicit acceptance before backend implementation.

### Checklist

- [x] Walk through every mockup mapped in `resources/mockups/README.md`; compare implemented pages/tabs and record differences. Differences are in `docs/MOCKUP_NOTES.md`.
- [x] Review all core workflows on desktop and mobile, English/LTR and Hebrew/RTL.
- [x] Check demo setup, deterministic reset, local persistence and independent visitor data.
- [x] Check loading, empty, success, error, conflict, confirmation, disabled and read-only states.
- [x] Validate keyboard, labels, focus management and readable text on images.
- [x] Check all mock services adhere to service contracts and approved domain rules.
- [x] Collect user feedback and iterate on the frontend until approved. Owner feedback 2026-10-14: page scroll position, then eight changes (D75–D82).
- [x] Record accepted UI/interaction decisions and remaining nonblocking visual issues (progress log, 2026-10-13 Phase 12 entry).
- [x] Hebrew translations: review by a Hebrew speaker moved to Phase 17 by the owner (D74); the texts stay as written for now.
- [x] `/showcase` decided: removed from the application (D73).
- [x] **Request and record explicit user approval to proceed to the backend phase.** Approved by the owner on 2026-10-14.

### Validation and exit criteria

- [x] Interactive frontend demonstrates the MVP without a backend.
- [x] User has approved the frontend direction or explicitly authorized moving ahead with documented exceptions.

---

## Phase 13 — Backend foundation: NestJS, PostgreSQL and Prisma

**Goal:** establish real persistence and API architecture after frontend acceptance.

### Checklist

- [x] Scaffold NestJS TypeScript backend independently of React UI.
- [x] Moved to Phase 16, when the frontend uses the backend: when the public RSVP link is served by the backend, remove the "this link opens only in this browser" notice from RSVP Settings and the matching note on the unavailable-link page (D65), and move background images and event photos out of browser storage. Done in Phase 16: notices removed; a real account's pictures are files on the server (the demo keeps its own in the browser by design).
- [x] Set up PostgreSQL development database (local install or temporary DB-only container is acceptable; full Compose deployment remains later).
- [x] Set up Prisma schema and deterministic migrations.
- [x] Implement User, Event, EventPermission, Guest, Unknown RSVP, RSVP Config, Message Config and Table/Assignment entities.
- [x] Define constraints: unique permission per user/event, unique normalized phone per event (including soft-delete restoration strategy), unique table number per event.
- [x] Add validation for attendee bounds, status/count consistency, and role/ownership invariants.
- [x] Implement environment configuration, error conventions, logging and health endpoint. Logging is Nest's logger, plain text; JSON logs can come with deployment (Phase 18). Phase 18 kept plain text, with Docker log rotation (D101).
- [x] Add upload storage abstraction for RSVP background assets, using local persistent storage initially.
- [x] Align backend DTOs/contracts with frontend service interfaces; document API schema (e.g., OpenAPI).
- [x] Add backend test and migration test setup.

### Validation and exit criteria

- [x] Fresh database migrations work and schema tests pass.
- [x] Health endpoint works; backend can access PostgreSQL.
- [x] Backend can run independently of full Docker Compose packaging.

---

## Phase 14 — Real authentication, events, permissions and guest APIs

**Goal:** replace the simulated core account/event/security workflows with secure backend services.

### Checklist

- [x] Implement actual authentication/session handling and account API; no demo credentials accepted as real authentication.
- [x] Implement Events list, creation, settings, duplicate and delete endpoints with explicit ownership rules.
- [x] Automatically grant event creator Owner; enforce event max attendees 50–3000/default 300 and default guest allowance 1–10/default 5.
- [x] Enforce past-event read-only rules on server; read/export still available.
- [x] Implement event permission resolution including database-only system Super User.
- [x] Implement role-scoped permissions list/grant/change/remove endpoints, with pending invitations (D4).
- [x] Prevent self-permission edits, unauthorized Owner management and removing the final Owner.
- [x] Implement Guests CRUD, normalized phone uniqueness, soft delete and restore-on-readd.
- [x] Implement organizer manual RSVP edits and correct table assignment cleanup.
- [x] Implement known/unknown matching foundation (Unknown Guests review: list, convert, merge, reject, restore; the public RSVP submission is Phase 15), guest searches/sorts/pagination and guest import/export APIs.
- [x] Add authentication, authorization, soft-delete and validation integration tests.

### Validation and exit criteria

- [x] Direct unauthorized API requests fail, regardless of frontend controls.
- [x] Multi-event membership, own-role restrictions and restoration behavior pass tests.
- [x] Demo Mode remains isolated and unaffected.

---

## Phase 15 — Real messaging, RSVP, analytics, tables and exports APIs

**Goal:** complete event operational APIs and business rules.

### Checklist

- [x] Implement WhatsApp template settings, placeholder substitution and recorded initiation endpoint.
- [x] Increment send counter exactly once per accepted initiation; record timestamp and clarify that initiation is not confirmed delivery.
- [x] Implement one public RSVP URL per event and its default language (the guest may switch, D19).
- [x] Add known guest matching by normalized phone and Unknown RSVP storage/reconciliation APIs.
- [x] Implement Approved/Declined/Not Sure validations and resubmission before event start; lock past events.
- [x] Enforce RSVP changes and table assignment cleanup/conflict behavior transactionally.
- [x] Add public endpoint privacy, abuse/rate-limit controls and safe error handling so phone lookups do not unnecessarily expose guest data (D2: 10 per IP and 3 accepted per phone, per 10 minutes).
- [x] Implement table CRUD, approved-only assignments, manual capacity blocking, conflict reporting and event capacity warnings.
- [x] Implement Dashboard metrics as derived backend queries, excluding soft-deleted guests and Not Sure from confirmed attendance.
- [x] Implement CSV/XLSX guest and venue seating exports and validated import workflows (guest files in Phase 14; seating export here).
- [x] Add backend unit/integration tests for each key invariant and edge case.

### Validation and exit criteria

- [x] API behavior matches mock provider contracts and PRD rules. Closed in Phase 16: the shared contract suite passes on the API (`npm run test:api`, 57 tests; the 2 that move the clock run on the mock only).
- [x] Permission and past-event restrictions hold for public and authenticated endpoints.
- [x] Dashboard totals, conflicts, imports and exports reconcile with persisted records.

---

## Phase 16 — Frontend-to-backend integration while retaining public Demo Mode

**Goal:** make the same React application work with either isolated browser demo data or real backend data.

### Checklist

- [x] Implement API provider(s) against the existing typed frontend service interfaces.
- [x] Run the provider contract suite (`frontend/src/services/contracts/servicesContract.ts`) against the API provider (`npm run test:api`).
- [x] Select Demo mock provider or authenticated API provider at application boundary, not individually within components.
- [x] Integrate authentication, events, permissions, Guests, Unknown Guests, Messages, RSVP, Dashboard and Tables.
- [x] Replace development-only simulated sign-in with real auth on non-demo routes.
- [x] Add request loading, validation error display, retries where appropriate and stale state handling.
- [x] Verify counter/RSVP/assignment mutations update all related views.
- [x] Ensure the WhatsApp deep-link action remains a user-initiated action, in the product and in the demo (D45).
- [x] Ensure uploaded images work through storage API rather than assumptions about local browser paths.
- [x] Verify Demo Mode remains public, isolated, resettable and functional with no database interaction.
- [x] Add provider contract parity and integration tests.
- [x] Replace the browser-local accounts workspace (`services/mock/mockBackend.ts`) with the API for Sign Up and Sign In; keep the demo workspace as it is. Remove the "Preview version" notice from the forms.

### Validation and exit criteria

- [x] All MVP flows work against PostgreSQL-backed APIs.
- [x] Switching between demo and authenticated real modes never leaks data or permissions.
- [x] No duplication of page components between modes.

---

## Phase 17 — End-to-end testing, security and product hardening

**Goal:** validate the integrated product before packaging/deploying.

### Checklist

- [x] E2E: real sign-in → event creation → Owner membership → invite users with roles.
- [x] E2E: Admin/Viewer/Owner permissions and attempted forbidden API calls.
- [x] E2E: Guests CRUD, soft-delete/restore, duplicates and import/export.
- [x] E2E: WhatsApp initiation counters and correct distinct Dashboard metric.
- [x] E2E: public RSVP known/unknown, attendee bounds, Not Sure and Declined.
- [x] E2E: RSVP changes, table assignment restrictions, seating conflicts and exports.
- [x] E2E: past events read-only with view/export still supported.
- [x] E2E: Demo Mode initialized from fictional data, persisted, reset, independent from real DB; WhatsApp links open only from a user's click.
- [x] Run English/Hebrew, LTR/RTL and desktop/mobile smoke tests.
- [x] Run unit/integration suites and meet the coverage threshold specified in `AGENTS.md` where measurable.
- [x] Review security of public RSVP, file uploads, permissions, CORS, authentication, configuration and sensitive logs.
- [x] Measure performance with representative events up to 3000 attendees and multiple simultaneous RSVP submissions.
- [x] Validate frontend and backend production builds.
- [x] Email verification at sign-up before real users: without it, anyone can sign up with an invited email and receive that invitation's access (owner accepted the risk for the POC, 2026-10-14). Built with email configurable and off by default (owner decision 2026-10-15, D88–D89); it takes effect when email is turned on (Phase 18).
- [x] Email provider support, configurable: `EMAIL_MODE=off` (default; nothing sent) or `smtp` (Amazon SES in production, Mailpit locally) (owner decision 2026-10-15, D88).
- [x] Forgot password by email, with a one-time link that signs the account out everywhere (D88).
- [x] Invitation emails, with "Resend email" on a pending invitation (D90).
- [x] Read-only System page for Super Users: email settings and a test email (D91).
- [x] Email design from `resources/mockups/event_collaboration_email.png` for every email the server sends, in English and Hebrew; Accept Invitation opens sign-up with the address filled in (owner request 2026-10-15, D93).
- [ ] Hebrew texts reviewed by a Hebrew speaker (moved from Phase 12 by the owner, 2026-10-13; D74). **Ask the owner how to do the review before starting it**: a side-by-side sheet of English and Hebrew, or a walk through the pages in Hebrew. The owner chose the side-by-side sheet (2026-10-15): `docs/hebrew-review.xlsx` (`npm run hebrew-review` in `frontend/`) is ready; **waiting for the owner's corrections**, then apply them and re-check the Hebrew screenshots.

### Validation and exit criteria

- [x] Critical E2E paths and regression tests pass.
- [x] Known limitations documented; no blocking security or data integrity defects.

### Owner feedback (2026-10-15)

- [x] RSVP Settings Save did nothing on a real account once a picture was stored (the stored picture's address failed the browser's upload check, and the message was out of view); fixed, and a failed save's message now scrolls into view on RSVP Settings, Event Settings and WhatsApp Messages.
- [x] "Leave without saving?" offers Save and Leave (D98).
- [x] Change RSVP: approving starts from the guest's Expected Attendees (D98).
- [x] Date and time pickers offer no past date or time; a past one is pointed out as typed (D98).
- [x] Maximum Attendees starts at 50, never below the confirmed attendees, brought back within range when left; Expected Attendees not below what a guest confirmed (D94).
- [x] Rows of tabs never scroll sideways; Guests and My Events use segmented buttons (D98).
- [x] RSVP picture zoom and position under Additional Options (D96).
- [x] Google Maps and Waze links for the location on the RSVP page (D97); exact place with Google's address search is a future feature.
- [x] Notification bell (D95).
- [x] Answered: a demo has no time limit; its data stays in the browser until Reset Demo, cleared site data, or a new demo dataset version. Optional, not built: refresh the demo once all its sample events have passed (waits for the owner).
- [x] Demo time limits: a demo ends 3 days after it started or after 12 hours without activity, clears its data and tells the visitor why on the landing page (owner decision 2026-10-15, D99). This also keeps the sample dates fresh, which replaces the optional refresh above.

---

## Phase 18 — Docker Compose and low-resource AWS POC deployment

**Goal:** package and deploy the proven application on a small single VM, rather than designing a large cloud architecture.

Owner decisions 2026-10-16 (D101): AWS Free plan, one t4g.small in Frankfurt; the domain bought at GoDaddy, which keeps the DNS records; Amazon SES for email. Guide: `docs/DEPLOYMENT.md`.

### Checklist

- [x] Build optimized production frontend static assets outside the target VM where practical. (`deploy/web/Dockerfile`, built on the Mac for arm64 by `deploy/scripts/build-images.sh`.)
- [x] Build production NestJS container image outside the target VM where practical. (`backend/Dockerfile`; images streamed over SSH by `deploy.sh`, no registry.)
- [x] Configure Nginx to serve React static files and reverse-proxy backend/public RSVP routes.
- [x] Configure Nginx to fall back to `index.html` for client-side routes (for example `/events/:eventId/guests` and `/rsvp/:rsvpId`) so deep links and refreshes work.
- [x] Create Docker Compose stack for Nginx, NestJS and PostgreSQL; no production frontend dev server. (`deploy/docker-compose.yml`, migrations applied by a `migrate` service at every start.)
- [x] Configure persistent PostgreSQL volume and safe upload storage volume.
- [x] Add health checks, startup dependencies, restart policies and conservative resource settings.
- [x] Configure deployment-time environment variables/secrets without committing credentials. Set `TRUST_PROXY_HOPS=1` behind Nginx (otherwise every guest shares the proxy's address and the RSVP limit of D2 blocks them together) and `PUBLIC_APP_URL` to the public address used in WhatsApp messages. (`deploy/.env.example`; the real file only on the server. Locally checked: a forged `X-Forwarded-For` does not get past the RSVP limit.)
- [ ] Configure domain/DNS and HTTPS if exposing publicly; document TLS renewal approach. (Let's Encrypt by webroot with `issue-cert.sh`, renewal by cron with `renew-cert.sh`, documented; the HTTPS config and the HTTP-only start were tested locally. Waits for the domain and the server.)
- [ ] Define and rehearse database backup/restore and uploads backup. (`backup.sh` and `restore.sh`; backup → wipe → restore rehearsed on the local stack. The S3 copy waits for the server.)
- [x] Test full stack locally with fresh volumes/migrations. (`deploy/scripts/local-test.sh`; smoke tests `frontend/e2e-deploy/` passed on desktop and phone.)
- [ ] Deploy to chosen single EC2/VM host; measure idle memory, peak usage, disk and practical POC concurrency.
- [ ] Verify redeploy/restart does not lose real PostgreSQL or uploaded asset data. (Passed locally across down/up and a version change; to repeat on the server with a reboot.)
- [x] Document deployment, rollback, logs, and low-cost/free-tier billing cautions. (`docs/DEPLOYMENT.md`.)
- [x] Split the frontend bundle by page (the main file is about 650 kB before compression). (Each page loads on first visit; the main file went from 852 kB to 372 kB, and a tab from an older version reloads itself.)
- [ ] Connect email (D88): buy the domain (at GoDaddy, D101: its DNS records are added there by hand, `docs/DEPLOYMENT.md` step 12), verify it in Amazon SES with DKIM, SPF and DMARC, request production access (leave the SES sandbox), create SES SMTP credentials kept only in the server's environment, set `EMAIL_MODE=smtp`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` and `EMAIL_FROM`, then send a test email from the System page.

### Validation and exit criteria

- [ ] Entire stack works on chosen small VM within observed resource limits.
- [ ] HTTPS routes, public RSVP and authenticated app work.
- [ ] Persistent data survives container restarts and application image updates.

---

## Phase 19 — Public Demo Mode release validation and handoff

**Goal:** ensure the deployed public demo remains a safe, complete experience for anyone trying the application.

### Checklist

- [ ] Confirm Try Demo is reachable without account creation in deployed frontend.
- [ ] Confirm demo data appears automatically and supports interactive guest, RSVP, message, seating and permission exploration.
- [ ] Confirm demo mutations persist across browser refresh and Reset restores baseline.
- [ ] Confirm different browsers/profiles do not share demo mutations.
- [ ] Confirm no demo interaction can alter real backend data, and that the generated demo guests' numbers are undialable (D23, D45).
- [ ] Confirm demo works even if a real backend session is unavailable, subject to static frontend hosting being accessible.
- [ ] Test mobile/desktop and English/Hebrew/RTL in the deployed app.
- [ ] Confirm demo deployment feature flag can hide demo entry when configured without changing real app behavior. (`VITE_DEMO_ENABLED` exists since Phase 16, with unit tests; confirm on the deployed build.)
- [ ] A real event's RSVP link should not generate the demo dataset in the guest's browser (today the link is looked up in the demo first).
- [ ] Finalize concise `README.md`, deployment docs, and update `PLAN.md` with deferred tasks.
- [x] Demo-only build for a free static host (owner request 2026-10-16, D102): `VITE_ACCOUNTS_ENABLED=false` removes Sign In / Sign Up and the account pages and sends no request to the API; `netlify.toml` builds it on Netlify. Checked locally on a demo-only build (smoke tests with `DEPLOY_DEMO_ONLY=1`, desktop and phone, no `/api` request; a demo RSVP link opens in a fresh browser) and with a clean install building as Netlify does.
- [ ] Demo-only site live on Netlify: the owner connects the repository (`docs/DEPLOYMENT.md`, "Demo-only site"); smoke tests pass against its address; checked on a phone.

### Validation and exit criteria

- [ ] Public demo and real app can be demonstrated independently.
- [ ] MVP POC is ready for stakeholder/user testing.

---

## Phase 20 — Post-MVP: visual venue Arrangement editor

**Goal:** add the persisted editable blueprint after MVP stability, unless scope is explicitly changed.

### Checklist

- [x] Confirm the editor's scope and review `event_layout.png` and `event_layout_arrangement_mobile.png`. (Owner approved the plan 2026-10-16, adding the floor picture.)
- [x] Design persisted layout schema/coordinate system and scale/rotation conventions. (D100: centimetres, centre plus 0–359°.)
- [x] Support View and Edit modes, defaulting to View.
- [x] Add placement of existing tables and table creation synchronized with Tables.
- [x] Add walls/lines, steps, stage and bar objects with drag/drop and relevant resizing. (Also food station, entrance and plant.)
- [x] Implement overlap/geometry checks and user feedback.
- [x] Render table chairs, assigned/empty status and capacity conflicts.
- [x] Persist and reload changes reliably via mock and real providers.
- [x] Support mobile viewing; define editing support explicitly for phone/tablet. (Defined in D100: phones view only.)
- [x] Optional floor picture under the plan with Transparency, Zoom and Rotate (owner, 2026-10-16).
- [x] Table selection like Guests: tick boxes kept across pages and tabs, bulk export/delete, Selected Table only for exactly one (D69 revised, owner 2026-10-16).
- [x] Add geometry, persistence, permission and responsive tests.

### Validation and exit criteria

- [ ] Floor plans remain consistent with seating data and survive reloads. (Verified by tests; awaits owner review.)

---

## Phase 21 — Brazil: Brazilian Portuguese, phone country and demo

**Goal:** make the product usable by Brazilian organizers and their guests, on the full product and the demo site (owner request 2026-10-16, D103). Spanish may follow, so each part is a list a further language or country joins.

### Checklist

- [x] Portuguese (`pt`, `pt-BR` formatting) in the interface: every text, type-checked against English; languages other than English downloaded on first use; a first visit follows the browser's language.
- [x] Portuguese on the public RSVP page, with a language menu offering every language; default RSVP and WhatsApp texts in Portuguese.
- [x] Server: `pt` in the RSVP language enum (migration `20261017090000_portuguese_and_country`), request checks, emails in Portuguese, openapi.json.
- [x] Phone number country per event (Israel, Brazil): Brazilian local numbers on guests, import (Portuguese column names, no Israeli leading zero) and the public RSVP form; chosen in Create Event and Event Settings; defaults by the interface language.
- [x] Demo sample events per market: Brazil's pack (names, groups, places, São Paulo time, undiallable +55 00 numbers), chosen by the language when a demo starts; a Brazilian demo link opens on another phone.
- [x] Review sheet for any language (`npm run translation-review -- pt`, `docs/portuguese-review.xlsx`).
- [ ] Portuguese texts reviewed by a Brazilian the owner knows; corrections applied (D103).
- [ ] Owner review on the demo site (Netlify preview of the pull request) and merge.

### Validation and exit criteria

- [ ] A Brazilian organizer and guest can complete every core flow in Portuguese with local numbers, on desktop and phone. (Verified by tests and screenshots; awaits the review above.)

---

## Feedback round — 2026-10-17 (D104)

**Goal:** the five issues reported by people who tried the product (owner, 2026-10-17).

### Checklist

- [x] Answers limited by the event's Maximum Attendees per Guest, not by a guest's Expected Attendees: public RSVP page, Change RSVP, adding or matching an unknown response; Expected Attendees free of confirmations; lowering the maximum keeps answers given; database check relaxed (migration `20261017100000_confirmed_free_of_expected`).
- [x] Change RSVP says "Up to N per invitation (Maximum Attendees per Guest in Event Settings)"; the field is named Maximum Attendees per Guest in Create Event and Event Settings.
- [x] A field's error goes as soon as it is edited, in every form; focus moves only after a refused save.
- [x] Time zones found by country (in the interface language and in English), each shown with its country.
- [x] Google location suggestions in Create Event, Event Settings and the RSVP calendar location, plain without a key; setup steps in `docs/DEPLOYMENT.md`.
- [ ] Owner creates the Google key (DEPLOYMENT.md, "Google location suggestions"); suggestions tried with it on the Netlify preview.

---

## Lists round — 2026-10-17 (D105)

**Goal:** the owner's second set of 2026-10-17 requests for the Guests and Event Layout lists. (Item 1, Google location search, was already built in D104 and waits for the key.)

### Checklist

- [x] Guest table column "RSVP Status" named Status.
- [x] Status editable by double-click, Enter or F2 (RSVP answers, saved at once; seat-freed notice).
- [x] Confirmed editable the same way for approved guests (1 to the event's maximum; message clears on typing).
- [x] Guest rows: Edit button in place of the ⋯ menu; Delete Guest in Edit Guest; Change RSVP in the details.
- [x] Tables rows: Edit button in place of the ⋯ menu; Delete Table on the Selected Table card and in Edit Table.
- [x] The Status choice names no answer as the badge does: Not Sent, or Awaiting Response once sent.
- [x] Change RSVP removed (Guest Details button and the dialog); on phones a tap on the card's status or confirmed count edits it; editable values show the hand cursor.
- [x] Status opens with one click as the product's dropdown, like the filters (the closed field shows the badge).

## iPhone fix — 2026-10-17

**Goal:** a tapped option is chosen on an iPhone. The owner found that tapping a Timezone result on an iPhone 16 chose nothing (a Galaxy S22 Ultra worked): Safari blurs the text box before the tap's click, and the blur closed the list.

### Checklist

- [x] Timezone (searchable Select), Group (Combobox) and Location (PlaceField) keep their list open through a tap (`shared/ui/useListPress.ts`: `mousedown` stopped as well as `pointerdown`; a blur during a press in the list is ignored).
- [ ] Owner retest on the iPhone 16 (Netlify preview): Timezone, Group, and Location once the Google key is set.

## Versions — 2026-11-25 (D107)

**Goal:** the frontend and the backend each carry a version, starting at 1.0 and raised by one minor step for each merged pull request that changes them; the versions can be checked, by the owner only in the interface.

### Checklist

- [x] `frontend/VERSION` and `backend/VERSION` at 1.0.
- [x] Version workflow and `bump-versions.sh`: raise the changed side after a merge (1.9 → 1.10), keep a version set in the pull request, commit and tag.
- [x] Backend: `GET /api/system/version` (public: version and commit); `VERSION` and `GIT_COMMIT` in the image; openapi.json.
- [x] Frontend: `/version.json` in development and in the build; the build's version in the app; commit from `GIT_COMMIT`, Netlify or git; Netlify serves it uncached.
- [x] System page: Versions card with both versions (Super Users only).
- [ ] After the merge: the workflow tags `frontend-v1.0` and `backend-v1.0`; the next code pull request raises its side to 1.1.

## V2.2 — Venues (D111–D118)

**Goal:** venues set up spaces and table layouts, create events from them, and share each event with a client, who runs guests, RSVP, messages and seating. Personal events stay exactly as they are.

**Sources:**

- PRD §20;
- decisions D111–D118;
- mockups in `resources/mockups/v2/` (mapping in `resources/mockups/README.md`);
- the plan and its reasoning in `v2_plannings/V2.2_IMPLEMENTATION_PLAN.md` (§7 merge and safety rules).

**Order and branches (D116):**

- **Demo first.** Every demo phase branches from `v2_ui_demo` and returns by pull request. `v2_ui_demo` merges into `main`, and so into the Netlify demo, when Phase 32 passes.
- **The backend comes after,** on its own branch. It merges into `main` only when every test passes.

**Every phase:**

- tests reach ≥ 80% on new logic;
- the whole existing suite stays green;
- new screens are compared with the mapped mockup PNGs at desktop and phone width, in EN/HE/PT.

### Phase 22 — Documents and mockups (Step A)

- [x] Mockups filed: HTML in `resources/mockups/v2/html/` (3 early drafts deleted); PNGs of every state at 1440px and 390px in `resources/mockups/v2/` (134 images).
- [x] V2.2 screens mapped in `resources/mockups/README.md`.
- [x] Decisions D111–D118, the V2.2 terms and open decision O-H1 (hosting and email) in `docs/DOMAIN.md`.
- [x] PRD §20 (approved, not built); `docs/FUTURE_FEATURES.md` "Venues (after V2.2)"; `docs/MOCKUP_NOTES.md` "V2.2 venue mockups".
- [x] These phases added to `PLAN.md`.

### Phase 23 — Safety net (Step A2)

- [x] GitHub Actions on every pull request to `v2_ui_demo` and `main` (`.github/workflows/tests.yml`):
  - frontend lint, typecheck, format, unit tests with the 80% minimum, build;
  - backend lint, typecheck, format, unit and integration tests with the coverage minimum (PostgreSQL service), build;
  - the API contract suite and Playwright desktop, phone and email (PostgreSQL and Mailpit services);
  - "All tests passed" as the single required check (PR #41).
- [x] Backend coverage minimum, set at today's level and only raised (`npm run test:coverage`: 95 / 88 / 97 / 96).
- [x] Known vulnerable dependencies fixed (body-parser, multer, effect through an override, and others). `npm audit` now fails the run on high or critical issues.
- [x] The browser tests install Inter on Linux; the fallback font there (DejaVu Sans) is much wider than any visitor's system font.
- [ ] Require "All tests passed" before merging into `v2_ui_demo` (owner to choose: set by the agent, or by hand). `main` already requires pull requests (ruleset). Requiring the check there would block the Version workflow's own bump pull requests, so it needs a separate decision.

### Phase 24 — Split permissions in the frontend (Step B, demo part)

- [x] The domain permissions split `EDIT` into smaller actions:
  - `EDIT_EVENT_SCHEDULE`, `EDIT_EVENT_SETTINGS`, `EDIT_LAYOUT`, `EDIT_TABLES`;
  - `EDIT_GUESTS`, `ASSIGN_SEATING`, `EDIT_RSVP_SETTINGS`, `EDIT_MESSAGE`, `EXPORT_GUESTS`.
  - One role table (`ROLE_ACTIONS`) replaces the ranking.
  - `EDIT` stays for the backend until Phase 33.
  - The backend's copy of `domain/` is updated, as `sameAsFrontend.test.ts` requires; backend services are unchanged.
- [x] A matrix test proves every personal role behaves exactly as before: every role (and the Super User) × every action × upcoming/past, compared with a frozen copy of the earlier rules.
- [x] Venue and client roles are added to the role table (D112, D113), with tests that neither side can change the other's part; the actor gets them in Phase 25.
- [x] Every page asks for the action it needs (`canPerform`):
  - Event Settings: schedule and settings fields;
  - Event Layout: tables, floor plan, seating;
  - Guests: guests, seating, WhatsApp, export;
  - Messages, RSVP Settings, the event card, Permissions.
- [x] The mock services check the same actions. An event update needs the action of each part it changes.

### Phase 25 — Venue workspace (mockups #1–5, #7, #8)

Delivered in two pull requests.

**25a: venue data, switcher, venue My Events (#1, #2)**

- [x] `domain/venues.ts`: organizations, members (Owner, Manager), spaces, venue events with the client invitation, `venueEventStatus` (D115, seven-day invitations) and `venueCan` (D112).
- [x] Contract `VenuesService` (`listWorkspaces`, `getWorkspace`, `listSpaces`, `listEvents`). `services.venues` is null for real accounts and while `VITE_VENUES_ENABLED` is off.
- [x] Deterministic demo venues for each market (D103):
  - Grand Garden Hall, where the demo user is Owner: 2 spaces, 7 events covering every status;
  - Seaside Terrace, where the demo user is Manager: 1 space, 1 event;
  - fictional clients and a colleague per venue;
  - Brazilian equivalents in Portuguese.

  Venue events are ordinary events with guests, tables and floor plans. They stay out of the personal My Events and don't count against the demo's event limit. The dataset version is now 10.

- [x] Workspace switcher (mockup #1), shown only to venue members.
- [x] Venue My Events (mockup #2): All / Upcoming / Past with counts, a space filter, search by event or client name, grid/list, status badges, attendance or a note per status.
- [x] `/venues/:organizationId/events` under `VenueLayout`; another venue, or any venue while venues are off, is not found.
- [x] All behind `VITE_VENUES_ENABLED` (off by default), shown only in Demo Mode.
- [ ] Open Event on a venue event is disabled until Phase 29, when an event opens with its venue and client sides.
- [x] Create Event on a venue's My Events: Phase 27 (the wizard).

**25b: spaces, team and settings (#3–5, #7, #8)**

- [x] Rules in `domain/venues.ts`:
  - layout templates (`LayoutTemplate`, `templateFigures`, with chairs and tables beyond the space only warning);
  - `validateSpaceInput` (a unique name in the venue; people within the event limits);
  - `validateOrganizationInput` (D117);
  - `assertCanChangeVenueMember` (Owner only, never oneself, always an Owner).
- [x] `VenuesService` operations, each with tests:
  - space summaries and details, create/update/archive/restore a space;
  - duplicate/archive a template;
  - the team (list, invite, resend, cancel, change role, remove);
  - the venue's settings.
- [x] Demo data, dataset version 11:
  - templates for each space, drawn from its events' floor plans; venue events linked to the template they came from;
  - a space with no layouts (Rooftop Lounge) and an archived one (Winter Pavilion);
  - join dates, two Managers and a pending invitation in Grand Garden Hall.
- [x] My Spaces (#3): Active/Archived with counts, search, cards with figures and the next event or a "no layouts" warning, an Edit/Archive menu, and the empty states.
- [x] The create/edit space dialog (#4), with the "Changes apply to new events" notice when editing.
- [x] Space details (#5):
  - header with Archive/Restore and Edit;
  - the archived notice;
  - 4 figures;
  - layout cards with a floor-plan preview, figures and warnings, Duplicate and Archive/Restore;
  - the upcoming events table, as cards on phones.
- [x] Team (#7): roles notice, figures, members and pending invitations, search and role filter, invite / change role / remove / resend / cancel for the Owner. A Manager sees it read-only.
- [x] Venue Settings (#8, no mockup): name, default language, contact email and phone. Owner only: hidden from a Manager, and "not found" by address.
- [x] Edit and Add Layout open the layout editor (Phase 26); Create Event from This Layout opens the wizard (Phase 27).

### Phase 26 — Layout template editor (mockup #6)

- [x] The plan editor works on any plan:
  - `ArrangementTab` takes a `LayoutSource` (`layoutQueries.ts`), and the event page supplies `useEventLayoutSource`;
  - `TableDialog` takes an optional `TableSaver`;
  - `ArrangementTab` takes optional View-mode hints.

  The Event Layout tests are unchanged and pass (49).

- [x] Templates hold the floor picture and a version. `templateAsLayout`, `templateTables` and `applyLayoutToTemplate` (domain/venues.ts) convert between a template and a plan; `validateTemplateName` keeps names unique within a space. Dataset version 12.
- [x] `VenuesService`: `getTemplate`, `createTemplate`, `renameTemplate`, `saveTemplateLayout` (a stale version is refused, `LAYOUT_CHANGED`), and add/update/remove template tables, checked like an event's. A test proves an event made from a template is untouched (D111).
- [x] `LayoutTemplatePage` at `/venues/:organizationId/spaces/:spaceId/layouts/:templateId`:
  - back to the space; rename; last edited and how many upcoming events use it;
  - Table Arrangement / Tables;
  - 4 figures, and the warnings for chairs vs maximum people and tables vs the noted maximum;
  - Add Table, the Selected Table card with Edit/Delete;
  - archived templates read-only; another space or venue is not found.
- [x] Edit on a layout card and Add Layout (on a space and on My Spaces) are turned on. Add Layout creates an empty template and opens it.

### Phase 27 — Create venue event (mockup #9)

- [x] Rules (`domain/venues.ts`): `VenueEventInput`, `sameDayEvents` (the space's own day; a warning only), `copyTemplateToEvent` (new table ids, same places, room, picture and objects; nothing linked after).
- [x] `VenuesService.createEvent`, Owner and Manager (D112). The space gives the address, time zone and maximum people; an archived layout, one of another space, a past date or a bad email is refused. No guests, RSVP or seating copied (D111). With a client email, the invitation waits as sent (the demo sends no email); without one, the event waits for a client.
- [x] `VenueCreateEventPage` at `/venues/:organizationId/events/new`: space (spaces with no layouts can't be chosen) → layout (active ones) → details (name, date, time in the space's zone, cover photo; the same-day warning) → review (Edit per row, figures, optional client email, the "own copy" note) → done. Step 3 says only the date, time and place are locked (D113).
- [x] Create Event on the venue's My Events, and Create Event from This Layout on each layout card (opens at the details step).
- [x] Tests: domain, mock and page tests; the wizard pages in the venue accessibility checks (EN/HE/PT, desktop and phone); a browser flow that creates an event, invites the client, and checks it stays out of the personal My Events.

### Phase 28 — Client invitation in the demo (mockups #10, #12)

- [x] Rules (`domain/venues.ts`): `ClientInvitation` gains `sentBy` and `timesSent`; `ClientInvitationLink` (a 128-bit random token, open/used/revoked), `clientLinkState` (expired after 7 days or once the event starts), `assertCanAcceptClientLink` (the invited email only), the client team records (`ClientTeamMember`, `ClientTeamInvitation`). Dataset version 13: links, senders and client teams in the demo data.
- [x] `VenuesService`: `getEventPeople`, `inviteClient` (also "a different client"), `resendClientInvitation`, `revokeClientInvitation`, `getClientInvitation(token)`, `acceptClientInvitation(token)`, and the demo-only `acceptClientInvitationAsInvitee`. Every new link stops the earlier one; a joined client or a started event can't be changed; a venue member can't be its own client; another venue's event and an unknown token are not found. The client team is kept apart from the personal event memberships until Phase 29.
- [x] `VenueEventPeoplePage` at `/venues/:organizationId/events/:eventId` (mockup #10), opened from the event card (Client, or the name in the list): the two-sides note; the client card in each status (Invite, Resend, Invite a Different Client, Revoke, Email the client, the expired and past notices); Client Team, view only; Venue Team with Open Team. The demo shows the open link, since it sends no email.
- [x] `AcceptClientInvitationPage` at `/client-invitations/:token` (mockup #12): the event, who invited and until when; Accept for the invited email; another email (with the demo's "Accept as the Client"); a venue member refused; signed out; accepted; used; expired (with the venue contact); revoked or replaced; an unknown link.
- [x] Tests: domain, mock (security cases included) and page tests; both pages in the venue accessibility checks; a browser flow that resends, opens the link, accepts and checks the old link no longer works.

### Phase 29 — The shared event, two sides (mockups #13–17, #19; #18)

Split in two, like Phase 25: **29a, the venue side** (done), then **29b, the client side**.

**29a: the venue side (#15 venue, #17, #18, #19)**

- [x] Venue roles reach the event pages:
  - `EventAccess.role` and `EventAccessInfo.role` take any role (`AnyEventRole`);
  - `EventAccessInfo.venue` names the venue, its contacts, the space, the status and the client;
  - `isVenueSide` / `isClientSide` in `domain/roles.ts`, mirrored to the backend.
- [x] The demo gives venue members `VENUE_OWNER` / `VENUE_MANAGER` on their venue's events (and the client team its roles). Personal memberships and the demo's role switcher don't apply there. Checks use `assertRoleCan` with that role.
- [x] Privacy (D120): the venue reads guests without phones. It is refused the unknown answers, RSVP settings and message template, values, previews and history. The dashboard's activity leaves out sends. The seating export drops the phone column (`SEATING_EXPORT_COLUMNS_WITHOUT_PHONE`).
- [x] Shell: Open Event on the venue's cards; no RSVP or Messages in the sidebar; the selector lists the venue's events; Back to My Events returns to the venue; no demo role switcher on a venue event.
- [x] Dashboard (#19):
  - the status, date, space and maximum under the title;
  - one Warnings section: waiting for the client (with Manage Client), tables over capacity (with the client-seating note and Open Event Layout), people without a table, over the maximum;
  - the venue's quick actions (Edit Event Layout, View Guests, Seating Export, Manage Client) and the privacy note.
- [x] Guests (#17): the managed-by-client note with phones hidden, the venue's six KPIs, name/expected/confirmed/status/table/group only, filters without "invitation", no add/import/export/selection/details/unknown tab, and Seating Export.
- [x] Permissions (#15, venue): the client card and both teams in the event; the Phase 28 address redirects there, and the card's Client link opens it.
- [x] Event Layout (#18) and Event Settings already follow the actions (Phase 24): tables and map editable, seating view-only; schedule fields editable, name, photo and guest settings read-only.
- [x] Tests: access, privacy and refusal tests in the demo; page tests; the venue event pages in the accessibility checks (EN/HE/PT, desktop and phone).

**29b: the client side (#13, #14, #15 client, #16, #23)**

- [x] The venue/client switcher (#23), brought forward from Phase 31 (owner, 2026-11-28):
  - `DemoControl.getViewAs` / `setViewAs`; while viewing as the client, the demo's current user is the client lead of the venue's first shared event (Dana Levi; Ana Souza in Brazil);
  - a "View as" select beside Reset Demo, and a banner with a switch button (on venue pages for the owner, everywhere for the client);
  - switching stays on the shared event, and otherwise opens the client's event, or returns to My Events.
- [x] The client's My Events (#13): their venue event with "Managed by", the space and venue, and Client Lead. The sidebar selector names the manager (the space, for the venue).
- [x] Event Settings (#14): Venue Details as text, with the venue's email and phone and "Maintained by"; Your Settings (name, photo) and the guest settings editable.
- [x] Event Layout (#16): "Managed by" with "The room and tables are arranged by …", View mode only, seating active, the client's own subtitle and hints.
- [x] Dashboard: "Managed by" with the date, space and maximum under the title.
- [x] Permissions (#15, client): the lead's team (Client Lead, Editors, Viewers, pending), Invite User, Change Role and Remove, with search and a role filter; the venue's team read-only with the privacy note. `VenuesService.getClientTeam`, `inviteToClientTeam`, `changeClientTeamRole` and `removeFromClientTeam`, checked by the event role (D121).
- [x] Tests: the switcher, the client's reads and refusals, the team operations (lead, Editor, the venue refused); page tests; the client's pages in the browser accessibility checks.

### Phase 30 — Changes that affect the client (mockup #20; #21)

- [x] Rules (`domain/venues.ts`): `VenueNotice` (table removed, table over capacity, details changed), `isNoticeOpen` (an action closes when the table fits or its guests have seats or the client handled it; news when read), `overCapacity`, `noticeSeverity`, `validateVenueNote` (D122).
- [x] Demo: in a venue event, `tables.update` with fewer chairs than the people seated and `tables.remove` of a table with guests need `acknowledgeSeated` and take an optional note; fewer chairs keep the guests (over capacity), removing unseats them. The venue's change of date, address or maximum records a normal notice. Notices are recorded once a client joined. `VenuesService.listNotices`, `markNoticesRead`, `handleNotice`.
- [x] Venue (#20): the edit and delete dialogs show who is affected, what happens, the optional note and the "I understand" box; the action waits for the box. "Client notified · waiting for a fix" on the table.
- [x] Client (#21): red "Action needed" banners on the Dashboard and Event Layout with the note, Fix Seating (opens the table) and, for a removed table, "I've Handled It"; news with Mark as Read on the Dashboard. In the bell, actions pinned in red and counted until fixed.
- [x] Tests: rules, demo operations (acknowledgement, notices, closing, the venue refused), page tests, and a browser flow from the venue's warning to the client's banner with accessibility checks.
- [ ] Later (backend): the "Action needed" email (mockup #25).

### Phase 31 — Demo entry and landing (mockups #22–24)

- [x] "Try Demo" with venues on asks "I'm planning my event" or "I own a venue" (#22, `DemoChooseDialog`). Both open the same sample data; the choice decides where the demo starts: My Events, or `/venues`, which opens the user's first venue (`VenueHome`). `enterDemo(landing)` and the signed-out guard carry the address. Without venues, Try Demo opens the demo as before.
- [x] The landing page's "For Venues" section (#24, `ForVenuesSection`): the header link and the hero's "Do you run a venue?", the dark hero with a drawn preview, What You Get, Who Does What, How It Works and Try the Venue Demo. No pricing (D111).
- [x] `Backend.venuesAvailable` (from the demo's venues) tells the signed-out landing page.
- [x] Tests: the landing with and without venues, both choices, `/venues`; the venue demo's persistence across a reload, Reset Demo (back to the owner), no network request, and isolation between browsers; the landing page and the dialog in the browser accessibility checks.
- (The venue/client switcher, #23, was brought forward to Phase 29b.) Venue demo isolation, reset and persistence tests.

### Phase 32 — Demo review and release

- [x] Owner clicks through the whole venue → client flow, in EN/HE/PT, desktop and phone. Approved by the owner, 2026-12-02.
- [x] Merge `v2_ui_demo` into `main` (PR #55); turn `VITE_VENUES_ENABLED` on for Netlify (`netlify.toml`, PR #57); check the live demo (2026-12-03, desktop and phone).

### Backend phases 33–45 (D116)

Each phase is one pull request into `v2_backend`, with the full checks (lint, typecheck, unit and integration tests, coverage, audit, Playwright). `v2_backend` merges into `main` only when every test passes, with the owner's approval. Split agreed with the owner on 2026-12-02; about 23.5 working days, plus about 20% for review rounds.

### Phase 33 — Permission split on the server, and the venues switch (1.5 days)

- [x] Every server check of the earlier single `EDIT` uses the specific action: guests, imports and unknown answers `EDIT_GUESTS`; seating `ASSIGN_SEATING`; tables `EDIT_TABLES`; the floor plan `EDIT_LAYOUT`; RSVP settings `EDIT_RSVP_SETTINGS`; the message `EDIT_MESSAGE`; the event's details each part changed (`eventUpdateActions`). `EDIT` is removed from the shared permission rules.
- [x] Proof of no change: the rules test compares every role × action × past/upcoming with the rules from before the split; the role-matrix and every other integration test pass unchanged (only the action named in one refusal's details changed).
- [x] `VENUES_ENABLED` on the server (off by default); `VenuesEnabledGuard` answers "not found" on venue routes while off; `/api/system/features` says whether venues are on.
- [x] `v2_backend` created from `main`; the Tests workflow runs on pull requests into it.

### Phase 34 — Database migration (2 days)

- [x] New tables: organizations, members and their invitations, spaces, layout templates (tables, objects, floor picture), the venue event, the client invitation, its links, the client team and its invitations, venue notices and who read them (D125). An event is venue-managed when it has a `VenueEvent` row; no existing table gains a column.
- [x] Only adds: existing events stay as they were and are personal. `test/migration.e2e-spec.ts` runs it on a database holding today's data (same rows, columns, rules and indexes after it) and with every migration on an empty one.

### Phase 34b — Connecting groundwork (1 day)

Added with the owner on 2026-12-04: from Phase 35 on, each phase also connects its screens to the server and switches on its part of the venue contract on the API, so it can be tried locally with real accounts.

- [x] `frontend/src/services/api/apiVenues.ts`: venues for real accounts with `VITE_VENUES_ENABLED`, answering as a server without venues until each phase connects its operations (empty lists of venues and notices; "not found"; "not available yet" with the server's `VENUES_ENABLED` on).
- [x] The venue part of the provider contract (`venuesContract.ts`), by area: on the demo for every area, on the API (`api-test/venues.test.ts`) for the areas built. First area: the workspace (Phase 35).
- [x] `backend/test/contract-seed.ts` loads the demo's venues (organizations, members, invitations, spaces, templates, venue events, client invitations and links, client teams, notices) into the test database.
- [x] The venue rules (`domain/venues.ts`) and their tests copied to the server, kept identical by `sameAsFrontend.test.ts`.
- [x] `npm run create-venue` (brought forward from Phase 35): a venue with an existing account as its Owner, `--sample` for two spaces and a layout; and "Try venues with real accounts" in `README.md`.

### Phase 34c — Password standard (1 day)

Owner request, 2026-12-05 (D126).

- [x] New passwords: at least 12 and at most 200 characters, any characters, no required mix; common and leaked ones, repetitions, straight runs and the person's own name or email name refused, on the pages and on the server (shared `domain/accounts.ts`, `domain/commonPasswords.ts`). Existing passwords keep signing in.
- [x] Show password on every password field; the hint and each refusal in EN/HE/PT.
- [x] Sign in with Google and two-factor sign-in recorded in `docs/FUTURE_FEATURES.md`.

### Phase 35 — Venue workspace and team (2 days)

- [x] Workspaces, venue settings, team (invite, change role, remove, resend, cancel), the team emails (D127). The switcher, Venue Settings and Team are connected for real accounts; the `workspace` area of the venue contract runs on the API.
- [x] Cross-organization tests: a member of another venue, a stranger and a signed-out visitor get "not found" (or "sign in") everywhere; guessed and malformed ids don't work; with `VENUES_ENABLED` off every venue route is "not found".

### Phase 35b — Super User: an Owner's powers, no personal details (1.5 days)

Owner request, 2026-12-05 (D128).

- [x] `SUPER_USER` event role for a Super User on an event they're not a member of: an Owner's powers without guests' personal details; members keep their own role. Shared rules (`roles.ts`, `permissions.ts`, `access.ts`).
- [x] Server: phones removed from guest answers (and before a guest search), unknown answers, message history, previews and the full guest list refused, no sends in the dashboard's activity, a seating list without phones; the full guest list download needs `EXPORT_GUESTS`. `test/super-user.e2e-spec.ts` proves no answer holds a phone.
- [x] Read-only access to every venue; a client viewer may download the full guest list.
- [x] Screens: the role's name and icon, Guests without phones with a note, no Messages in the menu and the page locked, read-only venues. The demo provider applies the same privacy.
- [x] The permissions page (artifact "Permissions Matrix") updated.

### Phase 35c — An event's location is required, and the system Super User (1 day)

- [x] Location required when creating an event and in Event Settings, enforced by the shared rules on the server and the pages; a duplicate copies the original's (D130).
- [x] `npm run super-user -- <email> --create --name "<name>"` creates a missing account as a Super User with no password and prints a one-time link to choose one; `--link` prints a new one (D131). DEPLOYMENT.md step 13 uses it.

### Phase 36 — Spaces and layout templates (2 days)

- [x] Spaces: create, edit (photo kept, replaced or removed), archive and restore. Templates: create, rename, duplicate (with its own copy of the floor picture), archive, add, change and remove tables, save the plan (a stale save refused), floor picture. My Spaces and a space's page show each space's layouts and upcoming events (`venue-records.ts`, shared with Phase 37). Connected in the frontend; the `spaces` area of the venue contract runs on the API.

### Phase 37 — Create a venue event (1.5 days)

- [ ] Creates the event and copies the template in one transaction; lists the venue's events with their statuses.
- [ ] Tests: new ids; a repeated request makes no second event; a later template change leaves the event as it was; a failure part-way saves nothing.

### Phase 37b — Cancelling a venue event and the client leaving (3 days)

- [ ] Deleting only before the client joins; then Cancel Event by the Venue Owner: a booking record for the venue, the client told (bell and email), the guest list read-only for 30 days, then deleted (D129).
- [ ] "Keep planning on my own" for the client lead at any time: the event becomes personal in place with its guests, answers, RSVP page, message, tables and seating; the venue's room drawing, address and maximum stay; the RSVP and sending pause until a location is added and the date, time and texts are confirmed; the venue told.

### Phase 37c — Becoming a venue (2.5 days)

Owner decision, 2026-12-06 (D132).

- [ ] After sign-up, a card like Try Demo's: "I'm planning my event" or "I own a venue". Asked once; closing it is "planning my event". People who sign up from an invitation skip it.
- [ ] "I own a venue" asks the venue's name only, creates the venue with the user as its Owner, and opens its (empty) My Spaces. "Register a venue" in the workspace switcher adds another.
- [ ] A new venue sets everything up at once; inviting clients waits for a Super User's approval ("Venues awaiting approval": Approve or Decline), with a notice to the venue.
- [ ] Landing: someone whose only role is in a venue lands on it; others where they last worked, or My Events.

### Phase 38 — Client invitations (2 days)

- [ ] Invite, resend, revoke and accept (signed in, or sign up then accept); single-use links that expire after 7 days; the email from mockup #11 in EN/HE/PT.
- [ ] Tests: a wrong email, an expired, revoked or used link fail; answers never reveal whether an account exists.

### Phase 39 — The two sides, enforced (2.5 days)

- [ ] The existing pages follow the venue/client split on the server: the venue gets guests without phones, no RSVP or messages, and exports without phones; the client can't change the date, tables or layout.
- [ ] Every role (personal, client, venue, another venue, a stranger) calls every page's API; each answer is checked against a list of allowed fields.

### Phase 40 — Client team (1 day)

- [ ] The client lead invites editors and viewers, changes their role and removes them, with the email; only the lead manages.

### Phase 41 — Venue changes and notices (1.5 days)

- [ ] Deleting a table or reducing chairs under seated guests: acknowledgement, optional note, and a notice to the client that stays open until fixed; a date, time or space change notifies too; a save based on an outdated layout is refused.
- [ ] Tests: each notice is created exactly once.

### Phase 42 — "Action needed" email (1 day)

- [ ] Mockup #25 first, for the owner's approval; then the email in EN/HE/PT, sent with the notice.

### Phase 43 — Frontend on the real server (2.5 days)

- [ ] The venue screens use the server for real accounts, through the same service contract.
- [ ] Playwright: the whole venue → client flow with real accounts and the emails read from Mailpit.

### Phase 44 — Hardening (1.5 days)

- [ ] Full regression, at least 80% coverage on new code, the dependency audit, Hebrew and phone checks on the real-account screens, a migration rehearsal.

### Phase 45 — Release (2 days)

- [ ] Blocked on O-H1 (hosting and email). Back up, migrate, deploy with venues off and check personal events, then turn venues on for a test venue, then the pilot venue. Turning `VENUES_ENABLED` off undoes it.

---

## Deferred / future backlog

`docs/FUTURE_FEATURES.md` is the full, maintained list of features left out of the MVP. The items below are the ones this plan tracks directly.

- [ ] WhatsApp Business API, actual delivery/read/failure tracking and automated reminders.
- [ ] RSVP configurable deadline before event start.
- [ ] Individual attendee identities and split groups across tables.
- [ ] Per-seat assignment. (Venue templates: V2.2, Phases 22+.)
- [ ] Translation of organizer-written RSVP texts, guest-facing languages beyond English and Hebrew, and guest-specific invitation URLs.
- [ ] Advanced analytics, audit history, reusable event templates.
- [ ] Server-backed expiring demos only if browser-local Demo Mode proves insufficient.

## Agent progress log

Append concise entries after significant units. Keep completed checkboxes and recorded decisions intact.

```text
YYYY-MM-DD — Phase N — completed task / summary
Validation: commands and tests actually executed (or why not)
Mockups reviewed: exact files when UI is involved
Follow-ups/risks: new tasks or none
Next: earliest pending task
```

```text
2026-10-12 — Phase 1 — Scaffolded `frontend/` with Vite 8 `react-ts` template (React 19, TypeScript 6, npm); trimmed template demo content to a single placeholder heading.
Validation: `npm run build` (tsc -b + vite build) passed; `npm run lint` (oxlint) passed; `npm run dev` served `/` and `/src/App.tsx` with HTTP 200 (checked with curl, not opened in a browser).
Mockups reviewed: none (no product UI implemented).
Follow-ups/risks:
- Phase 0 checklist is still unchecked; Phase 1 was started ahead of it on user direction. Phase 0 items remain to be verified.
- The current Vite template ships oxlint (`.oxlintrc.json`), not ESLint; decide in the next Phase 1 item whether to keep it.
- `frontend/src/App.tsx` has a hard-coded placeholder string "Event Planner"; replace when i18n lands in Phase 2.
- `frontend/README.md` is still the Vite template text; replace in the Phase 1 README item.
- `resources/mockups/permissions.png` and `resources/mockups/permissions_mobile.png` exist but are not indexed in `resources/mockups/README.md`, and `docs/PRD.md` says Permissions has no direct mockup; resolve in Phase 0 / before Phase 11.
Next: Phase 1 — strict TypeScript, lint, formatting, test runner and e2e strategy.
```

```text
2026-10-12 — Phase 0 — completed all checklist items and exit criteria.
Done:
- Confirmed AGENTS.md, CLAUDE.md (redirects to AGENTS.md), PLAN.md and docs/PRD.md exist; PRD covers Demo Mode, permissions, guests, RSVP, WhatsApp, tables, exports and past events.
- Added docs/ARCHITECTURE.md (decisions, undecided choices, repository structure), docs/DOMAIN.md (glossary, open decisions D1–D24), docs/MOCKUP_NOTES.md (Arrangement scope, PRD-vs-mockup differences, screens with no mockup), docs/DEVELOPMENT.md (quality, testing and review workflow).
- Indexed permissions.png / permissions_mobile.png and added a breakpoints note in resources/mockups/README.md; added the Permissions row to PRD §14 and a mockup mapping to Phase 11. This resolves the unindexed-mockup follow-up from the previous entry.
- Added root .gitignore.
Validation: script check that every PNG named in resources/mockups/README.md, docs/PRD.md and PLAN.md exists (none missing) and every PNG on disk is indexed (none unindexed after the README update); all 19 mockups opened and reviewed; pattern scan of tracked text files for secrets and env/key files (none found).
Mockups reviewed: all 19 files in resources/mockups/.
Follow-ups/risks:
- No behavioral conflict found between AGENTS.md, PLAN.md and docs/PRD.md. The mockups differ from the PRD in several places; these are recorded in docs/MOCKUP_NOTES.md and the ones needing an owner decision are D6–D22 in docs/DOMAIN.md. D7–D9 are needed by Phase 2.
- PRD §5.1 field table omits the event timezone that PRD §5.2 and Phase 7 rely on; update the PRD table in Phase 7.
- `.env.example` not created yet: nothing reads environment configuration until the Phase 1 item that establishes it.
- Mockup sample content (names, phone-style numbers) was taken to be placeholder data; owner to confirm none of it is real personal information.
- An empty, untracked `skills/` directory exists in the repository root; purpose unknown, left untouched.
Next: Phase 1 — strict TypeScript, lint, formatting, test runner and e2e strategy.
```

```text
2026-10-12 — Phase 1 — completed the remaining checklist items and exit criteria.
Done:
- Strict TypeScript made explicit (`strict`, `noUncheckedIndexedAccess`); kept oxlint; added Prettier, Vitest + React Testing Library + jsdom, Playwright (Chromium) and React Router.
- npm scripts: dev, build, preview, typecheck, lint, format, format:check, test, test:watch, test:e2e.
- Routes for Homepage/Events, the seven event pages, public RSVP, a not-found page and a route error page; each page is a placeholder. Route table documented in docs/ARCHITECTURE.md.
- Folders: src/app, src/features/*, src/domain, src/services, src/shared, src/test, e2e.
- frontend/.env.example with VITE_DATA_PROVIDER (mock | api) and a validated parser; root README.md with setup and commands.
Validation (all run from frontend/, no backend, database or Docker running): `npm run typecheck`, `npm run lint`, `npm run format:check` clean; `npm test` 22 passed (route placeholders, redirect, not-found, error page, provider config); `npm run test:e2e` 4 passed in Chromium against the dev server; `npm run build` emitted dist/.
Mockups reviewed: none (placeholders only, no product UI).
Follow-ups/risks (added as checklist items in the phases named):
- Placeholder, not-found, error and navigation strings are hard-coded English until i18n (Phase 2).
- `parseDataProvider` is not called by the app yet; provider selection is wired in Phase 3.
- Playwright covers desktop Chromium only; mobile viewport and RTL projects come with real UI (Phase 3 item).
- Client-side routes need an `index.html` fallback in Nginx (Phase 18).
- The event navigation is unstyled plain links, replaced by the real shell in Phase 2.
- Work was done on branch `phase_1_completion`, created from `main`; nothing committed.
Next: Phase 2 — needs owner decisions D7–D9 (docs/DOMAIN.md) before the application shell is built.
```

```text
2026-10-12 — Owner decisions recorded (no phase item completed)
Decisions:
- Mockups were created after the PRD: where they differ from or add to it, build the mockup; the PRD stays the source of truth for business rules and is updated in the same phase.
- Event navigation, identical on all event pages: Dashboard, Guests, RSVP, Messages, Event Layout, Event Settings, Permissions (hidden for Viewers). Budget, Vendors, Timeline and Photo Sharing are not built.
- Arrangement: tab shown as "Soon" and disabled; no Arrangement Preview panel.
- Public RSVP: number of attendees always required; discarded for Declined and Not Sure.
- New docs/FUTURE_FEATURES.md lists everything left out of the MVP and is kept current.
Changed: AGENTS.md, docs/PRD.md (sections 4.2, 8.1, 11.4, 17, 18, 19), docs/DOMAIN.md (D6, D10, D15, D18, D20, D21 resolved; R1–R3 added), docs/MOCKUP_NOTES.md, resources/mockups/README.md, docs/ARCHITECTURE.md, Phases 2, 9 and 10 of this plan, and the placeholder navigation order in frontend/src/app/EventLayout.tsx.
Validation: after the navigation change, from frontend/: `npm run typecheck`, `npm run lint`, `npm run format:check` clean; `npm test` 22 passed; `npm run test:e2e` 4 passed. Searched the docs for the superseded wording; none left.
Follow-ups/risks: still open before Phase 2 — D7 (event selector placement), D8 (notification bell, Profile, account Settings), D9 (crown icon).
Next: Phase 2.
```

```text
2026-10-12 — Phase 2 owner decisions recorded (no phase item completed)
Decisions: D7 event selector in the sidebar only; D8 notification bell, Profile and account Settings left out of the MVP; D9 avatar icon shows the role in the current event (crown Owner, shield Admin, people icon Viewer), none outside an event, Super User shows the crown; D24 tablet layouts not designed or verified for the MVP.
Changed: docs/DOMAIN.md, docs/FUTURE_FEATURES.md, docs/PRD.md (header, sections 4.2 and 13), docs/MOCKUP_NOTES.md, resources/mockups/README.md, Phase 2 shell item in this plan.
Validation: documentation only, no code changed. Checked that docs/DOMAIN.md has no open decision needed by Phase 2 and searched the docs for wording that contradicts the outcomes.
Follow-ups/risks: none blocking Phase 2. Open decisions D11–D14, D16, D17, D19, D22 and D23 belong to Phase 3 and later.
Next: Phase 2.
```

```text
2026-10-12 — Phase 2 — completed all checklist items and exit criteria, in three passes (build, review and fix, final validation).
Done:
- Design tokens (colors, typography, spacing, radius, borders, shadows, semantic statuses, documented breakpoints) in frontend/src/styles/tokens.css.
- Shared components in frontend/src/shared/ui: Button, IconButton, ButtonLink, TextField, TextArea, SelectField, Badge, Card, KpiCard, KpiGrid, Notice, Tabs (underline and segmented, disabled "Soon" tab), PageHeader, DataTable with phone cards, Dialog, Drawer, toasts, Empty/Loading/Error states, Avatar, RoleIcon, LtrText.
- Application shell: dark sidebar with event selector, event navigation in the approved order, language selector and Back to My Events; top bar with avatar, name and role icon; drawer navigation behind a menu button below 1024px; skip link.
- i18next with English and Hebrew resources (168 keys each, type-checked), language remembered across reloads, root lang/dir switching, LocaleScope for guest-facing content.
- Read-only primitives: access rules in src/domain/access.ts, ReadOnlyNotice, ReadOnlyBadge, EditGate.
- Phase 1 hard-coded strings moved to translation resources.
- Showcase page at /showcase.
Validation: from frontend/ — `npm run typecheck`, `npm run lint`, `npm run format:check` clean; `npm test` 90 passed; `npm run test:e2e` 19 passed, 1 skipped by design (desktop-only sidebar position test on the mobile project), across desktop and mobile projects, covering RTL switching and persistence, sidebar side in both directions, no horizontal overflow, dialog focus and Escape, table-to-cards, and hidden editing controls for Viewer and past events; `npm run build` emitted dist/. Screenshots of the showcase, an event page, the homepage, the mobile drawer and a dialog were captured in desktop LTR, desktop RTL, mobile LTR and mobile RTL and compared by the agent with the mockups.
Mockups reviewed: all 19 (for the shell, sidebar, top bar, KPI cards, badges, notices, tabs, tables, mobile cards and form fields).
Fixed during review: Back arrow not mirrored in Hebrew; KPI cards stacked one per row on phones where the mockups show two.
Follow-ups/risks (added as checklist items in the phases named):
- Real pages show the frame without event selector, user or role, because no data exists yet; only /showcase shows them, with sample values (Phase 3 item).
- User menu, Log out and selector cover thumbnail are not built (Phase 4 items).
- Hebrew translations were written by the agent and need a Hebrew speaker's review; /showcase reachability in production is undecided (Phase 12 items).
- The interface language is stored in localStorage outside the demo persistence adapter; isolated in src/i18n/languageStorage.ts and recorded in docs/ARCHITECTURE.md.
- Visual comparison with the mockups was done by the agent from screenshots; the owner has not yet reviewed it.
- Work is on branch phase_2_completion; nothing committed.
Next: Phase 3 — needs owner decision D23 (phone-number range for generated demo guests).
```

```text
2026-10-12 — Phase 2 follow-up — fixed fourteen items found in a review of the Phase 2 code.
Bugs fixed:
- Dialog and drawer close handler ran twice; it now runs exactly once, and not at all when the parent closes the dialog.
- User name was removed from assistive technology on narrow screens; it is now only visually hidden.
- Required fields were announced twice; the duplicate hidden text is removed.
- Showcase welcome message did not follow a language switch.
- Mobile drawer stayed open over the desktop layout after widening the window.
Rule gaps closed:
- Accessibility is now measured: axe runs in the end-to-end suite on the homepage, an event page, the showcase (plain, dialog open, Viewer of a past event, toasts shown, drawer open), public RSVP and not-found, in English and Hebrew, on desktop and phone. Its first run found real colour-contrast failures (danger badges and notice titles, subtle grey text); `--color-danger`, `--color-danger-hover` and `--color-text-subtle` were darkened in tokens.css to pass.
- Coverage is now measured with an 80% threshold, and tests were added for components that had none.
- Each page sets the browser tab title, and focus moves to the main content after navigation.
- Error toasts stay until dismissed.
Improvements:
- DataTable renders only the table or only the cards, chosen by screen width.
- Shell colours moved into design tokens.
- Navigation entries stay highlighted on pages beneath them.
- Event selector closes on a click or focus move outside it.
- Number, date and time formatting helpers per language, with an explicit time zone.
Validation: from frontend/ — `npm run typecheck`, `npm run lint`, `npm run format:check` clean; `npm run test:coverage` 134 passed, coverage 94.41% statements, 92.09% branches, 90.62% functions, 94.19% lines; `npm run test:e2e` 53 passed, 3 skipped by design (one desktop-only and two phone-only tests on the other project), with zero axe violations; `npm run build` emitted dist/. Fresh screenshots in desktop/phone and English/Hebrew reviewed by the agent after the colour changes.
Mockups reviewed: none newly; colour changes compared against the earlier screenshots.
Follow-ups/risks:
- The danger red is slightly darker than in the mockups, by necessity for contrast; the owner has not yet reviewed it.
- axe detects only what a tool can; no manual screen-reader pass has been done.
- Lowest-covered file is the showcase page (about 68% lines), which is a demonstration page; App.tsx is exercised only by the end-to-end tests.
- Work is on branch phase_2_completion; nothing committed.
Next: Phase 3 — needs owner decision D23 (phone-number range for generated demo guests).
```

```text
2026-10-12 — Phase 2 addition — phone bottom action bar.
Decisions (owner): the two-button bottom bar in four phone mockups is drawn wider than the page and is a mockup error; the bar is aligned with the page content with equal-width buttons, stays pinned to the bottom of the screen, and is used on every phone form page that is saved, including Event Settings.
Done: BottomActionBar component; PageHeader option compactActions="bar" that moves header actions into the bar below 1024px; space reserved at the end of the page so the bar never covers content, focused fields or toasts; demonstrated on /showcase; decisions recorded in docs/MOCKUP_NOTES.md, docs/DOMAIN.md (R4, R5), docs/PRD.md section 13, resources/mockups/README.md and Phases 7, 8 and 9 of this plan.
Validation: from frontend/ — `npm run typecheck`, `npm run lint`, `npm run format:check` clean; `npm run test:coverage` 142 passed, coverage 94.43% statements, 91.66% branches, 90.85% functions, 94.22% lines; `npm run test:e2e` 62 passed, 12 skipped by design (tests that apply to only one of the two layouts), zero axe violations; `npm run build` succeeded. End-to-end checks on the phone project: bar edges match the content cards in English and Hebrew, buttons equal width, primary action on the right in English and left in Hebrew, bar stays in place while scrolling, does not cover the page end, toasts sit above it, fits a 320px-wide phone, single allowed action spans the full width. Phone screenshots in English and Hebrew reviewed by the agent.
Mockups reviewed: whatsapp_message_editor_mobile.png, whatsapp_message_preview_mobile.png, rsvp_settings_settings_mobile.png, rsvp_settings_preview_mobile.png, event_settings_mobile.png.
Follow-ups/risks: the bar is built for widths below 1024px only; it has not been tried on a real phone with an on-screen keyboard open. Work is on branch phase_2_bottom_action_bar, created from main; nothing committed.
Next: Phase 3 — needs owner decision D23 (phone-number range for generated demo guests).
```

```text
2026-10-12 — Phase 3 — completed all checklist items and exit criteria.
Decisions (owner): D23 demo phones are Israeli-style but undialable (+972 00-…); D5 a restored guest returns as No Response with no table and keeps the invitation counter; D1 an unknown responder may approve up to the event default; D11 Recent Guest Activity is derived from existing records.
Done:
- Domain layer (frontend/src/domain): models, shared error codes, and rules for phone normalization, event validation and time zones, the permission matrix, guests (create, edit, soft-delete, restore), RSVP, seating, dashboard metrics and warnings, recent activity, message rendering and export rows.
- Service contracts for session, events, guests, unknown guests, RSVP, messages, tables, permissions, dashboard and demo control; a reusable contract test suite.
- Seeded demo generator: six events (four upcoming, two past, one in Hebrew), 424 guests, the demo user as Owner, Admin and Viewer in different events, and every required state present. Stored size about 374 KB.
- Mock provider enforcing the rules in the data layer, with browser persistence, dataset versioning, reset, simulated role (Owner, Admin, Viewer; Super User removed from the demo in D124), simulated WhatsApp send, and simulated delay and failure through the address (?demoDelay=, ?demoFail=).
- Provider chosen once at the application boundary; `api` shows a not-available page.
- Application frame now shows real data: event selector, user, role icon, Permissions only for Owner and Admin. Demo Mode badge, role switcher and Reset Demo with confirmation, in English and Hebrew. Placeholder pages show the read-only notice for Viewers and past events.
Validation: from frontend/ — `npm run typecheck`, `npm run lint`, `npm run format:check` clean; `npm run test:coverage` 429 passed, coverage 97.41% statements, 92.39% branches, 96.62% functions, 97.37% lines; `npm run test:e2e` 94 passed, 12 skipped by design (tests that apply to only one of the two layouts), zero axe violations; `npm run build` succeeded. Checked by hand with a script: the `api` provider shows the not-available page and writes nothing to browser storage. Screenshots of the frame with demo data and the reset dialog, desktop and phone, English and Hebrew, reviewed by the agent.
Found and fixed during validation: the top bar overflowed a 320px-wide phone once the demo badge was added; loading and error pages had no main heading and dialogs opened from the top bar nested landmarks (both reported by the accessibility check).
Mockups reviewed: none newly (no product page built). The demo controls have no mockup and reuse existing components.
Follow-ups/risks:
- Eight defaults were applied where the documents are silent; they are listed as P1–P8 in docs/DOMAIN.md for the owner to confirm.
- Exit criterion "Demo CRUD affects related views" is proven at the service level; on-screen proof follows with the pages in Phases 4–10.
- Event duplicate and delete (D3) and inviting an unregistered email (D4) are not in the service contracts yet.
- Events have a cover image field but the demo sets none; Phase 4 decides what is shown.
- The demo's names and Hebrew sample texts were written by the agent.
- Work is on branch phase_3_completion, created from main; nothing committed.
Next: Phase 4 — needs owner decisions D3 (what duplicating and deleting an event do) and D10's follow-up (what cover images the demo events show).
```

```text
2026-10-13 — Phase 4 complete.
Decisions (owner): D3 — duplicate copies details, RSVP settings, message template and tables, without guests; delete is Owner-only and permanent, confirmed by typing the name. Event covers are generated until image upload is built. Landing-page mockups added, with three entry flows (sign up, sign in, try demo). Recorded in docs/DOMAIN.md (D3, D10, D25–D27), docs/PRD.md and docs/MOCKUP_NOTES.md.
Done:
- Landing page (/), simulated Sign Up (/signup) and Sign In (/signin), session that survives reloads, route guards, Log out in the user menu and the homepage sidebar.
- Two browser-local workspaces that never share data: the generated demo, and accounts created by sign-up (start with no events). Reset Demo affects the demo only. No password is stored or checked.
- My Events (/events, moved from /): event cards with generated cover, status, date, time, maximum attendees, role, confirmed/capacity bar; All/Upcoming/Past tabs with counts, search, grid and list layouts (kept in the address); Create, Duplicate and Delete dialogs; empty, no-match, loading and error states.
- Service contracts: events.duplicate, events.remove, auth (sign up, sign in, enter demo, sign out). New rule: a new or duplicated event must start in the future.
- Shared components: Menu, EventCover; Button/ButtonLink gained a large size, a soft variant and a trailing icon.
Validation: from frontend/ — `npm run typecheck`, `npm run lint`, `npm run format:check` clean; `npm run test:coverage` 530 passed, coverage 97.94% statements, 93.57% branches, 97.3% functions, 97.91% lines; `npm run test:e2e` 133 passed, 13 skipped by design (tests that apply to only one of the two screen sizes), zero accessibility violations on the landing page, both forms, My Events in both layouts, the card menu and each dialog, in English and Hebrew; `npm run build` succeeds.
Mockups reviewed: landing_page.png, landing_page_mobile.png, homepage.png, homepage_mobile.png, compared with screenshots at desktop and phone widths in English and Hebrew.
Differences from the mockups, by decision: generated covers instead of photos; the landing hero shows a drawn preview of this product instead of the mockup's screenshot of a different one; "How it works" link left out; three feature texts reworded to what the MVP does; cards also show the user's role.
Follow-ups/risks:
- The owner has not yet reviewed the pages visually, nor the Hebrew wording, which the agent wrote.
- Sign-up and sign-in are a simulation. Anyone using the same browser can open any preview account by its email.
- The public RSVP page cannot yet find events of the accounts workspace (added to Phase 9).
- P1–P8 in docs/DOMAIN.md still await the owner's confirmation; P5 is needed in Phase 5.
- Work is on branch phase_4_completion, created from phase_3_completion (not yet merged to main when this phase started); nothing committed.
Next: Phase 5 — Dashboard. Needs owner decision D12 (where the Dashboard's "View Event" button leads) and confirmation of default P5 (docs/DOMAIN.md).
```

```text
2026-10-13 — Phase 4 follow-ups and Phase 5 decisions.
Decisions (owner): the Dashboard's "View Event" button is named "Event Settings" and opens Event Settings (D12, Dashboard half); Seating Capacity and Unassigned Confirmed Attendees are two more KPI cards (D28); warnings without a mockup use the over-capacity warning's style (D29); an organizer's manual RSVP change counts as the guest's latest response (P5 confirmed); the landing page keeps its drawn preview (D30). Recorded in docs/DOMAIN.md, docs/PRD.md section 10, docs/MOCKUP_NOTES.md and resources/mockups/README.md; Phase 5 checklist updated.
Done: the design-system showcase now shows the Menu component and the generated event covers, which Phase 4 had left out.
Validation: from frontend/ — `npm run typecheck`, `npm run lint`, `npm run format:check` clean; `npm run test:coverage` 531 passed, coverage 97.94% statements, 93.57% branches; `npm run test:e2e` 137 passed, 13 skipped by design, zero accessibility violations including the showcase with the menu open, in English and Hebrew; `npm run build` succeeds.
Follow-ups/risks:
- The owner's visual review of the Phase 4 pages and of the Hebrew wording is still to come.
- phase_3_completion and phase_4_completion are not merged to main; this work is on branch phase_4_followups, created from phase_4_completion; nothing committed.
Next: Phase 5 — Dashboard. No open decisions remain for it.
```

```text
2026-10-13 — Phase 5 complete (two passes: build, then review and fix).
Done:
- Dashboard page: ten KPI cards, each saying what it counts (invitations, people or chairs); warnings as links to the page where each is fixed; RSVP Status ring with a table of counts and shares; Attendance vs Capacity bars against the event maximum; Recent Guest Activity (five newest, View All for the rest); Quick Actions; Event Settings button. Loading, error-with-retry and no-guests states. English and Hebrew, desktop and phone.
- Rule added: computeRsvpBreakdown puts every active guest in exactly one of five groups, with whole percentages that add up to 100.
- Second pass fixed: an icon style clash that stretched some activity and quick-action icons; the tables warning shown in the wrong colour; "208 / 300" mirrored in Hebrew; the full activity dialog could not be scrolled from the keyboard (found by the accessibility check; Dialog gained a scrollableContent option); 16 guests in the main demo event shared a full name with another guest.
- Demo dataset is now version 2 (guest names unique within an event). Browsers holding version 1 regenerate the demo once and show the "demo was updated" notice. Preview accounts now have their own version number and are not affected.
Validation: from frontend/ — `npm run typecheck`, `npm run lint`, `npm run format:check` clean; `npm run test:coverage` 570 passed, coverage 97.96% statements, 93.57% branches, 97.3% functions, 97.92% lines; `npm run test:e2e` 168 passed, 14 skipped by design, zero accessibility violations on the Dashboard of three events and its dialog, in English and Hebrew; `npm run build` succeeds. One end-to-end check was flaky (it measured page width before the layout settled after a resize) and was corrected to wait.
Mockups reviewed: dashboard.png, dashboard_mobile.png, compared with screenshots at desktop and phone widths in English and Hebrew.
Differences from the mockups: by decision — Event Settings button, two more KPI cards, extra warnings. Applied by the agent and listed for confirmation as P9–P13 in docs/DOMAIN.md — a fifth RSVP group "Not Invited Yet"; what View All does; where each warning leads; activity times in the event's time zone; a unit under each KPI figure.
Follow-ups/risks:
- P9–P13 await the owner's confirmation. P9 (the "Not Invited Yet" label) is the same question as D14 for the Guests page.
- A new event with no tables shows the "seating below capacity" warning, as the PRD defines it.
- Charts are drawn with plain SVG and CSS; no chart library was added.
- Work is on branch phase_5_completion; nothing committed.
Next: Phase 6 — Guests and Unknown Guests. Needs owner decisions D13 (bulk selection) and D14 (label for a guest not yet invited), and confirmation of defaults P2, P3 and P6.
```

```text
2026-10-13 — Phase 5 follow-ups and Phase 6 decisions.
Decisions (owner): Guests — bulk delete and export of selected rows (D13); label "Not Sent" for a guest not yet invited (D14); rejected unknown responses are kept in a restorable Rejected list (D31); export as CSV and Excel (D32); details panel and row menu (D33); the sliders button is a column chooser with Name and Phone always shown, remembered in the browser, desktop only (D34); a Clear filters button (D35); the per-row WhatsApp button is disabled until Phase 8 (D36). Defaults P2, P3, P6, P10, P11 and P13 confirmed. P12 changed: activity times use the viewer's own time zone. Recorded in docs/DOMAIN.md, docs/PRD.md, docs/MOCKUP_NOTES.md, resources/mockups/README.md and docs/FUTURE_FEATURES.md; the Phase 6 checklist was rewritten to match.
Done: Dashboard chart group renamed from "Not Invited Yet" to "Not Sent"; Recent Guest Activity times now follow the viewer's time zone.
Validation: from frontend/ — `npm run typecheck`, `npm run lint`, `npm run format:check` clean; `npm run test:coverage` 571 passed, coverage 97.96% statements, 93.58% branches; `npm run test:e2e` 168 passed, 14 skipped by design; `npm run build` succeeds.
Follow-ups/risks:
- The owner's visual review of the Dashboard and its Hebrew wording is still to come.
- Phase 6 needs additions to the service contracts (rejected unknown responses, bulk delete, a stored column preference) and a library for reading and writing CSV and Excel files, to be chosen and recorded when it starts.
- Work is on branch phase_5_followups, created from phase_5_completion; nothing committed.
Next: Phase 6 — Guests and Unknown Guests. No open decisions remain for it.
```

```text
2026-10-13 — Phase 6 complete (two passes: build, then review and fix).
Done:
- Guests page: KPI strip, Guests and Unknown Guests tabs, search (names, invitation name, phone in any format), three filters, sortable columns, paging with rows per page, all kept in the page address; desktop table and phone cards; add, edit and delete guests; manual RSVP change; table selector for Approved guests with capacity enforced; details panel; row menu; bulk delete and export of selected rows; column chooser remembered per browser; Clear filters; WhatsApp button shown disabled.
- Import from CSV and Excel in four steps (choose, match columns, preview, result) with a downloadable template and a downloadable list of skipped rows. Export to CSV and Excel with every field.
- Unknown Guests: add as guest, match to a guest, reject into a Rejected list, restore.
- Rules added in domain/: guest display status, list search/filter/sort, paging, CSV reading and writing with formula safety, import planning. Service contracts gained guests.removeMany, guests.importMany, unknownGuests.listRejected and restore, and a preferences service.
- Shared components: Checkbox, Pagination, Popover; DataTable gained sorting, selection and a pinned column; Dialog gained a wide option; KpiGrid a dense option. All in the showcase.
- Libraries: read-excel-file and write-excel-file (MIT), loaded only when a file is imported or exported.
- Demo dataset is version 3 (unknown responses gained a rejected state; one rejected response in the main event). Browsers regenerate the demo once.
Second pass found and fixed: changing two filters in quick succession could drop the first from the address (new shared useQueryParams hook, also applied to My Events); a row's menu opened underneath the next row's buttons and could not be clicked with a mouse; the column checkboxes did not respond until the choice was stored; the table was wider than the page and hid its Table column; six KPI cards wrapped to two rows; the rows-per-page control was unreadable; the import preview was too narrow to show each row's result; page numbers overflowed a 320px-wide phone.
Validation: from frontend/ — `npm run typecheck`, `npm run lint`, `npm run format:check` clean; `npm run test:coverage` 734 passed, coverage 96.64% statements, 91.19% branches, 95.98% functions, 96.64% lines; `npm run test:e2e` 202 passed, 18 skipped by design, including real CSV and Excel uploads, downloads whose content is read back, and zero accessibility violations on both tabs, the dialogs and each import step, in English and Hebrew; `npm run build` succeeds.
Mockups reviewed: guests.png, guests_mobile.png, compared with screenshots at desktop and phone widths in English and Hebrew.
Differences from the mockups, by decision: D13, D14, D31–D36. Applied by the agent and listed for confirmation as P14–P18 in docs/DOMAIN.md.
Follow-ups/risks:
- P14–P18 await the owner's confirmation.
- The import preview cannot tell that a row will restore a deleted guest, because deleted guests are not sent to the page; such rows are shown as new and counted as restored in the result.
- The demo phone numbers are longer than real ones, so the desktop table is tight at 1448px; the Actions column stays pinned while the rest scrolls on narrower windows.
- The main JavaScript file is about 650 kB before compression; splitting it by page is worth doing before deployment (Phase 18).
- Work is on branch phase_6_completion; nothing committed.
Next: Phase 7 — Event Settings. Needs owner decisions D19 (which page owns the RSVP language and when it becomes fixed) and D12's second half (the "View Event Rules" button).
```

```text
2026-10-13 — Phase 6 follow-up — phone numbers.
Decision (owner): Israel first for the MVP. A number without + is read as Israeli; foreign numbers need + and the country code. Israeli numbers are always shown in local form, 050-730-8828. No country selector and no country per event for now (D37; both added to docs/FUTURE_FEATURES.md).
Done: formatPhone added; guests and unknown responses store the shown form, so the table, cards, details, import preview and both export formats agree; Edit Guest opens with the local form. A number local to another country (a French 06…, for example) is now refused instead of being silently stored as Israeli. Demo numbers regenerated in local form (000-001-0005, still undialable); demo dataset version 4, so browsers regenerate the demo once. Hint under the phone field and a line in the import instructions.
Validation: from frontend/ — `npm run typecheck`, `npm run lint`, `npm run format:check` clean; `npm run test:coverage` 762 passed, coverage 96.68% statements, 91.13% branches; `npm run test:e2e` 202 passed, 18 skipped by design; `npm run build` succeeds.
Follow-ups/risks:
- An event held outside Israel is awkward by decision: every guest, and every guest answering the RSVP form, must use +.
- Preview accounts created before this change show their numbers as typed until each guest is next saved.
- Foreign numbers are shown with the country code set apart but not otherwise grouped.
- Work is on branch phase_6_followups, created from phase_6_completion; nothing committed.
Next: Phase 7 — Event Settings. Needs owner decisions D19 and the "View Event Rules" button.
```

```text
2026-10-13 — Phase 7 — Event Settings.
Decisions (owner): the guest RSVP language belongs to RSVP Settings and each guest can switch the public page between English and Hebrew; organizer-written texts are not translated (D19, replaces "fixed per event"). Event Settings has no language selector. View Event Rules opens a rules dialog (D12). No Duplicate/Delete in the Danger Zone (D38). Location is edited here (D39). A date in the past is refused, a time-zone change keeps the typed time, defaults do not alter existing guests (D40). Leaving asks only when there are unsaved changes (D41). P14–P18 confirmed.
Done: Event Settings page (General Information, Guest Defaults, RSVP notice, Capacity Summary with the Dashboard's figures and warnings, Danger Zone, rules dialog, unsaved-changes prompt); Save in the header on desktop and in the bottom bar on a phone; read-only for a Viewer and a past event. events.update refuses a past date. Form validation and messages shared with the create-event dialog. AGENTS.md, PRD, DOMAIN, MOCKUP_NOTES, resources/mockups/README and FUTURE_FEATURES updated; Phase 9 checklist gained the default-language selector, the guest language switch and the RSVP title.
Validation: from frontend/ — `npm run typecheck`, `npm run lint`, `npm run format:check` clean; `npm run test:coverage` 783 passed, coverage 96.54% statements, 91.19% branches; `npm run test:e2e` 218 passed, 18 skipped by design; `npm run build` succeeds. Desktop and phone, English and Hebrew, checked from screenshots against both mockups.
Follow-ups/risks:
- Until Phase 9 the RSVP language can only be chosen when creating an event.
- The Capacity Summary shows saved figures, not what is being typed.
- The Danger Zone notice uses the shared warning style rather than the mockup's white box.
- Owner's own visual review and Hebrew wording review still to come.
- Work is on branch phase_7_completion; nothing committed.
Next: Phase 8 — WhatsApp Message editor. Needs owner decisions D16 (Send Test Message) and D17 (formatting controls).
```

```text
2026-10-13 — Phase 7 follow-up — owner review fixes.
Decisions (owner): a guest's allowed attendees is shown as "Expected attendees" (D42); the Guests page's Approved card counts confirmed attendees (D43); the desktop side menu collapses to icons and the choice is remembered (D44).
Done: wording changed on the Guests table, cards, form, details, import and export, in English and Hebrew; imports accept the old and new headings. Approved card shows people with "attendees" under the figure. Burger button in the desktop top bar collapses the side menu to an icon strip; links keep their names and gain tooltips; preference stored through PreferencesService. Phone drawer unchanged.
Validation: from frontend/ — `npm run typecheck`, `npm run lint`, `npm run format:check` clean; `npm run test:coverage` 788 passed, coverage 96.57% statements, 91.37% branches; `npm run test:e2e` 219 passed, 19 skipped by design; `npm run build` succeeds. Collapsed menu and Guests page checked from desktop screenshots in English and Hebrew.
Follow-ups/risks:
- Collapsed, the event selector and language selector are hidden until the menu is expanded.
- The Approved card and the "Approved" filter count different things (people and invitations).
- Nothing committed; branch phase_7_completion.
Next: Phase 8 — WhatsApp Message editor. Needs owner decisions D16 and D17.
```

```text
2026-10-13 — Phase 8 — WhatsApp Messages.
Decisions (owner): real WhatsApp sending everywhere, including the demo, through https://wa.me/<number>?text=<message> (D45; AGENTS.md rule changed). Send Test Message opens WhatsApp with no recipient (D16). Toolbar: Bold, Italic, Strikethrough, Emoji (D17). Sent-message menu: View message, Send again (D46). Defaults applied and recorded: confirmation before a send, counted when WhatsApp opens (D47); template limits, desktop Save button, unsaved-changes prompt (D48).
Done: Messages page (template editor with toolbar, Insert Variable, Reset to Default, warnings; live phone preview for a chosen or sample guest; Recent Sent Messages, ten per page); phone Editor/Preview tabs with the bottom action bar; send confirmation dialog used by the Guests row button and by Send again; message rules in domain/messages.ts (link building, validation, formatting, preview parsing); service contract extended (preview with link, variable values, default template, sends with guest details). Unsaved-changes prompt moved to shared code. Documents updated.
Validation: from frontend/ — `npm run typecheck`, `npm run lint`, `npm run format:check` clean; `npm run test:coverage` 825 passed, coverage 96.52% statements, 91.11% branches; `npm run test:e2e` 237 passed, 21 skipped by design; `npm run build` succeeds. Desktop English, phone English editor and phone Hebrew preview checked from screenshots.
Follow-ups/risks:
- Send Test Message sends what the preview shows, including unsaved edits (the stated default was the saved template; this keeps test and preview identical).
- A demo visitor can add a guest with a real number and open WhatsApp to it; it is their own click and their own WhatsApp.
- If recording a send fails after WhatsApp opened, the send is not counted and an error is shown.
- Variables are plain text in the editor, not chips; the phone preview is simpler than the mockup's.
- WhatsApp was never actually opened in tests (window.open is replaced); the owner should try one real send.
- Nothing committed; branch phase_8_implementation.
Next: Phase 9 — RSVP Settings and public RSVP. Includes the default-language selector, the guest language switch and the RSVP title (D19, D39).
```

```text
2026-10-13 — Phase 8 follow-up — Guests table review fixes (owner).
Done: number columns aligned to the start like their headings (D50); field and column labels in Title Case, including the create-event dialog, export headings and import field names (D49); Table selector widened from 6.5rem to 11.5rem and a guest's own table shown as "number · name" (D50).
Validation: from frontend/ — typecheck, lint, format clean; `npm run test:coverage` 825 passed; `npm run build` succeeds; `npm run test:e2e` run in full after the label change (235 passed, 2 failing dashboard tests then fixed), and the dashboard, guests and shell specs re-run and passing after the final change. Guests table checked from desktop screenshots in English and Hebrew.
Follow-ups/risks:
- At 1440px wide with the side menu expanded the Guests table is slightly wider than the page and scrolls sideways; with the menu collapsed it fits.
- Exported files now have Title Case headings; imports accept either.
- Nothing committed; branch phase_8_implementation.
```

```text
2026-10-13 — Phase 8 follow-up — centred table, tables without names, Groups, Group and Table in the guest form (owner).
Decisions (owner): headings centred and number columns centred (D51, replacing D50); a table has no name (D52); guests can belong to an optional group, typed with suggestions, with filter, search, sort, details, import and export (D53); Group and Table in Add/Edit Guest, Table only for an Approved guest (D54).
Done: shared table centres headings and supports centred values; table names removed from the data rules, demo generator, exports and texts; Guest.group with capital-insensitive joining of existing groups; Group column, filter, search, sort, details, import column and export column; guest form gained Group (with suggestions) and Table (saved through the existing seating rule); demo dataset version 5 with fictional groups; older saved guests load as having no group. Table selector shows the number only.
Validation: from frontend/ — `npm run typecheck`, `npm run lint`, `npm run format:check` clean; `npm run test:coverage` 843 passed, coverage 96.59% statements, 91.44% branches; `npm run test:e2e` 240 passed, 22 skipped by design; `npm run build` succeeds. Guests table (English, 1440px) and the Edit Guest form checked from screenshots.
Follow-ups/risks:
- To fit the extra Group column at 1440px with the side menu open, cell padding was tightened and the Name, Invitation Name and Group columns may wrap onto two lines; with the menu collapsed or on a wider screen they stay on one line.
- A browser that already saved a column choice does not show the new Group column until it is ticked in the column chooser.
- The form saves the guest's details first and the table second; if the table is full the details are saved and the table is not, with an error shown.
- Phone guest cards do not show the group (it is in Guest Details).
- Nothing committed; branch phase_8_implementation.
```

```text
2026-10-13 — Phase 8 follow-up — column chooser, group picker, column order, table guidelines everywhere (owner).
Decisions (owner): table guidelines apply to every data table on desktop (D55); Group is a searchable dropdown that can create a group, confirmed when the guest is saved (D56); the column chooser toggles by the whole row and closes only on an outside click or Escape, and Group comes after Table (D57).
Done: fixed the chooser closing when a column's name was clicked (focus moving to the page area around the panel was read as leaving it); full-width clickable rows. New shared Combobox for the group field, with Create and No Group rows and keyboard support; confirmation dialog for a new group. Fixed a dialog opened inside another closing its parent. Group column moved after Table. Guidelines applied to the showcase table, the import preview and the actions columns of Unknown Guests and Sent Messages, and written into AGENTS.md and docs/ARCHITECTURE.md.
Validation: from frontend/ — `npm run typecheck`, `npm run lint`, `npm run format:check` clean; `npm run test:coverage` 847 passed, coverage 96.48% statements, 91.24% branches; `npm run test:e2e` 243 passed, 23 skipped by design; `npm run build` succeeds. Column chooser, group dropdown and confirmation checked from desktop screenshots in English.
Follow-ups/risks:
- A type error in UnknownGuestsTab was found by the type check after the full browser run; it was fixed and the type check, build, unit tests and the Guests browser tests were re-run, not the whole browser suite.
- The Dashboard's RSVP legend is left as it is (a chart key, not a data table).
- Hebrew and phone layouts of the new dropdown passed automated checks only.
- Nothing committed; branch phase_8_followups.
Next: Phase 9 — RSVP Settings and public RSVP.
```

```text
2026-10-13 — Phase 8 follow-up — one dropdown design everywhere (owner).
Decision (owner): every dropdown shares the design of the Group picker, without the create row; the column chooser keeps its own design (D58).
Done: new shared Select (button with combobox role and a listbox; arrow keys, Home/End, typing to jump, Escape; list positioned against the screen, opening upwards near the bottom and following its button on scroll). SelectField now renders it, so every dropdown changed at once: Guests filters, the Table selector in each row, Rows per page, the guest form's Table, Preview for, time zone, RSVP language, import column matching, demo role, showcase. The language selector uses it too. List styles shared with the group picker. Test helpers chooseOption/optionLabels for unit and browser tests. Rule written into AGENTS.md and docs/ARCHITECTURE.md.
Validation: from frontend/ — `npm run typecheck`, `npm run lint`, `npm run format:check` clean; `npm run test:coverage` 853 passed, coverage 96.43% statements, 90.87% branches; `npm run test:e2e` 243 passed, 23 skipped by design; `npm run build` succeeds. Dropdowns checked from desktop screenshots (table row selector, language selector).
Follow-ups/risks:
- Phones no longer get the system's own picker wheel for dropdowns; they get the same list as desktop.
- The time zone list has about 400 entries and is found by scrolling or typing its first letters; it has no search box.
- Hebrew and phone looks passed automated checks only.
- Nothing committed; branch phase_8_followups.
Next: Phase 9 — RSVP Settings and public RSVP.
```

```text
2026-10-13 — Phase 8 follow-up — searchable "Preview for" (owner).
Decision (owner): the guest to preview on WhatsApp Messages is found by typing, as in the Group picker (D59).
Done: the shared Select gained a searchable kind (a text box showing the current choice; typing narrows the list; Enter chooses; Escape or leaving restores the choice; "No guest matches" when nothing fits). Used for Preview for.
Validation: from frontend/ — `npm run typecheck`, `npm run lint`, `npm run format:check` clean; `npm run test:coverage` 854 passed, coverage 96.4% statements, 90.8% branches; `npm run test:e2e` 245 passed, 23 skipped by design; `npm run build` succeeds. Checked from a desktop screenshot in English.
Follow-ups/risks:
- Only Preview for is searchable; the time zone list (about 400 entries) could use the same and does not yet.
- Nothing committed; branch phase_8_followups.
Next: Phase 9 — RSVP Settings and public RSVP.
```

```text
2026-10-13 — Guests: Add to Group for selected guests (owner request).
- The bar of selected guests has Add to Group (Owners and Admins, upcoming events; desktop, where selection exists).
- A dialog with the group picker: pick, search or create; a new group asks first; empty removes the guests from their groups. It says how many of the selected guests already have a group and will be moved.
- New: domain resolveGroup, guests.setGroup in the contract and the mock, GroupDialog. D66.
- Checks: typecheck, lint, format, unit and browser tests pass.
```

```text
2026-10-13 — Phase 9 — RSVP Settings and public RSVP. Two passes: build, then review and fix.
- RSVP Settings: link (copy, QR code with download, active/closed), RSVP title and four messages, background picture with overlay, calendar and YouTube actions, default RSVP language, live preview with Welcome / Approved / Declined / Not Sure. Phone: Settings and Preview tabs with the pinned bottom bar.
- Public RSVP page: outside any session; opens in the event's language with an English / Hebrew switch; name, phone, attendees and three response buttons; result screen with Change My Response and, after approval, real Add to Calendar and Watch on YouTube links. Closed after the event starts. One shared component is both the page and the preview.
- Data: calendar entry has its own date and time (D60); settings rules moved to domain/rsvpSettings.ts; YouTube addresses only (D61); the backend offers publicRsvp for a link of either workspace; data saved in another tab is picked up without a reload (D67).
- Decisions D60–D67 recorded. Dependency added: qrcode-generator (D62).
- Review pass fixed: public page not filling the screen; language button over the title on phones; preview tabs cut off on desktop; duplicate Close buttons in two dialogs; date and location lines; Hebrew phone hint.
- Also fixed: the development server reloaded mid-action when the Excel libraries were first used after an install (pre-bundled in vite.config.ts).
- Differences from the mockups, recorded in MOCKUP_NOTES: Save Changes and Preview Public Page are in the page header on desktop; calendar and YouTube fields appear only when switched on; a plain background stands in when there is no picture.
- Checks: typecheck, lint, format clean; 914 unit tests (96% statements, 91% branches); browser tests 260 passed, 24 skipped by design; build succeeds. Screenshots reviewed: settings desktop and phone (English, Hebrew), public page phone (English, Hebrew form, errors and result).
- Known limits: the public link opens only in the browser that holds the event (D65); a picture too large for browser storage after shrinking is refused; the calendar entry does not follow a later change of the event's date; Add to Group is desktop only.
- Nothing committed; branch phase_9_implementation.
Next: Phase 10 — Event Layout. Open before it: D22 (table status thresholds), P4.
```

```text
2026-10-13 — Phase 10 — Event Layout: tables and seat assignment.
Decisions (owner): table status thresholds, with a Full label (D22); capacity may go below occupancy (P4 confirmed); guests-of-a-table dialog that also moves parties from other tables (D68); Selected Table panel (D69); seating list export only, summary dropped (D70); tables added one at a time (D71).
- Page: Tables tab with Table Arrangement disabled and marked Soon; four figures; Capacity Warnings; tables list (table on desktop, cards on a phone) with search by number, shape filter, sorting and paging kept in the address; Selected Table panel on a wide screen; Add/Edit Table, Delete Table and Guests dialogs; Export Tables as CSV or Excel. Read-only for a Viewer and a past event, with viewing and export.
- Domain: tableStatus, partiesAt, seatingCandidates, TABLE_LIMITS (seating.ts); filterTables, sortTables (tableList.ts); buildSeatingExportTable (exports.ts); buildSeatingSummaryRows removed. The service contract did not change.
- Shared: DataTable can highlight the row whose details are shown (activeKey).
- Demo data: generated tables now leave some chairs free, so every status label appears; dataset version 6, so stored demo data is regenerated once.
- Docs: PRD §11.1 and §11.3, DOMAIN, MOCKUP_NOTES, resources/mockups/README, FUTURE_FEATURES. `*.swp` added to .gitignore.
Validation: typecheck, lint, format clean; 955 unit tests (96% statements, 91% branches; event-layout 93%); browser tests 281 passed, 25 skipped by design; build succeeds.
Mockups reviewed: event_layout.png, event_layout_tables_mobile.png, event_layout_arrangement_mobile.png. Screenshots reviewed: desktop 1440px (English, Hebrew), 1100px, phone (English, Hebrew), guests dialog desktop and phone.
Differences from the mockups: recorded in MOCKUP_NOTES under Event Layout.
Follow-ups/risks:
- Between 1024px and 1359px the Selected Table panel is not shown, because the list needs the full width for its columns; a table's guests open in the dialog there.
- The guests dialog lists at most 50 candidates at a time and asks to search for the rest.
- One Messages unit test ("asks before leaving with an unsaved message") failed once in a full run and passed on every re-run; not touched by this phase.
- Nothing committed; branch phase_10_implementation.
Next: Phase 11 — Permissions. Open before it: D4 (invite flow for an email with no account), P1, P8.
```

```text
2026-10-13 — Phase 11 — Permissions UI and simulated authorization.
Decisions (owner): pending invitation for an email with no account (D4); permissions of a past event changed by an Owner or Super User only (P1 changed); simulated role applies to every demo event and no demo event is added for the Super User (P8).
- Page: header with Invite User, role note, three role cards, Event Members with search and role filter kept in the address, table on desktop and cards on a phone, "You" on the user's own line, Pending badge for an invitation; Invite, Change Role and Remove dialogs. Read-only for an Admin of a past event; refused for a Viewer who types the address; a note while a demo role is simulated.
- Domain: MANAGE_PERMISSIONS on a past event needs an Owner; canHandleRole, assertCanChangeInvitation (permissions.ts); canManagePermissions, manageableRoles (access.ts); memberList.ts; EventInvitation; error ALREADY_INVITED.
- Contract: permissions.list returns members and invitations; invite(email, role) replaces listCandidates and grant, so accounts are never listed; changeInvitationRole, cancelInvitation.
- Mock: invitations stored with the workspace; sign-up turns the invitations of that email into memberships; deleting an event removes them, duplicating does not copy them. Dataset version 7 (one seeded invitation), so stored demo data is regenerated once. Accounts saved earlier are kept: missing invitations read as none.
- Shared: KpiGrid `trio` keeps three cards on one row on a phone.
- Docs: PRD §3.2, §3.3, §5.2, §18; DOMAIN (D4, P1, P8, D72); MOCKUP_NOTES; resources/mockups/README; FUTURE_FEATURES.
Validation: typecheck, lint, format clean; unit tests pass with a role-by-action matrix for Viewer, Admin, Owner and Super User on an upcoming and a past event (80 cases) and the contract suite extended for invitations; permissions feature coverage 97% statements, 93% branches; browser tests for the page on desktop and phone, English and Hebrew, with accessibility checks.
Mockups reviewed: permissions.png, permissions_mobile.png. Screenshots reviewed: desktop English and Hebrew, phone English and Hebrew.
Differences from the mockups: recorded in MOCKUP_NOTES under Permissions.
Follow-ups/risks:
- Nothing tells an invited person; the organizer must. Invitation emails are in FUTURE_FEATURES.
- Before the backend, an invitation works only for a sign-up in the same browser, like every account (D26).
- The backend must apply the same rules, including not revealing whether an email has an account beyond what the inviter learns from the result.
```

```text
2026-10-13 — Phase 12 — Frontend UX review. Agent-side work done; waiting for the owner's walk-through and approval.
Decisions (owner): /showcase removed (D73); Hebrew review moved to Phase 17, texts accepted for now (D74).
Done:
- Removed the showcase page, the unused placeholder page and their texts. The browser tests that ran on the showcase now run on real pages: dialog focus, table-to-cards and read-only controls on Event Layout; the phone bottom bar on RSVP Settings; accessibility checks on every event page, in English and Hebrew.
- Compared each page with its desktop mockup at 1440px (homepage, Dashboard, Guests, Event Layout, RSVP Settings, WhatsApp Messages, Event Settings, Permissions) and looked at the phone layouts in Hebrew (Dashboard, Guests, Permissions).
- Fixed: Event Layout's Selected Table panel clipped the "Manage Guests" label at 1440px; the two buttons now wrap.
- Fixed: the Messages unit test that had failed once ("asks before leaving with an unsaved message") typed before the page had loaded again.
- Texts: English and Hebrew have the same 910 keys and the same placeholders; three unused texts removed.
Validation: typecheck, lint, format clean; 1071 unit tests pass, coverage 96.5% statements, 91.1% branches; browser tests 314 passed, 25 skipped by design, 1 failed once in the full run (below); build succeeds.
Remaining nonblocking issues:
- Guests table at 1440px with every column shown: two-word names wrap onto two lines, because the Group column was added after the mockup. Hiding a column with the column chooser avoids it.
- Dashboard: with ten KPI cards, the longer labels wrap to two or three lines.
- Event Layout between 1024px and 1359px has no Selected Table panel (D69).
- The time zone list has about 400 entries and no search box.
- Browser test "filters, sorting and paging are kept in the address across a reload" (Guests, phone) timed out once in a full run and passed 8 of 8 when repeated alone; not touched by this work.
- The remaining phone pages were checked by the automated overflow and accessibility tests in both languages, not by eye in this pass.
- Hebrew wording is unreviewed (D74).
Review pack for the owner:
- Run `npm run dev` in frontend/, open http://localhost:5173, choose Try Demo. Stored demo data refreshes once.
- Permissions: Maya & Daniel's Wedding (Owner) → invite jamie.rhodes@example.com (has an account) and any other address (pending); change a role; remove someone. Levi Family Birthday (Admin): Owners cannot be touched. Product Launch Evening (Viewer): no Permissions entry. Annual Company Gala (Admin, past): read-only. Spring Garden Party (Owner, past): still manageable.
- Role switcher in the top bar: Viewer, Admin, Owner, Super User.
- Sign Up twice in the same browser to see an invitation become access: invite the second address from the first account's event, log out, sign up with it.
- Every page in Hebrew and at phone width.
Next: owner feedback and explicit approval to start Phase 13. The backend is not to be started before that.
```

```text
2026-10-14 — Phase 12 — owner feedback: a page opened from another page must start at its top.
Cause: nothing returned the view to the top on navigation. A page opened for the first time showed a short loading state, which happened to pull the view up; a page already seen was shown at once at full height and kept the previous scroll position, so it appeared from the middle.
Fix: every change of page scrolls to the top (app/RouteFocus.tsx). Filters, sorting, paging and tabs change only the query in the address and leave the position alone.
Validation: new browser test (shell.spec.ts) that revisits pages already loaded; it fails without the fix (view left at 701px on desktop, 2205px on a phone) and passes with it. typecheck, lint, format clean; 1071 unit tests; browser tests 317 passed, 25 skipped by design, none failed.
Next: further owner feedback, then explicit approval to start Phase 13.
```

```text
2026-10-14 — Phase 12 — owner feedback after the walk-through guide: eight changes (D75–D82).
- Time zone found by typing in Create Event and Event Settings; names shown with spaces (D75).
- Event photo: upload, change and remove in Create Event and Event Settings; shown on the event card and in the event selector; kept by Duplicate (D76). Image shrinking moved to shared/imageTools.ts and shared with RSVP Settings. Domain: validateCoverImage, COVER_IMAGE_MAX_LENGTH; events.create/update accept coverImage (left out on update, it is kept). Moved out of FUTURE_FEATURES; PRD §5.1.
- Seating: amber "Not enough seats" only when confirmed attendees exceed the chairs; a difference from the event maximum alone is green (D77). Domain: seatsShort, seatingState; one shared message (dashboard/useSeatingNotice.ts) on the Dashboard, Event Layout and Event Settings. PRD §10.1.
- Every "⋯" menu floats above the page like the dropdowns (shared/ui/useFloatingPosition.ts, used by Menu and Select), so a last-row menu no longer makes a table scroll (D78).
- Add Table starts at 10 chairs (D79).
- Confirmation dialogs focus their main button (Create Group, Send); delete/remove/reset/leave dialogs focus Cancel (D80; data-autofocus in useModalDialog).
- Edit Guest and Edit Table moved into the "⋯" menus as their first item, desktop and phone (D81, D82).
Validation: typecheck, lint, format clean; 1078 unit tests, coverage 96.5% statements, 91.3% branches; browser tests 321 passed, 25 skipped by design, none failed; build succeeds. New browser test: a last-row menu on Guests and Event Layout is fully on screen and makes nothing scroll (fails with the old menu, passes now). Screenshots checked: Guests last-row menu, seating cards amber (Maya & Daniel's Wedding) and green (Levi Family Birthday), Event Settings photo field, time zone search.
Follow-ups/risks:
- Event photos are kept in browser storage until Phase 13 moves them to the server (Phase 13 item extended).
- Nothing committed; branch phase_12_feedback.
Next: owner approval of the frontend to start Phase 13.
```

```text
2026-10-14 — Phase 12 — frontend approved by the owner; the gate to the backend is open.
Accepted exceptions: Hebrew review moved to Phase 17 (D74); nonblocking visual issues as listed in the Phase 12 entry of 2026-10-13 (Guests names wrapping at 1440px with every column, long Dashboard KPI labels wrapping, no Selected Table panel at 1024–1359px). The time zone search issue was fixed (D75).
Decisions for Phases 13–14 (owner): OpenAPI generated from NestJS for the API contract; email + password with an httpOnly session cookie and sessions in PostgreSQL; no email verification for the POC (risk recorded, Phase 17 item); guest import and export on the server.
Next: Phase 13.
```

```text
2026-10-14 — Phases 13 and 14 — backend foundation, then real authentication, events, permissions and guests.
- backend/: NestJS 12, Prisma 7 (pg adapter), PostgreSQL 17 in a database-only container with a separate test database. One migration with 11 tables and 14 CHECK constraints (attendee bounds, RSVP/count consistency, seat only when Approved, event and table limits); a guest's table must belong to its event (composite foreign key).
- Business rules: frontend/src/domain copied to backend/src/domain unchanged (plus new-event defaults); its 440 tests run in the backend; a test fails if the copies differ. New shared error codes UNAUTHENTICATED, INVALID_CREDENTIALS, TOO_MANY_REQUESTS (with English and Hebrew texts in the frontend).
- API (29 routes, OpenAPI at /api/docs, openapi.json): auth (sign-up, sign-in, sign-out, me); events (list, get, create, update with photo, duplicate, delete); permissions (list, invite → member or pending, change role, revoke, change/cancel invitation); guests (list, search with filters/sort/paging, add/restore, edit, delete, bulk delete, RSVP, table, group, file read, import, export); unknown guests (list, rejected, convert, merge, reject, restore); files; health.
- Security: argon2id; session token hash only; httpOnly SameSite=Lax cookie, Secure in production; 10 sign-in/sign-up attempts a minute per address; unknown and inaccessible events answer 404; input classes reject unknown fields.
- Super User: `npm run super-user -- <email> [--off]`.
Validation: backend typecheck, lint (2 warnings, both in the shared domain copy), format clean; unit tests 483 (98% statements on the rules); integration tests 140 against PostgreSQL, including the role-by-action matrix for Viewer, Admin, Owner, Super User and an outsider on an upcoming and a past event, and every event route refused without a session; services 91–99% covered by them. Migrations applied to a brand-new database in a throwaway container (14 checks present). Manual run: server started, /api/health reports the database, sign-up → event → guest → duplicate phone refused → invitation, with curl. Frontend unchanged in behaviour: 1078 unit tests, 321 browser tests passed, 25 skipped by design.
Not done / follow-ups:
- `prisma migrate reset` is refused by Prisma when run by an AI agent without the owner's consent; the tests use `migrate deploy` and empty only the `_test` database instead. The owner can run a reset themselves.
- The RSVP-link notice (D65) and moving images out of browser storage wait for Phase 16, when the frontend uses the API.
- Logs are plain text; structured JSON logging with the deployment (Phase 18).
- Nothing committed; branch phase_13_14_implementation.
Next: owner review; then Phase 15 (messaging, public RSVP, dashboard, tables, seating export APIs).
```

```text
2026-10-14 — Phase 15 — messaging, public RSVP, tables, seating export and Dashboard APIs.
Decisions (owner): D2 public RSVP abuse — rate limits only, 10 answers per 10 minutes per IP address and 3 accepted answers per 10 minutes per phone of an event, no CAPTCHA or phone verification (accepted risk: someone who knows a guest's number can answer for them); D85 preview accounts are discarded in Phase 16; D86 display preferences stay per browser. Phases 15 and 16 on one branch, with an owner review between them.
- API (12 new routes, 41 in all): messages (template, default, variable values, preview with wa.me link, send, sent list); RSVP settings with the background picture as a stored file (kept, replaced or removed); public RSVP page and answer (`@Public`); tables (list with occupancy, add, edit, delete, seating export as CSV/Excel); Dashboard.
- Rules: the shared domain functions, as the mock provider uses them. A send adds one to the counter and records the send in one transaction, under the event lock, so concurrent sends are all counted. A public answer is applied like an organizer's change: leaving Approved frees the seat, a larger party stays seated as a conflict. A deleted guest's phone is treated as unknown. Known and unknown phones get the same response.
- Limits: a named throttler on the submit route (per IP) and an in-memory per-phone limiter that counts accepted answers only. New settings RSVP_LIMIT_PER_IP, RSVP_LIMIT_PER_PHONE, RSVP_LIMIT_WINDOW_MINUTES, PUBLIC_APP_URL and TRUST_PROXY_HOPS (Express `trust proxy`), all in backend/.env.example.
- Found and fixed while building: the server did not trust a proxy, so behind Nginx every guest would have shared one address and one RSVP limit (TRUST_PROXY_HOPS; Phase 18 item extended); the first draft of the public answer returned an extra field for a known phone, which would have told a known phone from an unknown one.
Validation: backend typecheck, lint (the same 2 warnings, in the shared domain copy), format clean; unit tests 492 (new: configuration, AttemptLimiter); integration tests 265 against PostgreSQL (new: messages 9, RSVP 16, tables/seating/Dashboard 10, role matrix extended with nine actions to 191 cases); the new modules are 94–100% covered by them. `npm run openapi` regenerated. Manual run with curl against a running server: template → send (counter 1, wa.me link with the public RSVP address) → known and unknown answers identical → 11th answer from one address refused with 429 → Dashboard totals.
Follow-ups/risks:
- When the attendee count is too high, the error gives the limit: the guest's own allowance, or the event default for an unknown phone. This is the product's behaviour (the guest must know the limit) and is recorded in PRD §8.2.
- Rate-limit counts live in the server's memory; a restart clears them, and a second server process would not share them (not planned for the POC).
- The frontend still builds the guest and seating export files in the browser; Phase 16 decides whether the API provider uses the server's export routes.
- Nothing committed; branch phase_15_16_implementation.
Next: owner review of Phase 15, then Phase 16.
```

```text
2026-10-15 — Phase 16 — IN PROGRESS (stopped at the usage limit; nothing ticked yet).
Decision (owner): real accounts read and write guest and seating files on the server (D83 confirmed).
Done so far (uncommitted, branch phase_15_16_implementation):
- Contract: FilesService (readGuestFile, exportGuests, exportSeating), Backend.demoAvailable, Backend.onSessionEnded.
- services/api/: http.ts (fetch wrapper, {code, details} → DomainError, 401 → session ended), apiServices.ts (every contract method mapped to the API, inputs reduced to the fields the server accepts), apiBackend.ts (real sign-up/sign-in/me/sign-out).
- services/mock/mockBackend.ts is now demo-only (createDemoBackend); preview accounts removed (D85) and their storage key cleared on load; test-only stand-in in src/test/fakeAccountBackend.ts.
- services/createServices.ts: combineBackends(demo, api) chosen by session; demo RSVP links answered locally, others by the server; VITE_DEMO_ENABLED replaces VITE_DATA_PROVIDER (Try Demo hidden when off).
- services/preferences.ts and services/spreadsheets.ts shared by both providers; export hooks and the import dialog use services.files.
- "Preview version" notice and the D65 "only in this browser" notices removed with their texts.
- App: retry once only for UNAVAILABLE; refetch on window focus (D67 in API mode).
- openapi-typescript was not added: it requires TypeScript 5 (the frontend uses 6). Planned instead: a test that every route the API provider calls exists in backend/openapi.json.
Validation so far: typecheck clean; unit tests 1083 passed, 4 failing (below); new tests: http.test.ts (14), createServices.test.ts (15), rewritten mockBackend.test.ts (15).
Left to do:
- Fix the 4 failing unit tests: entry.test.tsx (3, sign-up/sign-in flows now on the fake account backend; INVALID_CREDENTIALS instead of ACCOUNT_NOT_FOUND) and PublicRsvpPage.test.tsx (1, the removed note).
- Route-vs-openapi.json test for apiServices; run the contract suite against the API (async setup, optional clock, backend seeding helper for the _test database).
- vite.config.ts proxy /api → http://localhost:3000 (server and preview); README.
- Playwright: backend as a second webServer on the test database; real-account spec; update entry.spec.ts (preview accounts gone).
- lint, format, coverage, e2e, build; docs (ARCHITECTURE, services/README.md, DOMAIN D83 note); tick Phase 16 and the Phase 15 contract item.
```

```text
2026-10-15 — Phase 16 complete (continues the in-progress entry above).
- Every signed-in page now uses the API; Try Demo is unchanged and makes no server call. One combined backend, chosen by session (createServices.ts); demo RSVP links answered locally, others by the server. Pages were not duplicated.
- Guest import/export and the seating export use the server for real accounts (D83, confirmed; D87).
- Contract suite on the real API: `npm run test:api` builds the backend, starts it on the test database and loads the demo dataset before each test (backend/test/contract-seed.ts, run by Node directly). 57 passed, 2 skipped by design (they move the clock).
- Bugs it found, fixed in the backend with regression tests:
  - The API accepted only 100 KB request bodies (Express default), so event photos and RSVP backgrounds of real size failed, and the oversized request was answered as a server error. Now 5 MB; a larger request answers VALIDATION (413).
  - An unknown table or guest id in a seat, bulk delete, group or merge request answered VALIDATION instead of NOT_FOUND (id-format checks ran before the lookup).
- Bug found by the browser tests, fixed: a signed-out visitor's start-up session check (401) was treated as a session ending and cleared the data cache, which could leave the public RSVP page loading forever. The check is now separate, and only an open account session can end. Regression test added.
- Also: sign-in limit configurable (AUTH_ATTEMPTS_PER_MINUTE, default 10); Vite forwards /api to the backend (API_URL); queries retry once only when the service is unreachable and reload on returning to the window; the API provider's routes are checked against openapi.json (openapi-typescript not adopted: it requires TypeScript 5).
Validation:
- Frontend: typecheck, lint, format clean; unit tests 1096 passed, coverage 96.4% statements, 91.3% branches; `npm run test:api` 57 passed, 2 skipped; `npm run test:e2e` 325 passed, 25 skipped by design (new real-account.spec.ts: sign-up → event → guest → WhatsApp send → public RSVP from a fresh browser → Dashboard → seating file → reload; account isolation; entry.spec.ts now on real accounts), run five times in a row for the new spec with no failure; build succeeds.
- Backend: typecheck, lint (same 2 warnings in the shared domain copy), format clean; unit tests 492; integration tests 267; openapi.json regenerated.
- By hand (browser script): the demo opens and works with every /api request blocked, and sign-in then says the service is unavailable; screenshots of Sign Up and RSVP Settings, desktop and phone, English and Hebrew: notices gone, layout intact.
Follow-ups/risks:
- `npm run test:e2e` and `npm run test:api` need the development database (Docker) running.
- Visiting a demo-capable deployment's RSVP link generates the demo dataset in the guest's browser (the link is first looked up there). Harmless, but wasted work for a real guest; worth avoiding before release (Phase 19).
- Nothing committed; branch phase_15_16_implementation.
Next: Phase 17 — end-to-end, security and hardening. Ask the owner how to do the Hebrew review before starting it (D74).
```

```text
2026-10-15 — Phase 17 — end-to-end, security and hardening, plus configurable email. All items done except the Hebrew review, which waits for the owner's corrections.
Decisions (owner): Hebrew review by a side-by-side sheet; performance passes at < 2 s per page for 3,000 guests and 100 simultaneous answers all kept; email configurable and off by default, Amazon SES via SMTP in production, domain bought in Phase 18 (D88); unverified accounts sign in, invitations wait for verification (D89); invitation emails sent automatically with Resend (D90); read-only System page for Super Users (D91); link rules: 24 h verify, 1 h single-use reset that signs out everywhere, no account enumeration, 3 emails per kind per address per hour. Future feature added: emailing guests their invitation.
- Email backend: backend/src/email (Mailer: NullMailer logs the kind only, SmtpMailer via nodemailer; EmailService with per-address limits; en/he templates), EmailToken table (hashed, single-use, expiring) and User.emailVerifiedAt (existing accounts marked verified); routes resend-verification, verify-email, forgot-password, reset-password, invitations/:id/resend, system/features, system/email, system/email/test; GET /auth/me adds emailVerified. An unverified account gets a pending invitation instead of access. New error code LINK_EXPIRED (410), in both domain copies; validateNewPassword shared. Mailpit added to docker-compose.dev.yml.
- Email frontend: contract AccountEmailService, SessionService.getEmailVerified/resendVerification, PermissionsService.resendInvitation, SystemService; pages /forgot-password, /reset-password, /verify-email, /system; verification notice above every signed-in page; Forgot password? on Sign In; Resend email on pending invitations; texts in en/he. The demo shows none of it. Addresses inside sentences are wrapped in left-to-right isolate marks so they read in order in Hebrew (shared/ltr.ts).
- E2E on real accounts: real-permissions.spec.ts (invite by role, sign-up activation, Viewer/Admin/outsider/signed-out refusals checked against the API, last Owner kept, past event read-only with export and closed RSVP), real-guests.spec.ts (CRUD, duplicate phone, delete and restore by import, CSV/XLSX export from the server, WhatsApp counters and the distinct Dashboard figure, public answers known/unknown/Not Sure/Declined/over allowance, review of an unknown answer, seating rules: not approved, table full, over capacity after a larger answer, seat freed on decline), email.spec.ts (new "email" project against a second API with EMAIL_MODE=smtp and Mailpit: verify, invitation emailed and activated only after verification, resend, reset ending every session, System page and test email, axe and no sideways scroll in en/he at 1280 and 390 px). backend/test/e2e-tools.ts sets past events and Super Users in the test database.
- Bug found by the new tests, fixed: deleting the last guest unmounted the Delete dialog before it finished, so no "deleted" message showed and the dialog reopened when that guest came back (same in the demo). The guests tab now keeps its dialogs in place; DeleteGuestsDialog keeps the guests it is deleting. Regression test added.
- Security review: public RSVP (limits D2, known/unknown answered alike), uploads (types and size checked, served as images with nosniff, random keys), permissions (role matrix + new routes, 403/404/401 checked from the browser), CORS (one origin, credentials), cookies (httpOnly, SameSite=Lax, Secure in production), auth (argon2id, hashed session and email tokens, constant-time-ish sign-in, rate limits on every auth and email route), configuration and logs (no passwords, tokens, phones or addresses logged; provider errors logged by code only). Changes: API security headers (nosniff, X-Frame-Options DENY, Referrer-Policy no-referrer, no X-Powered-By); production refuses non-HTTPS CORS_ORIGIN/PUBLIC_APP_URL; /api/docs not served in production (D92). npm audit: frontend 0; backend 4 high in the Prisma CLI's dependencies (deepmerge-ts, mysql2, the latter unused with PostgreSQL) fixed with package overrides, Prisma validate/migrate checked, now 0. Accepted and documented: uploaded pictures are not checked for a real image signature (served only as images with nosniff; FUTURE_FEATURES); sign-up says when an email is taken (needed to sign up; sign-in does not reveal it); rate-limit counts in memory (one process).
- Performance (npm run test:performance, real API on the test database, dev machine): 3,000 guests, 300 tables, 2,700 answered, ~2,430 seated. API medians: guests 32 ms, dashboard 36 ms, tables 29 ms. Pages until content shows: Guests 657 ms, Dashboard 260 ms, Event Layout 222 ms (target < 2,000 ms). 100 simultaneous RSVP answers: all 200, done in 1.9 s, counts exact.
- Hebrew review sheet: docs/hebrew-review.xlsx, 975 texts (965 interface texts and the server's email subjects and bodies) grouped by screen, with correction and comment columns; regenerated by `npm run hebrew-review` in frontend/.
Validation:
- Backend: typecheck, lint (same 2 warnings in the shared domain copy), format clean; unit 504; integration 283 (new: email 15, security headers, configuration); openapi.json regenerated; npm audit 0.
- Frontend: typecheck, lint, format clean; unit 1116, coverage 96.0% statements / 91.3% branches; test:api 57 passed, 2 skipped; test:e2e 347 passed, 25 skipped (desktop, mobile, email), and the new specs 66/66 over three repeats; test:performance passed; build succeeds (known chunk-size warning, Phase 18).
- By hand: a real verification email in Hebrew reached Mailpit over SMTP; screenshots of Sign In, Forgot password, Reset, Verify, the verification notice, System and Permissions in English and Hebrew at 1280 and 390 px look right.
Follow-ups/risks:
- Hebrew review open until the owner returns the sheet.
- Email stays off in the POC until Phase 18 connects SES (new Phase 18 item). While off, whoever signs up with an invited email gets that invitation's access (accepted, D88).
- `npm run test:e2e` now also needs Mailpit (`npm run db:up` starts it).
- Branch phase_17_implementation (from chore/ignore-tsbuildinfo, rebased on main); nothing committed.
Next: owner review of Phase 17 and the Hebrew sheet; then Phase 18.

2026-10-15 — Phase 17 — email design from the owner's new mockup, and a future feature.
Decisions (owner): emails follow resources/mockups/event_collaboration_email.png, so they are ready when a provider is connected (D93). Future feature: event types, personal or business, with business guests invited by email.
- backend/src/email/templates.ts: one table-based layout with inline styles for all emails (mark, optional envelope picture, title, greeting, message, Role and Date box for event emails, button with an arrow that follows the reading direction, closing, footer with lock), en/he, plus a plain-text version. The event date is the event's day in its time zone. Typed values are escaped, and isolated in Hebrew. Pictures are PNGs sent as inline attachments (cid), drawn in frontend/scripts/email-images.ts (`npm run email-images`) into backend/src/email/images.ts. SmtpMailer attaches them.
- Accept Invitation links to /signup?email=…; the sign-up form fills in that address. The access email greets the account by name.
- Not built from the mockup: the Help, Privacy and Terms footer links (no such pages; FUTURE_FEATURES). Recorded in MOCKUP_NOTES and resources/mockups/README.md.
- Hebrew review sheet regenerated with the new email texts.
Validation: backend typecheck, lint (same 2 warnings), format, unit 508 (new: layout, greeting, date in the event's time zone, pictures, arrow direction, inline attachments), integration 283, build; frontend typecheck, lint, unit 1117 (new: sign-up fills in the invited address), coverage 96.1% / 91.3%, build, test:e2e 347 passed / 25 skipped (the email spec now opens Accept Invitation and signs up from it). By hand: invitation, access and reset emails sent over SMTP to Mailpit in English and Hebrew and viewed at 640 and 390 px; they match the mockup.
Mockups reviewed: resources/mockups/event_collaboration_email.png.
Follow-ups/risks: email stays off until Phase 18; the Hebrew email texts are part of the Hebrew review.
Next: owner review of Phase 17 and the Hebrew sheet; then Phase 18.

2026-10-15 — Phase 17 — owner feedback: ten items (branch phase_17_feedback, carrying the email-design changes).
Decisions (owner, plan approved): D94 maximum attendees (default 50, not below confirmed, clamped); D95 notification bell (access given, role changed, access removed, unknown RSVP answers for Owners/Admins; 90 days; demo derives its notices); D96 RSVP picture zoom and position under Additional Options; D97 Google Maps and Waze links from the typed location; D98 Change RSVP default, date pickers from the next minute, Save and Leave, tabs never scroll (segmented on Guests and My Events). Answered without code: demo lifetime; Google address search needs a key (future feature).
- Bug: RsvpSettingsPage checked a stored picture (`/api/files/…`) with the upload rule, so every save after one with a picture failed in the browser, silently. Only a changed picture is checked now; real-account e2e covers it (e2e/real-rsvp.spec.ts). A non-field failure scrolls its notice into view (shared/FailureNotice.tsx).
- UnsavedChangesGuard takes onSave; the three form pages' submit became saveChanges(): Promise<boolean>.
- Server: domain rules maxAttendeesRange/assertMaxAttendeesCoversConfirmed (both copies, used by events.update and the demo); RsvpSettings imageZoom/imagePositionX/imagePositionY (migration 20261015152112_image_framing with range checks, DTO, mappers, IMAGE_FRAMING in both domain copies, back-filled for stored demos); Notification table and module (migration *_notifications; notify() in permissions invite/changeRole/revoke and invitation acceptance, notifyUnknownRsvp() in the public RSVP; routes GET /api/notifications, POST /api/notifications/read); openapi.json regenerated.
- Frontend: NotificationsService in the contract (API and demo), NotificationBell in the top bar (Popover can now close itself), shared/ltr.ts isolate() for names inside sentences; RsvpCard draws the picture as an image layer (object-position + scale) and the map links (mapLinks.ts); Tabs no longer scroll (shrink and wrap; segmented share a phone's width); phone top bar hides the logo text below 440px so the bell fits.
- Hebrew review sheet regenerated: 998 texts (new: notifications, picture options, maps, maximum hint, Save and Leave).
Validation:
- Backend: typecheck, lint (same 2 warnings), format; unit 515; integration 289 (new: notifications 5, maximum vs confirmed, picture framing kept with a stored picture); build; npm audit 0; migrations applied to the dev and test databases.
- Frontend: typecheck, lint, format; unit 1139, coverage 96.05% statements / 91.09% branches; test:api 58 passed, 2 skipped; build; test:e2e 403 passed, 25 skipped (new: tabs never overflow in en/he at 360 and 390 px, shown to fail on the old styles; RSVP save with a stored picture plus zoom/position kept and shown to guests; Save and Leave; maximum clamped; bell on a real invitation; axe with the bell open).
- By hand: screenshots in English and Hebrew at 1280 and 390 px of My Events and Guests tabs, the bell list, RSVP Additional Options and the map links; fixed from them: tabs breaking mid-word on desktop, the bell list running off a phone in Hebrew, English names out of order in Hebrew notices.
Follow-ups/risks: the demo's access notices have no real date (they show as today); notices are polled every minute, not pushed. Hebrew review still waits for the owner.
Next: owner review of these changes and the Hebrew sheet; then Phase 18.

2026-10-15 — Phase 17 — owner feedback: Demo Mode time limits (branch phase_17_feedback).
Decision (owner): D99, a demo ends 3 days after it started or after 12 hours without activity (the owner first proposed 6 hours and raised it to 12, since people sleep); it signs out, clears the demo data and says why on the landing page.
- services/mock/demoClock.ts (clock kept under `event-planner.demo-clock`, limits as named constants, activity written at most once a minute, the reason kept for other tabs); the demo backend ends an expired demo at start-up, on Try Demo and when asked, restarts the clock on Try Demo and Reset Demo, and starts a clock for a demo opened before this existed. Backend contract `demoTime` (check, noteActivity, consumeEndedAtStart); DemoControl.getEndsAt for the badge's hover text.
- SessionProvider: while the demo is open, checks every minute and when the tab is shown, and counts clicks and keys as activity (the bell's refresh does not count); on expiry clears the cache and returns to signed out with the reason. LandingPage shows the notice with Try Demo; it goes once a demo starts or someone signs in.
Validation: frontend typecheck, lint, format; unit tests (new: demoClock 3, demo backend time limits 7, page-level 3), coverage and build, test:e2e (new e2e/demo-time.spec.ts, 4 tests on desktop and phone: idle end with a fresh demo after Try Demo, 3-day end, a demo within its time goes on, Hebrew with axe). Results: unit 1152, coverage 96.13% statements / 91.09% branches; build succeeds; test:e2e 411 passed, 25 skipped. By hand: the landing notice in English and Hebrew at 1280 and 390 px.
Follow-ups/risks: the limits use the browser's clock; a visitor who changes it can stretch a demo (harmless: the data is their own).
Next: owner review; then Phase 18.

2026-10-16 — Phase 20 — step 1 of 4: floor-plan data and API (branch phase_20_event_layout).
Decisions (owner, plan approved): build the Table Arrangement now; D100 floor plan, with an optional floor picture (Transparency, Zoom, Rotate) the owner added to the plan. Recommendations accepted with the plan: phones view only; overlaps warn without blocking; room in centimetres, resizable; Food Station, Entrance and Plant included; no table names; saved whole with Save/Cancel.
- Domain `layout.ts` (both copies): table sizes and chair positions from shape and seats, footprints with chairs, overlap and outside-the-room checks, validation, version check; error LAYOUT_CHANGED (409).
- Database: migration 20261015231957_event_layout (room, floor picture and layout version on Event; x, y, rotation on EventTable; VenueObject table; range checks). Module `backend/src/layout` with GET and PUT /api/events/:id/layout; floor picture stored like the RSVP picture; duplicate copies the plan and picture; delete removes the picture. openapi.json regenerated.
- Frontend: LayoutService in the contract, API and demo; the demo generates a plan for every event (stage, bar, food station, entrance, four plants, tables in rows; the main event leaves one table unplaced); dataset version 8; contract seed loads the plans.
Validation: backend typecheck, lint (same 2 warnings), format, unit 552, integration 300 (new layout spec 11), npm audit 0; frontend typecheck, lint, format, unit 1192 (new: layout domain 35, contract floor plan 5), coverage 96.22% / 91.27%; test:api 63 passed, 2 skipped. No screen yet.
Next: step 2, View mode on desktop and phone.

2026-10-16 — Phase 20 — steps 2 and 3: Table Arrangement switched on, and table selection like Guests (branch phase_20_event_layout).
Owner requests: make the Arrangement active and remove "Soon"; a table was always selected, a second click did not let go, and each list page chose its own; tables should be selected as guests are.
- Selection (D69 revised): tick boxes on the desktop list, kept across pages, sorting and both tabs; nothing ticked to begin with; bulk bar with Export selected (seating of those tables; `tableIds` added to the seating export in the contract, demo, API and server), Delete selected (one confirmation; DeleteTableDialog takes several tables) and Clear selection; Selected Table only for exactly one ticked table; a table's number and the capacity warnings open its guests dialog at every width. `?table=` and the first-over-capacity default removed.
- Table Arrangement tab (`?view=arrangement`): FloorPlan.tsx (SVG; chairs per seat, taken seats, red "!" over capacity, objects with icons and labels, floor picture clipped to the room, overlap outlines; zoom buttons, Ctrl/⌘-wheel and pinch, drag to pan, Show the whole room, Fullscreen with a fallback; plain clicks for keyboard and assistive technology, the pointer held only once a press becomes a drag). ArrangementTab.tsx: View mode with the Selected Table card beside or below; Edit mode (not on phones) with palette (unplaced tables, seven objects, Add Table), drag/move/turn/resize with 50 cm snapping, panel for position, turn, size, label, room size and the floor picture (Transparency, Zoom, Rotate, Reset, Replace, Remove), keyboard moves, Save Layout/Cancel, unsaved-changes guard, LAYOUT_CHANGED with Reload. Arrangement Preview with Open Arrangement on the Tables tab at 1360px and up. Shared RangeField (from the RSVP page) and a list formatter.
- Found by hand and fixed: the plan box was taller than the room (now sized to it); Fit and Fullscreen had the same icon; the overlap notice above the plan pushed it down mid-drag, so a dragged table jumped (moved below the editor); a turned floor picture was clipped with its own turn; a click on a table never reached it in a browser once the plan captured the pointer; nothing led back to the room settings after choosing an item (Room and Picture button).
- Docs: PRD §11.4 rewritten as built, §17 and question 6 updated; DOMAIN D69 revised, D100 points to the screen; MOCKUP_NOTES Visual Arrangement section; FUTURE_FEATURES (removed the editor, preview, extra objects; added phone editing, printing/exporting the plan, moving the floor picture, undo); ARCHITECTURE floor-plan row; resources/mockups/README; Hebrew sheet 1075 texts.
Validation:
- Backend: typecheck, lint (same 2 warnings), format, unit 552, integration 300 (seating export of selected tables), npm audit 0, openapi.json regenerated.
- Frontend: typecheck, lint, format; unit 1217 (new: ArrangementTab 16, FloorPlan gestures 7, selection and bulk on the page), coverage 95.69% statements / 90.35% branches; build; test:api 63 passed, 2 skipped; test:e2e 421 passed, 29 skipped (new arrangement.spec.ts and real-layout.spec.ts: choose and let go on the plan, pan and zoom, place by dragging from the palette, move with the mouse, add a plant, floor picture saved and reloaded with its opacity and turn, unsaved-changes guard, phone view with fullscreen, axe in en/he on both modes; event-layout.spec.ts: ticking, export and delete of selected tables).
- By hand: screenshots at 1440 and 390 px in English and Hebrew of the Tables tab with preview, View mode, a chosen table, Edit mode with a floor picture, and after a reload.
Follow-ups/risks: no undo inside Edit mode (Cancel drops all changes); a large floor picture in the demo counts toward the browser's storage; phones view only.
Next: owner review of the Table Arrangement.

2026-10-16 — Phase 20 — owner follow-ups on the Table Arrangement (branch phase_20_event_layout, after commit 505fa5c).
Owner requests: the seating notice and attendees awaiting a table as cards of their own, as on the Dashboard, at the same place and size on both tabs; a new item on top of the others; Steps renamed Stairs (a change of floor level); Print / Export to PDF as a future feature.
- Shared `features/dashboard/WarningCards.tsx` (moved from the Dashboard, styles in WarningCards.module.css; a card without a link only informs). Event Layout shows the two cards under the figures on both tabs; their width matches the Dashboard's at every size (the row keeps as many slots as the Dashboard's row has for the event). Capacity Warnings lists only the tables over capacity ("No tables over capacity." when none; the Arrangement leaves it out then).
- Drawing order: tables above objects; while editing, the chosen item, such as a new one or one being dragged, above everything; the plan, not the item, holds the pointer, since the item's element moves to the top.
- STAIRS: domain (both copies), Prisma enum with migration 20261016090000_stairs (RENAME VALUE, data kept), DTO, contract seed, demo data saved with STEPS read as STAIRS, icon and treads; labels have a halo so they read over the treads.
- FUTURE_FEATURES: "Print / Export to PDF" replaces the printing row. Docs: D100, PRD §11.4, MOCKUP_NOTES. Hebrew sheet regenerated (1075 texts).
Validation: backend format, lint, unit 552, integration 300 (STAIRS saved, old STEPS refused), openapi.json; frontend typecheck, lint, format, unit 1222 (new: cards on both tabs and the empty Capacity Warnings, drawing order, treads, stored STEPS), coverage 95.7% / 90.36%, build, test:api 63 passed / 2 skipped, test:e2e 421 passed / 29 skipped. By hand: card positions and widths compared with the Dashboard at 1920, 1440, 1024 and 390 px; a new stage drawn over tables; stairs with treads and a label.
Next: owner review.

2026-10-16 — Phase 18 — production packaging, local rehearsal and the owner's AWS guide (branch phase_18_deployment).
Owner decisions (D101): AWS Free plan, one t4g.small in eu-central-1; domain at GoDaddy with its DNS there (Route 53 registration cannot be paid with Free-plan credits); Amazon SES in this phase. Agent choices: images built on the Mac and streamed over SSH, tagged with the commit, three kept; nightly backups to S3 through an instance role; plain-text logs with rotation; no CSP yet.
- Bundle split: every page loads lazily (function form of `lazy` in routes.tsx: the object form left the shared route objects emptied for a second router), `HydrateFallback` shows the loading state, `vite:preloadError` reloads a tab from an older version; main file 852 kB → 372 kB. Test helper `openNavigation` waits for the frame; Testing Library's wait raised to 3 s.
- Images: `backend/Dockerfile` (node:26-slim, non-root, Prisma CLI for migrations; 195 MB compressed), `deploy/web/` (Nginx 1.29: HTTPS with HSTS and headers, `/api` proxy, long caching for `/assets/`, `index.html` never cached, fallback for page addresses, HTTP-only start until a certificate exists; 24 MB).
- `deploy/docker-compose.yml`, `deploy/.env.example`, `deploy/scripts/` (server-setup, build-images, deploy with rollback, issue-cert, renew-cert, backup, restore, local-test), smoke tests `frontend/e2e-deploy/` with `playwright.deploy.config.ts`.
- Docs: `docs/DEPLOYMENT.md` (architecture, costs and the Free plan's closing, 14 steps from account to test email, operations), D101, ARCHITECTURE, FUTURE_FEATURES (CSP, CI images, managed services, SES custom MAIL FROM), README.
Validation:
- Frontend: typecheck, lint, format; unit 1219; test:e2e 421 passed, 29 skipped; build without the chunk warning.
- Backend: unit 552, integration 300 (code unchanged).
- Local production stack (`local-test.sh`, fresh volumes): migrations applied on their own; deploy smoke 4/4 (desktop and phone); missing assets 404, headers, gzip, caching, HTTP → HTTPS; HTTP-only start serves ACME and 503; data and a picture kept across down/up and a version change; backup → wipe → restore; RSVP limit reached at 10 with forged `X-Forwarded-For`; Super User script runs in the container; idle memory web 10 MB, backend 104 MB, postgres 27 MB.
- `deploy.sh` with stand-in ssh/scp: first send, unchanged image renamed, prune to three, rollback.
Follow-ups/risks: the Free plan closes the account after 6 months or when the credits end (month-5 decision in the guide); server steps unticked until the owner's AWS setup (steps 1–10).
Next: owner follows docs/DEPLOYMENT.md steps 1–10; then deploy, certificate, smoke on the domain, measurements, reboot test, S3 restore, SES.

2026-10-16 — Phase 19 — demo-only site for Netlify (branch phase_19_demo_site, from phase_18_deployment).
Owner request: a free prototype with only the demo, to show people; no interest form and no visit counting (owner answers).
- `VITE_ACCOUNTS_ENABLED` (default true; both switches off is refused). Off: `combineBackends` gets no accounts side and uses `noAccountsBackend` (no session, account actions UNAVAILABLE, a non-demo RSVP link NOT_FOUND, no request); `accountsAvailable` on the backend and the session. Landing page: Try Demo only, with a preview note (English and Hebrew); `AccountsOnly` guard sends /signin, /signup, /forgot-password, /verify-email, /reset-password and /system back to the landing page.
- `netlify.toml`: builds `frontend/` on Node 26 with the switches, page addresses to index.html, a real 404 for a missing asset, one-year caching of /assets/, the same headers as Nginx.
- Deploy smoke tests: `DEPLOY_DEMO_ONLY=1` checks no /api request, account pages leading back, and a demo RSVP link in a fresh browser; skips the account test.
- Docs: DEPLOYMENT.md "Demo-only site (Netlify)", D102, ARCHITECTURE, README, `.env.example`; Hebrew sheet regenerated.
Validation: frontend typecheck, lint, format; unit 1229 (new: switch parsing, demo-only backend and services with no fetch, both-off refused, landing and redirects); test:e2e 421 passed, 29 skipped; demo-only build under `vite preview`: smoke 4 passed / 2 skipped (desktop, phone); full-product smoke on the local production stack still 4 passed; clean install + `npm run build` with the Netlify settings; screenshots of the landing page at 1440 px and on a phone in English and Hebrew.
Follow-ups/risks: Netlify's redirect and header rules are checked only once live.
Next: owner connects Netlify; smoke against the live address.

2026-10-16 — Phase 21 — Brazilian Portuguese, a phone country per event and Brazil's demo (branch phase_21_portuguese, from phase_19_demo_site).
Owner decisions (D103): Portuguese for Brazilian organizers and guests; phone country per event; a Brazilian demo (sample events per market, not per language); review by a Brazilian the owner knows.
- Frontend: `languages.ts` (LANGUAGES with `pt`, LOCALES, detectLanguage); `i18n.ts` loads non-English texts on demand and `main.tsx` waits for them; `LocaleScope` loads the page's language; `pt.json` (1,059 texts); public RSVP language menu (Menu items take `lang`); Country field in Create Event and Event Settings (Guest Defaults); phone hints per country; RSVP language choices from the list.
- Domain (both copies): `COUNTRIES`, `normalizePhone(input, country)` with Brazilian rules and display, `Event.country`, `isRsvpLanguage`, guests and import take the event; Portuguese defaults; import headings without accents.
- Demo: packs per market in generator.ts (Israel unchanged, Brazil new, own seed), `market` on the stored state, dataset version 9; the demo backend chooses by language at Try Demo and Reset, and switches a browser with no demo to the other market for a guest's link.
- Server: migration (enum value `pt`, `Country` enum, `Event.country` default IL), DTOs, mapper, guests/unknown guests/RSVP read numbers by the event's country (a converted unknown answer uses its international form), public view carries the country, emails restructured per language with Portuguese.
- Review sheet script generalized (`translation-review-sheet.ts`; `hebrew-review` kept).
- Docs: D103, PRD (languages, event fields, phones, i18n), ARCHITECTURE, FUTURE_FEATURES (Spanish and more countries; Portuguese review; default country removed as built), README.
Validation:
- Frontend: typecheck, lint, format; unit 1267 (new: Brazilian phones, Portuguese headings and Brazilian import, Brazil's demo pack and market choice, language detection and loading, Portuguese key and placeholder parity, Country field and Portuguese defaults, Portuguese public RSVP with a local number); test:api 64 passed, 2 skipped (new contract: a Brazilian event on the real API); test:e2e 516 passed, 30 skipped, 2 timed out while the unit tests ran alongside and passed when run again (new portuguese.spec.ts: first visit in Portuguese, Brazil's demo, a guest added with a local number and answering from an English browser, every page at 360 and 1280 px; accessibility and tab-width checks in Portuguese). By hand: screenshots of the demo-only build in Portuguese at 1440 px and on a phone (landing, My Events, Dashboard, Guests, Tables, Event Settings, public RSVP).
- Backend: typecheck, lint (same 2 warnings), format, unit 573, integration 301 (new: a Brazilian event in Portuguese, an unknown country refused); migration checked against the schema (empty diff).
Follow-ups/risks: Portuguese wording unreviewed; demo links from another market do not open in a browser that has a demo open.
Next: owner shares docs/portuguese-review.xlsx with the reviewer and reviews the Netlify preview.

2026-10-17 — Feedback round (D104), branch phase_22_feedback from main (Phases 18–21 merged).
Owner answers: the limit applies everywhere; one field named Maximum Attendees per Guest; lowering it is allowed and keeps answers; Google Places for locations. My recommendations accepted: clear errors on edit everywhere; time zones by country.
- Domain (both copies): `resolveRsvp(status, attendees, maxPerGuest)` called with `event.defaultAllowedAttendees`; `answeredLimit` keeps an earlier unknown answer under a lowered maximum; `editGuest` no longer ties Expected Attendees to the confirmed count.
- Server: guests, unknown guests and public RSVP use the event's maximum; public view offers up to it; migration relaxes `Guest_confirmed_matches_status` to 1–10; openapi.json.
- Frontend: Change RSVP and its texts; public page choices and the "This invitation is for up to N people." message; Unknown Guests without the allowance block; guest form without the confirmed minimum; `shared/formErrors.ts` and error clearing in Add/Edit Guest, Change RSVP, Create Event, Event Settings, Table, RSVP Settings, Messages, Sign up/in, Forgot/Reset password, Invite User, the public form and Add as guest; focus-after-refusal on Event Settings and the public page.
- Time zones: `shared/timeZoneCountries.ts` (418 zones, generated by `scripts/time-zone-countries.ts` from zone.tab); `timeZoneChoice` labels; Select options take search keywords and ignore accents.
- Places: `shared/places.ts` (Google loader and suggester), `shared/ui/PlaceField.tsx`; key in `.env.example`, Dockerfile and build-images.sh.
- Texts in en, he and pt; review sheets regenerated. Docs: D104, PRD, ARCHITECTURE, FUTURE_FEATURES, DEPLOYMENT (Google steps).
Validation:
- Frontend: typecheck, lint, format; unit 1274 (new: PlaceField with a stub suggester, time zone search by country in en/pt/he, error clearing in the guest form and public page, the limit in Change RSVP and on the public page, Expected below confirmed); test:api 65 passed, 2 skipped (contract: the maximum limits organizer, public and unknown answers; lowering keeps answers); test:e2e 523 passed, 31 skipped (new forms.spec.ts; real-guests updated).
- Backend: typecheck, lint (same 2 warnings), format, unit 573, integration 301 (the limit, lowered maximum with converted and merged answers, database check); migration checked against the schema (empty diff).
- By hand: screenshots of Change RSVP and Event Settings in en, he and pt.
Follow-ups/risks: Google suggestions not yet tried with a real key (none available here); the stub-based tests cover the field.
Next: owner creates the Google key; review on the Netlify preview.

2026-10-17 — Lists round (D105), branch phase_23_lists from main (feedback round merged).
Owner requests: Status column name; Status and Confirmed editable by double-click; Edit in place of the ⋯ menus on guest and table rows; Delete Guest in Edit Guest; Delete Table on Selected Table. (Location search: already built in D104; needs the Google key.)
- `features/guests/InlineRsvpCells.tsx` (StatusCell, ConfirmedCell: double-click, Enter or F2; native choice and number field; Escape cancels); GuestsTab saves through `guests.setRsvp` with a seat-freed toast; Edit button; GuestFormDialog Delete Guest; EventLayoutPage Edit button and Selected Table Delete Table. Unused texts removed; new texts in en, he and pt; review sheets regenerated.
- Docs: D105 (revises D81, D82), PRD 6.3 and 11.4, MOCKUP_NOTES.
Validation: frontend typecheck, lint, format; unit 1278 (new: inline Status with Approved, inline Confirmed with a refused and an accepted count, seat-freed toast, Escape and Viewer; Edit, Delete Guest and Selected Table delete through the updated tests); test:e2e 523 passed, 31 skipped (forms.spec inline cells; guests, event-layout, shell and real-guests updated for Edit and the cards). No server change. By hand: screenshots of the guest table with an open Confirmed editor (en) and Event Layout with the Edit buttons and Selected Table (he).
Then (owner, same day): the Status choice reads Not Sent / Awaiting Response for no answer, as the badges; Edit Table has Delete Table. Validation: unit tests for both (guests and event-layout suites 115 passed).
Then (owner, same day): hand cursor on editable values; Change RSVP removed from Guest Details and deleted (RsvpDialog.tsx, its texts and tests; nothing else opened it); phone cards edit Status and Confirmed by a tap (StatusCell/ConfirmedCell `trigger="tap"`), with a 24px tap target. Validation: typecheck, lint, format; unit 1277 (Change RSVP dialog tests removed; new phone card test: tap to change status and count, no Change RSVP in the details); test:e2e 522 passed, 32 skipped (new phone card spec); phone accessibility checks rerun after the tap-target change (74 passed); screenshots of a phone card.
Then: Status is the shared Select (new `renderValue` option shows the badge) opened by one click on desktop and phone; Confirmed keeps double-click on desktop with the text cursor; smaller arrow keeps the table within 1440px. Validation: typecheck, lint, format; unit 1277; test:e2e 522 passed, 32 skipped; screenshot of the open Status dropdown at 1440px.
Next: owner review on the Netlify preview.

2026-10-17 — iPhone fix, branch phase_24_ios_fix from main (Lists round merged).
Owner report: on an iPhone 16 a tapped Timezone result is not chosen; fine on a Galaxy S22 Ultra. Cause: the options stopped only `pointerdown` to keep focus in the text box; iOS Safari still blurs it (relatedTarget null) before the click, and the field's `onBlur` closed the list, so the click found no option. The group picker and Google location field had the same pattern.
- New `shared/ui/useListPress.ts`, used on the list of Select, Combobox and PlaceField: stops `pointerdown` and `mousedown`, and `pressing()` lets `onBlur` ignore a blur during a press in the list.
Validation: frontend typecheck, lint, format; unit 1280 (new: Select, Combobox and PlaceField choose a tapped option when the text box blurs first, and still close on a plain blur; each fails without the fix); test:e2e 522 passed, 32 skipped (the time zone test now taps the option and checks it is chosen). No server change. Not run on a real iPhone here.
Next: owner retest on the iPhone 16.

2026-10-17 — Docs brought up to date (owner asked whether every .md file matches the product and whether the PRD can serve as the real PRD), branch phase_25_layout_tab_order from main.
- `docs/PRD.md` 1.2: Approved count limited by the event's Maximum Attendees per Guest in §8.3 (was the guest's allowance); Change RSVP mention removed; "default allowed attendees" renamed; Expected Attendees in §6.2/§6.3; duplication copies the phone country and photo; demo-only deployment (D102) in §3.1 and §12.1; Portuguese in §15; §16 deployment as built (EC2, Docker Compose, Nginx, SES).
- `AGENTS.md`: default maximum 50, en/he/pt, approval limit per D104, demo-only and Google switches, repository tree with `deploy/` and the docs.
- `docs/DOMAIN.md`: definitions corrected (languages, country, Expected Attendees, Confirmed, phone forms); superseded or revised notes added to D1, D6, D19, D26, D33, D37, D40, D64, D71, D75, D78, D81, D82, D93, D94, D97, D98, D104, P3 and P6 (rows kept as written).
- `docs/MOCKUP_NOTES.md`, `resources/mockups/README.md`: Status dropdown and Confirmed editing, Edit buttons, live WhatsApp button, photo upload, Portuguese, Phone Number Country, place suggestions; `event_layout_manage_guests.png` indexed (not yet compared with the built dialog).
- `docs/ARCHITECTURE.md`, `docs/DEVELOPMENT.md`, `docs/FUTURE_FEATURES.md`, `README.md`, `backend/README.md`, `frontend/src/domain/README.md`, `frontend/src/services/README.md`: email verification built, three languages, trees and modules, Playwright projects, review sheets, missing commands and switches.
Validation: each changed statement checked against the code (duplicate copies `country`, scripts in package.json, folders on disk); grep of the docs for Change RSVP, ⋯ menus, default allowed attendees, two-language wording and the old 300 default finds only history and annotated rows. Docs only; no test run.
Next: owner review; compare `event_layout_manage_guests.png` with the Manage Guests dialog.

2026-11-25 — Event Layout opens on the Table Arrangement (D106, owner request), branch phase_25_layout_tab_order.
- `EventLayoutPage.tsx`: Table Arrangement is the first tab and the default; Tables is `?view=tables`; an older `?view=arrangement` address still opens the plan.
- Tests: unit tests open the Tables tab through `?view=tables`; new tests for the tab order, the default and the older address. End-to-end specs that work on the list (event-layout, shell, real-guests, performance) open `?view=tables`; arrangement and real-layout open the bare address; accessibility checks both tabs.
- Docs: D106 (revises D100), PRD 11.4.
Validation: frontend typecheck, lint, format; test:coverage 1281 passed (95.2% statements); Playwright desktop and mobile for event-layout, arrangement, shell, accessibility, tabs, dashboard, portuguese, real-layout, real-guests, real-permissions and real-account: 325 passed, 11 skipped. Not run: performance spec. By hand: screenshots at 1440px in English and 390px in Hebrew.
Next: owner review.

2026-11-25 — Versions (D107, owner request), branch phase_26_versioning from main.
- `frontend/VERSION`, `backend/VERSION` (1.0); `.github/workflows/version.yml` and `.github/scripts/bump-versions.sh`.
- Backend: `readVersion` and `commit` in `config.ts`; `GET /api/system/version` (`VersionDto`); Dockerfile copies `VERSION` and takes `GIT_COMMIT`; openapi.json regenerated.
- Frontend: `buildVersion.ts` (VERSION, commit, `__APP_VERSION__`/`__APP_COMMIT__`, `/version.json`), used by `vite.config.ts` and `vitest.config.api.ts`; `SystemService.getVersion` (API; the demo has none); Versions card on the System page; texts in en, he, pt and review sheets regenerated; `netlify.toml` header; `deploy/web/Dockerfile` and `build-images.sh` pass the commit.
- Docs: D107, ARCHITECTURE, DEVELOPMENT (Versions), DEPLOYMENT, AGENTS.
Validation:
- Bump script: dry runs for frontend only, backend only, both, `deploy/web`, docs only, Markdown under `frontend/`, a `VERSION` edited in the pull request, 1.9 → 1.10, a malformed version; a write run in a scratch repository; workflow YAML parsed.
- Backend: typecheck, lint (the 2 known warnings), format; unit 580 (new: `readVersion` accepts 1.10 and 2.0, refuses 1, 1.0.0, v1.0 and empty; `GIT_COMMIT`); integration 302 (new: the version without a session, with and without a commit).
- Frontend: typecheck, lint, format; test:coverage 1283 passed (95.2% statements); one test failed once in the first run and passed in three runs since, not identified. New: the Versions card, and the server unreachable. Playwright email.spec (desktop, mobile, email) 8 passed, including the accessibility check of /system in en and he at 1280 and 390 px.
- By hand: `/version.json` and `/api/system/version` on the development servers (also through the frontend's proxy); `dist/version.json` with `GIT_COMMIT`; the backend built in `dist/` reads `VERSION`; both Docker images built locally report 1.0 and the commit given; System page screenshots at 1440 px in English and 390 px in Hebrew.
Not tested: the workflow on GitHub (runs on the first merge).
Next: merge, then check the workflow's run and tags.
Then (2026-11-25): merged as #31; the workflow's first run created `frontend-v1.0` and `backend-v1.0` without a commit, as planned.

2026-11-25 — Translation review pack (owner request), branch phase_27_translation_review from main.
Owner request: every text in English with the current Hebrew and Brazilian Portuguese, page by page, for translators to review; their corrections come back to be applied. Decisions: one pack per language (separate translators), a picture of each screen, PDF to read plus the sheet to correct.
- `frontend/scripts/translationReview.ts`: the numbered rows (grouped by screen, emails last), shared by the sheet and the PDF so a number means the same text in both.
- `translation-review-sheet.ts` now uses it and has a `#` column.
- New `translation-review-pdf.ts` (`npm run translation-review-pdf -- <he|pt>`): pictures of 15 screens from the running app, each in English (the source, owner request) and in the reviewed language (a demo per language, signed-out pages, the public RSVP page by the demo's link) and the 5 emails, then the numbered texts; A4, page numbers, Hebrew right to left, `{{…}}` marks highlighted. The System page (Super Users) is listed without a picture.
- `.gitignore`: the PDFs (about 3 MB each) are not kept; README and DEVELOPMENT updated.
Validation: both sheets regenerated (1071 texts); both PDFs generated (Hebrew 90 pages, Portuguese 92, about 5.5 MB each) and read page by page in places: cover and contents, short lists flowing on, a screen with its picture, RTL tables, the emails; the review scripts type-checked on their own (they are outside the project's type check, as before); frontend typecheck, lint, format.
Next: the owner sends the packs; apply the returned corrections by `#` and key.

2026-11-25 — Translators' corrections applied, branch phase_28_translation_updates from main.
- Returned sheets: Hebrew 238 rows with a correction or comment, Portuguese 106. English and current columns checked unchanged against the code (0 differences), so every correction applies to the text it was written for.
- Applied by script with a placeholder check: 229 Hebrew and 99 Portuguese texts (`he.json`, `pt.json`). By hand: the 4 Hebrew email corrections in `backend/src/email/templates.ts` (each rebuilt email compared equal to the correction), and the Viewer role in the emails (`צפייה בלבד`, `Visualizador`) to match the interface.
- Also: `1920 × 1080` in Hebrew wrapped in left-to-right isolates (measured: it showed as 1080 × 1920); two Hebrew leftovers of corrected terms (WhatsApp, table over capacity); Portuguese `demo.roleOwn` shortened to "Minha função real", because "Função: minha função real" wrapped the demo top bar at 1280 px.
- Not changed, for the owner: "This event has ended" (English source; the event locks at its start), the event card's "קיבולת", and "Danger Zone" in English (the Hebrew is now "מגבלות חשובות"). Checked and left as is: Ready (more than 2 free seats), the Excel-only file error (CSV cannot raise it), the no-email invite hint (shown only with email off).
Validation: frontend typecheck, lint, format; unit 1283 passed (5 tests updated to the new wording; `entry.test.tsx` "presents the product and the three ways in" failed once under the full run and passed alone and in two more full runs: intermittent); backend unit 580; Playwright desktop, mobile and email 524 passed, 32 skipped, then 4 Portuguese tests updated and portuguese, tabs, shell and accessibility specs 245 passed; screenshots of the Portuguese dashboard and Hebrew permissions; demo top bar height measured at 1280 and 1024 px (1024 wraps in every language, also before).
Then (owner, same day): "Danger Zone" titled Event Rules (pt "Regras do evento"); the table status Ready shown as Available Seats (pt "Assentos Disponíveis", as the owner wrote it); the read-only notices and the refusal of a change say the event has started, not ended (en, he, pt); recorded in D108.
- Intermittent unit tests found and fixed (not a longer wait: the setup already allows 3 seconds). `NotificationBell.test.tsx`: after a notice opens the Guests page, the event pages' own top bar is still loading, so the test found My Events' bell just before it was replaced; it now waits for the Guests heading. `entry.test.tsx`: the tab title is set just after the page shows, so the title is now awaited. Before: about one full run in three failed; after: 10 full runs passed.
- Version workflow: `main` now takes changes only through a pull request (repository rule added 2026-10-16), so the push of #32's version was refused and the frontend stayed 1.0. The workflow now opens a version pull request, merges it and tags the merged commit (owner allowed Actions to create pull requests). `frontend/VERSION` set to 1.2 here, for #32 and this pull request; the backend is raised to 1.1 by the workflow (dry run: frontend 1.2 kept, backend 1.1 bumped). DEVELOPMENT and ARCHITECTURE updated.
Validation: frontend typecheck, lint, format; unit 1283 passed in each of 10 full runs; backend unit 580; Playwright desktop, mobile and email 526 passed, 32 skipped, 2 failed (a past event's Event Settings page now has the heading and the sentence "This event has started. It is read-only.": the test matches the heading exactly), then event-settings, messages, demo and shell specs 76 passed; workflow YAML parsed.
Next: after the merge, check the Version run opens and merges its pull request and tags frontend-v1.2 and backend-v1.1.
Then (2026-11-26): merged as #33; the Version run opened #34 ("Version: backend 1.1 (#33)"), merged it and tagged frontend-v1.2 and backend-v1.1 on its merge. Translation PDFs rebuilt from version 1.2 (not kept in git).

2026-11-26 — Table size and demo limits (D109, owner request), branch phase_29_demo_limits from main.
- A table seats 1 to 30 (was 1000): `TABLE_LIMITS` in both rule copies, the form's hint shows the maximum, migration `20261126090000_table_capacity_30` (CHECK 1–30, `NOT VALID`, so stored tables are not rewritten; the local database had none above 30).
- Demo limits (`DEMO_LIMITS` in `services/mock/mockServices.ts`, set by `createServices` for the real demo only): 10 events, 3,000 guests in an event, about 4 million characters stored. Checked in `commit`, where every demo change is saved; only growth is refused, so deleting always works. New codes `DEMO_EVENT_LIMIT`, `DEMO_GUEST_LIMIT`, `DEMO_STORAGE_FULL` (both rule copies; the backend maps them, never raises them), with texts in en, he, pt (he and pt not yet reviewed by the translators).
- Storage refusal: `Persistence.save` now says whether it stored. A change the browser refuses is refused and explained instead of lasting only until the next visit; where the browser stores nothing at all (some private windows), the demo runs for the visit, as before.
Validation: frontend typecheck, lint, format; test:coverage 1292 passed (95.2% statements; new: `demoLimits.test.ts` 6 tests, the duplicate dialog showing the event limit, a table of 30 accepted and 31 refused); backend typecheck, format; unit 582; integration 303 (new: 31 chairs refused by the API and by the database check); review sheets regenerated (1074 texts). Playwright: the first full run broke midway (its development server lost its connection while the computer stalled; 251 tests failed with net::ERR_SOCKET_NOT_CONNECTED), and later attempts timed out starting the test servers while the computer was heavily loaded: not yet run to the end.

2026-11-26 — Adjustable limits (D110, owner request), same branch.
Owner decisions: the core limits only; the screens read the server's limits; the demo's settings are the product's names with VITE_ and _DEMO (capitals), plus its own.
- `domain/limits.ts` (both copies): `Limits`, `DEFAULT_LIMITS`, `LIMIT_CEILINGS`, `LIMIT_SETTINGS`, `limits()` / `setLimits()`, `readLimits()`; `EVENT_LIMITS` and `TABLE_LIMITS` read the limits in force; the import row limit too.
- Server: `loadConfig` reads the settings; `setupApp` applies them and sizes the JSON body; the upload handler allows up to 50 MB and the file is checked against `IMPORT_MAX_FILE_MB`; `GET /api/system/features` returns the limits (`LimitsDto`); migration `20261126100000_adjustable_limits` widens the database checks to safety ranges (seats 1–1000, an event 1–100,000, an invitation 1–100); `backend/.env.example`, `deploy/.env.example`, `deploy/docker-compose.yml`; openapi.json.
- Frontend: `Backend.applyLimits` (the demo's limits, or the server's from its features), run by `SessionProvider` before a session's pages show; `services/demoSettings.ts` reads the `VITE_*_DEMO` settings (product twins, and events, guests per event, storage, lifetime days, idle hours); the demo clock takes its time limits; texts with sizes and ranges take `{{mb}}` / `{{max}}`; `frontend/.env.example`, `netlify.toml`.
- Docs: README.md rewritten around the demo, every setting with its default, the fixed limits, versions and translations; D110; ARCHITECTURE; AGENTS (limits read from `limits.ts`, never written as numbers); DEPLOYMENT ("Change a limit", demo settings on Netlify).
Validation: frontend typecheck, lint, format; unit 1315 passed (new: `limits.test.ts`, `demoSettings.test.ts`, applying limits per session, the clock's settings); backend typecheck, format; unit 599; integration 304 (new: a server with TABLE_MAX_SEATS=40 accepts 40 seats and reports it; the database's safety ranges). Playwright desktop, mobile and email, on an idle computer: 528 passed, 32 skipped (3.9 min), for both D109 and D110. By hand: a demo built with VITE_TABLE_MAX_SEATS_DEMO=12 and VITE_EVENTS_MAX_DEMO=8 has both in its bundle, and its Add Table form says "up to 12" and refuses 13.
Next: owner review.
```

```text
2026-11-27 — Phase 22 (V2.2 Step A) — V2.2 mockups filed and documented.
- Removed the 3 early drafts of #2.
- Moved 19 HTML mockups to resources/mockups/v2/html/.
- Took PNGs of every mockup state at 1440px and 390px (134 images, mockup-state bar hidden) into resources/mockups/v2/.
- Mapped them in resources/mockups/README.md.
- Wrote D111–D118, the V2.2 terms and O-H1 in docs/DOMAIN.md, PRD §20, FUTURE_FEATURES "Venues (after V2.2)", MOCKUP_NOTES "V2.2 venue mockups", and these PLAN phases.
Validation: every PNG and HTML file named in resources/mockups/README.md exists (script check); no reference to the deleted drafts remains outside the history notes; PNGs spot-checked by eye (switcher open, space dialog on a phone, delete warning, client Tables on a phone). No product code changed, so no test run was needed.
Mockups reviewed: all 19 pages in resources/mockups/v2/html/.
Follow-ups/risks: O-H1 (hosting and email) is open and blocks only the backend release. Two mockup items are not built as drawn: the PDF export (#17), and the step-3 wording (#9).
Next: Phase 23, the safety net.
```

```text
2026-11-27 — Phase 23 (V2.2 Step A2) — Safety net. Merged as PR #41.
- Tests workflow on every pull request.
- Backend coverage minimum.
- Vulnerable dependencies fixed; the audit blocks.
- Inter installed for the browser tests on Linux.
Validation: all local checks and the GitHub run green.
Follow-ups/risks: requiring "All tests passed" before merging is still the owner's choice (v2_ui_demo now; main needs a decision because of the Version workflow).
```

```text
2026-11-27 — Phase 24 (V2.2 Step B, demo part) — Permissions split into actions; every page asks for its own.
- domain/permissions.ts: specific actions, the ROLE_ACTIONS table (personal + venue/client roles), assertRoleCan/roleCan, eventUpdateActions.
- domain/access.ts: canPerform replaces canEditEvent; the permission helpers use the table.
- Pages: Event Settings, Event Layout, Guests, Messages, RSVP Settings, the event card, EditGate.
- Mock services: each operation checks its action.
- Backend: domain/ copy updated (sameAsFrontend); backend services unchanged and still check EDIT until Phase 33.
Validation:
- frontend: lint, typecheck, format, test:coverage (1534 passed, 219 new; 95.3% statements);
- backend: lint, typecheck, format, test:coverage (1122 passed, the same 219 through the shared copy; 96.3% lines);
- test:api 65 passed / 2 skipped;
- Playwright desktop + mobile + email 528 passed / 32 skipped, as before. The matrix test compares 170 role × action × event-state cases with a frozen copy of the earlier rules.
Mockups reviewed: none (no visible change).
Follow-ups/risks: the actor carries only personal roles; Phase 25 gives it the venue and client roles when venue events exist in the demo.
Next: Phase 25, the venue workspace.
```

```text
2026-11-27 — Phase 25a (V2.2) — Venue data, workspace switcher, venue My Events (mockups #1, #2).
- domain/venues.ts and its tests.
- VenuesService contract, with services.venues null for real accounts.
- mock/mockVenues.ts.
- Demo venues per market in generator.ts (dataset version 10).
- WorkspaceSwitcher in the shell; VenueLayout and the /venues/:organizationId/events route.
- features/venues: VenueEventsPage and VenueEventCard.
- EN/HE/PT texts; VITE_VENUES_ENABLED (off by default).
- Venue events stay out of the personal My Events and the demo's event limit.
Validation:
- frontend: lint, typecheck, format, build, test:coverage (1571 passed, 95.2% statements);
- backend unit: 818 passed (no backend change);
- test:api 65 passed / 2 skipped;
- Playwright: all projects, including the new venues-desktop and venues-mobile (13 venue tests in EN/HE/PT: switcher, filters across a reload, not found, axe, no sideways scroll at 320px). 540 passed / 33 skipped / 1 failed: the mobile guests "filters … across a reload" test. It passed 5 of 5 times when run alone, so it is flaky under the load of the extra dev server, unrelated to venues.
Mockups reviewed: resources/mockups/v2/02_venue_events*.png, desktop and phone, EN and HE screenshots compared.
Follow-ups/risks: Open Event on venue events waits for Phase 29; Create Event for Phase 27. Watch the flaky guests test on GitHub.
Next: Phase 25b, spaces, team and settings.
```

```text
2026-11-28 — Phase 25b (V2.2) — Spaces, layouts list, team and settings (mockups #3, #4, #5, #7; #8 without a mockup).
- domain/venues.ts: templates and their figures, space and settings validation, team rules.
- VenuesService: the 25b operations; mock/mockVenues.ts implements them.
- Demo data: templates per space, an empty space, an archived space, members with join dates, a pending invitation (dataset version 11).
- Pages under /venues/:organizationId: spaces, spaces/:spaceId, team, settings (Owner only).
- SpaceDialog; LayoutPreview; SpaceCover; the photo field takes a label and a placeholder.
- EN/HE/PT texts.
Validation:
- frontend: lint, typecheck, format, build, test:coverage (1615 passed; 95.1% statements; every venue file above 80% of statements, space details 79.5% of branches);
- backend unit: 818 passed (no backend change);
- test:api: 65 passed / 2 skipped;
- Playwright venue projects alone: 47 passed (axe and no sideways scroll on every venue page in EN/HE/PT, desktop and phone; creating a space; the Manager's view). The full local Playwright run was not usable: the computer slept, so the run took 1.5 h and 28 unrelated tests timed out. The pull request's GitHub run is the check.
Mockups reviewed: resources/mockups/v2/03_*, 05_*, 07_* (desktop and phone), compared with screenshots.
Follow-ups/risks: Edit layout and Add Layout wait for Phase 26; Create Event from This Layout for Phase 27; the Team mockup's Events Created column is not built (MOCKUP_NOTES).
Next: Phase 26, the layout template editor.
```

```text
2026-11-28 — Phase 26 (V2.2) — Layout template editor (mockup #6).
- The plan editor (ArrangementTab) and the table dialog work through LayoutSource and TableSaver; events are unchanged.
- Templates gain a floor picture and a version, with conversions to and from a plan.
- VenuesService: get, create, rename, save the plan, and add/update/remove tables.
- LayoutTemplatePage and TemplateNameDialog; Edit and Add Layout turned on.
- EN/HE/PT texts, including guest-free plan hints.
Validation:
- frontend: lint, typecheck, format, build;
- unit: 1634 of 1635 passed. The failure is entry.test "returns to the landing page after 12 hours", which passed 3/3 alone and in every earlier full run, so it's a timing flake under load. That includes 9 editor page tests, 3 conversion tests and 4 template-operation tests;
- the Event Layout tests (49) passed unchanged.
- Playwright: the venue projects couldn't start locally, because port 5174 is held by a dev server running since 08:10 (likely the owner's, so it was left running). The PR's GitHub run is the check. New e2e: the editor in the accessibility/fit checks, and creating a layout, adding a table, placing it, saving, and reloading.
Mockups reviewed: resources/mockups/v2/06_* (desktop), compared with screenshots in View and Edit modes.
Follow-ups/risks: Export Tables and "edited by" not built (MOCKUP_NOTES). Create Event from This Layout is Phase 27.
Next: Phase 27, the create-venue-event wizard.
```

**Do not claim a phase is complete merely because files were written or a screenshot looks correct.**

```text
2026-11-28 — Phase 27 (V2.2) — The create-venue-event wizard (#9): space → layout → details → review, with the same-day warning and an optional client email. The event gets its own copy of the layout (copyTemplateToEvent) and the space's address, zone and maximum people.
Validation: lint, typecheck, format, build; unit tests for the domain, the mock and the page; the venue Playwright tests (desktop and phone) against a local venues dev server, 68 passed.
Mockups reviewed: 09_venue_create_event (steps 1–4), desktop and phone, EN/HE.
Follow-ups/risks: the calendar's "dots mark booked days" and the generated-cover colour choice are not built (MOCKUP_NOTES). Phase 26's CI failed twice on a phone Guests test that was already flaky before it (1 in 3 locally on the earlier code): the page-size menu was opened while the filtered list redrew. The test now waits for the filtered count; 10/10 alone and 51/51 for the whole file.
Next: Phase 28 — client invitation in the demo (#10, #12).
```

```text
2026-11-28 — Phase 28 (V2.2) — The client invitation in the demo (#10, #12): the venue's client card in every status with Invite, Resend, Invite a Different Client and Revoke, the client and venue teams, and the accept page in every state. Links are random, work once, expire after 7 days and stop when replaced.
Validation: lint, typecheck, format; unit tests 1676 passed; the venue Playwright tests (desktop and phone, EN/HE/PT accessibility) against a local venues dev server, 76 passed.
Mockups reviewed: 10_venue_event_client_* (awaiting, sent, expired, joined, past), 12_venue_accept_invitation_* (all states), desktop and phone, EN/HE.
Follow-ups/risks: the client card sits on its own venue page until Phase 29 brings the event's pages to the venue; the accepted client can't open the event until then. The signed-out state can't show the event until the backend gives the link a public read.
Next: Phase 29 — the shared event, two sides (#13–17, #19; #18).
```

```text
2026-11-28 — Phase 29a (V2.2) — The venue opens its events: venue roles through the event pages, the Dashboard warnings (#19), the read-only Guests without phones (#17), the client card on Permissions (#15), Layout and Settings by action (#18). The venue never reads phones, messages, RSVP settings or unknown answers (D120).
Validation: lint, typecheck, format, build; unit tests 1696 passed; backend domain tests 779 passed (mirrored roles/access/exports); the venue Playwright tests (desktop and phone, EN/HE/PT accessibility) against a local venues dev server, 101 passed.
Mockups reviewed: 15_event_permissions_venue_owner, 17_venue_event_guests_*, 19_venue_event_dashboard_*, desktop.
Follow-ups/risks: the per-table detail rows in the over-capacity warning and "Last change by the client" are not built; the status column still shows "Not Sent". Phase 29b is the client side.
Next: Phase 29b — the client side (#13, #14, #15 client, #16).
```

```text
2026-11-28 — Phase 29b (V2.2) — The client side: the venue/client switcher in the demo (#23, brought forward from Phase 31), the client's My Events with "Managed by" (#13), Event Settings with the venue's details as text (#14), Event Layout with seating only (#16), and the lead's own team on Permissions (#15, D121).
Validation: lint, typecheck, format, build; unit tests 1716 passed; the venue Playwright tests (desktop and phone, EN/HE/PT accessibility, including the client's pages) against a local venues dev server, 102 passed.
Mockups reviewed: 13_client_venue_event_card, 14_client_event_settings, 15_event_permissions_client_lead/editor, 16_client_event_layout_*, 23_demo_venue_switcher_*, desktop.
Follow-ups/risks: the client's personal events (e.g. "Dana's 30th Birthday" in #23) aren't in the demo; the RSVP page language isn't on the client's Event Settings (it stays on RSVP). The backend is Phase 33+.
Next: Phase 30 — changes that affect the client (#20; #21).
```

```text
2026-11-28 — Phase 30 (V2.2) — Changes that affect the client (#20, #21; D114 revised, D122): fewer chairs keep guests seated and mark the table over capacity; deleting a table unseats its guests; both need "I understand" and may carry a note. The client gets an "Action needed" notice (bell, Dashboard, Layout) that stays until the seating is fixed; date/address/maximum changes are normal notices.
Validation: lint, typecheck, format, build; unit tests 1737 passed; the venue Playwright tests (desktop and phone, EN/HE/PT accessibility, the new warning and banner) against a local venues dev server, 104 passed. A bell crash with venues off was caught by the full suite and fixed before the PR.
Mockups reviewed: 20_venue_delete_table_warning_*, desktop.
Follow-ups/risks: the "Action needed" email (mockup #25, to design) waits for the backend and the email provider (O-H1).
Next: Phase 31 — demo entry and landing (#22, #24).
```

```text
2026-11-28 — Phase 31 (V2.2) — Demo entry and landing (#22, #24): with venues on, Try Demo asks which demo (both open the same sample data; the choice is where it starts), and the landing page has a "For Venues" section with Try the Venue Demo. Venue demo persistence, reset, no-network and isolation tests.
Validation: lint, typecheck, format, build; unit tests 1747 passed; the venue Playwright tests (desktop and phone, including the landing page and the dialog, signed out) against a local venues dev server, 108 passed. The suite caught the sign-in/sign-up demo links passing a click to enterDemo; fixed.
Mockups reviewed: 22_demo_choose_*, 24_landing_page_venues_*, desktop and phone.
Follow-ups/risks: "Demo Mode · Venue" on the badge is not shown (one demo holds both); the sample cards in #22 are worded without named events, which differ by market.
Next: Phase 32 — demo review and release (owner clicks through EN/HE/PT, desktop and phone).

2026-11-29 — Phase 31 fix — The owner found "I own a venue" landing on Page not found: a demo left in the client's view (#23) after Log out came back as the client, who has no venue. Entering the demo now starts again as the demo user.
Validation: lint, typecheck; unit tests 1748 passed (a new test fails without the fix); reproduced and checked in a browser against the local venues server.

2026-11-29 — Demo: Super User removed (D124) — Super User is internal; the demo's Simulated role offers Owner, Admin and Viewer only, refuses Super User, and a demo saved with it goes back to the user's own role. Super User is experienced with a real account (`npm run super-user`). Tests of what a Super User sees now start from a Super User account.
Validation: see the pull request.

2026-12-02 — Phase 32 — Owner approved the demo; `v2_ui_demo` merged into `main` (PR #55). Venues turned on for the Netlify demo in `netlify.toml`. Checking that build in a browser found a bug: "View as Dana Levi" in the banner on a venue's page showed Page not found (the switch removed the page, and the button with it, before it could open the client's event). The switch now opens the destination first.
Validation: lint, typecheck, format; unit tests 1750 passed; the venue Playwright tests (desktop and phone) 108 passed against a local venues server, and the changed test fails without the fix; the Netlify-style build checked in a browser (For Venues, I own a venue, the switch).
Next: check the live demo after Netlify deploys; then the backend phases (33–45).

2026-12-04 — Phase 33 (V2.2 backend) — Phase 32 finished: the live Netlify demo checked with venues on (2026-12-03). Backend phases 33–45 written into this plan. The server's permission split: the 19 checks of the earlier single EDIT use the specific actions, and EDIT is removed from the shared rules (both copies). `VENUES_ENABLED` on the server, off by default, with `VenuesEnabledGuard` for the venue routes to come and `venues` in `/api/system/features`. `v2_backend` created; the Tests workflow runs on pull requests into it (PR #59, which also stops the test run on the Version workflow's own pull requests).
Validation: backend lint, typecheck; unit tests 809 passed, coverage 96%; integration tests 306 passed (including the role matrix) against the local database; frontend typecheck and the domain and service tests 1134 passed.
Follow-ups/risks: the refusal of a past event's update now names the part being changed (EDIT_EVENT_SCHEDULE or EDIT_EVENT_SETTINGS) instead of EDIT; nothing in the frontend reads it.
Next: Phase 34 — the database migration.

2026-12-04 — Phase 34 (V2.2 backend) — The venues migration (`20261204160124_venues`, D125): 14 new tables and 5 new types, with the database's own checks (ranges like the event's, a link used exactly when it has a time of use, no lead invitation, notes up to 300 characters) and references (a venue's event only in its own space; a space with events can't be deleted). No existing table is altered. One shared list of tables (`test/tables.ts`) for the tests and the contract seed, with a test that it holds every table.
Validation: backend lint, typecheck; unit tests 809 passed; integration tests 310 passed against the local database, including the migration test on today's data and on an empty database; the migration test fails when the migration adds a column to Event or changes a guest (checked by hand, then removed); `prisma migrate diff` shows the schema and the migrations match.
Follow-ups/risks: one client lead per event is the application's rule (Phase 38), not the database's. Venue name and address are read live from the venue and space, not copied to the event; the event keeps its own location.
Next: Phase 35 — the venue workspace and team.

2026-12-04 — Phase 34b (V2.2 backend) — Connecting groundwork, so each phase from 35 on connects its screens: `apiVenues.ts` for real accounts (`VITE_VENUES_ENABLED`), answering as a server without venues until each phase connects its operations; the venue contract (`venuesContract.ts`) with its first area (the workspace), passing on the demo and switched off on the API until Phase 35; the contract seed loads the demo's venues; the venue rules shared with the server; `npm run create-venue` with `--sample`; README "Try venues with real accounts".
Validation: frontend lint, typecheck, format; unit tests 1760 passed (the venue contract on the demo, `apiVenues`, new tests of the venue rules' limits, objects and notices, shared with the server); `npm run test:api` 65 passed with the venues seeded before each test, the venue area skipped there; backend lint, typecheck, format; unit and integration tests 1163 passed with coverage 95.97 / 89.67 / 97.51 / 96.09, above every minimum; `npm run create-venue` checked by hand.
Follow-ups/risks: the venue contract holds the workspace area only; each phase adds its own area from the demo's venue tests.
Next: Phase 35 — the venue workspace and team.

2026-12-05 — Phase 34c — Password standard (D126): 12 to 200 characters, no required mix, common and leaked passwords (NCSC list, 1,197 of 12+ characters), repetitions, straight runs and the person's name or email name refused, on the pages and the server from the shared rules; a reset checks the account's own name and leaves the link usable after a refusal. Show password on Sign Up, Sign In and Reset Password; texts in EN/HE/PT. Google sign-in and two-factor sign-in added to future features.
Validation: frontend lint, typecheck; unit tests 1768 passed; backend unit tests and the integration tests passed (the reset refusals included); Playwright entry, email and real-account tests (desktop, phone, email) 53 passed locally.
Follow-ups/risks: the tests now find the password field by `/^Password/`, since "Show password" is also labelled.
Next: Phase 35 — the venue workspace and team.

2026-12-05 — Phase 35 (V2.2 backend) — The venue workspace and team on the server (`backend/src/venues/`: `VenueAccessService`, `VenuesService`, `VenuesController` behind `VenuesEnabledGuard`): the user's venues, a venue, its settings (Owner), its team (members Owners first then by name, pending invitations), invite (an existing account joins at once; otherwise a pending invitation, accepted at sign-up or email verification), resend, cancel, change role, remove; the team emails in EN/HE/PT (D127). Connected in the frontend (`apiVenues.ts`); a venue's spaces and events lists are empty until their phases. The demo's invite now also adds an existing account at once, and both say which happened. Phase 34c's CI finished green.
Validation: backend lint, typecheck; unit and email template tests; venue integration tests 14 passed (switch off, signed out, other venue, unknown and malformed ids, Manager vs Owner, settings, invitations and their emails, joining at verification, roles); frontend unit tests 1769 passed; `npm run test:api` 73 passed with the `workspace` area on the real API; Playwright `real-venues.spec.ts` (real account: switcher, team, invitations, settings, another venue not found) on desktop and phone; the full Playwright suite locally, 640 passed; backend unit and integration tests 1180 passed, coverage 96.13 / 89.94 / 97.67 / 96.24.
Follow-ups/risks: the last Owner can't be reached through the API (only an Owner changes roles, never their own), so its rule is checked in the domain tests only.
Next: Phase 36 — spaces and layout templates.

2026-12-05 — Phase 35b (V2.2 backend) — Super User privacy (D128): `SUPER_USER` event role (an Owner's powers, no personal details; members keep their own role), enforced on the server (`authorizePersonal`, `guestFor`, the dashboard, the seating list, the full guest list now on `EXPORT_GUESTS`) and in the demo provider; read-only venues; a client viewer downloads the full guest list. Screens: role name and icon, Guests without phones with a note, Messages hidden and locked. Decided with the owner: D129 (cancelling and leaving, Phase 37b) and D130 (location required, Phase 35c); import with tables in future features.
Validation: shared rule tests both sides; backend unit and integration tests 1131 passed, coverage 96.2 / 90.25 / 97.69 / 96.31, including the role matrix with the new Super User column and `super-user.e2e-spec.ts` (checked to fail when phones leak); frontend unit tests 1716 passed; `npm run test:api` 73 passed; the full Playwright suite, 640 passed.
Follow-ups/risks: a Super User on venue-managed events (read-only, no personal details) is enforced on the server with the venue split (Phase 39).
Next: Phase 35c — an event's location is required.

2026-12-06 — Phase 35c — An event's location is required (D130): `validateEventInput` refuses a blank location; the create dialog and Event Settings mark it required with its message (EN/HE/PT, the translators' hint kept without "Optional"); a duplicate copies the original's. The system Super User (D131): `npm run super-user` with `--create --name` and `--link`, its logic in `auth/super-user-command.ts`. Locally: the app on 5173 runs from `v2_backend` with venues on, connected to the backend on 3000 and the Docker database.
Validation: frontend unit tests 1720 passed; backend unit and integration tests 1140 passed, coverage 96.46 / 90.38 / 97.44 / 96.57, including the command's full flow (create, set the password with the link, sign in, the link used once); the full Playwright suite, 640 passed (4 tests that create events through the dialog first failed without a location and were given one).
Follow-ups/risks: events saved before D130 may have no location; they keep it empty until next saved, when it is asked for.
Next: Phase 36 — spaces and layout templates.

2026-12-06 — Phase 36 (V2.2 backend) — Spaces and layout templates on the server (`SpacesService`, `SpacesController` behind `VenuesEnabledGuard`; stored records turned into the shared shapes in `venue-records.ts`, with the venue's event summaries for the space pages), connected in the frontend (`apiVenues.ts`). The `spaces` area of the venue contract runs on the demo and the API. Decided with the owner: becoming a venue (D132, Phase 37c); a free month then a subscription in future features.
Validation: backend venue integration tests 18 passed (spaces with a photo kept, replaced and removed; unique names; templates with tables, the plan, a stale save refused, a copy with its own picture; Manager allowed, Super User read-only, other venues and malformed ids not found); `npm run test:api` 77 passed; frontend API tests checked against the server's API description; Playwright `real-venues.spec.ts` 6 passed (a space and a layout built with a real account, kept after a reload); full suites: backend 1144 (coverage 96.39 / 90.08 / 97.56 / 96.49), frontend 1725, Playwright 642.
Follow-ups/risks: removing a template's table reads the template again, since the HTTP helper ignores a DELETE's answer.
Next: Phase 37 — create a venue event.
```
