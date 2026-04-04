import { useRef, useLayoutEffect } from 'react';
import './Leaderboard.css';

// Uses the FLIP technique to animate leaderboard items sliding to new positions
export default function Leaderboard({ players, currentPlayerId, prevRanks = {}, animate = false }) {
  const listRef = useRef(null);
  const positionsRef = useRef({});

  const prevPlayerIdsRef = useRef(new Set());

  // Sort players for display
  const sorted = Object.entries(players)
    .sort((a, b) => (b[1].score || 0) - (a[1].score || 0));

  // Clear stale FLIP positions when the player set changes (e.g. after Play Again)
  const currentPids = new Set(sorted.map(([pid]) => pid));
  if (
    currentPids.size !== prevPlayerIdsRef.current.size ||
    [...currentPids].some(pid => !prevPlayerIdsRef.current.has(pid))
  ) {
    positionsRef.current = {};
  }
  prevPlayerIdsRef.current = currentPids;

  // Before paint: snapshot current positions, then apply FLIP transform
  useLayoutEffect(() => {
    if (!animate || !listRef.current) return;

    const items = listRef.current.querySelectorAll('.lb-item');
    const newPositions = {};

    // Record new positions
    items.forEach((el) => {
      const pid = el.dataset.pid;
      newPositions[pid] = el.getBoundingClientRect().top;
    });

    // Apply inverse transform so items appear at their old position
    items.forEach((el) => {
      const pid = el.dataset.pid;
      const oldTop = positionsRef.current[pid];
      const newTop = newPositions[pid];

      if (oldTop !== undefined && oldTop !== newTop) {
        const delta = oldTop - newTop;
        // Disable transition, jump to old position
        el.style.transition = 'none';
        el.style.transform = `translateY(${delta}px)`;

        // Force reflow so the browser registers the starting position
        el.getBoundingClientRect();

        // Re-enable transition and animate to final position
        el.style.transition = '';
        el.style.transform = '';
      }
    });

    // Store positions for next update
    positionsRef.current = newPositions;
  });

  // Snapshot positions before every render (the "First" in FLIP)
  if (listRef.current) {
    const items = listRef.current.querySelectorAll('.lb-item');
    items.forEach((el) => {
      positionsRef.current[el.dataset.pid] = el.getBoundingClientRect().top;
    });
  }

  return (
    <ul className="leaderboard-list" ref={listRef}>
      {sorted.map(([pid, pl], i) => {
        let cls = 'lb-item';
        if (i === 0) cls += ' top1';
        else if (i === 1) cls += ' top2';
        else if (i === 2) cls += ' top3';
        if (pid === currentPlayerId) cls += ' is-me';

        if (animate && prevRanks[pid] !== undefined) {
          if (i < prevRanks[pid]) cls += ' rank-up';
          else if (i > prevRanks[pid]) cls += ' rank-down';
        }

        return (
          <li key={pid} data-pid={pid} className={cls}>
            <span className="lb-rank">{i + 1}</span>
            <span className="lb-name">{pl.nickname}</span>
            <span className="lb-score">{pl.score || 0}</span>
          </li>
        );
      })}
    </ul>
  );
}
