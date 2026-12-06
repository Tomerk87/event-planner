# Future features

Everything that has been considered and left out of the MVP, to be developed later. Nothing here is built or scheduled unless it is moved into a phase of `PLAN.md`; the language reviews by native speakers are the exception, tracked in Phases 17 and 21.

Keep this file current: whenever a feature is left out of the MVP — by a scope decision, or because a mockup shows something that will not be built now — add it here in the same change. When a feature is brought into scope, remove it from this file and add it to `docs/PRD.md` and `PLAN.md`.

## Event Layout

| Feature | Notes | Source |
|---|---|---|
| Editing the floor plan on a phone | Phones show the plan in View mode only; moving tables needs a larger screen (D100). | Owner decision 2026-10-16 |
| Print / Export to PDF | The floor plan, with the tables and the parties seated at each, printed or saved as a PDF for the venue. A first step could be a print layout used through the browser's own "Save as PDF"; a PDF made by the application needs a renderer on the server. | Owner request 2026-10-16 |
| Moving the floor picture | The picture stays centred; it has Transparency, Zoom and Rotate only (D100). Left/right and up/down position could be added beside them. | Owner request 2026-10-16 |
| Undo in the floor-plan editor | Changes are kept until Save Layout or dropped with Cancel; single steps cannot be undone. | Phase 20, 2026-10-16 |
| Per-seat assignment | Assigning attendees to individual chairs. | PRD §17; `PLAN.md` backlog |
| Splitting a party across tables | In the MVP a guest's whole party sits at one table. | PRD §11.2, §17 |
| Table summary export | One row per table: Table Number, Capacity, Assigned, Remaining. The MVP exports the seating list only. | PRD §11.3 before 2026-10-13; owner decision 2026-10-13 (D70) |
| Adding several tables at once | For example ten tables of twelve chairs in one step. In the MVP tables are added one at a time. | Owner decision 2026-10-13 (D71) |
| Table names | A name beside the table number ("Family"), as drawn in `event_layout.png`. | Mockup; owner decision 2026-10-13 (D52) |

## Guests and RSVP

| Feature | Notes | Source |
|---|---|---|
| Individual attendee records | Names or details for each person in a party. In the MVP attendees are only counted. | PRD §17 |
| Guest-specific RSVP URLs | One link per guest. The MVP has one shared link per event. | PRD §17 |
| Translating organizer-written RSVP texts | A guest can switch the public RSVP page between English, Hebrew and Portuguese, but the welcome and response messages are shown as the organizer wrote them. Translating them, or letting the organizer write each in every language, is not built. | Owner decision 2026-10-13 |
| More guest-facing languages | Languages beyond English, Hebrew and Brazilian Portuguese, such as Spanish (owner, 2026-10-16). A language needs its texts file, its emails, its import column names and a review sheet; its market may get its own demo sample events and phone rules (D103). | PRD §17; owner 2026-10-16 |
| Choosing which details the phone guest cards show | On a phone the guest cards always show the same details; the column chooser applies to the desktop table only. | Owner decision 2026-10-13 |
| Country selector for a phone number | A searchable country list in Add and Edit Guest, in import (per file) and on the public RSVP form, for a guest from a country other than the event's. | Owner decision 2026-10-13 |
| More phone countries | Each event reads local numbers as Israel's or Brazil's (D103). Another country needs its rules for local numbers and how they are shown; a phone-number library would cover every country at once. | Owner decision 2026-10-16 (D103) |
| Switching the RSVP page off, or replacing its link | The page is active until the event starts and its link never changes. | Owner decision 2026-10-13 (D64) |
| Calendar entry that follows the event | The Google Calendar action keeps its own date and time once set; it does not move when the event's date is changed. | Owner decision 2026-10-13 (D60) |
| Add to Group on a phone | Selecting several guests exists only in the desktop table. | Owner decision 2026-10-13 (D66) |
| Configurable RSVP deadline | Closing RSVP earlier than the event start. | PRD §17; `PLAN.md` backlog |
| Proving phone ownership on the RSVP page | A code sent by SMS or WhatsApp before an answer is saved, so nobody can answer for a guest whose number they know. Needs a paid messaging provider. The MVP limits submissions per address and per phone instead. | Owner decision 2026-10-14 (D2) |
| CAPTCHA on the RSVP page | A check against automated submissions. Not needed while the rate limits hold. | Owner decision 2026-10-14 (D2) |

## Messaging

| Feature | Notes | Source |
|---|---|---|
| Emailing guests their invitation | Sending a guest the invitation by email, as the WhatsApp send does, with the same counting; the natural channel for business events (see Event types under Event management). The email provider exists since Phase 17 (D88), and the email design is set (D93). | Owner decision 2026-10-15 |
| WhatsApp Business API sending | Sending from the system, rather than opening WhatsApp for the organizer to send. | PRD §17 |
| Bulk sending | Sending to many guests in one action. | PRD §17 |
| Automated reminders | Scheduled follow-ups to guests who have not responded. | PRD §17 |
| Delivery, read and failure tracking | The MVP records only that a send was initiated. | PRD §7.1, §17 |
| Dragging the RSVP picture | Moving the background picture by dragging it in the preview and zooming with a pinch or the mouse wheel, on top of the Additional Options sliders (D96). | Owner request 2026-10-15 |
| Variables as chips inside the editor | The mockup draws each variable as a highlighted chip within the message text. In the MVP the editor is a plain text box. | Mockup `whatsapp_message.png`; Phase 8 |
| Test message to a saved number | Send Test Message opens WhatsApp with no recipient. Keeping the organizer's own number for one-click tests is not built. | Owner decision 2026-10-13 |

## Event management

| Feature | Notes | Source |
|---|---|---|
| Budget | Sidebar entry shown in two mockups. No requirements written. | Mockups `event_layout.png`, `permissions.png`; PRD §17; owner decision 2026-10-12 |
| Vendors | Sidebar entry shown in two mockups. No requirements written. | Same |
| Timeline | Sidebar entry shown in two mockups. No requirements written. | Mockups `event_layout.png`, `permissions.png`; owner decision 2026-10-12 |
| Photo Sharing | Sidebar entry shown in two mockups. No requirements written. | Same |
| Payments and full event-production management | | PRD §17 |
| Reusable event templates | | PRD §17 |
| Exact event location with Google | Suggestions from Google while typing are built (D104) and fill the location as text. Storing the chosen place's id and coordinates, for exact Maps and Waze links and a small map on the RSVP page, is not built. | Owner request 2026-10-15; suggestions built 2026-10-17 |
| Event types: personal and business | Each event gets a type. Personal events are weddings, birthdays and the like, as today. Business events are run for companies, where guests are usually invited by email rather than WhatsApp (see "Emailing guests their invitation" under Messaging). What the type changes beyond the invitation channel (texts, RSVP fields, defaults, cover) has no requirements yet. | Owner request 2026-10-15 |
| Duplicating an event with its guest list | In the MVP a duplicate copies the event's details, RSVP settings, message template and tables, without guests. | Owner decision 2026-10-12 |
| Recoverable event deletion | Restoring a deleted event within a period. In the MVP deletion is permanent. | Owner decision 2026-10-12 |

## Account and application shell

| Feature | Notes | Source |
|---|---|---|
| More notifications | The bell is built (D95) for access, roles and unknown RSVP answers. Not built: other triggers (each RSVP answer, invitations sent, event changes by others), choosing which notices to get, and sending them by email or as phone push notices. | Owner decision 2026-10-15 |
| Profile page | Sidebar entry on the homepage mockup. No requirements written. | Mockup `homepage.png`; owner decision 2026-10-12 |
| Account settings | Sidebar entry on the homepage mockup. No requirements written. | Mockup `homepage.png`; owner decision 2026-10-12 |
| "How it works" section | A header link on the landing page mockup with no matching section. | Mockups `landing_page.png`; Phase 4 plan approved 2026-10-13 |
| Account management | Changing one's name, email or password from the application. No requirements written. (Forgot password by email was built in Phase 17, D88.) | Phase 4 plan approved 2026-10-13 |
| Help, Privacy and Terms pages | The email mockup's footer links to them; they are left out of the emails until the pages exist (D93). Terms and Privacy are needed before real users. | Mockup `event_collaboration_email.png`; 2026-10-15 |
| Venue trial and subscription | An approved venue is active for a free month (or so), then needs a paid subscription to stay active. To decide: pricing and payment provider, and what an inactive venue may still do (suggested: keep its data and open its events, but create no new events and invite no clients). | Owner decision 2026-12-06 (D132) |
| Import with tables | A guest file with a "Table" column (as the guest list download writes it) creates the tables and seats the guests: the way a client who planned elsewhere, or who left a venue, brings their seating along. Only guests who confirmed can be seated, so the others are listed. | Owner decision 2026-12-05 (D129) |
| Sign in with Google | Google sign-in beside email and password (Facebook later, if asked for: Meta's app review is slow and its email may be missing or unverified). Estimated about 2.5 days, plus the Privacy and Terms pages Google requires (about 0.5 day). Rules: one account per email; a Google sign-in, whose email Google has verified, opens the existing account of that email rather than a second one; an account made only with Google has no usable password and can set one with Forgot password; a password account whose email was never verified is taken over by the verified Google sign-in and its password cleared, so someone who signed up with another person's email keeps no way in. Stored in a new table linking an account to its Google identity; the accounts table is unchanged. Needs a Google Cloud project with an OAuth consent screen, and the live site's domain (O-H1) to go live. | Owner decision 2026-12-05 |
| Two-factor sign-in | A second step at sign-in (an authenticator app or an emailed code). With it, NIST allows 8-character passwords; without it, the 12-character minimum stays (D126). Required first for Super Users, who reach every event and venue (D131). | 2026-12-05 |
| Super User activity log | What each Super User did, when and on which event or venue, for accountability (D128, D131). | 2026-12-06 |
| Editable system settings page | Changing the email settings from the System page. The page is read-only by design: settings and secrets stay in the server configuration. | Owner decision 2026-10-15 (D91) |
| Dedicated tablet layouts | In the MVP only desktop and phone layouts are designed and verified; a tablet gets whichever fits its width. | PRD header and §13; owner decision 2026-10-12 |

## Permissions

| Feature | Notes | Source |
|---|---|---|
| Expiry of invitations | A pending invitation stays until it is used or cancelled. (Invitation emails and resending them were built in Phase 17 and are sent when email is on, D90.) | Owner decision 2026-10-13 (D4) |
| Assigning Super User in the interface | Database only in the MVP (`npm run super-user` in `backend/`). | PRD §3.2 |
| A demo event the demo user does not belong to | To show Super User access without a membership; covered by automated tests only. | Owner decision 2026-10-13 (P8) |

## Quality and review

| Item | Notes | Source |
|---|---|---|
| Review of the Hebrew texts by a Hebrew speaker | All Hebrew texts were written by the coding agent. The owner chose a side-by-side sheet (2026-10-15): `docs/hebrew-review.xlsx`, written by `npm run hebrew-review` in `frontend/`. Corrections are applied when the owner returns it. Tracked in `PLAN.md` Phase 17. | Owner decisions 2026-10-13 (D74) and 2026-10-15 |
| Review of the Portuguese texts by a Brazilian | All Portuguese texts, including the emails, were written by the coding agent. A Brazilian the owner knows reviews them in `docs/portuguese-review.xlsx`, written by `npm run translation-review -- pt` in `frontend/`. Corrections are applied when the sheet comes back. Tracked in `PLAN.md` Phase 21. | Owner decision 2026-10-16 (D103) |
| Checking that an uploaded picture is a real image | The server accepts a JPEG or PNG data address without reading the file's own signature. It always serves it as an image with `nosniff`, so a browser never runs it; checking the content is hardening for later. | Phase 17 security review |
| Design-system showcase page | The `/showcase` gallery of shared components was removed from the application. | Owner decision 2026-10-13 (D73) |

## Deployment and operations

| Item | Notes | Source |
|---|---|---|
| Content-Security-Policy | Nginx sends HSTS, `nosniff`, `Referrer-Policy` and `X-Frame-Options`, but no CSP: YouTube embeds, pictures as data addresses and the maps links need a policy written and tested with care. | Phase 18 (D101) |
| Images built by CI with a registry | Images are built on the developer's Mac and streamed to the server over SSH. A CI pipeline building and testing each commit and pushing to a registry (for example GitHub Container Registry or ECR) suits a team or several servers. | Phase 18 (D101) |
| Managed database and object storage | When one server is no longer enough: RDS (or another managed PostgreSQL) with automatic backups, and S3 for pictures behind the existing `ImageStorage` interface. Excluded from the POC (AGENTS.md). | Phase 18 (D101) |
| Structured (JSON) logs and monitoring | Logs are plain text with rotation; no alerting beyond the AWS budget emails. JSON logs, a log service and an uptime check come with real traffic. | Phase 18 (D101) |
| Custom MAIL FROM domain in SES | Emails pass DMARC through DKIM; a `mail.<domain>` MAIL FROM (an MX and an SPF record) would also align SPF. | Phase 18 (D101) |
| DNS in Route 53 | The domain's records are edited by hand at GoDaddy. Moving the nameservers to a Route 53 hosted zone (about $0.50 a month) would let SES add its records itself. | Phase 18 (D101) |
| Images for ordinary (x86) servers | The images are built for ARM (t4g). Another server type needs `--platform linux/amd64` or a multi-platform build. | Phase 18 (D101) |
| Hosting and email for the full site | Not decided (O-H1). Options: one server with Cloudflare in front, all on Cloudflare, AWS as documented, or another host; email through Resend, Amazon SES, Cloudflare or another SMTP provider. Comparison, costs and setup steps: `v2_plannings/HOSTING_PLAN.md`. Needed before the V2.2 backend is released. | Owner 2026-11-27 |

## Analytics and history

| Feature | Notes | Source |
|---|---|---|
| Advanced analytics | Beyond the Dashboard KPIs in PRD §10. | PRD §17 |
| Audit history | A record of who changed what. | PRD §17 |

## Demo Mode

| Feature | Notes | Source |
|---|---|---|
| Server-backed expiring demos | Only if browser-local Demo Mode proves insufficient. (The browser-local demo expires on its own since 2026-10-15: 3 days, or 12 hours without activity, D99.) | `PLAN.md` backlog |

## Venues (after V2.2)

V2.2 (PRD §20, D111–D118) brings venues, spaces and layout templates into scope. These parts are left out of it:

| Feature | Notes | Source |
|---|---|---|
| Venue Staff role | A third venue role that sees only the events assigned to it, for venues with bigger teams; needs "assign staff to events" screens and rules. Optional, built only if venues ask for it. | Owner 2026-11-26 (D112) |
| Layout template revisions | Draft → publish, with immutable versions. Not needed in V2.2, because every event gets its own copy (D111). | Owner 2026-11-26 (Q7) |
| Booking times and buffers | Reserved start and end with setup and cleanup times, and overlap checks across hours and time zones. V2.2 only warns about another event in the same space on the same day. | Owner 2026-11-26 (Q12) |
| Billing and subscriptions | Monthly or yearly plans, trial and grace periods, limits per plan, a payment provider. V2.2 is a pilot with venues set up by a script. | Owner 2026-11-26 (Q8) |
| Change-log viewer | A page listing venue and client changes to an event. V2.2 keeps a minimal record and notifies the client. | V2.2 proposal |
| Replacing a client lead | A controlled, logged handover of an event to a different lead after acceptance. | V2.2 proposal |
| Duplicating venue events | Copying a venue event, from its own layout copy or a fresh template. | V2.2 proposal |
| Linking a personal event to a venue | Moving an existing personal event under a venue, or between venues. | V2.2 proposal |
| Client leaving a venue | A support-assisted export and handover of the client's data when the relationship ends. | V2.2 proposal |
| Multi-space events | One event spread over several spaces. | V2.2 proposal |
| Day-of operations after the start | Venue edits once the event has started; V2.2 keeps the current read-only rule (Q9). | Owner 2026-11-26 |
| PDF seating export | Drawn as a format of the venue's seating export (mockup #17); see "Print / Export to PDF" under Event Layout. | Mockup #17 (D118) |
