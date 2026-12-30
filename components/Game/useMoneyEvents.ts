"use client";
import { useEffect, useRef, useState } from "react";
import { GameState, Transaction } from "@/lib/types";

export interface MoneyEvent {
  key: string;
  playerId: string;
  /** บวก = ได้เงิน, ลบ = เสียเงิน */
  amount: number;
  reason: string;
}

export const MONEY_ALERT_MS = 3000;

function reasonOf(tx: Transaction, gain: boolean, state: GameState): string {
  const other = state.players[gain ? tx.from : tx.to]?.name;
  switch (tx.type) {
    case "SALARY": return "เงินเดือน ผ่านจุดเริ่มต้น";
    case "RENT_PAYMENT": return gain ? `ค่าเช่าจาก ${other ?? "ผู้เล่น"}` : `จ่ายค่าเช่าให้ ${other ?? "ผู้เล่น"}`;
    case "TAX": return "จ่ายภาษี";
    case "CARD_REWARD":
    case "CARD_PENALTY": return "จากการ์ด";
    case "JAIL_FINE": return "ค่าปรับออกจากคุก";
    case "PROPERTY_PURCHASE": return "ซื้อที่ดิน";
    case "AUCTION": return "ชนะประมูลที่ดิน";
    case "HOUSE_PURCHASE": return "สร้างบ้าน";
    case "HOTEL_PURCHASE": return "สร้างโรงแรม";
    case "BUILDING_SALE": return "ขายสิ่งปลูกสร้าง";
    case "MORTGAGE": return "จำนองที่ดิน";
    case "MORTGAGE_REPAY": return "ไถ่ถอนที่ดิน";
    case "DICE_LOCK": return "ล็อคผลลูกเต๋า";
    default: return gain ? "ได้รับเงิน" : "จ่ายเงิน";
  }
}

/**
 * แปลงรายการเงินใหม่ใน state.transactions เป็นการแจ้งเตือนที่หายไปเองใน MONEY_ALERT_MS
 * ระหว่าง settling (ลูกเต๋า/ตัวเดินยังขยับ) จะรอก่อน เพื่อไม่ให้เฉลยผลก่อนตัวเดินถึงช่อง
 */
export function useMoneyEvents(state: GameState, settling: boolean): MoneyEvent[] {
  const [events, setEvents] = useState<MoneyEvent[]>([]);
  // รายการที่มีอยู่แล้วตอนเปิดหน้าไม่ต้องแจ้งซ้ำ
  const seen = useRef<Set<string> | null>(null);
  if (!seen.current) seen.current = new Set(state.transactions.map((t) => t.id));
  const timers = useRef<number[]>([]);

  useEffect(() => {
    if (settling) return;
    const fresh = state.transactions.filter((t) => !seen.current!.has(t.id));
    if (fresh.length === 0) return;
    fresh.forEach((t) => seen.current!.add(t.id));

    // รวมรายการชนิดเดียวกันของคนเดียวกัน เช่น การ์ด "ทุกคนจ่ายให้ท่าน" ให้เป็นยอดเดียว
    const merged = new Map<string, MoneyEvent>();
    const add = (playerId: string, amount: number, tx: Transaction) => {
      if (!state.players[playerId] || amount === 0) return;
      const id = `${playerId}:${tx.type}:${amount > 0}`;
      const prev = merged.get(id);
      if (prev) prev.amount += amount;
      else merged.set(id, { key: tx.id + id, playerId, amount, reason: reasonOf(tx, amount > 0, state) });
    };
    fresh.forEach((t) => { add(t.to, t.amount, t); add(t.from, -t.amount, t); });

    const batch = [...merged.values()];
    const keys = new Set(batch.map((e) => e.key));
    setEvents((cur) => [...cur, ...batch]);
    timers.current.push(window.setTimeout(
      () => setEvents((cur) => cur.filter((e) => !keys.has(e.key))), MONEY_ALERT_MS,
    ));
  }, [state, settling]);

  useEffect(() => () => { timers.current.forEach((t) => window.clearTimeout(t)); }, []);

  return events;
}
