import { ALL_Q } from '../data/questions';
import { shuffle, getLastGameIds, saveLastGameIds } from './helpers';

export const TIMER_S = 15;
export const TOTAL_Q = 30;
export const LB_BREAK_AFTER = 27;

export function selectQuestions() {
  const lastIds = new Set(getLastGameIds());
  let pool = ALL_Q.filter(q => !lastIds.has(q.id));

  if (
    pool.filter(q => q.lv === 'Easy').length < 10 ||
    pool.filter(q => q.lv === 'Medium').length < 13 ||
    pool.filter(q => q.lv === 'Tricky').length < 7
  ) {
    pool = [...ALL_Q];
  }

  const lelyQuestions = pool.filter(q => q.lelystad);
  const lelyPick = lelyQuestions.length > 0 ? shuffle(lelyQuestions)[0] : null;

  const easyPool = shuffle(pool.filter(q => q.lv === 'Easy'));
  const medPool = shuffle(pool.filter(q => q.lv === 'Medium' && (!lelyPick || q.id !== lelyPick.id)));
  const trickPool = shuffle(pool.filter(q => q.lv === 'Tricky' && (!lelyPick || q.id !== lelyPick.id)));

  const first3 = easyPool.slice(0, 3);
  const remainEasy = easyPool.slice(3);

  const last2 = trickPool.slice(0, 2);
  const remainTricky = trickPool.slice(2);

  let midEasyNeed = 7, midMedNeed = 13, midTrickyNeed = 5;

  if (lelyPick) {
    if (lelyPick.lv === 'Easy') midEasyNeed--;
    else if (lelyPick.lv === 'Medium') midMedNeed--;
    else midTrickyNeed--;
  }

  const midEasy = remainEasy.slice(0, midEasyNeed);
  const midMed = medPool.slice(0, midMedNeed);
  const midTricky = remainTricky.slice(0, midTrickyNeed);

  let middle = [...midEasy, ...midMed, ...midTricky];
  if (lelyPick) middle.push(lelyPick);
  middle = shuffle(middle);

  const selected = [...first3, ...middle, ...last2];
  saveLastGameIds(selected.map(q => q.id));
  return selected.map(q => ({ id: q.id, lv: q.lv, q: q.q, o: q.o, a: q.a }));
}
