import { nanoid } from "nanoid";
import {
  ref, set, get, remove, onValue, runTransaction, onDisconnect, serverTimestamp,
} from "firebase/database";
import { db } from "./firebase";
import { GameState, Player } from "./types";
import * as engine from "./gameEngine";
import { TURN_SECONDS } from "./boardData";

const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function genRoomCode(): string {
  let s = "";
  for (let i = 0; i < 5; i++) s += ROOM_CODE_ALPHABET[Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)];
  return s;
}

export function getOrCreateLocalPlayerId(roomId: string): string {
  if (typeof window === "undefined") return nanoid(10);
  const key = `sst_pid_${roomId}`;
  let id = localStorage.getItem(key);
  if (!id) {
    id = `p_${nanoid(10)}`;
    localStorage.setItem(key, id);
  }
  return id;
}

export function getSavedName(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("sst_name") || "";
}
export function saveName(name: string) {
  if (typeof window !== "undefined") localStorage.setItem("sst_name", name);
}

function roomRef(roomId: string) { return ref(db, `rooms/${roomId}`); }
function codeIndexRef(code: string) { return ref(db, `roomCodes/${code}`); }

export async function createRoom(hostName: string): Promise<{ roomId: string; playerId: string }> {
  const roomId = nanoid(12);
  const playerId = getOrCreateLocalPlayerId(roomId);
  const host = engine.makePlayer(playerId, hostName, true);
  let code = genRoomCode();
  // กันรหัสชนกับห้องที่มีอยู่ ไม่อย่างนั้นห้องเดิมจะเข้าด้วยรหัสไม่ได้อีก
  for (let i = 0; i < 5 && (await get(codeIndexRef(code))).exists(); i++) code = genRoomCode();
  const state = engine.createInitialGameState(roomId, code, host);
  await set(roomRef(roomId), state);
  await set(codeIndexRef(code), roomId);
  saveName(hostName);
  return { roomId, playerId };
}

export async function findRoomByCode(code: string): Promise<string | null> {
  const snap = await get(codeIndexRef(code.toUpperCase().trim()));
  return snap.exists() ? (snap.val() as string) : null;
}

export async function joinRoom(roomId: string, name: string): Promise<string> {
  const playerId = getOrCreateLocalPlayerId(roomId);
  saveName(name);
  const snap = await get(roomRef(roomId));
  if (!snap.exists()) throw new Error("ไม่พบห้องนี้");
  const state = engine.normalizeState(snap.val() as GameState);
  if (state.players[playerId]) return playerId; // เข้าร่วมซ้ำ (reconnect)
  const player = engine.makePlayer(playerId, name, false);
  await dispatch(roomId, (s) => engine.addPlayer(s, player));
  return playerId;
}

export function subscribeRoom(
  roomId: string,
  cb: (state: GameState | null) => void,
  onError?: (e: Error) => void,
) {
  return onValue(roomRef(roomId), (snap) => {
    const val = snap.val() as GameState | null;
    // ห้องที่ไม่มี status คือเศษข้อมูลที่ค้างหลังลบห้อง ถือว่าไม่มีห้อง
    cb(val && val.status && val.players ? engine.normalizeState(val) : null);
  }, onError);
}

// ---------- เวลาของเซิร์ฟเวอร์ ----------
// นาฬิกาแต่ละเครื่องไม่ตรงกัน ถ้าใช้ Date.now() ตรง ๆ เครื่องที่เดินเร็วจะบังคับหมดเวลาคนอื่นก่อนกำหนด
let clockOffset = 0;
let clockStarted = false;
export function serverNow(): number {
  if (!clockStarted && typeof window !== "undefined") {
    clockStarted = true;
    onValue(ref(db, ".info/serverTimeOffset"), (snap) => { clockOffset = Number(snap.val()) || 0; });
  }
  return Date.now() + clockOffset;
}

/** ผูกสถานะออนไลน์ของผู้เล่น (ผูกใหม่เองทุกครั้งที่เน็ตกลับมา) คืนฟังก์ชันสำหรับยกเลิก */
export function attachPresence(roomId: string, playerId: string): (stillMember: boolean) => void {
  const connRef = ref(db, `rooms/${roomId}/players/${playerId}/connected`);
  const seenRef = ref(db, `rooms/${roomId}/players/${playerId}/lastSeen`);
  const quiet = () => {};
  const unsub = onValue(ref(db, ".info/connected"), (snap) => {
    if (snap.val() !== true) return;
    onDisconnect(connRef).set(false).catch(quiet);
    onDisconnect(seenRef).set(serverTimestamp()).catch(quiet);
    set(connRef, true).catch(quiet);
  });
  return (stillMember) => {
    unsub();
    onDisconnect(connRef).cancel().catch(quiet);
    onDisconnect(seenRef).cancel().catch(quiet);
    // ถ้าออกจากห้องไปแล้วห้ามเขียน ไม่อย่างนั้นจะเกิดผู้เล่นผีที่ไม่มีข้อมูล
    if (stillMember) set(connRef, false).catch(quiet);
  };
}

// รันฟังก์ชันเกมภายใต้ Firebase transaction เพื่อลดปัญหา race condition
// (การ validate กติกาจริงยังทำในฝั่ง client ที่ dispatch แต่ transaction การันตีความเป็นอะตอมมิกของ state เดียวกัน)
async function dispatch(roomId: string, reducer: (s: GameState) => GameState | null): Promise<void> {
  let caughtError: Error | null = null;
  serverNow(); // เริ่มซิงก์นาฬิกาไว้ก่อน
  await runTransaction(roomRef(roomId), (current: GameState | null) => {
    // Firebase อาจรันฟังก์ชันนี้หลายรอบ (รอบแรกใช้ข้อมูลในเครื่องที่อาจเก่า) ต้องล้างผลของรอบก่อนเสมอ
    caughtError = null;
    if (!current) {
      caughtError = new Error("ไม่พบห้องนี้");
      return current;
    }
    try {
      const result = reducer(engine.normalizeState(current));
      if (!result) return null; // ลบห้อง
      // ต่ออายุ "นาฬิกาต่อเทิร์น" ทุกครั้งที่มี Action สำเร็จ ระหว่างเกมกำลังเล่นอยู่ (ข้อ 5)
      // ถ้าไม่มีใครทำอะไรก่อนหมดเวลา ตัวจับเวลาฝั่ง client จะเลือก Action ปลอดภัยให้อัตโนมัติ
      result.turnDeadline = result.status === "PLAYING" ? serverNow() + TURN_SECONDS * 1000 : null;
      return result;
    } catch (e) {
      caughtError = e as Error;
      return; // ยกเลิก transaction คงค่าเดิม
    }
    // แสดงผลเมื่อเซิร์ฟเวอร์ยืนยันแล้วเท่านั้น — ถ้าชนกับคนอื่น reducer จะรันใหม่และสุ่มลูกเต๋าใหม่
    // ผลชั่วคราวรอบแรกจึงต้องไม่ไปโผล่บนจอ (ไม่อย่างนั้นลูกเต๋าและแจ้งเตือนเงินจะขึ้นซ้ำ)
  }, { applyLocally: false });
  if (caughtError) throw caughtError;
}

// ---------- Actions ที่ UI เรียกใช้ ----------
export const actions = {
  setChoice: (roomId: string, playerId: string, patch: Partial<Pick<Player, "name" | "color" | "tokenIcon" | "isReady">>) =>
    dispatch(roomId, (s) => engine.setPlayerChoice(s, playerId, patch)),
  addBot: (roomId: string) => dispatch(roomId, (s) => engine.addBot(s)),
  // ออกจากห้องรอเอง หรือหัวห้องนำคนอื่นออก — ถ้าไม่เหลือผู้เล่นจริง ห้องและรหัสห้องจะถูกลบ
  removePlayer: async (roomId: string, requesterId: string, targetId: string) => {
    let emptiedCode: string | null = null;
    await dispatch(roomId, (s) => {
      const next = engine.removePlayer(s, requesterId, targetId);
      emptiedCode = next ? null : s.roomCode;
      return next;
    });
    if (emptiedCode) await remove(codeIndexRef(emptiedCode)).catch(() => {});
  },
  startGame: (roomId: string, playerId: string) => dispatch(roomId, (s) => engine.startGame(s, playerId)),
  rollDice: (roomId: string, playerId: string) => dispatch(roomId, (s) => engine.rollDice(s, playerId)),
  activateDiceLock: (roomId: string, playerId: string, parity: "EVEN" | "ODD" | null, range: "LOW" | "HIGH" | null) =>
    dispatch(roomId, (s) => engine.activateDiceLock(s, playerId, parity, range)),
  buyProperty: (roomId: string, playerId: string) => dispatch(roomId, (s) => engine.buyProperty(s, playerId)),
  declineProperty: (roomId: string, playerId: string) => dispatch(roomId, (s) => engine.declineProperty(s, playerId)),
  placeBid: (roomId: string, playerId: string) => dispatch(roomId, (s) => engine.placeBid(s, playerId)),
  foldAuction: (roomId: string, playerId: string) => dispatch(roomId, (s) => engine.foldAuction(s, playerId)),
  buildHouse: (roomId: string, playerId: string, tileId: number) => dispatch(roomId, (s) => engine.buildHouse(s, playerId, tileId)),
  buildHotel: (roomId: string, playerId: string, tileId: number) => dispatch(roomId, (s) => engine.buildHotel(s, playerId, tileId)),
  sellBuilding: (roomId: string, playerId: string, tileId: number) => dispatch(roomId, (s) => engine.sellBuilding(s, playerId, tileId)),
  mortgageProperty: (roomId: string, playerId: string, tileId: number) => dispatch(roomId, (s) => engine.mortgageProperty(s, playerId, tileId)),
  redeemProperty: (roomId: string, playerId: string, tileId: number) => dispatch(roomId, (s) => engine.redeemProperty(s, playerId, tileId)),
  acknowledgeCard: (roomId: string, playerId: string) => dispatch(roomId, (s) => engine.acknowledgeCard(s, playerId)),
  payJailFine: (roomId: string, playerId: string) => dispatch(roomId, (s) => engine.payJailFine(s, playerId)),
  useJailFreeCard: (roomId: string, playerId: string) => dispatch(roomId, (s) => engine.useJailFreeCard(s, playerId)),
  rollForJail: (roomId: string, playerId: string) => dispatch(roomId, (s) => engine.rollForJail(s, playerId)),
  declareBankrupt: (roomId: string, playerId: string) => dispatch(roomId, (s) => engine.declareBankrupt(s, playerId)),
  endTurn: (roomId: string, playerId: string) => dispatch(roomId, (s) => engine.endTurn(s, playerId)),
  // ปุ่ม "ออกจากเกม" — ผู้เล่นสละสิทธิ์เอง ถือว่าล้มละลายทันที ใช้ได้ทุกจังหวะของเกม
  leaveGame: (roomId: string, playerId: string) => dispatch(roomId, (s) => engine.leaveGame(s, playerId)),
  // ข้อ 5: กลับไปห้องรอของห้องเดิมหลังเกมจบ (ไม่ใช่หน้าแรก/หน้าสร้างห้อง)
  resetToLobby: (roomId: string, playerId: string) => dispatch(roomId, (s) => engine.resetToLobby(s, playerId)),
};

// เรียก Action จากผลลัพธ์ของ engine.getAutoAction (ใช้ทั้งบอทและกรณีหมดเวลาเทิร์น)
// ทุกแท็บที่เปิดห้องอยู่จะยิง Action เดียวกัน จึงเทียบ revision ก่อน เพื่อให้ทำจริงแค่ครั้งเดียว
// (เดิมบอทอาจขายบ้านหรือเสนอราคาซ้ำตามจำนวนแท็บที่เปิดอยู่)
export function dispatchAutoAction(
  roomId: string, playerId: string, action: engine.AutoAction, revision: string,
): Promise<void> {
  return dispatch(roomId, (s) => {
    if (engine.stateRevision(s) !== revision) throw new Error("มีคนทำรายการนี้ไปแล้ว");
    switch (action.type) {
      case "ROLL": return engine.rollDice(s, playerId);
      case "PAY_JAIL_FINE": return engine.payJailFine(s, playerId);
      case "ROLL_FOR_JAIL": return engine.rollForJail(s, playerId);
      case "BUY": return engine.buyProperty(s, playerId);
      case "DECLINE": return engine.declineProperty(s, playerId);
      case "ACK_CARD": return engine.acknowledgeCard(s, playerId);
      case "PLACE_BID": return engine.placeBid(s, playerId, action.amount);
      case "FOLD_AUCTION": return engine.foldAuction(s, playerId);
      case "DECLARE_BANKRUPT": return engine.declareBankrupt(s, playerId);
      case "SELL_BUILDING": return engine.sellBuilding(s, playerId, action.tileId);
      case "MORTGAGE": return engine.mortgageProperty(s, playerId, action.tileId);
      case "BUILD_HOUSE": return engine.buildHouse(s, playerId, action.tileId);
      case "END_TURN": return engine.endTurn(s, playerId);
    }
  });
}
