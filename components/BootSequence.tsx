"use client";

import { useEffect, useRef, useState } from "react";
import { BOOT_LORE, C2_ADDRESS, LORE } from "@/lib/lore";

interface BootSequenceProps {
  onComplete: () => void;
}

const BOOT_LINES = [
  `${LORE.hostname} :: ${BOOT_LORE.biosVersion}`,
  `${BOOT_LORE.kernel} / ${BOOT_LORE.volume}`,
  `${LORE.thisBoxIp} linked :: trace ${LORE.torOperatorIp}`,
  `beacon ${C2_ADDRESS} / timer ${LORE.timerUtc}`,
  `audit ${BOOT_LORE.auditId} :: root shell online`,
];

export default function BootSequence({ onComplete }: BootSequenceProps) {
  const [lines, setLines] = useState<string[]>([]);
  const [activeLine, setActiveLine] = useState(0);
  const [armed, setArmed] = useState(false);
  const completedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const delay = (ms: number) =>
      new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, ms);
        timers.push(timer);
      });

    const typeLine = async (line: string, index: number) => {
      setActiveLine(index);
      setLines((previous) => [...previous, ""]);
      for (let cursor = 1; cursor <= line.length; cursor += 3) {
        if (cancelled) return;
        await delay(cursor % 9 === 0 ? 7 : 11);
        setLines((previous) => {
          const next = [...previous];
          next[next.length - 1] = line.slice(0, Math.min(cursor, line.length));
          return next;
        });
      }
    };

    const run = async () => {
      await delay(90);
      for (let index = 0; index < BOOT_LINES.length; index += 1) {
        if (cancelled) return;
        await typeLine(BOOT_LINES[index], index);
        await delay(index === BOOT_LINES.length - 1 ? 140 : 42);
      }
      if (cancelled) return;
      setArmed(true);
      await delay(220);
      if (!cancelled && !completedRef.current) {
        completedRef.current = true;
        onComplete();
      }
    };

    run();
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [onComplete]);

  return (
    <section className="boot-sequence relative z-10 grid min-h-full place-items-center overflow-hidden" aria-label="Boot sequence">
      <div className="boot-vignette pointer-events-none fixed inset-0" aria-hidden />
      <div className="boot-grid pointer-events-none fixed inset-0" aria-hidden />
      <div className="boot-noise pointer-events-none fixed inset-0" aria-hidden />
      <div className="boot-panel boot-panel-left" aria-hidden>
        <span>RECOVERY</span>
        <strong>{LORE.thisBoxIp}</strong>
      </div>
      <div className="boot-panel boot-panel-right" aria-hidden>
        <span>BEACON</span>
        <strong>{C2_ADDRESS}</strong>
      </div>

      <div className="boot-core">
        <div className="boot-strapline">
          <p className="boot-kicker">ZetaCorp Recovery Console</p>
          <p className="boot-subtitle">forensic ingress / restricted root environment</p>
        </div>
        <h1 className="boot-title glitch-text" data-text={LORE.hostname}>
          {LORE.hostname}
        </h1>
        <div className="boot-telemetry" aria-hidden>
          <span>tty0 recovery</span>
          <span>{BOOT_LORE.auditId}</span>
        </div>
        <div className="boot-meter-shell" aria-hidden>
          <div className="boot-meter">
            <span
              style={{
                width: `${Math.min(100, (lines.length / BOOT_LINES.length) * 100)}%`,
              }}
            />
          </div>
          <span className="boot-meter-label">
            {String(lines.length).padStart(2, "0")}/{String(BOOT_LINES.length).padStart(2, "0")}
          </span>
        </div>

        <div className="boot-lines grid gap-1">
          {lines.map((line, index) => (
            <div className="boot-line grid grid-cols-[3.4rem_1fr_auto] gap-2.5" key={`${line}-${index}`}>
              <span className="boot-index">
                {String(index).padStart(2, "0")}
              </span>
              <span
                className={
                  index === activeLine ? "terminal-bright" : "terminal-glow"
                }
              >
                {line}
              </span>
              {index === lines.length - 1 && !armed ? (
                <span className="terminal-cursor" />
              ) : null}
            </div>
          ))}
        </div>

        <div
          className={armed ? "boot-warning boot-warning-armed" : "boot-warning"}
        >
          {armed ? "ROOT SHELL ONLINE" : "RECOVERY LINK STABILIZING"}
        </div>
      </div>
    </section>
  );
}
