-- «24» онлайн: Supabase → SQL Editor ішінде бір рет іске қосыңыз.
create table if not exists rooms(code text primary key, host uuid not null, status text not null default 'lobby', created_at timestamptz not null default now());
create table if not exists room_players(room_code text not null references rooms(code) on delete cascade, user_id uuid not null, nick text not null, avatar text default '', seat int not null, primary key(room_code,user_id));
create table if not exists room_state(room_code text primary key references rooms(code) on delete cascade, state jsonb not null, seq int not null default 1, updated_at timestamptz not null default now());
create table if not exists room_views(room_code text not null references rooms(code) on delete cascade, user_id uuid not null, view jsonb not null, seq int not null, primary key(room_code,user_id));

alter table rooms enable row level security;
alter table room_players enable row level security;
alter table room_state enable row level security;   -- саясат жоқ: клиент оқи алмайды (құпия карталар осында)
alter table room_views enable row level security;

create or replace function is_member(c text) returns boolean language sql security definer set search_path=public as
$$ select exists(select 1 from room_players where room_code=c and user_id=auth.uid()) $$;

create policy rooms_sel on rooms for select to authenticated using (is_member(code));
create policy players_sel on room_players for select to authenticated using (is_member(room_code));
create policy views_sel on room_views for select to authenticated using (user_id=auth.uid());

alter publication supabase_realtime add table room_views, room_players;
alter table room_views replica identity full;
alter table room_players replica identity full;
