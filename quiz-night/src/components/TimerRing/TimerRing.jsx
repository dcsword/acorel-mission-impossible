import './TimerRing.css';

const CIRCUMFERENCE = 2 * Math.PI * 44; // ~276.46

export default function TimerRing({ secondsLeft, totalSeconds }) {
  const progress = secondsLeft / totalSeconds;
  const offset = CIRCUMFERENCE * (1 - progress);
  const timerClass = secondsLeft <= 3 ? 'danger' : secondsLeft <= 7 ? 'warning' : '';

  return (
    <div className="timer-ring">
      <svg width="100%" height="100%" viewBox="0 0 100 100">
        <circle className="bg" cx="50" cy="50" r="44" />
        <circle
          className={`progress ${timerClass}`}
          cx="50" cy="50" r="44"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
        />
      </svg>
      <div className={`timer-text ${timerClass}`}>
        {secondsLeft}
      </div>
    </div>
  );
}
