"use client";
import { actions } from "@/lib/roomService";
import Modal from "@/components/ui/Modal";
import { useAction } from "@/components/ui/useAction";

/**
 * ยืนยันก่อนออกจากเกมจริง เพราะการออกจะถูกนับเป็น "ล้มละลายทันที"
 * ทรัพย์สินทั้งหมดคืนธนาคาร และจะไม่สามารถกลับเข้ามาเล่นต่อในเกมนี้ได้อีก
 */
export default function LeaveGameModal({
  roomId,
  playerId,
  onClose,
}: {
  roomId: string;
  playerId: string;
  onClose: () => void;
}) {
  const { busy, error, run } = useAction();

  return (
    <Modal
      title="ออกจากเกม"
      tone="tomato"
      width={360}
      error={error}
      onClose={busy ? undefined : onClose}
      footer={
        <>
          <button type="button" className="btn flex-1" disabled={busy} onClick={onClose}>
            ยกเลิก
          </button>
          <button
            type="button"
            className="btn btn-danger flex-1"
            disabled={busy}
            onClick={() => run(() => actions.leaveGame(roomId, playerId))}
          >
            {busy ? "กำลังออก..." : "ยืนยันออกจากเกม"}
          </button>
        </>
      }
    >
      <p className="text-ink-soft text-[.88rem] leading-relaxed m-0">
        ถ้าออกจากเกมตอนนี้ ท่านจะ<b className="text-seal">ถูกนับว่าล้มละลายทันที</b> ทรัพย์สินทั้งหมด
        (เงินสด ที่ดิน บ้าน/โรงแรม) จะคืนกลับให้ธนาคาร และจะกลับเข้ามาเล่นต่อในเกมนี้ไม่ได้อีก
        ยืนยันจะออกจากเกมหรือไม่?
      </p>
    </Modal>
  );
}
