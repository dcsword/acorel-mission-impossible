import { getInitials } from '../../utils/helpers';
import './Podium.css';

const MEDALS = ['\u{1F947}', '\u{1F948}', '\u{1F949}'];
const PODIUM_ORDER = [1, 0, 2]; // display: 2nd, 1st, 3rd

export default function Podium({ players }) {
  const sorted = Object.entries(players)
    .sort((a, b) => (b[1].score || 0) - (a[1].score || 0));

  return (
    <div className="podium-section">
      {PODIUM_ORDER.map(rank => {
        if (!sorted[rank]) return null;
        const [, pl] = sorted[rank];
        const initials = getInitials(pl.nickname);

        return (
          <div key={rank} className={`podium-col podium-${rank + 1}`}>
            {rank === 0 && <div className="crown">{'\u{1F451}'}</div>}
            <div className="podium-avatar">{initials}</div>
            <div className="podium-name">{pl.nickname}</div>
            <div className="podium-pts">{pl.score || 0} pts</div>
            <div className="podium-bar">
              <span>{rank + 1}</span>
              <div className="podium-medal">{MEDALS[rank]}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
