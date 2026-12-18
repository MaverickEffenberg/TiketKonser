create table if not exists public.comments (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
    author_name text not null check (char_length(btrim(author_name)) between 1 and 80),
    body text not null check (char_length(btrim(body)) between 1 and 2000),
    created_at timestamptz not null default now()
);

create index if not exists comments_created_at_idx
    on public.comments (created_at desc);

alter table public.comments enable row level security;
alter table public.comments replica identity full;

revoke all on public.comments from anon, authenticated;
grant select on public.comments to anon, authenticated;
grant insert (body), update (body), delete on public.comments to authenticated;

create or replace function public.set_comment_author_name()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
    display_name text;
    email_name text;
begin
    display_name := nullif(btrim(auth.jwt() -> 'user_metadata' ->> 'display_name'), '');
    email_name := nullif(split_part(coalesce(auth.jwt() ->> 'email', ''), '@', 1), '');
    new.author_name := left(coalesce(display_name, email_name, 'Pendengar'), 80);

    return new;
end;
$$;

drop trigger if exists set_comment_author_name on public.comments;
create trigger set_comment_author_name
    before insert on public.comments
    for each row
    execute function public.set_comment_author_name();

drop policy if exists "Comments are visible to everyone" on public.comments;
create policy "Comments are visible to everyone"
    on public.comments
    for select
    to anon, authenticated
    using (true);

drop policy if exists "Signed-in users can create their own comments" on public.comments;
create policy "Signed-in users can create their own comments"
    on public.comments
    for insert
    to authenticated
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own comments" on public.comments;
create policy "Users can update their own comments"
    on public.comments
    for update
    to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own comments" on public.comments;
create policy "Users can delete their own comments"
    on public.comments
    for delete
    to authenticated
    using ((select auth.uid()) = user_id);

do $$
begin
    if not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = 'comments'
    ) then
        alter publication supabase_realtime add table public.comments;
    end if;
end;
$$;
