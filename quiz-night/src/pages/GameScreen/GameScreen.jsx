import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../context/GameContext';
import useGameState from '../../hooks/useGameState';
import useTimer from '../../hooks/useTimer';
import TimerRing from '../../components/TimerRing/TimerRing';
import QuestionCard from '../../components/QuestionCard/QuestionCard';
import Leaderboard from '../../components/Leaderboard/Leaderboard';
import Badge from '../../components/Badge/Badge';
import { TIMER_S, TOTAL_Q } from '../../utils/questionSelector';
import './GameScreen.css';

export default function GameScreen() {
  const { state } = useGame();
  const navigate = useNavigate();
  const { handleAnswer, handleNext, pointsResult, answerCount, showNext } = useGameState();
  const { secondsLeft } = useTimer(state.questionEndsAt, TIMER_S);

  useEffect(() => {
    if (!state.gameId) navigate('/');
  }, [state.gameId]);

  const question = state.questions[state.currentQ];
  const isReveal = state.status === 'reveal';

  if (!question) return null;

  return (
    <div className="game-screen">
      <div className="sidebar">
        <h3>Leaderboard</h3>
        <Leaderboard
          players={state.players}
          currentPlayerId={state.playerId}
          prevRanks={state.prevRanks}
          animate={isReveal}
        />
      </div>
      <div className="main-area">
        <div className="top-bar">
          <span className="q-counter fredoka">Q{state.currentQ + 1} / {TOTAL_Q}</span>
          <Badge level={question.lv} />
        </div>

        {isReveal ? (
          <div className="timer-ring-placeholder">
            <div className="timer-text-done fredoka">{'\u2713'}</div>
          </div>
        ) : (
          <TimerRing secondsLeft={secondsLeft} totalSeconds={TIMER_S} />
        )}

        <QuestionCard
          question={question}
          selectedAnswer={state.myAnswer}
          revealMode={isReveal}
          onSelect={handleAnswer}
        />

        {pointsResult && (
          <div className={`points-popup ${pointsResult.type}`}>
            {pointsResult.text}
          </div>
        )}

        {state.isAdmin && !isReveal && (
          <div className="answer-count">
            {answerCount.answered} / {answerCount.total} answered
          </div>
        )}

        {state.isAdmin && showNext && (
          <button className="btn btn-primary admin-next" onClick={handleNext}>
            {state.currentQ >= TOTAL_Q - 1 ? 'Show Results \u{1F3C6}' : 'Next Question \u2192'}
          </button>
        )}
      </div>
    </div>
  );
}
