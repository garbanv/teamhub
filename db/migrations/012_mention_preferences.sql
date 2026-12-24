-- Mention notifications ------------------------------------------------------
-- A separate email and push choice for "someone mentions me", for any task
-- priority. Off by default like the other events, but people who already get
-- comment notifications start with mentions on too.

alter table user_preferences
  add column push_on_mention boolean not null default false,
  add column email_on_mention boolean not null default false;

update user_preferences
set push_on_mention = push_on_comment,
    email_on_mention = email_on_comment
where push_on_comment or email_on_comment;
