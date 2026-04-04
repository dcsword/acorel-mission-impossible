# Database

This project uses Supabase (PostgreSQL) as its database. All tables, indexes, and functions are defined in [`supabase/schema.sql`](../supabase/schema.sql).

---

## Tables

### `games`

Stores one row per game room.

| Column | Type | Default | Description |
|--------|------|---------|-------------|
| `id` | `uuid` | `uuid_generate_v4()` | Primary key, auto-generated |
| `room_code` | `text` | — | Unique 5-character code players use to join (e.g. `A3KMW`) |
| `status` | `text` | `'lobby'` | Current game phase. One of: `lobby`, `question`, `reveal`, `leaderboard`, `finished` |
| `current_question` | `integer` | `0` | Index of the current question (0–29) |
| `timer_end` | `bigint` | `0` | Unix timestamp in milliseconds when the current question's timer expires |
| `admin_id` | `uuid` | `null` | Foreign key to `players.id` — the player who created the game |
| `questions` | `jsonb` | `'[]'` | Array of 30 question objects selected for this game |
| `created_at` | `timestamptz` | `now()` | When the game was created |

**Constraints:**
- `room_code` is `UNIQUE`
- `status` has a `CHECK` constraint limiting values to the 5 valid phases
- `admin_id` references `players.id` with `ON DELETE SET NULL`

**Indexes:**
- `idx_games_room_code` on `room_code` — used when players join by code

### `players`

Stores one row per player per game.

| Column | Type | Default | Description |
|--------|------|---------|-------------|
| `id` | `uuid` | `uuid_generate_v4()` | Primary key, auto-generated |
| `game_id` | `uuid` | — | Foreign key to `games.id` — which game this player belongs to |
| `nickname` | `text` | — | Player's display name (max 16 characters, enforced on client) |
| `score` | `integer` | `0` | Cumulative score for this game |
| `answer` | `integer` | `-1` | Player's answer for the current question. `-1` means no answer yet. `0`, `1`, or `2` for the three options |
| `is_admin` | `boolean` | `false` | `true` for the player who created the game (the host) |
| `is_online` | `boolean` | `true` | `false` when the player disconnects (set via Presence) |
| `created_at` | `timestamptz` | `now()` | When the player joined |

**Constraints:**
- `game_id` references `games.id` with `ON DELETE CASCADE` — deleting a game removes all its players

**Indexes:**
- `idx_players_game_id` on `game_id` — used in all player queries (fetch, update, subscribe)

---

## RPC Functions

### `update_scores(p_game_id, p_correct_answer, p_points)`

Atomically adds points to all players who answered correctly. This runs as a single database operation instead of updating each player individually from the client.

```sql
create or replace function update_scores(p_game_id uuid, p_correct_answer integer, p_points integer)
returns void as $$
begin
  update players set score = score + p_points
  where game_id = p_game_id and answer = p_correct_answer;
end;
$$ language plpgsql security definer;
```

**Parameters:**
- `p_game_id` — the game to update scores for
- `p_correct_answer` — the correct answer index (0, 1, or 2)
- `p_points` — points to award (10, 15, or 25 depending on difficulty)

**Why `security definer`:** Runs with the function owner's permissions, ensuring the score update succeeds regardless of RLS policies.

---

## Row Level Security (RLS)

RLS is **not currently enabled** on either table. This matches the original Firebase implementation which used open read/write rules.

If you want to add RLS in the future, consider these policies:

```sql
-- Allow anyone to read games
create policy "Games are viewable by everyone"
  on games for select using (true);

-- Allow anyone to insert games
create policy "Anyone can create a game"
  on games for insert with check (true);

-- Allow anyone to update games (needed for status changes, etc.)
create policy "Anyone can update games"
  on games for update using (true);

-- Similar open policies for players
create policy "Players are viewable by everyone"
  on players for select using (true);

create policy "Anyone can join a game"
  on players for insert with check (true);

create policy "Anyone can update players"
  on players for update using (true);

create policy "Anyone can delete players"
  on players for delete using (true);
```

---

## Realtime Configuration

Both tables must have Realtime replication enabled for the game to work.

### How to enable

1. Go to your Supabase dashboard
2. Navigate to **Database > Replication**
3. Find the `games` table and toggle replication **ON**
4. Find the `players` table and toggle replication **ON**

### What gets broadcast

- **games:** Every `UPDATE` to a game row is broadcast to subscribers. This drives game phase transitions (lobby → question → reveal → etc.)
- **players:** Every `INSERT`, `UPDATE`, and `DELETE` is broadcast. This drives the lobby player list, answer counts, and leaderboard updates.

---

## Complete Setup SQL

Copy and paste the following into the Supabase SQL Editor to set up the database from scratch. This is the same content as `supabase/schema.sql`:

```sql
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
```

After running this SQL, remember to **enable Realtime replication** for both tables (see above).

---

## Question Object Format

The `questions` column in the `games` table stores a JSONB array of 30 objects with this shape:

```json
{
  "id": 18,
  "lv": "Tricky",
  "q": "Which province is Lelystad the capital of?",
  "o": ["Friesland", "Flevoland", "Noord-Holland"],
  "a": 1
}
```

| Field | Type | Description |
|-------|------|-------------|
| `id` | number | Unique question ID (from the 200-question pool) |
| `lv` | string | Difficulty level: `"Easy"`, `"Medium"`, or `"Tricky"` |
| `q` | string | The question text |
| `o` | string[] | Array of 3 answer options |
| `a` | number | Index of the correct answer (0, 1, or 2) |
