import { supabase } from './supabase';
import { genCode } from '../utils/helpers';
import { selectQuestions } from '../utils/questionSelector';
import { TIMER_S } from '../utils/questionSelector';

export async function createGame(nickname) {
  const roomCode = genCode();
  const questions = selectQuestions();

  const { data: game, error: gameErr } = await supabase
    .from('games')
    .insert({ room_code: roomCode, questions, status: 'lobby', current_question: 0 })
    .select()
    .single();
  if (gameErr) throw gameErr;

  const { data: player, error: playerErr } = await supabase
    .from('players')
    .insert({ game_id: game.id, nickname, is_admin: true, score: 0, answer: -1 })
    .select()
    .single();
  if (playerErr) throw playerErr;

  await supabase
    .from('games')
    .update({ admin_id: player.id })
    .eq('id', game.id);

  return { game, player, questions };
}

export async function joinGame(roomCode, nickname) {
  const { data: game, error: gameErr } = await supabase
    .from('games')
    .select()
    .eq('room_code', roomCode.toUpperCase())
    .single();
  if (gameErr || !game) throw new Error('Game not found!');
  if (game.status !== 'lobby') throw new Error('Game already in progress!');

  const { data: player, error: playerErr } = await supabase
    .from('players')
    .insert({ game_id: game.id, nickname, is_admin: false, score: 0, answer: -1 })
    .select()
    .single();
  if (playerErr) throw playerErr;

  return { game, player };
}

export async function startGame(gameId) {
  const { error } = await supabase
    .from('games')
    .update({
      current_question: 0,
      status: 'question',
      timer_end: Date.now() + TIMER_S * 1000,
    })
    .eq('id', gameId);
  if (error) throw error;
}

export async function fetchGame(gameId) {
  const { data, error } = await supabase
    .from('games')
    .select()
    .eq('id', gameId)
    .single();
  if (error) throw error;
  return data;
}

export async function fetchPlayers(gameId) {
  const { data, error } = await supabase
    .from('players')
    .select()
    .eq('game_id', gameId);
  if (error) throw error;
  return data;
}

export async function setPlayerAnswer(playerId, answer) {
  const { error } = await supabase
    .from('players')
    .update({ answer })
    .eq('id', playerId);
  if (error) throw error;
}

export async function setGameStatus(gameId, status) {
  const { error } = await supabase
    .from('games')
    .update({ status })
    .eq('id', gameId);
  if (error) throw error;
}

export async function advanceQuestion(gameId, nextQ, timerEnd) {
  // Reset all player answers first
  const players = await fetchPlayers(gameId);
  const ids = players.map(p => p.id);
  if (ids.length > 0) {
    await supabase
      .from('players')
      .update({ answer: -1 })
      .in('id', ids);
  }

  // Then advance the game
  const { error } = await supabase
    .from('games')
    .update({
      current_question: nextQ,
      status: 'question',
      timer_end: timerEnd,
    })
    .eq('id', gameId);
  if (error) throw error;
}

export async function updateScores(gameId, correctAnswer, points) {
  const { error } = await supabase.rpc('update_scores', {
    p_game_id: gameId,
    p_correct_answer: correctAnswer,
    p_points: points,
  });
  if (error) throw error;
}

// Resets the game for a new round: removes offline players, resets scores for remaining ones
export async function playAgain(gameId) {
  const questions = selectQuestions();

  // Delete players who are no longer connected
  await supabase
    .from('players')
    .delete()
    .eq('game_id', gameId)
    .eq('is_online', false);

  // Reset game state
  await supabase
    .from('games')
    .update({ questions, current_question: 0, status: 'lobby', timer_end: 0 })
    .eq('id', gameId);

  // Reset scores and answers for remaining (online) players
  const players = await fetchPlayers(gameId);
  const ids = players.map(p => p.id);
  if (ids.length > 0) {
    await supabase
      .from('players')
      .update({ score: 0, answer: -1 })
      .in('id', ids);
  }

  return questions;
}

export function subscribeGame(gameId, callback) {
  const channel = supabase
    .channel(`game-${gameId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'games', filter: `id=eq.${gameId}` },
      (payload) => callback(payload)
    )
    .subscribe();
  return channel;
}

export function subscribePlayers(gameId, callback) {
  const channel = supabase
    .channel(`players-${gameId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'players', filter: `game_id=eq.${gameId}` },
      (payload) => callback(payload)
    )
    .subscribe();
  return channel;
}

export function trackPresence(gameId, playerId) {
  const channel = supabase.channel(`presence-${gameId}`, {
    config: { presence: { key: playerId } },
  });

  channel
    .on('presence', { event: 'leave' }, async ({ leftPresences }) => {
      for (const p of leftPresences) {
        await supabase
          .from('players')
          .update({ is_online: false })
          .eq('id', p.presence_ref || p.key);
      }
    })
    .on('presence', { event: 'join' }, async ({ newPresences }) => {
      for (const p of newPresences) {
        await supabase
          .from('players')
          .update({ is_online: true })
          .eq('id', p.presence_ref || p.key);
      }
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({ player_id: playerId });
      }
    });

  return channel;
}

export function unsubscribe(channel) {
  if (channel) supabase.removeChannel(channel);
}
