"use client";
import { useEffect, useRef, useState } from "react";
import { DiceRoll } from "@/lib/types";
import { DICE_TICK_MS, DICE_TICKS } from "@/lib/animTiming";

// ตำแหน่งแต้มบนตาราง 3x3 (0 = ซ้ายบน, 8 = ขวาล่าง)
const PIPS: Record<number, number[]> = {
  1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8],
};
const randomFace = () => 1 + Math.floor(Math.random() * 6);

function PaperDie({ value, rolling, index }: { value: number; rolling: boolean; index: number }) {
  return (
    <div
      role="img"
      aria-label={`ลูกเต๋า ${value}`}
      className={`die grid grid-cols-3 grid-rows-3 flex-none bg-paper-hi shadow-cut ${rolling ? "animate-dice-shake" : "animate-stamp"}`}
      style={{
        borderRadius: index ? "7px 10px 6px 9px" : "10px 6px 9px 7px",
        rotate: index ? "5deg" : "-6deg",
        animationDelay: rolling ? `${index * -120}ms` : `${index * 80}ms`,
      }}
    >
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className={`m-auto rounded-full ${PIPS[value].includes(i) ? (value === 1 ? "bg-seal scale-150" : "bg-ink") : ""}`} />
      ))}
    </div>
  );
}

/** ลูกเต๋าคู่ สั่นสุ่มหน้าสั้น ๆ ก่อนหยุดที่ค่าจริง */
export default function DiceTray({ dice }: { dice: DiceRoll | null }) {
  const [rollingFaces, setRollingFaces] = useState<[number, number] | null>(null);
  const [shown, setShown] = useState<DiceRoll | null>(dice);
  const lastSeq = useRef<number | null>(dice?.rollSeq ?? null);

  useEffect(() => {
    if (!dice || lastSeq.current === dice.rollSeq) {
      setRollingFaces(null);
      setShown(dice);
      return;
    }
    lastSeq.current = dice.rollSeq;
    setRollingFaces([randomFace(), randomFace()]);
    let ticks = 0;
    const iv = window.setInterval(() => {
      ticks += 1;
      if (ticks >= DICE_TICKS) {
        window.clearInterval(iv);
        setRollingFaces(null);
        setShown(dice);
      } else {
        setRollingFaces([randomFace(), randomFace()]);
      }
    }, DICE_TICK_MS);
    return () => window.clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dice?.rollSeq]);

  const faces = rollingFaces ?? (shown ? [shown.d1, shown.d2] : null);
  if (!faces) return null;

  return (
    <div className="dice-row flex items-center justify-center gap-2.5 py-1">
      {faces.map((v, i) => (
        <PaperDie key={`${i}-${rollingFaces ? "roll" : shown?.rollSeq}`} value={v} rolling={!!rollingFaces} index={i} />
      ))}
      <div className="dice-sum min-w-[34px] text-center text-[.76rem] leading-tight" aria-live="polite">
        {!rollingFaces && shown && (
          <>รวม<b className="block font-display font-normal text-[1.5rem] leading-none num">{shown.d1 + shown.d2}</b></>
        )}
      </div>
    </div>
  );
}
