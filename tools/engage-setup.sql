-- 카이로스 소식 좋아요·댓글 (Supabase SQL Editor에서 한 번 실행)
-- 좋아요: 누가 눌렀는지는 숨기고 개수만 보여 줌. 댓글: approved=true(관리자 승인)인 것만 공개.

create table if not exists public.news_likes (
  id bigint generated always as identity primary key,
  slug text not null check (char_length(slug) between 1 and 120),
  client_id text not null check (char_length(client_id) between 8 and 64),
  created_at timestamptz not null default now(),
  unique (slug, client_id)
);

create table if not exists public.news_comments (
  id bigint generated always as identity primary key,
  slug text not null check (char_length(slug) between 1 and 120),
  name text not null check (char_length(btrim(name)) between 1 and 30),
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists news_comments_slug_idx on public.news_comments (slug, created_at);

-- Supabase 기본 권한(모두 허용)을 먼저 거두고, 필요한 것만 다시 줌
revoke all on public.news_likes from anon, authenticated;
revoke all on public.news_comments from anon, authenticated;

alter table public.news_likes enable row level security;
alter table public.news_comments enable row level security;

-- 방문자는 승인된 댓글만 읽고, 새 댓글은 '미승인' 상태로만 쓸 수 있음
drop policy if exists "read approved comments" on public.news_comments;
create policy "read approved comments" on public.news_comments
  for select to anon using (approved = true);
drop policy if exists "add unapproved comments" on public.news_comments;
create policy "add unapproved comments" on public.news_comments
  for insert to anon with check (approved = false);
grant select (id, slug, name, body, created_at, approved) on public.news_comments to anon;
grant insert (slug, name, body) on public.news_comments to anon;
-- news_likes는 정책 없음 → 방문자가 직접 읽거나 쓸 수 없고 아래 함수로만 다룸

create or replace function public.news_like_state(p_slug text, p_client text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'count', (select count(*) from news_likes where slug = p_slug),
    'liked', exists(select 1 from news_likes where slug = p_slug and client_id = p_client));
$$;

create or replace function public.news_like_toggle(p_slug text, p_client text)
returns json language plpgsql security definer set search_path = public as $$
begin
  if char_length(p_slug) not between 1 and 120 or char_length(p_client) not between 8 and 64 then
    raise exception 'bad input';
  end if;
  if exists(select 1 from news_likes where slug = p_slug and client_id = p_client) then
    delete from news_likes where slug = p_slug and client_id = p_client;
  else
    insert into news_likes (slug, client_id) values (p_slug, p_client);
  end if;
  return news_like_state(p_slug, p_client);
end;
$$;

revoke all on function public.news_like_state(text, text) from public;
revoke all on function public.news_like_toggle(text, text) from public;
grant execute on function public.news_like_state(text, text) to anon;
grant execute on function public.news_like_toggle(text, text) to anon;
