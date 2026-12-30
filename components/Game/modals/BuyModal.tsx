"use client";
import { GameState, isPropertyTile } from "@/lib/types";
import { BOARD, GROUP_COLOR_VAR } from "@/lib/boardData";
import { actions } from "@/lib/roomService";
import Modal from "@/components/ui/Modal";
import { useAction } from "@/components/ui/useAction";

export default function BuyModal({ state, roomId, playerId, tileId, onManage }: {
  state: GameState; roomId: string; playerId: string; tileId: number; onManage: () => void;
}) {
  const { busy, error, run } = useAction();
  const tile = BOARD[tileId];
  const me = state.players[playerId];
  if (!isPropertyTile(tile)) return null;
  const canAfford = me.cash >= tile.price;

  return (
    <Modal
      title={tile.name}
      kicker="ที่ดินว่าง ท่านตกลงบนช่องนี้"
      headerColor={`var(${GROUP_COLOR_VAR[tile.group]})`}
      width={350}
      error={error}
      footer={
        <>
          <button className="btn flex-1" disabled={busy} onClick={() => run(() => actions.declineProperty(roomId, playerId))}>
            ไม่ซื้อ เปิดประมูล
          </button>
          <button className="btn btn-primary flex-1" disabled={!canAfford || busy} onClick={() => run(() => actions.buyProperty(roomId, playerId))}>
            ซื้อที่ดิน
          </button>
        </>
      }
    >
      <div className="deed-row"><span>ราคาที่ดิน</span><b className="num">{tile.price.toLocaleString()}</b></div>
      <div className="deed-row"><span>ค่าเช่าพื้นฐาน</span><b className="num">{tile.rent.toLocaleString()}</b></div>
      {tile.type === "PROPERTY" && (
        <>
          <div className="deed-row"><span>ค่าเช่า บ้าน 1–4 หลัง</span><b className="num">{tile.rentHouse.map((n) => n.toLocaleString()).join(" / ")}</b></div>
          <div className="deed-row"><span>ค่าเช่า โรงแรม</span><b className="num">{tile.rentHotel.toLocaleString()}</b></div>
        </>
      )}
      <div className="deed-row"><span>เงินสดของท่าน</span><b className={`num ${canAfford ? "" : "text-seal"}`}>{me.cash.toLocaleString()}</b></div>
      {!canAfford && me.properties.length > 0 && (
        <p className="note mt-3 mb-0">
          เงินไม่พอซื้อ{" "}
          <button className="bg-transparent border-none p-0 underline font-semibold text-ink" onClick={onManage}>
            จำนองหรือขายทรัพย์สิน
          </button>{" "}
          เพื่อหาเงินเพิ่มได้
        </p>
      )}
    </Modal>
  );
}
