# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

The app: Next.js 16, React 19, PostgreSQL, Better Auth, Tiptap, React Flow + Yjs (see README).
The marketing landing page: plain static HTML/CSS/JS in `src/index.html` with local image assets, so it can be moved to a separate repository and hosted on any static host.

## Users

Two audiences, weighted equally:

- **Teams who use it:** small product, design and agency teams that plan projects, track tasks and keep shared docs, and want one calm workspace instead of several tools.
- **The person who installs it:** a developer or technical lead who evaluates open-source software, reads the repo, and self-hosts it on a VPS, Coolify, or Docker.

## Product Purpose

TeamHub is an open-source, self-hosted team workspace that brings projects, tasks, docs and whiteboards into one keyboard-friendly app. Success: a team can run its day-to-day planning and documentation in TeamHub on infrastructure it controls.

## Positioning

A calm, keyboard-first workspace in the spirit of Linear and Notion, but MIT-licensed and self-hosted: one Docker image plus PostgreSQL, your data in your own database, no per-seat pricing, no vendor lock-in.

## Operating Context

- Used daily in the browser or as an installed PWA (desktop and mobile), in light or dark theme.
- Navigated heavily by keyboard: `⌘K` command palette, `C` to create a task, `⌥N` for a new doc page.
- Installed with `docker compose -f docker-compose.prod.yml up -d` on a VPS, or as a Dockerfile app in Coolify; migrations run automatically at startup.

## Capabilities and Constraints

Confirmed, shipped capabilities (from README and code):

- Workspaces with owner/admin/member roles; email-bound, single-use invite links.
- Projects with keys (`WEB-12` task IDs), custom per-project workflows and statuses, archive/restore.
- Tasks with rich-text descriptions, subtasks, related links, labels, priorities, due dates, multiple assignees.
- List, Board (drag-and-drop) and Timeline views; filters, sorting, private or shared saved views.
- Personal views: My Tasks, This Week, Overdue, Due Soon.
- Comments with `@` mentions, activity feed, follow/unfollow, in-app notifications.
- Opt-in email (SMTP outbox) and web push notifications per person.
- Docs: nested pages, block editor with slash menu, tables, checklists, images and file uploads, autosave, drag-to-reorder page tree.
- Whiteboards: infinite canvas with sticky notes, shapes, text, tables, link cards, images, frames and connectors; real-time collaboration via Yjs with presence cursors; PNG export.
- Command palette search across tasks, projects and docs; light/dark/system themes; responsive layout; installable PWA.
- Optional S3-compatible file storage; uploads default to PostgreSQL.
- Unit and access-control test suite in CI.

Not shipped (do not claim): chat, teamspaces/doc permissions, live co-editing of docs, integrations, a hosted/cloud version, mobile native apps.

## Brand Commitments

- Name: **TeamHub**. Tagline already used in the app: "A calmer place for team work"; footer line "Calm software for busy teams".
- Mark: rounded square with a coral → violet → indigo gradient (`#f97362` → `#8b7cf6` → `#4f46e5`) holding a white hexagon-and-nodes glyph (`app/icon.svg`, `components/logo.tsx`).
- Voice: calm, plain, precise; no hype.
- License: MIT. Repository: https://github.com/garbanv/teamhub

## Evidence on Hand

- Real app screens captured from the local demo seed (Northstar Studio workspace, fictional team). The older images in `docs/` predate the rename and show "Hub".
- No testimonials, customer logos, user counts, GitHub star counts, benchmarks, or press exist. Do not fabricate any.

## Product Principles

1. Calm over busy: fewer, clearer surfaces; nothing competes for attention.
2. Keyboard first, mouse friendly.
3. Own your data: self-hosted, open source, plain PostgreSQL.
4. One workspace for the work and the writing about the work.
5. Honest scope: say what exists today and what is on the roadmap.

## Accessibility & Inclusion

Target WCAG 2.1 AA. Respect `prefers-reduced-motion` and `prefers-color-scheme`.
