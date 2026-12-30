"use client";
import { GameState, isPropertyTile } from "@/lib/types";
import { BOARD, GROUP_COLOR_VAR } from "@/lib/boardData";
import { netWorth } from "@/lib/gameEngine";
import Modal from "@/components/ui/Modal";
import Token from "@/components/ui/Token";
import AnimatedNumber from "../AnimatedNumber";

/**
 * รายละเอียดผู้เล่นแบบอ่านอย่างเดียว (เปิดได้จาก PropertyStatsPanel)
 */
export default function PlayerDetailModal({
  state,
  targetPlayerId,
  viewerId,
  onClose,
}: {
  state: GameState;
  targetPlayerId: string;
  viewerId: string;
  onClose: () => void;
}) {
  const p = state.players[targetPlayerId];
  if (!p) return null;

  const tiles = p.properties.map((id) => BOARD[id]).filter(isPropertyTile);
  let houses = 0;
  let hotels = 0;
  tiles.forEach((t) => {
    const ps = state.properties[t.id];
    if (ps.hotel) hotels += 1;
    else houses += ps.houses;
  });
  const worth = netWorth(state, p.id);
  const isTurn = state.currentPlayerId === p.id;
  const bankrupt = p.status === "BANKRUPT";
  const hasTags = isTurn || p.isHost || p.isBot || p.inJail || bankrupt;

  return (
    <Modal
      title={
        <span className="inline-flex items-center gap-2.5 min-w-0">
          <Token icon={p.tokenIcon} color={p.color} size={34} />
          <span className="truncate">
            {p.id === viewerId ? `${p.name} (ท่าน)` : p.name}
          </span>
        </span>
      }
      headerColor={p.color}
      width={360}
      onClose={onClose}
      footer={
        <button type="button" className="btn flex-1" onClick={onClose}>
          ปิด
        </button>
      }
    >
      {hasTags && (
        <div className="flex items-center gap-1.5 flex-wrap mb-3">
          {isTurn && <span className="tag">กำลังเล่น</span>}
          {p.isHost && <span className="tag bg-peach">หัวห้อง</span>}
          {p.isBot && <span className="tag bg-sky">บอท</span>}
          {p.inJail && <span className="tag bg-seal text-white">ในคุก</span>}
          {bankrupt && <span className="tag bg-ink text-white">ล้มละลาย</span>}
        </div>
      )}

      <div className="deed-row">
        <span>เงินสด</span>
        <b className="num text-felt">
          <AnimatedNumber value={p.cash} /> บาท
        </b>
      </div>
      <div className="deed-row">
        <span>มูลค่ารวม</span>
        <b className="num text-gold-deep">
          <AnimatedNumber value={worth} /> บาท
        </b>
      </div>
      <div className="deed-row">
        <span>บ้าน</span>
        <b className="num">{houses} หลัง</b>
      </div>
      <div className="deed-row">
        <span>โรงแรม</span>
        <b className="num">{hotels} แห่ง</b>
      </div>
      <div className="deed-row">
        <span>บัตรออกจากคุกฟรี</span>
        <b className="num">{p.jailFreeCards} ใบ</b>
      </div>

      <div className="mt-4">
        <div className="text-[.8rem] text-ink-soft mb-2">
          ที่ดินที่ถือครอง ({tiles.length})
        </div>
        {tiles.length === 0 ? (
          <p className="m-0 text-[.82rem] text-ink-soft">ยังไม่มีที่ดิน</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {tiles.map((t) => {
              const ps = state.properties[t.id];
              const detail = ps.mortgaged
                ? "จำนอง"
                : ps.hotel
                  ? "โรงแรม"
                  : ps.houses > 0
                    ? `บ้าน ${ps.houses}`
                    : null;
              return (
                <span
                  key={t.id}
                  className={`inline-flex items-center gap-1.5 px-2 py-1 text-[.76rem] bg-paper-hi border border-paper-line shadow-cut ${
                    ps.mortgaged ? "opacity-65" : ""
                  }`}
                  style={{
                    borderLeftWidth: 4,
                    borderLeftColor: `var(${GROUP_COLOR_VAR[t.group]})`,
                  }}
                >
                  <span className="font-medium text-ink">{t.name}</span>
                  {detail && (
                    <span
                      className={`text-[.68rem] ${
                        ps.mortgaged ? "text-seal font-semibold" : "text-ink-soft"
                      }`}
                    >
                      {detail}
                    </span>
                  )}
                </span>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
}
