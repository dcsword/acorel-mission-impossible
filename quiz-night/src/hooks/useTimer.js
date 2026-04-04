import { useState, useEffect, useRef } from 'react';

export default function useTimer(questionEndsAt, totalSeconds) {
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!questionEndsAt) return;

    function tick() {
      const rem = Math.max(0, (questionEndsAt - Date.now()) / 1000);
      setSecondsLeft(Math.ceil(rem));
      if (rem <= 0) {
        clearInterval(intervalRef.current);
      }
    }

    tick();
    intervalRef.current = setInterval(tick, 100);

    return () => clearInterval(intervalRef.current);
  }, [questionEndsAt, totalSeconds]);

  const timerClass = secondsLeft <= 3 ? 'danger' : secondsLeft <= 7 ? 'warning' : '';

  return { secondsLeft, timerClass };
}
