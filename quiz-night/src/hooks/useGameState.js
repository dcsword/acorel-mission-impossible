import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../context/GameContext';
import {
  subscribeGame,
  subscribePlayers,
  fetchGame,
  fetchPlayers,
  setPlayerAnswer,
  setGameStatus,
  advanceQuestion,
  updateScores,
  unsubscribe,
} from '../services/supabaseService';
import { pts } from '../utils/helpers';
import { TIMER_S, TOTAL_Q, LB_BREAK_AFTER } from '../utils/questionSelector';

export default function useGameState() {
  const { state, dispatch } = useGame();
  const navigate = useNavigate();
  const channelsRef = useRef([]);
  const adminTimeoutRef = useRef(null);
  const [pointsResult, setPointsResult] = useState(null);
  const [answerCount, setAnswerCount] = useState({ answered: 0, total: 0 });
  const [showNext, setShowNext] = useState(false);

  // Subscribe to realtime changes
  useEffect(() => {
    if (!state.gameId) return;

    const gameChannel = subscribeGame(state.gameId, async (payload) => {
      const game = payload.new;
      if (!game) return;

      if (game.status === 'question') {
        dispatch({
          type: 'SET_QUESTION',
          currentQ: game.current_question,
          questions: game.questions,
          questionEndsAt: game.timer_end,
        });
        dispatch({ type: 'SET_STATUS', status: 'question' });
        setPointsResult(null);
        setShowNext(false);

        if (state.isAdmin) {
          clearTimeout(adminTimeoutRef.current);
          const delay = Math.max(game.timer_end - Date.now(), 0);
          adminTimeoutRef.current = setTimeout(() => {
            setGameStatus(state.gameId, 'reveal');
          }, delay);
        }
      }

      if (game.status === 'reveal') {
        dispatch({ type: 'SET_STATUS', status: 'reveal' });
        await handleReveal(game);
      }

      if (game.status === 'leaderboard') {
        dispatch({ type: 'SET_STATUS', status: 'leaderboard' });
        navigate('/leaderboard-break');
      }

      if (game.status === 'finished') {
        dispatch({ type: 'SET_STATUS', status: 'finished' });
        navigate('/final');
      }

      if (game.status === 'lobby') {
        dispatch({ type: 'SET_STATUS', status: 'lobby' });
        dispatch({
          type: 'SET_GAME',
          gameId: state.gameId,
          roomCode: state.roomCode,
          questions: game.questions,
          status: 'lobby',
        });
        dispatch({ type: 'SET_PREV_RANKS', prevRanks: {} });
        navigate('/lobby');
      }
    });

    const playerChannel = subscribePlayers(state.gameId, () => {
      fetchPlayers(state.gameId).then(players => {
        const playersMap = {};
        players.forEach(p => { playersMap[p.id] = p; });
        dispatch({ type: 'SET_PLAYERS', players: playersMap });

        // Update answer count
        const total = players.length;
        const answered = players.filter(p => p.answer !== -1).length;
        setAnswerCount({ answered, total });
      });
    });

    channelsRef.current = [gameChannel, playerChannel];

    return () => {
      clearTimeout(adminTimeoutRef.current);
      channelsRef.current.forEach(ch => unsubscribe(ch));
      channelsRef.current = [];
    };
  }, [state.gameId]);

  // Load initial game state
  useEffect(() => {
    if (!state.gameId) return;
    fetchGame(state.gameId).then(game => {
      if (game.status === 'question') {
        dispatch({
          type: 'SET_QUESTION',
          currentQ: game.current_question,
          questions: game.questions,
          questionEndsAt: game.timer_end,
        });
        dispatch({ type: 'SET_STATUS', status: 'question' });

        if (state.isAdmin) {
          clearTimeout(adminTimeoutRef.current);
          const delay = Math.max(game.timer_end - Date.now(), 0);
          adminTimeoutRef.current = setTimeout(() => {
            setGameStatus(state.gameId, 'reveal');
          }, delay);
        }
      }
    });
    fetchPlayers(state.gameId).then(players => {
      const playersMap = {};
      players.forEach(p => { playersMap[p.id] = p; });
      dispatch({ type: 'SET_PLAYERS', players: playersMap });
    });
  }, [state.gameId]);

  async function handleReveal(game) {
    // Save previous ranks
    const players = await fetchPlayers(state.gameId);
    const sorted = [...players].sort((a, b) => (b.score || 0) - (a.score || 0));
    const prevRanks = {};
    sorted.forEach((p, i) => { prevRanks[p.id] = i; });
    dispatch({ type: 'SET_PREV_RANKS', prevRanks });

    const q = (game.questions || state.questions)[game.current_question || state.currentQ];
    const correctAnswer = q.a;
    const points = pts(q.lv);

    // Read player's answer from DB (avoids stale closure on state.myAnswer)
    const myPlayer = players.find(p => p.id === state.playerId);
    const myAnswer = myPlayer ? myPlayer.answer : -1;
    if (myAnswer === correctAnswer) {
      setPointsResult({ text: `+${points} points!`, type: 'gained' });
    } else if (myAnswer === -1) {
      setPointsResult({ text: 'Too slow! 0 points', type: 'lost' });
    } else {
      setPointsResult({ text: 'Wrong! 0 points', type: 'lost' });
    }

    // Admin updates scores
    if (state.isAdmin) {
      await updateScores(state.gameId, correctAnswer, points);
      // Re-fetch players after score update
      const updatedPlayers = await fetchPlayers(state.gameId);
      const playersMap = {};
      updatedPlayers.forEach(p => { playersMap[p.id] = p; });
      dispatch({ type: 'SET_PLAYERS', players: playersMap });
      setShowNext(true);
    }
  }

  const handleAnswer = useCallback(async (answerIdx) => {
    if (Date.now() >= state.questionEndsAt) return;
    dispatch({ type: 'SET_ANSWER', answer: answerIdx });
    await setPlayerAnswer(state.playerId, answerIdx);
  }, [state.questionEndsAt, state.playerId]);

  const handleNext = useCallback(async () => {
    if (!state.isAdmin) return;
    const nextQ = state.currentQ + 1;

    if (nextQ >= TOTAL_Q) {
      await setGameStatus(state.gameId, 'finished');
      return;
    }

    if (nextQ === LB_BREAK_AFTER && state.status !== 'leaderboard') {
      await setGameStatus(state.gameId, 'leaderboard');
      return;
    }

    await advanceQuestion(state.gameId, nextQ, Date.now() + TIMER_S * 1000);
  }, [state.isAdmin, state.currentQ, state.gameId, state.status]);

  return {
    handleAnswer,
    handleNext,
    pointsResult,
    answerCount,
    showNext,
  };
}
