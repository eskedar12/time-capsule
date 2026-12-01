import { useEffect, useRef, useState } from "react";

function getParts(msLeft) {
  const totalSeconds = Math.max(0, Math.floor(msLeft / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds };
}

export default function Countdown({ unlockAt, serverTime, onReached }) {
  const offsetRef = useRef(0);
  const reachedRef = useRef(false);

  const computeLeft = () =>
    new Date(unlockAt).getTime() - (Date.now() + offsetRef.current);

  const [msLeft, setMsLeft] = useState(() => computeLeft());

  useEffect(() => {
    offsetRef.current = serverTime
      ? new Date(serverTime).getTime() - Date.now()
      : 0;
    reachedRef.current = false;

    const tick = () => {
      const remaining = computeLeft();
      setMsLeft(remaining);
      if (remaining <= 0 && !reachedRef.current) {
        reachedRef.current = true;
        onReached?.();
      }
    };

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [unlockAt, serverTime]);

  const { days, hours, minutes, seconds } = getParts(msLeft);

  return (
    <div className="countdown" aria-label="Time remaining until unlock">
      <div className="countdown-unit">
        <span className="countdown-value">{days}</span>
        <span className="countdown-label">Days</span>
      </div>
      <span className="countdown-sep" aria-hidden="true">:</span>
      <div className="countdown-unit">
        <span className="countdown-value">{String(hours).padStart(2, "0")}</span>
        <span className="countdown-label">Hours</span>
      </div>
      <span className="countdown-sep" aria-hidden="true">:</span>
      <div className="countdown-unit">
        <span className="countdown-value">{String(minutes).padStart(2, "0")}</span>
        <span className="countdown-label">Mins</span>
      </div>
      <span className="countdown-sep" aria-hidden="true">:</span>
      <div className="countdown-unit">
        <span className="countdown-value">{String(seconds).padStart(2, "0")}</span>
        <span className="countdown-label">Secs</span>
      </div>
    </div>
  );
}
