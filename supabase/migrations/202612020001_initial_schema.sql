-- Love is a small thing — Initial Schema & Row-Level Security (v1)
-- Covers all 13 core tables in SPEC.md + solo->active transactional merge RPC.

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. Core Identity & Couple Tables
-- ============================================================================

create table if not exists public.users_profile (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  nickname text not null default '',
  avatar_key text,
  birthday date,
  email_reminders_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.couples (
  id uuid primary key default gen_random_uuid(),
  name text not null default '',
  anniversary_date date,
  cover_key text,
  invite_code text unique,
  invite_expires_at timestamptz,
  status text not null default 'solo'
    check (status in ('solo', 'active', 'unpair_pending', 'archived')),
  unpair_requested_by uuid references auth.users (id) on delete set null,
  unpair_effective_at timestamptz,
  archive_expires_at timestamptz,
  plan_tier text not null default 'free'
    check (plan_tier in ('free', 'pro')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.couple_members (
  couple_id uuid not null references public.couples (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'partner')),
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  primary key (couple_id, user_id)
);

-- At most one active couple membership per user at a time
create unique index if not exists idx_couple_members_one_active_per_user
  on public.couple_members (user_id)
  where left_at is null;

create index if not exists idx_couple_members_couple_active
  on public.couple_members (couple_id)
  where left_at is null;

-- ============================================================================
-- 2. Pillar 1: Personal Handbooks & Partner Notes
-- ============================================================================

create table if not exists public.personal_handbooks (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  allergies jsonb not null default '[]'::jsonb,
  favorite_foods jsonb not null default '[]'::jsonb,
  favorite_drinks jsonb not null default '[]'::jsonb,
  dislikes jsonb not null default '[]'::jsonb,
  hobbies jsonb not null default '[]'::jsonb,
  addresses jsonb not null default '[]'::jsonb,
  sizes jsonb not null default '{}'::jsonb,
  custom_fields jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  unique (couple_id, user_id)
);

create table if not exists public.partner_notes (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade,
  category text not null default 'other'
    check (category in ('gift_idea', 'small_habit', 'food_drink', 'other')),
  title text not null,
  content text not null default '',
  is_secret boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_partner_notes_couple
  on public.partner_notes (couple_id, created_at desc);

-- ============================================================================
-- 3. Pillar 3: Date Plans, Bucket List & Milestones (before memories FK)
-- ============================================================================

create table if not exists public.date_plans (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete cascade,
  title text not null,
  scheduled_at timestamptz,
  city text not null default '',
  latitude double precision,
  longitude double precision,
  location_name text not null default '',
  location_url text not null default '',
  notes text not null default '',
  itinerary jsonb not null default '[]'::jsonb,
  checklist jsonb not null default '[]'::jsonb,
  weather_snapshot jsonb,
  status text not null default 'proposed'
    check (status in ('proposed', 'confirmed', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_date_plans_couple_schedule
  on public.date_plans (couple_id, scheduled_at asc);

create table if not exists public.bucket_list_items (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete cascade,
  title text not null,
  category text not null default 'other'
    check (category in ('food', 'outing', 'travel', 'at_home', 'other')),
  notes text not null default '',
  location_url text not null default '',
  is_done boolean not null default false,
  linked_date_plan_id uuid references public.date_plans (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  title text not null,
  milestone_date date not null,
  is_recurring_yearly boolean not null default true,
  reminder_days_before integer[] not null default array[3, 0],
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 4. Pillar 2: Memories Timeline, Photos, Reactions & Comments
-- ============================================================================

create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade,
  title text not null default '',
  content text not null default '',
  memory_date date not null default current_date,
  mood text not null default '',
  location_name text not null default '',
  location_url text not null default '',
  is_private boolean not null default false,
  source_date_plan_id uuid references public.date_plans (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_memories_couple_date
  on public.memories (couple_id, memory_date desc, created_at desc);

create table if not exists public.memory_photos (
  id uuid primary key default gen_random_uuid(),
  memory_id uuid not null references public.memories (id) on delete cascade,
  couple_id uuid not null references public.couples (id) on delete cascade,
  uploader_id uuid not null references auth.users (id) on delete cascade,
  r2_key text not null unique,
  width integer,
  height integer,
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 1500000),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_memory_photos_memory
  on public.memory_photos (memory_id, sort_order asc);

create table if not exists public.memory_reactions (
  memory_id uuid not null references public.memories (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  emoji text not null default 'heart',
  created_at timestamptz not null default now(),
  primary key (memory_id, user_id)
);

create table if not exists public.memory_comments (
  id uuid primary key default gen_random_uuid(),
  memory_id uuid not null references public.memories (id) on delete cascade,
  couple_id uuid not null references public.couples (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade,
  content text not null check (char_length(trim(content)) > 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_memory_comments_memory
  on public.memory_comments (memory_id, created_at asc);

create table if not exists public.visited_places (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete cascade,
  name text not null,
  category text not null default 'food'
    check (category in ('food', 'cafe', 'outing', 'travel')),
  address text not null default '',
  latitude double precision,
  longitude double precision,
  visited_date date,
  rating integer check (rating between 1 and 5),
  note text not null default '',
  photo_key text,
  linked_memory_id uuid references public.memories (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_visited_places_couple_date
  on public.visited_places (couple_id, visited_date desc, created_at desc);

create table if not exists public.couple_messages (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  sender_id uuid not null references auth.users (id) on delete cascade,
  message_type text not null default 'text'
    check (message_type in ('text', 'photo', 'miss_you')),
  content text not null default '',
  photo_key text,
  created_at timestamptz not null default now()
);

create index if not exists idx_couple_messages_couple_created
  on public.couple_messages (couple_id, created_at desc);

-- ============================================================================
-- 5. Email Notification Deduplication Logs
-- ============================================================================

create table if not exists public.email_notification_logs (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  event_type text not null,
  ref_id uuid not null,
  sent_for_date date not null,
  sent_at timestamptz not null default now(),
  unique (user_id, event_type, ref_id, sent_for_date)
);

-- ============================================================================
-- 6. RLS Helper Functions
-- ============================================================================

create or replace function public.is_couple_member(target_couple_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.couple_members cm
    where cm.couple_id = target_couple_id
      and cm.user_id = auth.uid()
      and cm.left_at is null
  );
$$;

create or replace function public.is_couple_writable(target_couple_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.couple_members cm
    join public.couples c on c.id = cm.couple_id
    where cm.couple_id = target_couple_id
      and cm.user_id = auth.uid()
      and cm.left_at is null
      and c.status in ('solo', 'active', 'unpair_pending')
  );
$$;

create or replace function public.can_view_memory(target_memory_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.memories m
    where m.id = target_memory_id
      and public.is_couple_member(m.couple_id)
      and (m.is_private = false or m.author_id = auth.uid())
  );
$$;

-- ============================================================================
-- 7. Enable Row-Level Security & Policies
-- ============================================================================

alter table public.users_profile enable row level security;
alter table public.couples enable row level security;
alter table public.couple_members enable row level security;
alter table public.personal_handbooks enable row level security;
alter table public.partner_notes enable row level security;
alter table public.date_plans enable row level security;
alter table public.bucket_list_items enable row level security;
alter table public.milestones enable row level security;
alter table public.memories enable row level security;
alter table public.memory_photos enable row level security;
alter table public.memory_reactions enable row level security;
alter table public.memory_comments enable row level security;
alter table public.visited_places enable row level security;
alter table public.couple_messages enable row level security;
alter table public.email_notification_logs enable row level security;

-- users_profile
create policy "users_profile_select_self_or_partner"
  on public.users_profile for select
  using (
    id = auth.uid()
    or exists (
      select 1
      from public.couple_members me
      join public.couple_members partner
        on partner.couple_id = me.couple_id
      where me.user_id = auth.uid()
        and me.left_at is null
        and partner.user_id = users_profile.id
        and partner.left_at is null
    )
  );

create policy "users_profile_insert_self"
  on public.users_profile for insert
  with check (id = auth.uid());

create policy "users_profile_update_self"
  on public.users_profile for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- couples
create policy "couples_select_member"
  on public.couples for select
  using (public.is_couple_member(id));

create policy "couples_update_member"
  on public.couples for update
  using (public.is_couple_writable(id))
  with check (public.is_couple_writable(id));

-- couple_members
create policy "couple_members_select_same_couple"
  on public.couple_members for select
  using (public.is_couple_member(couple_id));

-- personal_handbooks (self writes, both couple members read)
create policy "personal_handbooks_select_member"
  on public.personal_handbooks for select
  using (public.is_couple_member(couple_id));

create policy "personal_handbooks_insert_self"
  on public.personal_handbooks for insert
  with check (
    user_id = auth.uid()
    and public.is_couple_writable(couple_id)
  );

create policy "personal_handbooks_update_self"
  on public.personal_handbooks for update
  using (
    user_id = auth.uid()
    and public.is_couple_writable(couple_id)
  )
  with check (
    user_id = auth.uid()
    and public.is_couple_writable(couple_id)
  );

-- partner_notes (strict is_secret isolation)
create policy "partner_notes_select_visible"
  on public.partner_notes for select
  using (
    public.is_couple_member(couple_id)
    and (is_secret = false or author_id = auth.uid())
  );

create policy "partner_notes_insert_author"
  on public.partner_notes for insert
  with check (
    author_id = auth.uid()
    and public.is_couple_writable(couple_id)
  );

create policy "partner_notes_update_author"
  on public.partner_notes for update
  using (
    author_id = auth.uid()
    and public.is_couple_writable(couple_id)
  )
  with check (
    author_id = auth.uid()
    and public.is_couple_writable(couple_id)
  );

create policy "partner_notes_delete_author"
  on public.partner_notes for delete
  using (
    author_id = auth.uid()
    and public.is_couple_writable(couple_id)
  );

-- memories (strict is_private isolation)
create policy "memories_select_visible"
  on public.memories for select
  using (
    public.is_couple_member(couple_id)
    and (is_private = false or author_id = auth.uid())
  );

create policy "memories_insert_author"
  on public.memories for insert
  with check (
    author_id = auth.uid()
    and public.is_couple_writable(couple_id)
  );

create policy "memories_update_author"
  on public.memories for update
  using (
    author_id = auth.uid()
    and public.is_couple_writable(couple_id)
  )
  with check (
    author_id = auth.uid()
    and public.is_couple_writable(couple_id)
  );

create policy "memories_delete_author"
  on public.memories for delete
  using (
    author_id = auth.uid()
    and public.is_couple_writable(couple_id)
  );

-- memory_photos (inherits memory visibility)
create policy "memory_photos_select_visible"
  on public.memory_photos for select
  using (public.can_view_memory(memory_id));

create policy "memory_photos_insert_uploader"
  on public.memory_photos for insert
  with check (
    uploader_id = auth.uid()
    and public.is_couple_writable(couple_id)
    and public.can_view_memory(memory_id)
  );

create policy "memory_photos_delete_uploader"
  on public.memory_photos for delete
  using (
    uploader_id = auth.uid()
    and public.is_couple_writable(couple_id)
  );

-- memory_reactions & memory_comments (shared memories only)
create policy "memory_reactions_select_shared"
  on public.memory_reactions for select
  using (
    exists (
      select 1 from public.memories m
      where m.id = memory_reactions.memory_id
        and m.is_private = false
        and public.is_couple_member(m.couple_id)
    )
  );

create policy "memory_reactions_write_self"
  on public.memory_reactions for all
  using (
    user_id = auth.uid()
    and exists (
      select 1 from public.memories m
      where m.id = memory_reactions.memory_id
        and m.is_private = false
        and public.is_couple_writable(m.couple_id)
    )
  )
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.memories m
      where m.id = memory_reactions.memory_id
        and m.is_private = false
        and public.is_couple_writable(m.couple_id)
    )
  );

create policy "memory_comments_select_shared"
  on public.memory_comments for select
  using (
    exists (
      select 1 from public.memories m
      where m.id = memory_comments.memory_id
        and m.is_private = false
        and public.is_couple_member(m.couple_id)
    )
  );

create policy "memory_comments_insert_author"
  on public.memory_comments for insert
  with check (
    author_id = auth.uid()
    and public.is_couple_writable(couple_id)
    and exists (
      select 1 from public.memories m
      where m.id = memory_comments.memory_id
        and m.couple_id = memory_comments.couple_id
        and m.is_private = false
    )
  );

create policy "memory_comments_delete_author"
  on public.memory_comments for delete
  using (
    author_id = auth.uid()
    and public.is_couple_writable(couple_id)
  );

-- date_plans, bucket_list_items, milestones
create policy "date_plans_select_member"
  on public.date_plans for select
  using (public.is_couple_member(couple_id));

create policy "date_plans_write_member"
  on public.date_plans for all
  using (public.is_couple_writable(couple_id))
  with check (public.is_couple_writable(couple_id));

create policy "bucket_list_select_member"
  on public.bucket_list_items for select
  using (public.is_couple_member(couple_id));

create policy "bucket_list_write_member"
  on public.bucket_list_items for all
  using (public.is_couple_writable(couple_id))
  with check (public.is_couple_writable(couple_id));

create policy "milestones_select_member"
  on public.milestones for select
  using (public.is_couple_member(couple_id));

create policy "milestones_write_member"
  on public.milestones for all
  using (public.is_couple_writable(couple_id))
  with check (public.is_couple_writable(couple_id));

create policy "visited_places_select_member"
  on public.visited_places for select
  using (public.is_couple_member(couple_id));

create policy "visited_places_write_member"
  on public.visited_places for all
  using (public.is_couple_writable(couple_id))
  with check (public.is_couple_writable(couple_id));

create policy "couple_messages_select_member"
  on public.couple_messages for select
  using (public.is_couple_member(couple_id));

create policy "couple_messages_insert_sender"
  on public.couple_messages for insert
  with check (
    sender_id = auth.uid()
    and public.is_couple_writable(couple_id)
  );

-- email_notification_logs: service role only (no client access)
create policy "email_logs_deny_client"
  on public.email_notification_logs for select
  using (false);

-- ============================================================================
-- 8. Transactional RPC: Join Couple + Solo-to-Active Data Merge
-- ============================================================================

create or replace function public.join_couple_with_merge(p_invite_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_target_couple public.couples%rowtype;
  v_target_member_count integer;
  v_current_couple_id uuid;
  v_current_couple_status text;
  v_current_anniversary date;
begin
  if v_user_id is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  select * into v_target_couple
  from public.couples
  where invite_code = upper(trim(p_invite_code))
    and (invite_expires_at is null or invite_expires_at > now())
  for update;

  if not found then
    raise exception 'INVITE_NOT_FOUND_OR_EXPIRED';
  end if;

  if v_target_couple.status <> 'solo' then
    raise exception 'COUPLE_NOT_JOINABLE';
  end if;

  select count(*) into v_target_member_count
  from public.couple_members
  where couple_id = v_target_couple.id
    and left_at is null;

  if v_target_member_count >= 2 then
    raise exception 'COUPLE_FULL';
  end if;

  -- Check joining user's current membership
  select cm.couple_id, c.status, c.anniversary_date
    into v_current_couple_id, v_current_couple_status, v_current_anniversary
  from public.couple_members cm
  join public.couples c on c.id = cm.couple_id
  where cm.user_id = v_user_id
    and cm.left_at is null
  for update;

  if v_current_couple_id = v_target_couple.id then
    raise exception 'ALREADY_IN_THIS_COUPLE';
  end if;

  if v_current_couple_id is not null and v_current_couple_status <> 'solo' then
    raise exception 'USER_ALREADY_PAIRED';
  end if;

  -- Migrate user's existing solo data into target couple before switching membership
  if v_current_couple_id is not null and v_current_couple_status = 'solo' then
    update public.personal_handbooks
      set couple_id = v_target_couple.id
      where couple_id = v_current_couple_id and user_id = v_user_id;

    update public.partner_notes
      set couple_id = v_target_couple.id
      where couple_id = v_current_couple_id and author_id = v_user_id;

    update public.memories
      set couple_id = v_target_couple.id
      where couple_id = v_current_couple_id and author_id = v_user_id;

    update public.memory_photos
      set couple_id = v_target_couple.id
      where couple_id = v_current_couple_id;

    update public.date_plans
      set couple_id = v_target_couple.id
      where couple_id = v_current_couple_id;

    update public.bucket_list_items
      set couple_id = v_target_couple.id
      where couple_id = v_current_couple_id;

    update public.milestones
      set couple_id = v_target_couple.id
      where couple_id = v_current_couple_id;

    update public.visited_places
      set couple_id = v_target_couple.id
      where couple_id = v_current_couple_id;

    update public.couple_messages
      set couple_id = v_target_couple.id
      where couple_id = v_current_couple_id;

    delete from public.couple_members
      where couple_id = v_current_couple_id and user_id = v_user_id;

    delete from public.couples
      where id = v_current_couple_id;
  end if;

  insert into public.couple_members (couple_id, user_id, role)
  values (v_target_couple.id, v_user_id, 'partner');

  update public.couples
  set
    status = 'active',
    invite_code = null,
    invite_expires_at = null,
    anniversary_date = coalesce(anniversary_date, v_current_anniversary),
    updated_at = now()
  where id = v_target_couple.id;

  return v_target_couple.id;
end;
$$;
