"use client";
import { GameState } from "@/lib/types";
import { BOARD } from "@/lib/boardData";
import { AUCTION_STEP } from "@/lib/gameEngine";
import { actions } from "@/lib/roomService";
import Modal from "@/components/ui/Modal";
import Token from "@/components/ui/Token";
import { useAction } from "@/components/ui/useAction";

/**
 * การประมูลจะจบลงเมื่อผู้เล่นทุกคนที่ร่วมประมูลกดถอนตัวครบทุกคนแล้วเท่านั้น
 * แม้ผู้เสนอราคาสูงสุด (ผู้นำราคา) ก็ต้องกดถอนตัวเพื่อยืนยันว่าจะไม่เสนอเพิ่ม
 * การถอนตัวของผู้นำราคาไม่ได้ยกเลิกราคาที่เสนอไว้ หากไม่มีใครเสนอสูงกว่า ผู้นำราคาก็ชนะตามปกติ
 */
export default function AuctionModal({
  state,
  roomId,
  playerId,
}: {
  state: GameState;
  roomId: string;
  playerId: string;
}) {
  const { busy, error, run } = useAction();
  if (state.pending.kind !== "AUCTION") return null;

  const p = state.pending;
  const tile = BOARD[p.tileId];
  const me = state.players[playerId];
  const isBankrupt = me?.status === "BANKRUPT";
  const iAmLeader = p.leaderId === playerId;
  const iAmIn = p.activeBidders.includes(playerId);
  const nextBid = p.currentBid + AUCTION_STEP;
  const canBid = !isBankrupt && iAmIn && !iAmLeader && (me?.cash ?? 0) >= nextBid;
  const waitingCount = p.activeBidders.length;

  return (
    <Modal
      title={tile.name}
      kicker="เปิดประมูล"
      tone="marigold"
      width={380}
      error={error}
      footer={
        !isBankrupt && iAmIn ? (
          <>
            <button
              type="button"
              className="btn flex-1"
              disabled={busy}
              onClick={() => run(() => actions.foldAuction(roomId, playerId))}
            >
              {iAmLeader ? "ถอนตัว (ยืนยันราคา)" : "ถอนตัว"}
            </button>
            {!iAmLeader && (
              <button
                type="button"
                className="btn btn-primary flex-1"
                disabled={!canBid || busy}
                onClick={() => run(() => actions.placeBid(roomId, playerId))}
              >
                เสนอราคา +{AUCTION_STEP.toLocaleString()} ({nextBid.toLocaleString()})
              </button>
            )}
          </>
        ) : undefined
      }
    >
      <div className="flex items-center justify-between gap-2.5 bg-paper-hi border-[1.5px] border-dashed border-paper-line px-3.5 py-3 mb-3">
        <span className="text-[.86rem] text-ink-soft">ราคาประมูลสูงสุด</span>
        <span key={p.currentBid} className="num font-display text-[1.7rem] leading-none text-felt animate-stamp">
          {p.currentBid.toLocaleString()}
        </span>
      </div>

      <p className="note mt-0 mb-3">
        ประมูลจบเมื่อทุกคนกดถอนตัว (เหลืออีก {waitingCount} คน) ผู้เสนอราคาสูงสุดได้ที่ดินไป
      </p>

      <ul className="list-none m-0 p-0 flex flex-col gap-1.5">
        {state.turnOrder.map((id) => {
          const pl = state.players[id];
          if (!pl || pl.status === "BANKRUPT") return null;
          const isLeader = p.leaderId === id;
          const folded = p.passedIds.includes(id);
          return (
            <li
              key={id}
              className={`flex items-center justify-between gap-2 text-[.83rem] px-2.5 py-1.5 border ${
                isLeader
                  ? "bg-gold/25 border-ink font-semibold"
                  : "bg-paper-hi border-paper-line"
              } ${folded && !isLeader ? "opacity-50 line-through" : ""}`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Token icon={pl.tokenIcon} color={pl.color} size={22} />
                <span className="truncate">{pl.name}</span>
                {isLeader && folded && (
                  <span className="text-[.68rem] text-ink-soft font-normal">(ถอนตัวแล้ว ผู้นำราคา)</span>
                )}
              </span>
              <span className="num flex-none">
                {isLeader ? p.currentBid.toLocaleString() : folded ? "ถอนตัว" : "กำลังประมูล"}
              </span>
            </li>
          );
        })}
      </ul>

      {isBankrupt ? (
        <p className="text-[.82rem] text-ink-soft mt-3 mb-0 text-center">
          ท่านกำลังชมการประมูล
        </p>
      ) : iAmIn ? (
        iAmLeader && (
          <p className="text-[.78rem] text-ink-soft mt-3 mb-0">
            ตอนนี้ท่านเป็นผู้เสนอราคาสูงสุดอยู่ กดถอนตัวเพื่อยืนยันราคานี้และรอผู้เล่นคนอื่นถอนตัวให้ครบ
          </p>
        )
      ) : (
        <p className="text-[.82rem] text-ink-soft mt-3 mb-0">
          {iAmLeader
            ? `ท่านถอนตัวแล้ว และกำลังเป็นผู้เสนอราคาสูงสุดอยู่ที่ ${p.currentBid.toLocaleString()} บาท รอผู้เล่นคนอื่นถอนตัวให้ครบเพื่อยืนยันชนะการประมูล`
            : "ท่านถอนตัวจากการประมูลนี้แล้ว"}
        </p>
      )}
    </Modal>
  );
}
