"use client";
import { useEffect, useRef } from "react";
import { GameState } from "@/lib/types";

const KIND_BULLET: Record<string, string> = {
  info: "bg-gold",
  warn: "bg-[var(--group-orange)]",
  danger: "bg-seal",
  money: "bg-[var(--group-green)]",
};

export default function LogPanel({ state }: { state: GameState }) {
  const logs = [...state.logs].slice(-60);
  const logContainerRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);
  const lastLogId = logs[logs.length - 1]?.id;

  useEffect(() => {
    const container = logContainerRef.current;
    if (!container || !lastLogId || !stickToBottomRef.current) return;
    requestAnimationFrame(() => {
      container.scrollTop = container.scrollHeight;
    });
  }, [lastLogId]);

  function handleScroll() {
    const container = logContainerRef.current;
    if (!container) return;
    stickToBottomRef.current =
      container.scrollHeight - container.scrollTop - container.clientHeight < 40;
  }

  return (
    <div className="order-3 w-full max-w-[380px] mx-auto landscape:w-[350px] landscape:max-w-[350px] landscape:mx-0 landscape:h-full landscape:min-h-0 min-w-0 flex flex-col paper panel [@media(orientation:landscape)_and_(max-height:500px)]:hidden [@media(orientation:portrait)_and_(max-height:600px)]:hidden portrait:flex-1 portrait:basis-0 portrait:min-h-[52px] portrait:max-h-64">
      <h2 className="panel-title m-0 px-4 pt-3 pb-1 text-[1rem]">บันทึกเกม</h2>
      <div
        ref={logContainerRef}
        onScroll={handleScroll}
        className="log-body flex-1 min-h-0 overflow-y-auto overflow-x-hidden scrollbar-thin px-4 pb-3"
      >
        {logs.length === 0 ? (
          <div className="text-[.78rem] text-ink-soft text-center py-8">
            ยังไม่มีเหตุการณ์ในเกมนี้
          </div>
        ) : (
          <ul className="list-none m-0 p-0">
            {logs.map((l, i) => (
              <li
                key={l.id}
                className={`flex items-start gap-2 py-1.5 text-[.78rem] leading-snug text-ink border-b border-dashed border-paper-line last:border-b-0 ${
                  i === logs.length - 1 ? "animate-fade-in" : ""
                }`}
              >
                <span
                  className={`inline-block w-2 h-2 flex-none mt-[5px] ${KIND_BULLET[l.kind || "info"]}`}
                  aria-hidden="true"
                />
                <span className="min-w-0 break-words">{l.text}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
