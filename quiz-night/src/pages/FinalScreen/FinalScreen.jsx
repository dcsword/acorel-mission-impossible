import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { useGame } from '../../context/GameContext';
import Podium from '../../components/Podium/Podium';
import Leaderboard from '../../components/Leaderboard/Leaderboard';
import * as api from '../../services/supabaseService';
import './FinalScreen.css';

export default function FinalScreen() {
  const { state, dispatch } = useGame();
  const navigate = useNavigate();

  useEffect(() => {
    if (!state.gameId) { navigate('/'); return; }

    // Launch confetti
    const duration = 3000;
    const end = Date.now() + duration;
    const colors = ['#FF6B6B', '#FFB340', '#A855F7', '#22C55E', '#3B82F6', '#EC4899', '#FFD700'];

    function frame() {
      confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors,
      });
      confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors,
      });
      if (Date.now() < end) requestAnimationFrame(frame);
    }
    frame();
  }, []);

  // Get players sorted for "rest" list (4th onward)
  const sorted = Object.entries(state.players)
    .sort((a, b) => (b[1].score || 0) - (a[1].score || 0));
  const rest = sorted.slice(3);
  const restPlayers = {};
  rest.forEach(([id, pl]) => { restPlayers[id] = pl; });

  async function handlePlayAgain() {
    try {
      const questions = await api.playAgain(state.gameId);
      dispatch({
        type: 'SET_GAME',
        gameId: state.gameId,
        roomCode: state.roomCode,
        questions,
        status: 'lobby',
      });
      dispatch({ type: 'SET_PREV_RANKS', prevRanks: {} });
      navigate('/lobby');
    } catch (e) {
      alert(e.message || 'Failed to restart game');
    }
  }

  return (
    <div className="final-screen">
      <div className="crown-emoji">{'\u{1F451}'}</div>

      <Podium players={state.players} />

      {rest.length > 0 && (
        <div className="final-board">
          <h3>Other players</h3>
          <ul className="leaderboard-list">
            {rest.map(([pid, pl], i) => (
              <li key={pid} className={`lb-item${pid === state.playerId ? ' is-me' : ''}`}>
                <span className="lb-rank">{i + 4}</span>
                <span className="lb-name">{pl.nickname}</span>
                <span className="lb-score">{pl.score || 0}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {state.isAdmin && (
        <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={handlePlayAgain}>
          Play Again
        </button>
      )}
    </div>
  );
}
