"use client";

import { useEffect, useMemo, useRef, useState } from "react";

function formatTime(totalSeconds) {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(clamped / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (clamped % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function useBeep() {
  const ctxRef = useRef(null);
  useEffect(() => {
    return () => {
      if (ctxRef.current) {
        ctxRef.current.close();
      }
    };
  }, []);

  return () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!ctxRef.current) ctxRef.current = new AudioCtx();
      const ctx = ctxRef.current;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = 880;
      o.connect(g);
      g.connect(ctx.destination);
      const now = ctx.currentTime;
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(0.15, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
      o.start(now);
      o.stop(now + 0.65);
    } catch (_) {
      // ignore sound errors
    }
  };
}

export default function Page() {
  const [durationSec, setDurationSec] = useState(25 * 60);
  const [remainingSec, setRemainingSec] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const lastTickRef = useRef(null);
  const intervalRef = useRef(null);
  const beep = useBeep();

  const progress = useMemo(() => {
    if (durationSec <= 0) return 0;
    return Math.min(1, Math.max(0, 1 - remainingSec / durationSec));
  }, [durationSec, remainingSec]);

  const setPreset = (sec) => {
    stop();
    setDurationSec(sec);
    setRemainingSec(sec);
  };

  const tick = () => {
    const now = Date.now();
    const last = lastTickRef.current ?? now;
    const delta = (now - last) / 1000;
    lastTickRef.current = now;
    setRemainingSec((prev) => {
      const next = Math.max(0, prev - delta);
      if (prev > 0 && next === 0) {
        beep();
        stop();
      }
      return next;
    });
  };

  const start = () => {
    if (isRunning || durationSec <= 0) return;
    setIsRunning(true);
    lastTickRef.current = Date.now();
    intervalRef.current = setInterval(tick, 200);
  };

  const pause = () => {
    if (!isRunning) return;
    setIsRunning(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = null;
    lastTickRef.current = null;
  };

  const stop = () => {
    pause();
  };

  const reset = () => {
    stop();
    setRemainingSec(durationSec);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.code === "Space") {
        e.preventDefault();
        isRunning ? pause() : start();
      }
      if (e.code === "KeyR") {
        reset();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isRunning]);

  useEffect(() => () => intervalRef.current && clearInterval(intervalRef.current), []);

  const circumference = 2 * Math.PI * 120; // r=120
  const dashOffset = circumference * (1 - progress);

  const onMinutesChange = (e) => {
    const value = Math.max(0, Math.min(1440, Number(e.target.value) || 0));
    const sec = Math.round(value * 60);
    setPreset(sec);
  };

  return (
    <main className="container">
      <div className="card">
        <h1 className="title">Timer</h1>

        <div className="ring">
          <svg width="300" height="300" viewBox="0 0 300 300">
            <circle cx="150" cy="150" r="120" className="track" />
            <circle
              cx="150"
              cy="150"
              r="120"
              className="progress"
              style={{
                strokeDasharray: `${circumference} ${circumference}`,
                strokeDashoffset: dashOffset,
              }}
            />
            <text x="150" y="155" textAnchor="middle" className="time">
              {formatTime(remainingSec)}
            </text>
          </svg>
        </div>

        <div className="controls">
          <button className="btn primary" onClick={isRunning ? pause : start}>
            {isRunning ? "Pause" : "Start"}
          </button>
          <button className="btn" onClick={reset} disabled={remainingSec === durationSec}>
            Reset
          </button>
        </div>

        <div className="presets">
          <button className="chip" onClick={() => setPreset(25 * 60)}>Pomodoro 25:00</button>
          <button className="chip" onClick={() => setPreset(5 * 60)}>Break 5:00</button>
          <button className="chip" onClick={() => setPreset(15 * 60)}>Long 15:00</button>
        </div>

        <div className="inputs">
          <label>
            Minutes
            <input
              type="number"
              min="0"
              max="1440"
              inputMode="numeric"
              onChange={onMinutesChange}
              value={Math.round(durationSec / 60)}
            />
          </label>
        </div>

        <p className="hint">
          Space to start/pause ? R to reset
        </p>
      </div>
    </main>
  );
}
