-- MyStory — Supabase migration
-- Run this once in your Supabase project: Dashboard → SQL Editor → New query

-- ── stories table ─────────────────────────────────────────────────────────────

create table if not exists public.stories (
    -- Primary key — Supabase auto-generates a UUID v4
    id              uuid primary key default gen_random_uuid(),

    -- Timestamp — set automatically on insert, never updated
    saved_at        timestamptz not null default now(),

    -- Metadata columns (used by list_stories for lightweight summaries)
    title           text        not null,
    hero_names      text[]      not null,
    age_group       text        not null check (age_group in ('פעוט', 'ילד', 'גדול')),
    page_count      smallint    not null check (page_count between 1 and 10),

    -- Cover image: base64 data URL of page 1 — can be large (~200 KB), nullable
    cover_image_url text,

    -- Full serialised payloads (JSONB for indexing/querying if needed later)
    story_data      jsonb       not null,
    images_data     jsonb       not null
);

-- ── Indexes ───────────────────────────────────────────────────────────────────

-- list_stories orders by saved_at desc — this index makes it fast
create index if not exists stories_saved_at_idx on public.stories (saved_at desc);

-- ── Row-Level Security ────────────────────────────────────────────────────────
-- The backend calls Supabase with the service key (bypasses RLS automatically).
-- Enable RLS so anonymous/public keys cannot read or write stories directly.

alter table public.stories enable row level security;

-- No policies are added here — service key bypasses RLS, so the backend works.
-- If you later add user auth, add policies per user here.
