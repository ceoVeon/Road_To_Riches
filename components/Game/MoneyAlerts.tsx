"use client";
import { MONEY_ALERT_MS, MoneyEvent } from "./useMoneyEvents";

const COINS = [-150, -95, -40, 40, 95, 150];

/** แผ่นกระดาษแจ้งเงินเข้า/ออกของผู้เล่นเอง ลอยเหนือทุกอย่างรวมถึง Modal แต่ไม่บังการกด */
export default function MoneyAlerts({ events }: { events: MoneyEvent[] }) {
  return (
    <div role="status" className="fixed inset-x-0 top-[62px] z-[70] pointer-events-none flex flex-col items-center gap-3 px-4">
      {events.slice(-3).map((e) => {
        const gain = e.amount > 0;
        return (
          <div key={e.key} className={`relative ${gain ? "money-gain" : "money-loss"}`} style={{ animationDuration: `${MONEY_ALERT_MS}ms` }}>
            {gain && COINS.map((x, i) => (
              <span key={x} aria-hidden className="money-coin"
                style={{ "--x": `${x}px`, "--y": `${-26 - (i % 3) * 16}px`, animationDelay: `${120 + i * 35}ms` } as React.CSSProperties}>
                ฿
              </span>
            ))}
            <div
              className={`paper px-6 py-2.5 text-center ${gain ? "text-ink" : "text-white"}`}
              style={{ "--sheet": gain ? "#8fd19e" : "rgb(var(--seal))" } as React.CSSProperties}
            >
              <div className="text-[.82rem] font-semibold">{gain ? "ได้เงิน" : "เสียเงิน"}: {e.reason}</div>
              <div className="num font-display text-[clamp(1.7rem,5vw,2.4rem)] leading-tight">
                {gain ? "+" : "−"}{Math.abs(e.amount).toLocaleString()}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
