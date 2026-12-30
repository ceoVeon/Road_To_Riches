"use client";
import { GameState } from "@/lib/types";
import Token from "@/components/ui/Token";
import AnimatedNumber from "./AnimatedNumber";
import { MONEY_ALERT_MS, MoneyEvent } from "./useMoneyEvents";

/**
 * แผงรายชื่อผู้เล่นแบบย่อ กดที่แถวผู้เล่นเพื่อเปิด PlayerDetailModal ดูรายละเอียดเชิงลึก
 */
export default function PropertyStatsPanel({
  state,
  playerId,
  cash,
  moneyEvents,
  onSelectPlayer,
}: {
  state: GameState;
  playerId: string;
  /** ยอดเงินที่ให้แสดง (หน่วงไว้จนตัวเดินหยุด) */
  cash: Record<string, number>;
  moneyEvents: MoneyEvent[];
  onSelectPlayer: (targetPlayerId: string) => void;
}) {
  const players = state.turnOrder.map((id) => state.players[id]).filter(Boolean);

  return (
    <div
      className="
        order-2 landscape:order-1
        w-full max-w-[380px] mx-auto
        landscape:w-[350px] landscape:max-w-[350px] landscape:mx-0 landscape:self-start landscape:max-h-full landscape:min-h-0
        min-w-0 flex flex-col portrait:flex-none paper panel
      "
    >
      <h2 className="panel-title m-0 px-4 pt-3 pb-1 text-[1rem]">ผู้เล่น</h2>

      <div className="panel-list flex-1 landscape:min-h-0 overflow-y-auto overflow-x-hidden scrollbar-thin px-3 py-2.5 flex flex-col gap-2">
        {players.map((p) => {
          const isTurn = state.currentPlayerId === p.id;
          const bankrupt = p.status === "BANKRUPT";
          const offline = !p.isBot && !p.connected;

          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectPlayer(p.id)}
              title={`ดูรายละเอียดของ ${p.name}`}
              className={`player-row relative min-w-0 text-left px-2.5 py-2 transition-colors cursor-pointer ${
                isTurn
                  ? "bg-gold/25 border-2 border-ink"
                  : "bg-paper-hi border border-paper-line hover:border-ink/50"
              } ${bankrupt ? "opacity-50" : ""}`}
            >
              <span aria-hidden className="player-chips absolute right-1.5 top-1 lg:right-2 lg:top-auto lg:bottom-1 z-10 flex flex-col items-end gap-0.5 pointer-events-none">
                {moneyEvents.filter((e) => e.playerId === p.id).slice(-2).map((e) => (
                  <span key={e.key} title={e.reason}
                    className={`money-chip num px-1.5 py-0.5 text-[.8rem] font-bold leading-tight shadow-cut ${e.amount > 0 ? "bg-[#8fd19e] text-ink" : "bg-seal text-white"}`}
                    style={{ animationDuration: `${MONEY_ALERT_MS}ms` }}>
                    {e.amount > 0 ? "+" : "−"}{Math.abs(e.amount).toLocaleString()}
                  </span>
                ))}
              </span>
              <div className="flex items-center gap-2.5">
                <span className="token-slot flex-none"><Token icon={p.tokenIcon} color={p.color} size={34} /></span>

                <div className="player-line flex-1 min-w-0">
                  <div className="font-semibold text-[.76rem] md:text-[.82rem] flex items-center gap-1.5 flex-wrap">
                    <span className={`truncate ${p.id === playerId ? "player-me" : ""}`}>
                      {p.name}
                    </span>
                    {p.id === playerId && <span className="flex-none">(ท่าน)</span>}

                    {isTurn && <span className="compact-hide tag">กำลังเล่น</span>}
                    {p.isHost && <span className="compact-hide tag bg-peach">หัวห้อง</span>}
                    {p.isBot && <span className="compact-hide tag bg-sky">บอท</span>}
                    {offline && <span className="tag bg-seal text-white">ออฟไลน์</span>}
                    {p.inJail && <span className="tag bg-seal text-white">ในคุก</span>}
                    {bankrupt && <span className="tag bg-ink text-white">ล้มละลาย</span>}
                  </div>

                  <div className="player-cash text-[.72rem] md:text-[.78rem] text-ink-soft whitespace-nowrap">
                    <span className="compact-hide">เงิน </span>
                    <AnimatedNumber value={cash[p.id] ?? p.cash} className="num font-semibold text-felt" />
                    <span className="compact-hide"> บาท</span>
                  </div>
                </div>

                <span className="panel-wide text-ink-soft text-[.95rem] flex-none" aria-hidden="true">
                  ›
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
