import { TILE_COUNT } from "./boardData";

// ค่าคงที่เกี่ยวกับจังหวะเวลาแอนิเมชัน
// รวมไว้ที่เดียวเพื่อให้ DiceTray (แอนิเมชันลูกเต๋า), Board (แอนิเมชันตัวเดิน)
// และ GameScreen (การหน่วงแสดง Modal ผลลัพธ์) ใช้ค่าเดียวกันเสมอ ไม่หลุดจังหวะกัน

export const DICE_TICK_MS = 150;
export const DICE_TICKS = 8;
// ระยะเวลารวมของแอนิเมชันลูกเต๋าสั่น ก่อนจะหยุดที่ค่าจริง
export const DICE_ROLL_MS = DICE_TICK_MS * DICE_TICKS;

// ระยะเวลาต่อ 1 ช่องของแอนิเมชันตัวเดินเดินบนกระดาน
export const TOKEN_STEP_MS = 280;

// เวลาสำรองเพิ่มเติมหลังแอนิเมชันจบ ก่อนเผย Modal ผลลัพธ์ (กันความรู้สึกกระชาก)
export const SETTLE_BUFFER_MS = 500;

const GO_TO_JAIL_TILE = 30;

/**
 * วางแผนการเคลื่อนที่ของตัวเดิน ใช้ร่วมกันระหว่าง Board (เล่นแอนิเมชัน) และ GameScreen (หน่วง Modal)
 * walk = จำนวนช่องที่เดินทีละก้าว, jump = เดินจบแล้วกระโดดไปตำแหน่งจริง (เข้าคุก)
 */
export function planMove(
  from: number, to: number, inJail: boolean, diceSum: number | null,
): { walk: number; jump: boolean } {
  if (from === to) return { walk: 0, jump: false };
  if (inJail) {
    // ตกช่อง "ไปเข้าคุก": เดินไปถึงช่องนั้นก่อนแล้วค่อยถูกส่งเข้าคุก กรณีอื่น (การ์ด/Double 3 ครั้ง) กระโดดเลย
    const viaTile = diceSum !== null && (from + diceSum) % TILE_COUNT === GO_TO_JAIL_TILE;
    return { walk: viaTile ? diceSum! : 0, jump: true };
  }
  const diff = (to - from + TILE_COUNT) % TILE_COUNT;
  return diff <= 12 ? { walk: diff, jump: false } : { walk: 0, jump: true };
}
