-- Web push notifications -----------------------------------------------------
-- Off by default: people opt in per event type on their preferences page, and
-- per device by allowing notifications in the browser.

alter table user_preferences
  add column push_on_assigned boolean not null default false,
  add column push_on_comment boolean not null default false;

create table push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references "user" ("id") on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

create index push_subscriptions_user_idx on push_subscriptions (user_id);
