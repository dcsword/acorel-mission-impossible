export function shuffle(array) {
  const b = [...array];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

export function pts(lv) {
  return lv === 'Easy' ? 10 : lv === 'Medium' ? 15 : 25;
}

export function genCode() {
  const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let r = '';
  for (let i = 0; i < 5; i++) r += c[Math.floor(Math.random() * c.length)];
  return r;
}

export function getInitials(name) {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export function getLastGameIds() {
  try { return JSON.parse(localStorage.getItem('lastGameIds') || '[]'); }
  catch { return []; }
}

export function saveLastGameIds(ids) {
  try { localStorage.setItem('lastGameIds', JSON.stringify(ids)); }
  catch { /* noop */ }
}
