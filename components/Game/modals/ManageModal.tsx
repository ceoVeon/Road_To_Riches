"use client";
import { GameState, isPropertyTile } from "@/lib/types";
import { BOARD, GROUP_COLOR_VAR, MORTGAGE_INTEREST } from "@/lib/boardData";
import { actions } from "@/lib/roomService";
import Modal from "@/components/ui/Modal";
import { useAction } from "@/components/ui/useAction";

export default function ManageModal({
  state,
  roomId,
  playerId,
  onClose,
}: {
  state: GameState;
  roomId: string;
  playerId: string;
  onClose: () => void;
}) {
  const { busy, error, run } = useAction();
  const me = state.players[playerId];
  const myTiles = me.properties.map((id) => BOARD[id]).filter(isPropertyTile);
  const isMyTurn = state.currentPlayerId === playerId;
  const inDebt = state.pending.kind === "BANKRUPT" && state.pending.playerId === playerId;
  const canManage = isMyTurn || inDebt;
  // สร้างบ้านได้เทิร์นละ 1 หลัง และไม่เกิน 3 หลังต่อการวนกระดาน 1 รอบ
  const houseQuotaLeftThisTurn = Math.max(0, 1 - me.housesBuiltThisTurn);
  const houseQuotaLeftThisLap = Math.max(0, 3 - me.housesBuiltThisLap);
  const canBuildAnyHouse = canManage && houseQuotaLeftThisTurn > 0 && houseQuotaLeftThisLap > 0;

  return (
    <Modal
      title={`จัดการทรัพย์สินของ ${me.name}`}
      kicker={`เงินสด ${me.cash.toLocaleString()} บาท`}
      tone="teal"
      width={460}
      error={error}
      onClose={onClose}
    >
      {!canManage && (
        <div className="note mb-3">
          ยังไม่ใช่เทิร์นของท่าน ดูข้อมูลได้ แต่จัดการทรัพย์สินได้เฉพาะในเทิร์นของตัวเองเท่านั้น
        </div>
      )}
      {canManage && (
        <div className="text-[.78rem] text-ink-soft mb-3">
          โควตาสร้างบ้าน: เทิร์นนี้เหลือ {houseQuotaLeftThisTurn} หลัง / รอบวนนี้เหลือ {houseQuotaLeftThisLap} หลัง (สูงสุด 3 หลังต่อรอบ)
        </div>
      )}

      {myTiles.length === 0 ? (
        <p className="text-ink-soft text-[.85rem] m-0">ท่านยังไม่มีที่ดินเป็นของตนเอง</p>
      ) : (
        <div className="flex flex-col gap-2.5">
          {myTiles.map((tile) => {
            const ps = state.properties[tile.id];
            const canBuild = tile.canBuild && !ps.mortgaged;
            const redeemCost = Math.floor(tile.price / 2) + MORTGAGE_INTEREST;
            const enoughForBuild = me.cash >= tile.housePrice;
            const enoughForRedeem = me.cash >= redeemCost;

            return (
              <div className="border border-paper-line bg-paper-hi px-3 py-2.5" key={tile.id}>
                <div className="flex justify-between items-center gap-2 mb-2">
                  <div className="font-semibold text-[.9rem] flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full flex-none border border-ink/30"
                      style={{ background: `var(${GROUP_COLOR_VAR[tile.group]})` }}
                    />
                    <span className="truncate">{tile.name}</span>
                    {ps.mortgaged && <span className="tag bg-seal text-white">จำนอง</span>}
                  </div>
                  <span className="text-[.78rem] text-ink-soft flex-none">
                    {ps.hotel ? "โรงแรม" : ps.houses > 0 ? `บ้าน ${ps.houses}/4` : "ที่ดินเปล่า"}
                  </span>
                </div>

                <div className="flex gap-1.5 flex-wrap">
                  {canBuild && !ps.hotel && ps.houses < 4 && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={busy || !canBuildAnyHouse || !enoughForBuild}
                      title={
                        !canManage
                          ? "จัดการทรัพย์สินได้เฉพาะในเทิร์นของตัวเองเท่านั้น"
                          : !canBuildAnyHouse
                            ? "ครบโควตาสร้างบ้านแล้ว"
                            : !enoughForBuild
                              ? "เงินไม่พอ"
                              : undefined
                      }
                      onClick={() => run(() => actions.buildHouse(roomId, playerId, tile.id))}
                    >
                      สร้างบ้าน ({tile.housePrice.toLocaleString()})
                    </button>
                  )}
                  {canBuild && !ps.hotel && ps.houses === 4 && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={busy || !canManage || !enoughForBuild}
                      title={
                        !canManage
                          ? "จัดการทรัพย์สินได้เฉพาะในเทิร์นของตัวเองเท่านั้น"
                          : !enoughForBuild
                            ? "เงินไม่พอ"
                            : undefined
                      }
                      onClick={() => run(() => actions.buildHotel(roomId, playerId, tile.id))}
                    >
                      สร้างโรงแรม ({tile.housePrice.toLocaleString()})
                    </button>
                  )}
                  {(ps.houses > 0 || ps.hotel) && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={busy || !canManage}
                      title={!canManage ? "จัดการทรัพย์สินได้เฉพาะในเทิร์นของตัวเองเท่านั้น" : undefined}
                      onClick={() => run(() => actions.sellBuilding(roomId, playerId, tile.id))}
                    >
                      ขายสิ่งปลูกสร้าง (คืน 50%)
                    </button>
                  )}
                  {!ps.mortgaged && ps.houses === 0 && !ps.hotel && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={busy || !canManage}
                      title={!canManage ? "จัดการทรัพย์สินได้เฉพาะในเทิร์นของตัวเองเท่านั้น" : undefined}
                      onClick={() => run(() => actions.mortgageProperty(roomId, playerId, tile.id))}
                    >
                      จำนอง (+{Math.floor(tile.price / 2).toLocaleString()})
                    </button>
                  )}
                  {ps.mortgaged && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={busy || !canManage || !enoughForRedeem}
                      title={
                        !canManage
                          ? "จัดการทรัพย์สินได้เฉพาะในเทิร์นของตัวเองเท่านั้น"
                          : !enoughForRedeem
                            ? "เงินไม่พอ"
                            : undefined
                      }
                      onClick={() => run(() => actions.redeemProperty(roomId, playerId, tile.id))}
                    >
                      ไถ่ถอน ({redeemCost.toLocaleString()})
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Modal>
  );
}
