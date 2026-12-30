"use client";
import { useEffect, useState } from "react";
import { GameState } from "@/lib/types";
import { actions, serverNow } from "@/lib/roomService";
import { BOARD, DICE_LOCK_COST } from "@/lib/boardData";
import { useAction } from "@/components/ui/useAction";
import DiceTray from "./DiceTray";

type Parity = "EVEN" | "ODD" | null;
type Range = "LOW" | "HIGH" | null;

/** นับถอยหลังเวลาที่เหลือของเทิร์นปัจจุบัน (อิงเวลาเซิร์ฟเวอร์) */
function useCountdown(deadline: number | null): number | null {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!deadline) { setSecondsLeft(null); return; }
    const tick = () => setSecondsLeft(Math.max(0, Math.ceil((deadline - serverNow()) / 1000)));
    tick();
    const iv = window.setInterval(tick, 500);
    return () => window.clearInterval(iv);
  }, [deadline]);
  return secondsLeft;
}

function lockLabel(parity: Parity, range: Range) {
  return [
    parity && (parity === "EVEN" ? "คู่" : "คี่"),
    range && (range === "LOW" ? "ต่ำ" : "สูง"),
  ].filter(Boolean).join(" + ");
}

/** บอกคนที่รออยู่ว่ากำลังรอใครทำอะไร */
function waitingText(state: GameState, playerId: string): string {
  const p = state.pending;
  const name = (id: string) => state.players[id]?.name ?? "ผู้เล่น";
  switch (p.kind) {
    case "BUY_DECISION": return p.playerId === playerId ? "" : `${name(p.playerId)} กำลังตัดสินใจซื้อ${BOARD[p.tileId].name}`;
    case "CARD": return p.playerId === playerId ? "" : `${name(p.playerId)} เปิดได้การ์ด "${p.card.title}"`;
    case "BANKRUPT": return p.playerId === playerId ? "" : `${name(p.playerId)} กำลังหาเงินใช้หนี้`;
    case "AUCTION": return `กำลังประมูล${BOARD[p.tileId].name}`;
    case "NONE": return state.currentPlayerId === playerId || !state.currentPlayerId ? "" : `รอ ${name(state.currentPlayerId)} เล่น`;
    default: return "";
  }
}

/**
 * แผงควบคุมหลัก: สถานะเทิร์น ลูกเต๋า และปุ่มการกระทำ
 * จอแนวนอนอยู่ตรงกลางระหว่างแผงผู้เล่นกับบันทึก จอแนวตั้งอยู่บนสุด
 */
export default function CenterPanel({ state, roomId, playerId, onOpenManage, settling }: {
  state: GameState;
  roomId: string;
  playerId: string;
  onOpenManage: () => void;
  /** ลูกเต๋า/ตัวเดินยังขยับอยู่ — ซ่อนปุ่มไว้ก่อนจนกว่าผลบนกระดานจะแสดงครบ */
  settling: boolean;
}) {
  const { busy, error, run } = useAction();
  const [selParity, setSelParity] = useState<Parity>(null);
  const [selRange, setSelRange] = useState<Range>(null);
  const secondsLeft = useCountdown(state.turnDeadline);

  const me = state.players[playerId];
  const current = state.currentPlayerId ? state.players[state.currentPlayerId] : null;
  const isMyTurn = current?.id === playerId;
  const free = isMyTurn && state.pending.kind === "NONE" && !settling;
  const canRoll = free && !me.inJail && (!state.hasRolledThisTurn || state.canRollAgain);
  // จบตาได้แม้ยังติดคุก (ทอยออกไม่สำเร็จ) ไม่อย่างนั้นจะไม่มีปุ่มให้กดเลย
  const canEndTurn = free && state.hasRolledThisTurn && !state.canRollAgain;

  const lock = state.diceLock?.playerId === playerId ? state.diceLock : null;
  const lockCost = (selParity ? DICE_LOCK_COST : 0) + (selRange ? DICE_LOCK_COST : 0);
  const waiting = settling ? "" : waitingText(state, playerId);

  // ตัวเลือกล็อคที่เลือกค้างไว้ต้องไม่ติดไปถึงตาถัดไป
  useEffect(() => { setSelParity(null); setSelRange(null); }, [state.turnNumber]);

  const chip = (label: string, on: boolean, toggle: () => void) => (
    <button key={label} type="button" aria-pressed={on} disabled={busy} onClick={toggle}
      className={`panel-chip flex-1 py-1 text-[.8rem] font-semibold border-[1.5px] rounded-[3px] transition-transform ${on ? "bg-gold border-ink -rotate-2 scale-105" : "bg-paper-hi border-ink/30 hover:border-ink"}`}>
      {label}
    </button>
  );

  return (
    <section
      aria-label="แผงควบคุม"
      className="paper panel order-1 landscape:order-2 w-full max-w-[380px] mx-auto landscape:w-[320px] landscape:max-w-[320px] landscape:mx-0 landscape:h-full landscape:min-h-0 min-w-0 flex flex-col portrait:flex-none"
    >
      <span className="tape -top-2 left-1/2 -ml-[42px] rotate-2 z-10" />
      <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin flex flex-col items-center landscape:[justify-content:safe_center] gap-2.5 px-4 pt-6 pb-4 panel-pad">
        <div className="panel-head w-full flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="panel-kicker text-[.74rem] text-ink-soft">ตาที่ {state.turnNumber}</div>
            <div className="panel-name text-[.95rem] font-semibold truncate">{isMyTurn ? "ตาของท่าน" : `ตาของ ${current?.name ?? "-"}`}</div>
          </div>
          {secondsLeft !== null && (
            <div
              className={`panel-timer num shrink-0 font-display text-[1.05rem] px-2.5 py-1 rounded-[3px] ${secondsLeft <= 15 ? "bg-seal text-white animate-bob" : "bg-gold/30"}`}
              title="ถ้าหมดเวลา ระบบจะเลือกทางที่ปลอดภัยให้อัตโนมัติ"
            >
              {secondsLeft} วิ
            </div>
          )}
        </div>

        <DiceTray dice={state.dice} />

        {canRoll && lock && (
          <div className="note w-full !py-1.5">ล็อคผลไว้แล้ว: <b>{lockLabel(lock.parity, lock.range)}</b></div>
        )}
        {canRoll && !lock && (
          <div className="panel-lock w-full">
            <div className="panel-kicker text-[.74rem] text-ink-soft mb-1">ล็อคผล<span className="compact-hide">ลูกเต๋า</span> ตัวเลือกละ {DICE_LOCK_COST} บาท</div>
            <div className="flex gap-1.5">
              {chip("คู่", selParity === "EVEN", () => setSelParity(selParity === "EVEN" ? null : "EVEN"))}
              {chip("คี่", selParity === "ODD", () => setSelParity(selParity === "ODD" ? null : "ODD"))}
              {chip("ต่ำ", selRange === "LOW", () => setSelRange(selRange === "LOW" ? null : "LOW"))}
              {chip("สูง", selRange === "HIGH", () => setSelRange(selRange === "HIGH" ? null : "HIGH"))}
            </div>
            {lockCost > 0 && (
              <button className="btn btn-sm w-full mt-2" disabled={busy || me.cash < lockCost}
                onClick={() => run(() => actions.activateDiceLock(roomId, playerId, selParity, selRange))}>
                {me.cash < lockCost ? "เงินไม่พอล็อค" : `จ่าย ${lockCost.toLocaleString()} บาท ล็อค${lockLabel(selParity, selRange)}`}
              </button>
            )}
          </div>
        )}

        {error && <div role="alert" className="note note-error w-full">{error}</div>}

        {canRoll && (
          <button className="btn btn-primary w-full !text-base" disabled={busy} onClick={() => run(() => actions.rollDice(roomId, playerId))}>
            {busy ? "กำลังทอย..." : state.canRollAgain ? "ได้แต้มคู่ ทอยอีกครั้ง" : "ทอยลูกเต๋า"}
          </button>
        )}
        {canEndTurn && (
          <button className="btn btn-primary w-full !text-base" disabled={busy} onClick={() => run(() => actions.endTurn(roomId, playerId))}>
            จบตา
          </button>
        )}
        {free && (
          <button className="btn w-full" onClick={onOpenManage}>จัดการทรัพย์สิน</button>
        )}
        {(waiting || settling) && (
          <p role="status" className="panel-status m-0 text-[.86rem] text-ink-soft text-center">{settling ? "กำลังเดินบนกระดาน..." : waiting}</p>
        )}
      </div>
    </section>
  );
}
