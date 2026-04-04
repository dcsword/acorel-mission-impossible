# Architecture

## System Overview

```
┌──────────────────────────────────────────────────────────┐
│                     Player's Browser                      │
│                                                          │
│  ┌────────────────────────────────────────────────────┐  │
│  │                  React App (Vite)                   │  │
│  │                                                    │  │
│  │  Pages ──> Components ──> Hooks ──> GameContext     │  │
│  │                                       │            │  │
│  │                              supabaseService.js     │  │
│  │                                       │            │  │
│  └───────────────────────────────────────┼────────────┘  │
└──────────────────────────────────────────┼────────────────┘
                                           │
                              HTTPS + WebSocket
                                           │
┌──────────────────────────────────────────┼────────────────┐
│                        Supabase                           │
│                                                          │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────────┐  │
│  │  PostgreSQL  │  │   Realtime   │  │   Presence     │  │
│  │  (games,     │  │  (postgres   │  │  (player       │  │
│  │   players)   │  │   changes)   │  │   online/      │  │
│  │              │  │              │  │   offline)     │  │
│  └─────────────┘  └──────────────┘  └────────────────┘  │
└──────────────────────────────────────────────────────────┘
```

Every player's browser runs the same React app. There is no custom backend server — Supabase handles the database, realtime events, and presence tracking directly from the client.

---

## Project Folder Structure

```
quiz-night/
├── index.html                    # HTML entry point (loads Google Fonts)
├── vite.config.js                # Vite configuration
├── package.json                  # Dependencies and scripts
├── .env                          # Supabase URL and anon key (not committed)
├── .gitignore                    # Git ignore rules
├── vercel.json                   # Vercel rewrite rules for SPA routing
├── supabase/
│   └── schema.sql                # Full database schema + RPC functions
├── docs/
│   ├── PLAYER-GUIDE.md           # How to play (for non-developers)
│   ├── ARCHITECTURE.md           # This file
│   ├── DATABASE.md               # Schema details and setup
│   ├── DEVELOPMENT.md            # Dev workflow and conventions
│   └── CHANGELOG.md              # Version history
└── src/
    ├── main.jsx                  # React entry point (renders App into #root)
    ├── index.css                 # Global CSS: variables, reset, base styles
    ├── App.jsx                   # Route definitions + session recovery
    ├── context/
    │   └── GameContext.jsx        # React Context + useReducer for all game state
    ├── services/
    │   ├── supabase.js            # Supabase client singleton
    │   └── supabaseService.js     # All database operations and realtime subscriptions
    ├── hooks/
    │   ├── useGameState.js        # Game flow orchestration (question → reveal → next)
    │   ├── useLobby.js            # Lobby subscriptions (player list, game status)
    │   └── useTimer.js            # Countdown timer (15s per question)
    ├── data/
    │   └── questions.js           # ALL_Q array — 200 trivia questions
    ├── utils/
    │   ├── helpers.js             # Utility functions (shuffle, pts, genCode, etc.)
    │   └── questionSelector.js    # Selects 30 questions per game with distribution rules
    ├── components/
    │   ├── Button/                # Reusable button (primary/secondary variants)
    │   ├── Badge/                 # Difficulty badge (Easy/Medium/Tricky)
    │   ├── QuestionCard/          # Question text + 3 answer buttons with reveal states
    │   ├── TimerRing/             # SVG countdown ring with color transitions
    │   ├── Leaderboard/           # Sorted player list with FLIP slide animations
    │   └── Podium/                # Top-3 podium display (2nd-1st-3rd layout)
    └── pages/
        ├── HomeScreen/            # Create or join a game
        ├── LobbyScreen/           # Wait for players, host starts the game
        ├── GameScreen/            # Main game: timer + question + leaderboard sidebar
        ├── LeaderboardBreak/      # Halftime pause after question 27
        └── FinalScreen/           # Podium, confetti, remaining players, Play Again
```

---

## Data Flow

Here's how a player action flows through the system. Example: **a player selects an answer**.

```
1. Player clicks answer "B"
       │
2. QuestionCard calls onSelect(1)
       │
3. GameScreen calls handleAnswer(1)    (from useGameState hook)
       │
4. handleAnswer dispatches SET_ANSWER   (updates local state immediately)
   and calls setPlayerAnswer(playerId, 1)
       │
5. supabaseService.setPlayerAnswer      (writes to Supabase)
   → UPDATE players SET answer = 1 WHERE id = ?
       │
6. Supabase Realtime fires postgres_changes event
       │
7. subscribePlayers callback in useGameState receives the event
       │
8. Callback calls fetchPlayers → dispatches SET_PLAYERS
       │
9. All components re-render with updated player data
   (other players see the answer count increase)
```

### Admin flow (question progression)

The host (admin) controls the game flow. After the timer expires:

```
Timer expires → admin's setTimeout fires → setGameStatus('reveal')
    → Supabase updates games.status
    → Realtime fires to ALL players
    → useGameState handles reveal (show correct answer, update scores)
    → Admin clicks "Next Question"
    → advanceQuestion() resets all answers + advances question number
    → Realtime fires again → all players see the new question
```

---

## State Management

All game state lives in a single `useReducer` inside `GameContext.jsx`. Every page and hook accesses it via the `useGame()` hook.

### State shape

```javascript
{
  gameId,          // UUID of the current game
  roomCode,        // 5-letter room code
  playerId,        // UUID of the current player
  isAdmin,         // true if this player created the game
  nickname,        // this player's display name
  questions,       // array of 30 question objects for this game
  currentQ,        // index of the current question (0-29)
  myAnswer,        // this player's selected answer (-1 = none)
  questionEndsAt,  // timestamp (ms) when the timer expires
  players,         // { [playerId]: { nickname, score, answer, is_admin, is_online } }
  prevRanks,       // { [playerId]: rankIndex } — used for leaderboard animation
  status,          // 'lobby' | 'question' | 'reveal' | 'leaderboard' | 'finished'
}
```

### Actions

| Action | What it does |
|--------|-------------|
| `SET_GAME` | Sets gameId, roomCode, questions, status |
| `SET_PLAYER` | Sets playerId, isAdmin, nickname |
| `SET_PLAYERS` | Replaces the entire players map |
| `SET_STATUS` | Updates game status |
| `SET_ANSWER` | Updates this player's selected answer |
| `SET_QUESTION` | Advances to a new question (resets myAnswer to -1) |
| `SET_PREV_RANKS` | Stores rank positions before a score update (for animation) |
| `RESET` | Returns to initial state |

---

## Realtime Subscriptions

The app uses three types of Supabase channels:

### 1. Game channel (`game-{gameId}`)

- **Listens to:** `postgres_changes` on the `games` table, filtered by game ID
- **Events:** Status changes, timer updates, question progression
- **Used in:** `useGameState` hook
- **Why:** All players need to know when the game moves to a new phase

### 2. Players channel (`players-{gameId}`)

- **Listens to:** `postgres_changes` on the `players` table, filtered by game_id
- **Events:** New players joining, answer submissions, score updates
- **Used in:** `useLobby` hook and `useGameState` hook
- **Why:** Lobby needs to show who joined; game needs answer counts and leaderboard updates

### 3. Presence channel (`presence-{gameId}`)

- **Listens to:** Supabase Presence join/leave events
- **Events:** Player connects or disconnects
- **Used in:** `useLobby` hook (via `trackPresence`)
- **Why:** Detects when a player closes their browser or loses connection

---

## Presence and Disconnect Handling

Supabase Presence replaces Firebase's `onDisconnect()` from the original HTML version.

### How it works

1. When a player enters the lobby, `trackPresence(gameId, playerId)` is called
2. This subscribes to a Presence channel and calls `channel.track()` to register the player
3. If a player's browser closes or loses connection, Supabase detects the WebSocket drop
4. The `leave` event fires, and the callback sets `is_online = false` on that player's record
5. When they reconnect, the `join` event fires and sets `is_online = true`

### What happens to offline players

- During a game: offline players simply stop answering (they get 0 points per question)
- On Play Again: offline players are **deleted** from the database so they don't appear as ghost entries in the new round
- The lobby and leaderboard filter out `is_online: false` players

### Session recovery

If a player refreshes their browser mid-game, `sessionStorage` stores their game/player IDs. On load, `App.jsx` checks for this data, verifies the game and player still exist in Supabase, and navigates to the correct screen based on the current game status.
