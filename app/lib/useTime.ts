import { useState, useEffect } from "react";

let sharedTime: Date = new Date();
const listeners = new Set<() => void>();
let intervalId: ReturnType<typeof setInterval> | null = null;

function notifyListeners() {
  sharedTime = new Date();
  listeners.forEach((listener) => listener());
}

function startTimer() {
  if (intervalId !== null) return;
  intervalId = setInterval(notifyListeners, 60 * 1000);
}

function stopTimer() {
  if (intervalId !== null && listeners.size === 0) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

export function useTime(): Date {
  const [, setTick] = useState(0);

  useEffect(() => {
    const listener = () => setTick((t) => t + 1);
    listeners.add(listener);
    startTimer();
    return () => {
      listeners.delete(listener);
      stopTimer();
    };
  }, []);

  return sharedTime;
}
