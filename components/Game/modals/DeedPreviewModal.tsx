"use client";
import { GameState, isPropertyTile, TileType } from "@/lib/types";
import { BOARD, GROUP_COLOR_VAR, SALARY } from "@/lib/boardData";
import { currentRent } from "@/lib/gameEngine";
import Modal from "@/components/ui/Modal";
import Token from "@/components/ui/Token";

function nonPropertyDescription(type: TileType): string {
  switch (type) {
    case "START":
      return `เดินผ่านหรือหยุดช่องนี้ รับเงินเดือน ${SALARY.toLocaleString()} บาท`;
    case "JAIL":
      return "แวะเยี่ยมเฉย ๆ ไม่มีอะไรเกิดขึ้น";
    case "GO_TO_JAIL":
      return "หยุดช่องนี้ ถูกส่งเข้าคุกทันที";
    case "TAX":
      return "จ่ายภาษี 300 บาทให้ธนาคาร";
    case "CHANCE":
    case "TREASURE":
      return "เปิดการ์ด 1 ใบ แล้วทำตามที่การ์ดบอก";
    case "SPECIAL":
      return "พักได้ฟรี ไม่มีอะไรเกิดขึ้น";
    default:
      return "";
  }
}

export default function DeedPreviewModal({
  state,
  tileId,
  onClose,
}: {
  state: GameState;
  tileId: number;
  onClose: () => void;
}) {
  const tile = BOARD[tileId];
  if (!isPropertyTile(tile)) {
    return (
      <Modal
        title={tile.name}
        tone="teal"
        width={340}
        onClose={onClose}
        footer={
          <button type="button" className="btn flex-1" onClick={onClose}>
            ปิด
          </button>
        }
      >
        <p className="m-0 text-ink-soft text-[.88rem] leading-relaxed">
          {nonPropertyDescription(tile.type)}
        </p>
      </Modal>
    );
  }

  const ps = state.properties[tileId];
  const owner = ps.ownerId ? state.players[ps.ownerId] : null;

  return (
    <Modal
      title={tile.name}
      kicker={`โฉนดที่ดิน${ps.mortgaged ? " (ติดจำนอง)" : ""}`}
      headerColor={`var(${GROUP_COLOR_VAR[tile.group]})`}
      width={360}
      onClose={onClose}
      footer={
        <button type="button" className="btn flex-1" onClick={onClose}>
          ปิด
        </button>
      }
    >
      <div className="deed-row items-center">
        <span>เจ้าของ</span>
        {owner ? (
          <b className="inline-flex items-center gap-1.5">
            <Token icon={owner.tokenIcon} color={owner.color} size={20} />
            <span>{owner.name}</span>
          </b>
        ) : (
          <b>ยังไม่มีเจ้าของ</b>
        )}
      </div>
      {owner && (
        <div className="deed-row">
          <span>ค่าเช่าตอนนี้</span>
          {ps.mortgaged ? (
            <b className="text-seal">ติดจำนอง ไม่เก็บค่าเช่า</b>
          ) : (
            <b className="num text-felt">{currentRent(state, tileId).toLocaleString()}</b>
          )}
        </div>
      )}
      <div className="deed-row">
        <span>ราคาที่ดิน</span>
        <b className="num">{tile.price.toLocaleString()}</b>
      </div>
      <div className="deed-row">
        <span>ค่าเช่าพื้นฐาน</span>
        <b className="num">{tile.rent.toLocaleString()}</b>
      </div>
      {tile.type === "PROPERTY" && (
        <>
          <div className="deed-row">
            <span>ค่าเช่า (บ้าน 1–4)</span>
            <b className="num">{tile.rentHouse.map((n) => n.toLocaleString()).join(" / ")}</b>
          </div>
          <div className="deed-row">
            <span>ค่าเช่า (โรงแรม)</span>
            <b className="num">{tile.rentHotel.toLocaleString()}</b>
          </div>
          <div className="deed-row">
            <span>ราคาสร้างบ้าน/โรงแรม</span>
            <b className="num">{tile.housePrice.toLocaleString()}</b>
          </div>
          <div className="deed-row">
            <span>สิ่งปลูกสร้าง</span>
            <b>{ps.hotel ? "โรงแรม" : `บ้าน ${ps.houses} หลัง`}</b>
          </div>
        </>
      )}
    </Modal>
  );
}
