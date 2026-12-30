"use client";
import type { CSSProperties } from "react";
import Link from "next/link";
import { GameState } from "@/lib/types";
import { actions } from "@/lib/roomService";
import Modal from "@/components/ui/Modal";
import Token from "@/components/ui/Token";
import { useAction } from "@/components/ui/useAction";

const CONFETTI_COLORS = [
  "rgb(var(--gold))",
  "rgb(var(--seal))",
  "rgb(var(--felt))",
  "rgb(var(--peach))",
  "rgb(var(--sky))",
  "var(--group-orange)",
  "var(--group-purple)",
  "var(--group-green)",
];

const CONFETTI_PIECES = Array.from({ length: 36 }, (_, i) => ({
  id: i,
  color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  left: `${((i * 29 + 7) % 98) + 1}%`,
  width: 8 + (i % 3) * 3,
  height: 12 + ((i + 1) % 3) * 4,
  duration: `${(4 + ((i * 13) % 41) / 10).toFixed(1)}s`,
  delay: `${(((i * 17) % 41) / 10).toFixed(1)}s`,
  spin: `${(i % 2 === 0 ? 1 : -1) * (360 + ((i * 73) % 540))}deg`,
}));

export default function WinModal({
  state,
  roomId,
  playerId,
  rankings,
}: {
  state: GameState;
  roomId: string;
  playerId: string;
  rankings: { playerId: string; netWorth: number }[];
}) {
  const { busy, error, run } = useAction();
  const winner = rankings[0] ? state.players[rankings[0].playerId] : undefined;
  const canReset = state.hostId === playerId || !state.players[state.hostId]?.connected;

  return (
    <>
      <div
        className="fixed inset-0 z-[60] pointer-events-none overflow-hidden"
        aria-hidden="true"
      >
        {CONFETTI_PIECES.map((c) => (
          <span
            key={c.id}
            className="absolute top-0 animate-confetti"
            style={
              {
                left: c.left,
                width: c.width,
                height: c.height,
                backgroundColor: c.color,
                animationDuration: c.duration,
                animationDelay: c.delay,
                "--spin": c.spin,
              } as CSSProperties
            }
          />
        ))}
      </div>

      <Modal
        title="จบเกมแล้ว"
        kicker="ผู้ชนะคือผู้เล่นคนสุดท้ายที่ไม่ล้มละลาย"
        tone="marigold"
        width={440}
        error={error}
        footer={
          <>
            <Link href="/" className="btn">
              กลับหน้าแรก
            </Link>
            {canReset && (
              <button
                type="button"
                className="btn btn-primary flex-1"
                disabled={busy}
                onClick={() => run(() => actions.resetToLobby(roomId, playerId))}
              >
                {busy ? "กำลังกลับไปห้องรอ..." : "กลับไปห้องรอ เล่นใหม่"}
              </button>
            )}
          </>
        }
      >
        {winner && (
          <div className="flex flex-col items-center text-center mb-4">
            <Token
              icon={winner.tokenIcon}
              color={winner.color}
              size={72}
              className="animate-stamp mb-2"
            />
            <div className="font-display text-[1.45rem] text-ink leading-snug">
              {winner.name}
            </div>
          </div>
        )}

        <table className="w-full border-collapse text-[.84rem]">
          <thead>
            <tr>
              <th className="text-left font-medium text-ink-soft text-[.74rem] py-1.5 px-1.5 border-b border-paper-line">
                อันดับ
              </th>
              <th className="text-left font-medium text-ink-soft text-[.74rem] py-1.5 px-1.5 border-b border-paper-line">
                ผู้เล่น
              </th>
              <th className="text-right font-medium text-ink-soft text-[.74rem] py-1.5 px-1.5 border-b border-paper-line">
                มูลค่าทรัพย์สินสุทธิ
              </th>
            </tr>
          </thead>
          <tbody>
            {rankings.map((r, i) => {
              const pl = state.players[r.playerId];
              return (
                <tr key={r.playerId} className={i === 0 ? "font-semibold text-felt" : ""}>
                  <td className="py-1.5 px-1.5 border-b border-dashed border-paper-line num">
                    {i + 1}
                  </td>
                  <td className="py-1.5 px-1.5 border-b border-dashed border-paper-line">
                    <span className="inline-flex items-center gap-2">
                      {pl && <Token icon={pl.tokenIcon} color={pl.color} size={22} />}
                      <span>{pl?.name}</span>
                    </span>
                  </td>
                  <td className="num text-right py-1.5 px-1.5 border-b border-dashed border-paper-line">
                    {r.netWorth.toLocaleString()} บาท
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {!canReset && (
          <p className="text-[.82rem] text-ink-soft text-center mt-3 mb-0">
            รอหัวห้องกดกลับไปห้องรอเพื่อเริ่มเกมใหม่...
          </p>
        )}
      </Modal>
    </>
  );
}
