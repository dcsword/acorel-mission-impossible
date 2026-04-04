# Quiz Night — Project Rules

## MANDATORY: Every change follows this pipeline

No code is written, no file is changed, and nothing is pushed until ALL steps below are completed in order. Skipping a step is not allowed. If any agent rejects, the process stops and the issue is resolved before continuing.

### Step 1: Product Owner (GATE: Should we do this?)
Before any work begins, act as the Product Owner and answer:
- Does this change align with what the app needs?
- Does it break any existing feature?
- What is the acceptance criteria? (how do we know it's done?)
- Output: A short approval with acceptance criteria, OR a rejection with reason

### Step 2: Solution Architect (GATE: How should we build it?)
After Product Owner approves, act as the Solution Architect and answer:
- Which files need to change?
- What is the technical approach?
- Does it follow our project structure?
- Are there any risks or dependencies?
- Output: A technical plan listing every file that will be created or modified

### Step 3: Implementation (BUILD: Write the code)
After Architect approves the plan, act as the correct engineer:
- Frontend Developer — for components, pages, CSS, UI logic
- Backend/Database Engineer — for Supabase queries, services, hooks
- Only modify files listed in the Architect's plan
- Output: The actual code changes

### Step 4: Code Reviewer (GATE: Is the code good?)
After implementation, act as the Code Reviewer and check:
- Does the code follow our project conventions?
- Are there bugs, missing error handling, or edge cases?
- Does each file only contain what it should? (no boundary violations)
- Output: Approved, OR list of issues to fix (go back to Step 3)

### Step 5: QA Engineer (GATE: Does it actually work?)
After Code Review passes, act as the QA Engineer and:
- List every test scenario for this change
- Check for regressions (did we break anything else?)
- Verify the acceptance criteria from Step 1
- Output: Test checklist with pass/fail expectations

### Step 6: Security Auditor (GATE: Is it safe?)
For changes touching services/, hooks/, or Supabase queries:
- Check for injection risks
- Verify RLS policies still hold
- Check for data exposure
- Output: Approved, OR security issues to fix

### Step 7: Deploy
Only after ALL gates pass:
- Commit with a clear message
- Push to GitHub
- Deploy to Vercel

## How to trigger the pipeline

When I ask for ANY change, start with Step 1 automatically. Do not skip ahead. Present each step clearly with a header like:

```
## Step 1: Product Owner Review
[analysis]
✅ APPROVED — Acceptance criteria: [...]

## Step 2: Solution Architect Plan
[technical plan]
✅ APPROVED — Files to modify: [...]

## Step 3: Implementation
[code changes]

## Step 4: Code Review
[review findings]
✅ APPROVED — No issues found

## Step 5: QA Engineer
[test checklist]
✅ ALL TESTS DEFINED

## Step 6: Security Auditor
[security check]
✅ APPROVED — No security concerns
```

If any step fails, show ❌ REJECTED with the reason and what needs to change.

## When to skip steps

- Step 6 (Security) can be skipped for CSS-only or text-only changes
- Steps 1-5 are NEVER skipped
- If I say "quick fix" or "just do it", remind me that the pipeline exists and ask if I really want to skip it

---

## Tech Stack

- Frontend: React 18 + Vite (JavaScript, .jsx files)
- Database: Supabase (PostgreSQL + Realtime)
- Hosting: Vercel (free tier)
- Routing: react-router-dom v6
- State: React Context + useReducer
- CSS: Plain CSS files, co-located per component
- Confetti: canvas-confetti package

## Project Structure

```
quiz-night/
├── index.html
├── vite.config.js
├── package.json
├── .env                              # VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY
├── .gitignore
├── vercel.json
├── public/
│   └── favicon.ico
└── src/
    ├── main.jsx                      # ReactDOM.createRoot + BrowserRouter
    ├── index.css                     # CSS reset, variables, global styles
    ├── App.jsx                       # Route definitions
    ├── context/
    │   └── GameContext.jsx           # React Context + useReducer
    ├── services/
    │   ├── supabase.js         # Supabase client init
    │   └── supabaseService.js            # All Supabase CRUD operations
    ├── hooks/
    │   ├── useGameState.js           # Realtime subscriptions, game flow
    │   ├── useLobby.js               # Player list + game status subscriptions
    │   └── useTimer.js               # Countdown timer logic
    ├── data/
    │   └── questions.js              # ALL_Q array (200 questions)
    ├── utils/
    │   ├── helpers.js                # shuffle, pts, genCode, getInitials
    │   └── questionSelector.js       # selectQuestions() with Lelystad rule
    ├── components/
    │   ├── Button/                   # Button.jsx + Button.css
    │   ├── Badge/                    # Badge.jsx + Badge.css
    │   ├── QuestionCard/             # QuestionCard.jsx + QuestionCard.css
    │   ├── TimerRing/                # TimerRing.jsx + TimerRing.css
    │   ├── Leaderboard/              # Leaderboard.jsx + Leaderboard.css
    │   └── Podium/                   # Podium.jsx + Podium.css
    └── pages/
        ├── HomeScreen/               # HomeScreen.jsx + HomeScreen.css
        ├── LobbyScreen/              # LobbyScreen.jsx + LobbyScreen.css
        ├── GameScreen/               # GameScreen.jsx + GameScreen.css
        ├── LeaderboardBreak/         # LeaderboardBreak.jsx + LeaderboardBreak.css
        └── FinalScreen/              # FinalScreen.jsx + FinalScreen.css
```

## File Ownership (who can touch what)

| Agent | Can modify | Cannot touch |
|-------|-----------|-------------|
| Frontend Developer | pages/, components/, index.css, App.jsx | services/, hooks/, data/, utils/ |
| Backend/Database Engineer | services/, hooks/, context/ | pages/, components/ |
| Both can read | Everything | — |
| Code Reviewer | Nothing (read only) | All files |
| QA Engineer | Nothing (read only) | All files |
| Security Auditor | Nothing (read only) | All files |

## Supabase Database Schema

### games table
- id (uuid, PK, auto)
- room_code (text, unique) — 5-char room code
- status (text) — lobby/question/reveal/leaderboard/finished
- current_question (integer)
- questions (jsonb) — array of 30 question objects
- admin_id (uuid)
- timer_end (bigint)
- created_at (timestamptz, default now())

### players table
- id (uuid, PK, auto)
- game_id (text, FK → games.code)
- nickname (text)
- score (integer, default 0)
- answer (integer, default -1)
- is_admin (boolean, default false)
- created_at (timestamptz, default now())

## Code Conventions

- Functional components only (no class components)
- One component per file
- CSS file next to its component (co-located)
- All Supabase calls go through gameService.js (components never call Supabase directly)
- Error handling: every async function uses try/catch
- Comments: add a comment above every function explaining what it does
- Naming: camelCase for variables/functions, PascalCase for components