begin;

create schema renff_private;
revoke all on schema renff_private from public;
grant usage on schema renff_private to anon, authenticated;

create type public.renff_message_snapshot as (
  id bigint,
  parent_id bigint,
  reply_to text,
  nickname text,
  body text,
  published_at timestamptz
);

create table public.renff_messages (
  id bigint generated always as identity primary key,
  thread text not null check (thread ~ '^(guestbook|post:[a-z0-9][a-z0-9-]{0,119})$'),
  parent_id bigint references public.renff_messages (id) on delete set null,
  nickname text not null check (char_length(nickname) between 1 and 40),
  body text not null check (char_length(body) between 1 and 1800),
  published_at timestamptz not null default now()
);

create index renff_messages_thread_id_idx on public.renff_messages (thread, id desc);
create index renff_messages_published_at_idx on public.renff_messages (published_at);

create table public.renff_message_contacts (
  message_id bigint primary key references public.renff_messages (id) on delete cascade,
  contact text not null check (char_length(contact) between 1 and 160)
);

alter table public.renff_messages enable row level security;
alter table public.renff_message_contacts enable row level security;

-- The Project dashboard is the owner's moderation interface.
-- Browser roles can only call the two narrowly scoped functions below.
revoke all on table public.renff_messages, public.renff_message_contacts from public, anon, authenticated, service_role;
revoke all on sequence public.renff_messages_id_seq from public, anon, authenticated, service_role;

create function renff_private.renff_list_messages(p_thread text, p_before bigint default null)
returns setof public.renff_message_snapshot
language sql
stable
security definer
set search_path = ''
as $$
  select message.id, message.parent_id, parent.nickname, message.nickname, message.body, message.published_at
  from public.renff_messages as message
  left join public.renff_messages as parent on parent.id = message.parent_id
  where message.thread = p_thread and (p_before is null or message.id < p_before)
  order by message.id desc
  limit 31;
$$;

create function renff_private.renff_post_message(
  p_thread text,
  p_nickname text,
  p_body text,
  p_parent_id bigint default null,
  p_contact text default null
)
returns setof public.renff_message_snapshot
language plpgsql
security definer
set search_path = ''
as $$
declare
  message public.renff_messages;
  parent_nickname text;
  trimmed_nickname text := nullif(btrim(p_nickname, E' \t\n\r'), '');
  trimmed_body text := btrim(p_body, E' \t\n\r');
  trimmed_contact text := nullif(btrim(p_contact), '');
begin
  if p_thread is null or p_thread !~ '^(guestbook|post:[a-z0-9][a-z0-9-]{0,119})$'
     or trimmed_body is null or char_length(trimmed_body) not between 1 and 1800
     or trimmed_nickname is null or char_length(trimmed_nickname) > 40
     or char_length(trimmed_contact) > 160 then
    raise sqlstate 'PT400' using message = 'Invalid message';
  end if;

  -- Serialize the short limit check and insert so bursts cannot bypass it.
  perform pg_advisory_xact_lock(173950421);
  if (select count(*) from public.renff_messages
      where renff_messages.published_at > now() - interval '1 minute') >= 40 then
    raise sqlstate 'PT429' using message = 'Too many messages';
  end if;

  if exists (
    select 1 from public.renff_messages as recent
    where recent.thread = p_thread and recent.nickname = trimmed_nickname
      and recent.body = trimmed_body and recent.parent_id is not distinct from p_parent_id
      and recent.published_at > now() - interval '2 minutes'
  ) then
    raise sqlstate 'PT409' using message = 'Duplicate message';
  end if;

  if p_parent_id is not null then
    select parent.nickname into parent_nickname
    from public.renff_messages as parent
    where parent.id = p_parent_id and parent.thread = p_thread
    for key share;
    if not found then
      raise sqlstate 'PT404' using message = 'Reply target unavailable';
    end if;
  end if;

  insert into public.renff_messages (thread, parent_id, nickname, body)
  values (p_thread, p_parent_id, trimmed_nickname, trimmed_body)
  returning * into message;

  if trimmed_contact is not null then
    insert into public.renff_message_contacts (message_id, contact)
    values (message.id, trimmed_contact);
  end if;

  return query select message.id, message.parent_id, parent_nickname,
    message.nickname, message.body, message.published_at;
end;
$$;

create function public.renff_list_messages(p_thread text, p_before bigint default null)
returns setof public.renff_message_snapshot
language sql
stable
security invoker
set search_path = ''
as $$
  select * from renff_private.renff_list_messages(p_thread, p_before);
$$;

create function public.renff_post_message(
  p_thread text,
  p_nickname text,
  p_body text,
  p_parent_id bigint default null,
  p_contact text default null
)
returns setof public.renff_message_snapshot
language sql
security invoker
set search_path = ''
as $$
  select * from renff_private.renff_post_message(p_thread, p_nickname, p_body, p_parent_id, p_contact);
$$;

revoke all on function renff_private.renff_list_messages(text, bigint) from public, anon, authenticated, service_role;
revoke all on function renff_private.renff_post_message(text, text, text, bigint, text) from public, anon, authenticated, service_role;
grant execute on function renff_private.renff_list_messages(text, bigint) to anon, authenticated;
grant execute on function renff_private.renff_post_message(text, text, text, bigint, text) to anon, authenticated;

revoke all on function public.renff_list_messages(text, bigint) from public, anon, authenticated, service_role;
revoke all on function public.renff_post_message(text, text, text, bigint, text) from public, anon, authenticated, service_role;
grant execute on function public.renff_list_messages(text, bigint) to anon, authenticated;
grant execute on function public.renff_post_message(text, text, text, bigint, text) to anon, authenticated;

commit;
