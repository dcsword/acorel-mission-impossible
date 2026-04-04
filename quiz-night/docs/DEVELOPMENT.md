# Development Guide

## How to Run Locally

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

The dev server runs at `http://localhost:5173` with hot module replacement.

---

## Development Workflow: The Agent Pipeline

Every change to this project follows a mandatory 7-step pipeline defined in `CLAUDE.md`. This applies to all changes — features, bug fixes, refactors, everything.

### The 7 Steps

| Step | Role | Question answered | Can block? |
|------|------|-------------------|------------|
| 1 | **Product Owner** | Should we do this? What are the acceptance criteria? | Yes |
| 2 | **Solution Architect** | How should we build it? Which files change? | Yes |
| 3 | **Implementation** | Write the actual code | No (just builds) |
| 4 | **Code Reviewer** | Is the code correct and clean? | Yes |
| 5 | **QA Engineer** | Does it work? What are the test scenarios? | Yes |
| 6 | **Security Auditor** | Is it safe? (only for services/hooks/Supabase changes) | Yes |
| 7 | **Deploy** | Commit, push, deploy | No (just ships) |

If any gate step rejects, the process stops and the issue is resolved before continuing.

### When to skip steps

- Step 6 (Security Auditor) can be skipped for CSS-only or text-only changes
- Steps 1–5 are never skipped

---

## File Ownership Rules

Different types of changes are handled by different "engineer" roles. This prevents accidental coupling.

| Role | Can modify | Cannot touch |
|------|-----------|-------------|
| Frontend Developer | `pages/`, `components/`, `index.css`, `App.jsx` | `services/`, `hooks/`, `data/`, `utils/` |
| Backend/Database Engineer | `services/`, `hooks/`, `context/` | `pages/`, `components/` |
| Both | Can read everything | — |

---

## Code Conventions

### Naming

- **Variables and functions:** camelCase (`handleAnswer`, `roomCode`)
- **Components:** PascalCase (`QuestionCard`, `GameScreen`)
- **CSS files:** Same name as their component (`QuestionCard.css`)
- **CSS classes:** kebab-case (`answer-btn`, `lb-item`)

### Structure

- Functional components only (no class components)
- One component per file
- CSS file co-located next to its component
- All Supabase calls go through `supabaseService.js` — components never import the Supabase client directly

### Comments

- Add a comment above every function explaining what it does
- No inline comments unless the logic is non-obvious

### Error handling

- Every async function uses try/catch
- User-facing errors use `alert()` (matching the original HTML behavior)

---

## How to Add a New Feature

Example: Adding a "Skip Question" button for the admin.

### Step 1: Product Owner

Ask: Does skipping make sense for the game? Does it break the question count? Acceptance criteria: admin can skip, question is not scored, next question loads.

### Step 2: Solution Architect

Plan the changes:
- `src/services/supabaseService.js` — add `skipQuestion(gameId, nextQ, timerEnd)` function
- `src/hooks/useGameState.js` — add `handleSkip` callback
- `src/pages/GameScreen/GameScreen.jsx` — add a Skip button next to the answer count
- `src/pages/GameScreen/GameScreen.css` — style the skip button

### Step 3: Implementation

Write the code for each file listed above. Only modify files in the plan.

### Step 4: Code Reviewer

Check: Does `skipQuestion` go through `supabaseService.js`? Is the button only visible to admins? Are there edge cases (skip on last question)?

### Step 5: QA Engineer

Test scenarios: Admin clicks skip → next question loads. Non-admin doesn't see skip button. Skip on question 30 → game finishes. Skip during reveal → should it be disabled?

### Step 6: Security Auditor

Check: Does `skipQuestion` validate the game ID? Could a non-admin call it?

### Step 7: Deploy

Commit, push, deploy.

---

## How to Add New Questions

Questions live in `src/data/questions.js` as the `ALL_Q` array.

### Question format

```javascript
{
  id: 301,           // Unique ID (next available number)
  lv: "Medium",      // "Easy", "Medium", or "Tricky"
  q: "Your question text here?",
  o: ["Option A", "Option B", "Option C"],  // Exactly 3 options
  a: 0,              // Index of the correct answer (0, 1, or 2)
}
```

### Special flags

- Add `lelystad: true` to any question related to Lelystad. The question selector guarantees at least one Lelystad question per game.

### Rules

- Always use exactly 3 answer options
- Keep question text concise (it needs to fit on mobile)
- The `id` must be unique across all questions
- Maintain a reasonable distribution across difficulty levels

### After adding questions

The question selector (`src/utils/questionSelector.js`) automatically handles the new questions. It selects 30 per game with this distribution:

- 10 Easy (first 3 are always Easy)
- 13 Medium
- 7 Tricky (last 2 are always Tricky)

No changes needed to the selector unless you want to change the distribution.

---

## Common Issues

### "Game not found" when joining

The room code is case-insensitive on the client (it uppercases the input), but make sure the game is still in `lobby` status. Players can only join during the lobby phase.

### Realtime not working

1. Check that Realtime replication is enabled for both `games` and `players` tables in the Supabase dashboard (Database > Replication)
2. Verify your `.env` has the correct `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
3. Check the browser console for WebSocket errors

### Stale state after Play Again

If the leaderboard shows ghost entries after Play Again, the `playAgain` function should be deleting offline players. Check that `is_online` is being set to `false` when players disconnect (Presence channel must be active).

### Timer out of sync between players

The timer is based on `timer_end` (a Unix timestamp stored in the database). Each client calculates remaining time as `timer_end - Date.now()`. If a player's system clock is significantly off, their timer will appear different. This is by design — the admin's `setTimeout` is the authoritative timer that triggers the reveal.

### Session recovery not working

Session data is stored in `sessionStorage` (not `localStorage`), so it only persists within the same browser tab. Opening a new tab won't recover the session. If the game was deleted or the player record was removed, recovery will silently fail and redirect to the home screen.

---

## Deployment

### To Vercel

```bash
# Install Vercel CLI (first time only)
npm i -g vercel

# Deploy
vercel

# Deploy to production
vercel --prod
```

Or push to `main` on GitHub — Vercel auto-deploys on every push if you've connected the repo.

### Environment variables

Make sure these are set in your Vercel project settings:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

### Important: vercel.json

The project needs a `vercel.json` with a rewrite rule for client-side routing:

```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

Without this, direct navigation to `/lobby`, `/game`, etc. will return a 404.
