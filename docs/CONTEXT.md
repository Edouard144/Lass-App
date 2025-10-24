# LassTime - CONTEXT.md

## Overview

LassTime is a comprehensive web application designed for students and teachers to collaborate, study, and manage class activities in one centralized platform. The app functions around **class groups**, where all activities including flashcards, homework, tutoring, polls, and timetables are performed within the group context.

The core goal of LassTime is to enhance learning efficiency, streamline class management, and foster peer collaboration.

## Key Features

1. **Class / Group Creation**

   * Users can create class groups, provide a description, select subject/category, and upload an optional image/icon.
   * Invite members via email, username, or invite link.
   * Roles: Admin/Teacher (manage class, post content) and Member/Student (participate).

2. **Flashcards & Quiz Mode**

   * Students create decks and cards for each subject.
   * Quiz mode allows self-testing with progress tracking.
   * Decks can be shared with the class.

3. **Homework Tracker**

   * Teachers/admins post homework with title, description, due date, and attachments.
   * Students submit work or mark it as completed.
   * Automatic reminders and status tracking.

4. **Peer Tutoring / Help Requests**

   * Students can list topics they are proficient in and request help.
   * Requests are visible to classmates, and tutors can respond.

5. **Polls & Voting**

   * Create quick polls for class decisions, events, or feedback.
   * Members vote and results are displayed in real-time.

6. **Expense Splitter**

   * Manage shared expenses like printing, projects, or group activities.
   * Tracks contributions and outstanding balances.

7. **Daily Motivation**

   * Push daily motivational quotes, study tips, or mini-puzzles to students.

8. **Exam Countdown & Timetable**

   * Countdown timers for upcoming exams.
   * Teachers/admins can create and post timetables, study schedules, and events within the class group.

9. **Notifications & Reminders**

   * Real-time alerts for homework, polls, tutoring requests, deadlines, and exams.

10. **Chat / Comment System**

    * Class-wide discussions for each feature (homework, flashcards, polls, etc.).

11. **AI Assistance (DeepSeek)**

    * Smart suggestions for flashcards, homework help, and quizzes.
    * Summarizes notes and recommends study strategies.

## Tech Stack

* **Frontend:** React + TypeScript

  * Uses **Chakra UI** for clean, modern, and responsive design.
  * React Router for navigation between class groups and features.

* **Backend / Database:** Supabase

  * Provides Postgres database, authentication, and real-time updates.
  * Handles storage of class data, flashcards, homework, polls, and chat messages.

* **AI / Processing:** DeepSeek

  * Integrated for content suggestions, flashcard generation, and study recommendations.

* **Hosting / Deployment:**

  * Can be hosted on Vercel, Netlify, or any platform supporting React + Supabase.

## How it Works

1. Users **sign up/login** and optionally connect as teacher/admin.
2. **Create or join class groups** to access features.
3. Within each class group, users can:

   * Post or study flashcards.
   * Track and submit homework.
   * Request or offer peer tutoring.
   * Participate in polls and vote.
   * Track shared expenses.
   * Receive daily motivation.
   * View exam countdowns and timetables.
4. **Notifications** keep users updated on deadlines and new posts.
5. **AI Assistance** provides suggestions and content to enhance learning.

LassTime centralizes all classroom activities in one platform, making class management, studying, and collaboration seamless and engaging.


## Database Schema (Supabase / Postgres)

Notes:

- Authentication uses Supabase Auth; `auth.users` holds primary user identities. The app stores additional profile fields in `public.profiles` keyed by `auth.users.id`.
- Use Supabase Storage buckets for file uploads; tables reference files by `storage_path` (text) and optional `content_type`.
- All timestamps are `timestamptz` and default to `now()`.

```sql
-- Enable helpful extensions
create extension if not exists "uuid-ossp";
create extension if not exists pgcrypto;

-- USERS & PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  full_name text,
  avatar_url text,
  bio text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end; $$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated
before update on public.profiles
for each row execute procedure public.set_updated_at();

-- GROUPS (CLASSES)
create table if not exists public.groups (
  id uuid primary key default uuid_generate_v4(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  subject text,
  image_url text,
  invite_code text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_groups_updated on public.groups;
create trigger trg_groups_updated
before update on public.groups
for each row execute procedure public.set_updated_at();

-- GROUP MEMBERS
create type public.group_role as enum ('admin', 'teacher', 'student');

create table if not exists public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.group_role not null default 'student',
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

-- FLASHCARDS
create table if not exists public.flashcard_decks (
  id uuid primary key default uuid_generate_v4(),
  group_id uuid not null references public.groups(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  is_shared boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_flashcard_decks_updated on public.flashcard_decks;
create trigger trg_flashcard_decks_updated
before update on public.flashcard_decks
for each row execute procedure public.set_updated_at();

create table if not exists public.flashcards (
  id uuid primary key default uuid_generate_v4(),
  deck_id uuid not null references public.flashcard_decks(id) on delete cascade,
  front text not null,
  back text not null,
  hint text,
  difficulty smallint check (difficulty between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_flashcards_updated on public.flashcards;
create trigger trg_flashcards_updated
before update on public.flashcards
for each row execute procedure public.set_updated_at();

-- QUIZ PROGRESS
create table if not exists public.quiz_progress (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  deck_id uuid not null references public.flashcard_decks(id) on delete cascade,
  correct_count integer not null default 0,
  incorrect_count integer not null default 0,
  last_reviewed_at timestamptz,
  unique (user_id, deck_id)
);

-- HOMEWORK
create table if not exists public.homework (
  id uuid primary key default uuid_generate_v4(),
  group_id uuid not null references public.groups(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  due_at timestamptz,
  attachment_path text,
  attachment_type text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_homework_updated on public.homework;
create trigger trg_homework_updated
before update on public.homework
for each row execute procedure public.set_updated_at();

create type public.submission_status as enum ('submitted', 'completed', 'late');

create table if not exists public.homework_submissions (
  id uuid primary key default uuid_generate_v4(),
  homework_id uuid not null references public.homework(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  notes text,
  submission_path text,
  submission_type text,
  status public.submission_status not null default 'submitted',
  submitted_at timestamptz not null default now(),
  graded_score numeric(5,2),
  graded_at timestamptz,
  unique (homework_id, student_id)
);

-- TUTORING / HELP
create table if not exists public.tutoring_topics (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null,
  description text,
  proficiency smallint check (proficiency between 1 and 5),
  created_at timestamptz not null default now()
);

create type public.help_request_status as enum ('open', 'claimed', 'resolved', 'cancelled');

create table if not exists public.help_requests (
  id uuid primary key default uuid_generate_v4(),
  group_id uuid not null references public.groups(id) on delete cascade,
  requester_id uuid not null references auth.users(id) on delete cascade,
  subject text not null,
  question text not null,
  status public.help_request_status not null default 'open',
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists public.help_responses (
  id uuid primary key default uuid_generate_v4(),
  request_id uuid not null references public.help_requests(id) on delete cascade,
  responder_id uuid not null references auth.users(id) on delete cascade,
  message text not null,
  created_at timestamptz not null default now()
);

-- POLLS
create table if not exists public.polls (
  id uuid primary key default uuid_generate_v4(),
  group_id uuid not null references public.groups(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  question text not null,
  closes_at timestamptz,
  is_multiple boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.poll_options (
  id uuid primary key default uuid_generate_v4(),
  poll_id uuid not null references public.polls(id) on delete cascade,
  label text not null,
  position integer not null default 0
);

create table if not exists public.poll_votes (
  id uuid primary key default uuid_generate_v4(),
  poll_id uuid not null references public.polls(id) on delete cascade,
  option_id uuid not null references public.poll_options(id) on delete cascade,
  voter_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (poll_id, option_id, voter_id)
);

-- EXPENSES
create type public.expense_status as enum ('open', 'settled', 'cancelled');

create table if not exists public.expenses (
  id uuid primary key default uuid_generate_v4(),
  group_id uuid not null references public.groups(id) on delete cascade,
  payer_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  amount numeric(12,2) not null check (amount >= 0),
  status public.expense_status not null default 'open',
  created_at timestamptz not null default now()
);

create table if not exists public.expense_shares (
  id uuid primary key default uuid_generate_v4(),
  expense_id uuid not null references public.expenses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  share_amount numeric(12,2) not null check (share_amount >= 0),
  is_settled boolean not null default false
);

-- DAILY MOTIVATION
create table if not exists public.motivations (
  id uuid primary key default uuid_generate_v4(),
  text text not null,
  author text,
  created_at timestamptz not null default now(),
  is_active boolean not null default true
);

-- EXAMS & TIMETABLE
create table if not exists public.exams (
  id uuid primary key default uuid_generate_v4(),
  group_id uuid not null references public.groups(id) on delete cascade,
  title text not null,
  exam_at timestamptz not null,
  location text,
  created_at timestamptz not null default now()
);

create table if not exists public.timetable_events (
  id uuid primary key default uuid_generate_v4(),
  group_id uuid not null references public.groups(id) on delete cascade,
  title text not null,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  location text,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

-- COMMENTS / DISCUSSIONS (per feature)
create type public.comment_context as enum ('homework', 'flashcard_deck', 'poll', 'expense', 'help_request');

create table if not exists public.comments (
  id uuid primary key default uuid_generate_v4(),
  group_id uuid not null references public.groups(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  context_type public.comment_context not null,
  context_id uuid not null,
  message text not null,
  created_at timestamptz not null default now()
);

-- SIMPLE NOTIFICATIONS
create type public.notification_type as enum (
  'homework_due','poll_created','tutoring_request','expense_updated','exam_soon','comment'
);

create table if not exists public.notifications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type public.notification_type not null,
  payload jsonb not null default '{}'::jsonb,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- AI LOGS (optional)
create table if not exists public.ai_suggestions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete set null,
  group_id uuid references public.groups(id) on delete set null,
  feature text not null, -- e.g., 'flashcards', 'homework'
  prompt text,
  response jsonb,
  created_at timestamptz not null default now()
);

-- RLS: Enable and define per-table policies in Supabase dashboard or SQL (examples)
alter table public.profiles enable row level security;
create policy profiles_select on public.profiles
  for select using (true);
create policy profiles_update_self on public.profiles
  for update using (auth.uid() = id);

alter table public.groups enable row level security;
create policy groups_select on public.groups for select using (
  exists (select 1 from public.group_members gm where gm.group_id = id and gm.user_id = auth.uid())
);
create policy groups_insert on public.groups for insert with check (owner_id = auth.uid());
create policy groups_update_owner on public.groups for update using (owner_id = auth.uid());

alter table public.group_members enable row level security;
create policy members_select on public.group_members for select using (
  user_id = auth.uid() or exists (
    select 1 from public.group_members gm
    where gm.group_id = group_members.group_id and gm.user_id = auth.uid()
  )
);
create policy members_insert on public.group_members for insert with check (user_id = auth.uid());

-- Repeat enabling RLS and adding appropriate policies for remaining tables based on your access needs.
```

## Suggested Folder Structure (React + TypeScript + Supabase)

```text
LassApp/
  docs/
    CONTEXT.md
  web/
    package.json
    tsconfig.json
    vite.config.ts            # or next.config.js if using Next.js
    public/
      favicon.ico
    src/
      main.tsx
      app/
        routes/              # route definitions
        providers/
      components/
        common/
        layout/
      features/
        groups/
          api/
          components/
          hooks/
          pages/
          types/
        flashcards/
        homework/
        tutoring/
        polls/
        expenses/
        motivation/
        exams/
        timetable/
        notifications/
        comments/
      hooks/
      lib/
        supabaseClient.ts
        date.ts
        storage.ts
      services/
        notifications.ts
        ai.ts                 # DeepSeek integration helpers
      store/
        index.ts
        slices/
      styles/
        theme.ts              # Chakra UI theme
        globals.css
      assets/
      types/
        api.ts
        models.ts
  supabase/
    migrations/              # generated SQL migrations (optional)
    functions/               # edge functions (optional)
      send-reminders/
        index.ts
  scripts/
    seed.ts                  # optional seeding script
  .env.example
```

Notes:

- Keep each feature self-contained under `web/src/features/<feature>` with `api`, `components`, `hooks`, and `types` to promote modularity.
- Place shared utilities in `web/src/lib` and global UI in `web/src/components/common`.
- Use `supabase/functions` for background tasks like reminders or AI preprocessing.


## Step-by-Step Build Guide

This plan delivers LassTime in small, testable milestones. Complete each milestone before moving on.

### Milestone 0 — Supabase Setup (backend foundation)

- Create a Supabase project and copy `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- Run the SQL in "Database Schema" above in the SQL editor.
- Create storage buckets:

  ```sql
  select storage.create_bucket('avatars', public:=true);
  select storage.create_bucket('attachments', public:=false);
  ```

- Enable RLS on all tables and verify policies compile.

Exit criteria:

- All tables created, RLS enabled, buckets exist.

### Milestone 1 — Frontend Scaffold (Vite + Chakra + Supabase)

- Create app scaffold in `web/` using Vite React + TS.
- Install dependencies: Chakra UI, React Router, Supabase JS.
- Add `web/.env` with Supabase keys.
- Create `web/src/lib/supabaseClient.ts` and wrap app with `ChakraProvider`.
- Add base routes: `/login`, `/app` (protected shell), `NotFound`.

Exit criteria:

- App runs locally, shows base layout and routes.

### Milestone 2 — Auth Flow

- Email/password sign-up + sign-in using Supabase Auth.
- Session persistence and protected routes (`/app/*`).
- Profile onboarding page to set `username`, `full_name`, and `avatar` upload.

Exit criteria:

- Can create account, sign in/out, and update profile.

### Milestone 3 — Groups (Classes)

- Pages: Groups list, Create group, Join via invite code, Group detail.
- API: CRUD for `groups`, membership management via `group_members`.
- Show members with role badges. Owner can promote to `teacher`.

Exit criteria:

- Users can create/join groups and see group home.

### Milestone 4 — Flashcards

- Deck CRUD scoped to group. Card CRUD in deck.
- Quiz mode with progress tracked in `quiz_progress`.
- Toggle deck sharing inside the group.

Exit criteria:

- Decks, cards, and quiz progress work for a user in a group.

### Milestone 5 — Homework

- Homework list + detail per group; create homework (teacher/admin only).
- Submissions by students with file upload to `attachments` bucket.
- Status and due-date indicators; teacher grading fields (score, graded_at).

Exit criteria:

- Teachers post homework; students submit; statuses visible.

### Milestone 6 — Tutoring / Help Requests

- Students post help requests; classmates respond.
- Optional: user `tutoring_topics` directory with proficiencies.

Exit criteria:

- Requests can be created, responded to, and resolved.

### Milestone 7 — Polls & Voting (Realtime)

- Create polls with options; vote (single/multi).
- Realtime updates on votes using Supabase Realtime.

Exit criteria:

- Votes update live across clients.

### Milestone 8 — Expenses

- Create expenses, split among members, track settlements.

Exit criteria:

- Balances per member visible; shares can be marked settled.

### Milestone 9 — Motivation, Exams & Timetable

- Daily motivation feed (from `motivations`).
- Exam countdowns and group timetable events.

Exit criteria:

- Users see upcoming exams and class schedule.

### Milestone 10 — Comments & Notifications

- Comment threads attached to features (homework, decks, polls, etc.).
- Basic notifications list; mark as read. Optional realtime channel.

Exit criteria:

- Users receive notifications and comment on items.

### Milestone 11 — AI Assistance (DeepSeek)

- Helpers in `services/ai.ts` to request suggestions.
- Use AI for draft flashcards and study tips.

Exit criteria:

- Users can generate suggested flashcards or tips.

### Milestone 12 — Deployment

- Deploy frontend to Vercel/Netlify; configure env vars.
- Supabase project protections, backups, and access control reviewed.

Exit criteria:

- Public URL live; key flows verified end-to-end.


