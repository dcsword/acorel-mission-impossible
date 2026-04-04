-- Enable UUID generation
create extension if not exists "uuid-ossp";

-- Games table
create table games (
  id                uuid default uuid_generate_v4() primary key,
  room_code         text not null unique,
  status            text not null default 'lobby'
                      check (status in ('lobby','question','reveal','leaderboard','finished')),
  current_question  integer not null default 0,
  timer_end         bigint default 0,
  admin_id          uuid,
  questions         jsonb not null default '[]',
  created_at        timestamptz default now()
);

-- Players table
create table players (
  id          uuid default uuid_generate_v4() primary key,
  game_id     uuid not null references games(id) on delete cascade,
  nickname    text not null,
  score       integer not null default 0,
  answer      integer not null default -1,
  is_admin    boolean not null default false,
  is_online   boolean not null default true,
  created_at  timestamptz default now()
);

-- Indexes
create index idx_games_room_code on games (room_code);
create index idx_players_game_id on players (game_id);

-- Foreign key: admin_id references a player
alter table games add constraint fk_games_admin
  foreign key (admin_id) references players(id) on delete set null;

-- Atomic score update RPC
create or replace function update_scores(p_game_id uuid, p_correct_answer integer, p_points integer)
returns void as $$
begin
  update players set score = score + p_points
  where game_id = p_game_id and answer = p_correct_answer;
end;
$$ language plpgsql security definer;
