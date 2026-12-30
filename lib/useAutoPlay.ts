"use client";
import { useEffect, useRef, useState } from "react";
import { GameState } from "./types";
import * as engine from "./gameEngine";
import { dispatchAutoAction, serverNow } from "./roomService";
import { BOT_THINK_MIN_MS, BOT_THINK_MAX_MS } from "./boardData";

const RETRY_MS = 2000;

/** หาว่าตอนนี้ใครต้องตัดสินใจ (ใช้ตอนหมดเวลา) */
function pendingActor(state: GameState): string | null {
  const p = state.pending;
  switch (p.kind) {
    case "BUY_DECISION":
    case "CARD":
    case "BANKRUPT":
      return p.playerId;
    case "AUCTION":
      // คนที่ไม่ใช่ผู้นำราคาตัดสินใจก่อน แต่ถ้าเหลือผู้นำคนเดียวก็ต้องถอนตัวให้ ไม่อย่างนั้นประมูลไม่จบ
      return p.activeBidders.find((id) => id !== p.leaderId) ?? p.activeBidders[0] ?? null;
    case "NONE":
      return state.currentPlayerId;
    default:
      return null;
  }
}

/**
 * ทำงานเบื้องหลังในทุกแท็บที่เปิดห้องนี้อยู่ (ไม่ต้องมี Server แยก):
 * 1) ถ้าถึงคราวบอทตัดสินใจ จะหน่วงเวลาสั้น ๆ แล้วเล่นให้ โดยรอแอนิเมชันบนกระดานจบก่อน (settling)
 * 2) ถ้าเลย turnDeadline แล้วผู้เล่นจริงยังไม่ทำอะไร จะเลือก Action ที่ปลอดภัยให้ เกมจึงไม่ค้าง
 *
 * effect นี้ตั้งเวลาใหม่ทุกครั้งที่ state เปลี่ยน และล้างของเก่าใน cleanup เสมอ
 * เวลาที่บอทจะเดินถูกจำไว้ต่อ revision เพื่อไม่ให้การอัปเดตอื่น (เช่น สถานะออนไลน์) เลื่อนบอทออกไปเรื่อย ๆ
 */
export function useAutoPlay(state: GameState, roomId: string, settling: boolean) {
  const botDueRef = useRef<{ key: string; at: number } | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (state.status !== "PLAYING") return;
    const revision = engine.stateRevision(state);
    let retryTimer: number | undefined;

    const fire = (actorId: string, action: engine.AutoAction) => {
      dispatchAutoAction(roomId, actorId, action, revision).catch(() => {
        // ปกติแปลว่าแท็บอื่นทำไปแล้ว แต่ถ้าเป็นเน็ตหลุด ต้องลองใหม่ ไม่อย่างนั้นเกมค้าง
        retryTimer = window.setTimeout(() => setRetry((n) => n + 1), RETRY_MS);
      });
    };

    let timer: number | undefined;
    const bot = Object.values(state.players)
      .filter((p) => p.isBot)
      .map((p) => ({ id: p.id, action: engine.getAutoAction(state, p.id, { aggressive: true }) }))
      .find((b) => b.action);

    if (bot) {
      if (!settling) {
        const key = `${revision}:${retry}`;
        if (botDueRef.current?.key !== key) {
          const think = BOT_THINK_MIN_MS + Math.random() * (BOT_THINK_MAX_MS - BOT_THINK_MIN_MS);
          botDueRef.current = { key, at: Date.now() + think };
        }
        timer = window.setTimeout(() => fire(bot.id, bot.action!), Math.max(0, botDueRef.current.at - Date.now()));
      }
    } else if (state.turnDeadline) {
      timer = window.setTimeout(() => {
        const actorId = pendingActor(state);
        const action = actorId && engine.getAutoAction(state, actorId, { aggressive: false });
        if (actorId && action) fire(actorId, action);
      }, Math.max(0, state.turnDeadline - serverNow()) + 50);
    }

    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(retryTimer);
    };
  }, [state, roomId, settling, retry]);
}
