"use client";
import { GameState } from "@/lib/types";
import { actions } from "@/lib/roomService";
import Modal from "@/components/ui/Modal";
import { useAction } from "@/components/ui/useAction";

export default function BankruptModal({
  state,
  roomId,
  playerId,
  onManage,
}: {
  state: GameState;
  roomId: string;
  playerId: string;
  onManage: () => void;
}) {
  const { busy, error, run } = useAction();
  if (state.pending.kind !== "BANKRUPT") return null;

  const p = state.pending;
  const me = state.players[playerId];
  const creditorName = p.creditor ? state.players[p.creditor]?.name || "ธนาคาร" : "ธนาคาร";

  return (
    <Modal
      title="เงินไม่พอชำระ"
      tone="tomato"
      width={380}
      error={error}
      footer={
        <>
          <button type="button" className="btn flex-1" disabled={busy} onClick={onManage}>
            จัดการทรัพย์สิน
          </button>
          <button
            type="button"
            className="btn btn-danger flex-1"
            disabled={busy}
            onClick={() => run(() => actions.declareBankrupt(roomId, playerId))}
          >
            ประกาศล้มละลาย
          </button>
        </>
      }
    >
      <p className="text-ink-soft text-[.88rem] leading-relaxed m-0 text-center">
        <b className="text-ink">{me.name}</b> เงินสดขาดอยู่{" "}
        <b className="num text-seal">{p.amountOwed.toLocaleString()}</b> บาท ที่ต้องจ่ายให้{" "}
        <b className="text-ink">{creditorName}</b>
        <br />
        ขายบ้าน/โรงแรม หรือจำนองที่ดินเพื่อหาเงินเพิ่ม หรือประกาศล้มละลายหากไม่สามารถชำระได้
      </p>
    </Modal>
  );
}
