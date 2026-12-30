"use client";
import { type ReactNode, useEffect, useId, useRef } from "react";

const TONES = {
  teal: { bg: "rgb(var(--felt))", fg: "#fff" },
  marigold: { bg: "rgb(var(--gold))", fg: "rgb(var(--ink))" },
  tomato: { bg: "rgb(var(--seal))", fg: "#fff" },
  ink: { bg: "rgb(var(--ink))", fg: "#fff" },
};

/** ฉากหลังของ Modal ทุกตัว กด Esc หรือกดนอกกระดาษเพื่อปิด (เฉพาะตัวที่ส่ง onClose มา) */
export function Overlay({ children, onClose }: { children: ReactNode; onClose?: () => void }) {
  useEffect(() => {
    if (!onClose) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-ink/60 animate-fade-in"
      onClick={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
    >
      {children}
    </div>
  );
}

/** กระดาษหนึ่งแผ่นแปะเทป มีหัวกระดาษสี ใช้เป็นโครงของ Modal ทุกตัว */
export default function Modal({
  title, kicker, tone = "teal", headerColor, width = 380, error, onClose, footer, children,
}: {
  title: ReactNode;
  kicker?: ReactNode;
  tone?: keyof typeof TONES;
  /** สีหัวกระดาษเฉพาะกิจ เช่น สีกลุ่มที่ดินหรือสีผู้เล่น */
  headerColor?: string;
  width?: number;
  error?: string;
  onClose?: () => void;
  /** แถวปุ่มด้านล่าง อยู่กับที่เสมอแม้เนื้อหาจะยาวจนต้องเลื่อน */
  footer?: ReactNode;
  children?: ReactNode;
}) {
  const titleId = useId();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  const t = headerColor ? { bg: headerColor, fg: "rgb(var(--ink))" } : TONES[tone];
  return (
    <Overlay onClose={onClose}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="paper max-w-full max-h-full flex flex-col outline-none animate-paper-slap"
        style={{ width }}
      >
        <span className="tape -top-3 left-1/2 -ml-[42px] -rotate-2 z-10" />
        <div
          className="paper paper-flat flex-none mx-3 mt-4 px-4 py-2.5 flex items-start justify-between gap-3"
          style={{ "--sheet": t.bg, color: t.fg } as React.CSSProperties}
        >
          {/* บนกระดาษสีเฉพาะกิจ (บางสีเข้ม บางสีอ่อน) แปะป้ายขาวรองตัวหนังสือ ให้อ่านชัดทุกสี */}
          <div className={`min-w-0 ${headerColor ? "bg-paper-hi shadow-cut px-3 py-1.5 -rotate-1" : ""}`}>
            {kicker && <p className="m-0 mb-0.5 text-[.76rem]">{kicker}</p>}
            <h3 id={titleId} className="m-0 text-[1.2rem] leading-snug break-words">{title}</h3>
          </div>
          {onClose && (
            <button type="button" aria-label="ปิด" onClick={onClose}
              className={`flex-none w-8 h-8 -mr-1.5 border-0 text-inherit text-lg leading-none ${headerColor ? "bg-paper-hi shadow-cut" : "bg-transparent"}`}>
              ✕
            </button>
          )}
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin px-5 py-4">
          {error && <div role="alert" className="note note-error mb-3">{error}</div>}
          {children}
        </div>
        {footer && <div className="flex-none flex flex-wrap gap-2.5 px-5 pb-6 pt-1">{footer}</div>}
      </div>
    </Overlay>
  );
}
