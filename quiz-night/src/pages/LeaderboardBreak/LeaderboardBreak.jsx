import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../context/GameContext';
import useGameState from '../../hooks/useGameState';
import Leaderboard from '../../components/Leaderboard/Leaderboard';
import './LeaderboardBreak.css';

export default function LeaderboardBreak() {
  const { state } = useGame();
  const navigate = useNavigate();
  const { handleNext } = useGameState();

  useEffect(() => {
    if (!state.gameId) navigate('/');
  }, [state.gameId]);

  return (
    <div className="leaderboard-break-screen">
      <div className="break-title fredoka">Halftime Check!</div>
      <div className="break-subtitle">3 questions left — can you still win?</div>
      <div className="break-board">
        <Leaderboard
          players={state.players}
          currentPlayerId={state.playerId}
        />
      </div>
      {state.isAdmin ? (
        <button className="btn btn-primary" onClick={handleNext}>Continue {'\u2192'}</button>
      ) : (
        <div className="lobby-waiting">Host will continue shortly...</div>
      )}
    </div>
  );
}
