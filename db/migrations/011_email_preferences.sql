-- Opt-in notification email ----------------------------------------------------
-- Email used to go out automatically for urgent tasks only. Now each person
-- chooses, per event and for any priority. Off by default.

alter table user_preferences
  add column email_on_assigned boolean not null default false,
  add column email_on_comment boolean not null default false;
