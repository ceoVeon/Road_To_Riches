"use client";
import { GameState } from "@/lib/types";
import { JAIL_FINE } from "@/lib/boardData";
import { actions } from "@/lib/roomService";
import Modal from "@/components/ui/Modal";
import Token from "@/components/ui/Token";
import { useAction } from "@/components/ui/useAction";

export default function JailModal({
  state,
  roomId,
  playerId,
}: {
  state: GameState;
  roomId: string;
  playerId: string;
}) {
  const { busy, error, run } = useAction();
  const me = state.players[playerId];

  return (
    <Modal
      title="ติดคุก"
      tone="tomato"
      width={380}
      error={error}
      footer={
        <>
          <button
            type="button"
            className="btn flex-1"
            disabled={busy}
            onClick={() => run(() => actions.rollForJail(roomId, playerId))}
          >
            ทอยเพื่อออก (Double)
          </button>
          <button
            type="button"
            className="btn btn-danger flex-1"
            disabled={me.cash < JAIL_FINE || busy}
            onClick={() => run(() => actions.payJailFine(roomId, playerId))}
          >
            จ่ายค่าปรับ {JAIL_FINE.toLocaleString()}
          </button>
          {me.jailFreeCards > 0 && (
            <button
              type="button"
              className="btn btn-primary w-full"
              disabled={busy}
              onClick={() => run(() => actions.useJailFreeCard(roomId, playerId))}
            >
              ใช้บัตรออกจากคุกฟรี ({me.jailFreeCards})
            </button>
          )}
        </>
      }
    >
      <div className="flex gap-4 items-center">
        <div className="relative w-[58px] h-[58px] flex-none overflow-hidden rounded-full jail-bars">
          <Token icon={me.tokenIcon} color={me.color} size={58} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-ink">{me.name}</div>
          <div className="text-[.82rem] text-ink-soft leading-relaxed mt-0.5">
            ติดคุกมาแล้ว {me.jailTurns} ตา ทอย Double เพื่อออกฟรี หรือจ่ายค่าปรับ{" "}
            {me.jailTurns >= 2 ? "(ตานี้ต้องจ่าย หากทอยไม่ได้ Double)" : ""}
          </div>
        </div>
      </div>
    </Modal>
  );
}
