"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { GameState } from "@/lib/types";
import { DICE_ROLL_MS, SETTLE_BUFFER_MS, TOKEN_STEP_MS, planMove } from "@/lib/animTiming";
import { useAutoPlay } from "@/lib/useAutoPlay";
import CutTitle from "@/components/ui/CutTitle";
import Token from "@/components/ui/Token";
import Board from "./Board";
import CenterPanel from "./CenterPanel";
import BuyModal from "./modals/BuyModal";
import AuctionModal from "./modals/AuctionModal";
import CardModal from "./modals/CardModal";
import JailModal from "./modals/JailModal";
import BankruptModal from "./modals/BankruptModal";
import WinModal from "./modals/WinModal";
import ManageModal from "./modals/ManageModal";
import LeaveGameModal from "./modals/LeaveGameModal";
import PlayerDetailModal from "./modals/PlayerDetailModal";
import PropertyStatsPanel from "./PropertyStatsPanel";
import LogPanel from "./LogPanel";
import MoneyAlerts from "./MoneyAlerts";
import { useMoneyEvents } from "./useMoneyEvents";

/**
 * คำนวณว่าตอนนี้ควร "หน่วง" การแสดง Modal ผลลัพธ์ (ซื้อที่ดิน/การ์ด/ล้มละลาย/ประมูล/คุก/จบเกม) อยู่
 * หรือไม่ และควรบล็อกปุ่ม "จัดการทรัพย์สิน"/"จบตา"/"ทอยอีกครั้ง" หรือไม่ เพื่อรอให้แอนิเมชัน
 * ลูกเต๋า + ตัวเดินเดินบนกระดานเล่นจบก่อน (แก้ข้อ 1, 2)
 *
 * ข้อควรระวังสำคัญ (บั๊กที่ทำให้เวอร์ชันก่อนหน้าไม่ทำงาน): ห้ามคำนวณ "delay ต้องหน่วงเท่าไร"
 * ไว้ใน useEffect แล้วอ่านผลจาก ref ตอน return ของ render เดียวกัน เพราะ useEffect รันหลัง
 * render เสร็จเสมอ — เฟรมแรกที่ตำแหน่ง/ลูกเต๋าเปลี่ยน (จังหวะที่ต้องหน่วงมากที่สุด) จะยังอ่านค่า
 * ref เก่า (ที่ยังไม่ถูกอัปเดต) ได้ผลเป็น "ไม่ต้องหน่วง" เสมอ ทำให้ Modal โผล่/ปุ่มกดได้ทันที
 * ไม่ถูกบล็อกเลยสักครั้ง จึงต้องคำนวณ diff ของตำแหน่ง "ในระหว่าง render ตรง ๆ" แล้วเรียก
 * setState ทันทีถ้าค่าจริงเปลี่ยน (รูปแบบที่ React รองรับอย่างเป็นทางการ — React จะ re-render
 * ซ้ำด้วยค่าใหม่ก่อน paint จริงให้เอง ผู้ใช้จะไม่เห็นเฟรมที่ยังไม่ทันอัปเดตเลย)
 */
function useSettlingPending(state: GameState): boolean {
  const [snapshot, setSnapshot] = useState<{ positions: Record<string, number>; diceSeq: number | null }>(
    () => {
      const positions: Record<string, number> = {};
      Object.values(state.players).forEach((p) => { positions[p.id] = p.position; });
      return { positions, diceSeq: state.dice?.rollSeq ?? null };
    },
  );
  const [holdUntil, setHoldUntil] = useState(0);
  const [, forceTick] = useState(0);
  // ค่าที่ใช้ใน render รอบนี้: setState มีผลรอบถัดไป แต่ผู้เรียกต้องรู้ว่ากำลังรอตั้งแต่รอบแรก
  let hold = holdUntil;

  const currentPositions: Record<string, number> = {};
  Object.values(state.players).forEach((p) => { currentPositions[p.id] = p.position; });
  const currentDiceSeq = state.dice?.rollSeq ?? null;

  const playerIds = new Set([...Object.keys(currentPositions), ...Object.keys(snapshot.positions)]);
  const positionsChanged = [...playerIds].some((id) => currentPositions[id] !== snapshot.positions[id]);
  const diceSeqChanged = currentDiceSeq !== snapshot.diceSeq;

  // คำนวณ "สด" ระหว่าง render เลย ไม่รอ useEffect — ให้ผลลัพธ์มีผลตั้งแต่เฟรมแรกที่ค่าจริงเปลี่ยน
  if (positionsChanged || diceSeqChanged) {
    const diceChanged = diceSeqChanged && currentDiceSeq !== null;
    // แม้ไม่ได้ขยับ (ทอยออกจากคุกไม่สำเร็จ) ก็ต้องรอลูกเต๋าหยุดก่อนเผยผล
    let maxDelay = diceChanged ? DICE_ROLL_MS + SETTLE_BUFFER_MS : 0;
    Object.values(state.players).forEach((p) => {
      const prevPos = snapshot.positions[p.id];
      if (prevPos === undefined || prevPos === p.position) return;

      // ถ้าเป็นตัวเดินของผู้เล่นปัจจุบันและมาจากการทอยลูกเต๋ารอบใหม่ ต้องรอแอนิเมชัน
      // ลูกเต๋าสั่นจบก่อน (ตรงกับที่ Board.tsx หน่วงเริ่ม hop ด้วย DICE_ROLL_MS เช่นกัน)
      const byDice = diceChanged && p.id === state.currentPlayerId;
      const { walk } = planMove(prevPos, p.position, p.inJail, byDice ? state.dice!.d1 + state.dice!.d2 : null);
      const delay = SETTLE_BUFFER_MS + (byDice ? DICE_ROLL_MS : 0) + (walk > 0 ? (walk + 1) * TOKEN_STEP_MS : 0);
      if (delay > maxDelay) maxDelay = delay;
    });

    setSnapshot({ positions: currentPositions, diceSeq: currentDiceSeq });
    if (maxDelay > 0) {
      hold = Math.max(holdUntil, Date.now() + maxDelay);
      setHoldUntil(hold);
    }
  }

  const settling = Date.now() < hold;

  // ตั้งเวลาไว้ "สะกิด" ให้ re-render อีกครั้งพอดีตอนครบกำหนด เพื่อให้ settling กลับเป็น false
  // (ตัว state holdUntil เองไม่ต้องเปลี่ยนค่า แค่ต้องมี re-render เกิดขึ้นตอนนั้นเพื่อคำนวณใหม่)
  useEffect(() => {
    if (!settling) return;
    const msLeft = Math.max(0, holdUntil - Date.now());
    const t = window.setTimeout(() => forceTick((n) => n + 1), msLeft + 30);
    return () => window.clearTimeout(t);
  }, [settling, holdUntil]);

  return settling;
}

export default function GameScreen({
  state,
  roomId,
  playerId,
}: {
  state: GameState;
  roomId: string;
  playerId: string;
}) {
  const [manageOpen, setManageOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const settling = useSettlingPending(state);
  useAutoPlay(state, roomId, settling);
  const moneyEvents = useMoneyEvents(state, settling);
  // ยอดเงินในแผงผู้เล่นเปลี่ยนพร้อมกับแจ้งเตือน ไม่เฉลยก่อนตัวเดินถึงช่อง
  const shownCash = useRef<Record<string, number>>({});
  if (!settling) shownCash.current = Object.fromEntries(Object.values(state.players).map((p) => [p.id, p.cash]));

  const me = state.players[playerId];
  // ปุ่ม "ออกจากเกม" ใช้ได้เฉพาะตอนกำลังเล่นอยู่จริง และผู้เล่นยังไม่ล้มละลาย/ยังไม่ชนะไปแล้ว
  const canLeave = state.status === "PLAYING" && me && me.status !== "BANKRUPT" && me.status !== "WINNER";

  // เมื่อออกจากเกมสำเร็จ (สถานะเปลี่ยนเป็นล้มละลายจริงแล้วผ่าน state จาก Firebase) ให้ปิด Modal
  // ยืนยันการออกจากเกมทิ้งไปเองอัตโนมัติ ไม่ต้องรอผู้เล่นกดปิดเอง
  useEffect(() => {
    if (!canLeave) { setLeaveOpen(false); setManageOpen(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canLeave]);

  const isMyTurn = state.status === "PLAYING" && state.currentPlayerId === playerId;

  return (
    <div className="fixed inset-0 flex flex-col">
      <header className="paper paper-flat paper-top z-30 flex-none flex items-center justify-between gap-3 px-3.5 sm:px-5 py-2">
        <div className="flex items-center gap-3 min-w-0">
          <span className="cut-title-sm"><CutTitle size="sm" /></span>
          <span className="tag !text-[.78rem]">ห้อง {state.roomCode}</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-2">
            {state.turnOrder.map((id) => {
              const p = state.players[id];
              if (!p) return null;
              const isTurn = state.currentPlayerId === id;
              return (
                <span key={id} title={p.name}
                  className={`transition-transform duration-200 ${isTurn ? "scale-125 -rotate-6" : ""} ${p.status === "BANKRUPT" ? "opacity-30 grayscale" : ""}`}>
                  <Token icon={p.tokenIcon} color={p.color} size={27} className={isTurn ? "outline outline-2 outline-ink" : ""} />
                </span>
              );
            })}
          </div>
          {/* กดแล้วต้องยืนยันก่อน เพราะนับเป็นล้มละลายทันที คนที่ออกแล้วกลับหน้าแรกได้เลย */}
          {canLeave ? (
            <button className="btn btn-sm btn-danger shrink-0" onClick={() => setLeaveOpen(true)}>ออกจากเกม</button>
          ) : (
            <Link href="/" className="btn btn-sm shrink-0 no-underline">กลับหน้าแรก</Link>
          )}
        </div>
      </header>

      <main className="relative flex-1 min-h-0 min-w-0 p-1.5">
        <Board state={state}>
          {/* จอแนวนอน: ผู้เล่น | ควบคุม | บันทึก สูงเท่ากัน — จอแนวตั้ง: ควบคุม > ผู้เล่น > บันทึก */}
          <div className="flex flex-col w-full landscape:h-[360px] landscape:max-h-full portrait:h-full portrait:gap-2 self-stretch my-auto min-w-0 landscape:flex-row justify-center gap-4">
            <PropertyStatsPanel state={state} playerId={playerId} cash={shownCash.current} moneyEvents={moneyEvents} onSelectPlayer={setSelectedPlayerId} />
            <CenterPanel
              state={state}
              roomId={roomId}
              playerId={playerId}
              onOpenManage={() => setManageOpen(true)}
              settling={settling}
            />
            <LogPanel state={state} />
          </div>
        </Board>
      </main>

      <MoneyAlerts events={moneyEvents.filter((e) => e.playerId === playerId)} />

      {/* แถบกระดาษพาดจอบอกว่าถึงตาแล้ว */}
      {isMyTurn && (
        <div key={state.turnNumber} aria-hidden className="fixed inset-x-0 top-[38%] z-40 pointer-events-none overflow-hidden py-6">
          <div className="paper animate-turn-strip py-4 text-center font-display text-[clamp(1.8rem,6vw,3.4rem)]" style={{ "--sheet": "rgb(var(--gold))" } as React.CSSProperties}>
            ตาของท่าน
          </div>
        </div>
      )}

      {!settling &&
        state.pending.kind === "BUY_DECISION" &&
        state.pending.playerId === playerId && (
          <BuyModal
            state={state}
            roomId={roomId}
            playerId={playerId}
            tileId={state.pending.tileId}
            onManage={() => setManageOpen(true)}
          />
        )}
      {!settling && state.pending.kind === "AUCTION" && (
        <AuctionModal state={state} roomId={roomId} playerId={playerId} />
      )}
      {!settling && state.pending.kind === "CARD" && state.pending.playerId === playerId && (
        <CardModal
          state={state}
          roomId={roomId}
          playerId={playerId}
          card={state.pending.card}
        />
      )}
      {!settling &&
        state.players[playerId]?.inJail &&
        state.currentPlayerId === playerId &&
        state.pending.kind === "NONE" &&
        !state.hasRolledThisTurn && (
          <JailModal state={state} roomId={roomId} playerId={playerId} />
        )}
      {!settling &&
        state.pending.kind === "BANKRUPT" &&
        state.pending.playerId === playerId && (
          <BankruptModal
            state={state}
            roomId={roomId}
            playerId={playerId}
            onManage={() => setManageOpen(true)}
          />
        )}
      {!settling && state.pending.kind === "GAME_OVER" && (
        <WinModal state={state} roomId={roomId} playerId={playerId} rankings={state.pending.rankings} />
      )}
      {/* ข้อ 4: ต้องวาง ManageModal ไว้ "ล่างสุด" ของ JSX เสมอ เพื่อให้ซ้อนทับอยู่บนสุด
          (ลำดับ DOM หลังกว่า = z-index สูงกว่าเมื่อไม่ได้กำหนด z-index ต่างกันชัดเจน)
          เดิมวางไว้บนสุดของไฟล์ ทำให้ตอนเปิดจาก BankruptModal มันไปโผล่ "หลัง" Modal ล้มละลาย
          กดปุ่มจัดการทรัพย์สินใด ๆ ข้างในไม่ได้เลย เพราะโดน BankruptModal บังอยู่ */}
      {manageOpen && (
        <ManageModal
          state={state}
          roomId={roomId}
          playerId={playerId}
          onClose={() => setManageOpen(false)}
        />
      )}
      {selectedPlayerId && state.players[selectedPlayerId] && (
        <PlayerDetailModal
          state={state}
          targetPlayerId={selectedPlayerId}
          viewerId={playerId}
          onClose={() => setSelectedPlayerId(null)}
        />
      )}
      {/* ปุ่ม "ออกจากเกม" ต้องกดใช้งานได้ทุกเมื่อ ไม่ว่าจะมี Modal อื่นค้างอยู่หรือไม่ก็ตาม
          จึงวางไว้ล่างสุดของ JSX เพื่อให้ซ้อนทับอยู่บนสุดเสมอ (เหนือแม้แต่ ManageModal) */}
      {leaveOpen && (
        <LeaveGameModal
          roomId={roomId}
          playerId={playerId}
          onClose={() => setLeaveOpen(false)}
        />
      )}
    </div>
  );
}
