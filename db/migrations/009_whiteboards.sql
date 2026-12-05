-- Whiteboards: collaborative canvases. The board itself is a Yjs document
-- stored as a binary snapshot; content_text is a plain-text index for search.

create table whiteboards (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces (id) on delete cascade,
  title text not null default 'Untitled board' check (length(title) <= 200),
  icon text,
  ydoc bytea,
  content_text text not null default '',
  created_by text not null references "user" ("id") on delete restrict,
  last_edited_by text references "user" ("id") on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create index whiteboards_workspace_idx on whiteboards (workspace_id, updated_at desc);

create trigger whiteboards_set_updated_at
before update on whiteboards
for each row execute function hub_set_updated_at();

create index whiteboards_title_trgm_idx
  on whiteboards using gin (title gin_trgm_ops);
create index whiteboards_content_trgm_idx
  on whiteboards using gin (content_text gin_trgm_ops);
