"use client";

import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { GameState } from "@/lib/types";
import { BOARD } from "@/lib/boardData";
import { getRingLayout, ringPosition } from "@/lib/layout";
import { DICE_ROLL_MS, TOKEN_STEP_MS, planMove } from "@/lib/animTiming";
import BangkokScene from "@/components/ui/BangkokScene";
import Token from "@/components/ui/Token";
import Tile from "./Tile";
import DeedPreviewModal from "./modals/DeedPreviewModal";

const STEP_MS = TOKEN_STEP_MS;

type Coord = {
  left: number;
  top: number;
};

type BoardSize = {
  width: number;
  height: number;
};

export default function Board({
  state,
  children,
}: {
  state: GameState;
  children?: ReactNode;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);

  const [boardSize, setBoardSize] = useState<BoardSize>({
    width: 0,
    height: 0,
  });

  const [tokenPos, setTokenPos] = useState<Record<string, Coord>>({});

  const [hopping, setHopping] = useState<Record<string, boolean>>({});

  const [viewTile, setViewTile] = useState<number | null>(null);
  const openTile = useCallback((id: number) => setViewTile(id), []);

  const prevPosRef = useRef<Record<string, number>>({});

  const timersRef = useRef<Record<string, number>>({});

  // ใช้เทียบว่ารอบนี้เป็นผลจากการทอยลูกเต๋าใหม่หรือไม่ (เช่น การ์ด MOVE_TO ไม่นับ)
  // เพื่อหน่วงจังหวะให้ตัวเดินเริ่มขยับ "หลัง" แอนิเมชันลูกเต๋าสั่นจบก่อน — กันปัญหา
  // ตัวเดินวิ่งถึงจุดหมายเร็วกว่าลูกเต๋าที่ยังหมุนอยู่ (ข้อ 1)
  const prevDiceSeqRef = useRef<number | null>(state.dice?.rollSeq ?? null);

  // =========================================================
  // วัดขนาดพื้นที่ Board
  // =========================================================

  useEffect(() => {
    const el = wrapRef.current;

    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();

      setBoardSize({
        width: rect.width,
        height: rect.height,
      });
    };

    measure();

    const observer = new ResizeObserver(measure);

    observer.observe(el);

    window.addEventListener("resize", measure);

    return () => {
      observer.disconnect();

      window.removeEventListener("resize", measure);
    };
  }, []);

  // =========================================================
  // ตรวจสอบว่ากระดานมี 40 ช่อง
  // =========================================================

  useEffect(() => {
    if (BOARD.length !== 40) {
      console.warn(`[Board] Expected 40 tiles, but received ${BOARD.length}`);
    }
  }, []);

  // =========================================================
  // Responsive Layout
  // =========================================================

  const layout =
    boardSize.width > 0 && boardSize.height > 0
      ? getRingLayout(boardSize.width, boardSize.height)
      : null;

  // =========================================================
  // Grid
  //
  // Corner = 2fr
  // Normal tile = 1fr
  //
  // จึงทำให้ Corner ใหญ่กว่าช่องปกติ
  // แต่ช่องด้านบน/ล่าง และซ้าย/ขวา
  // ไม่จำเป็นต้องเป็น square
  // =========================================================

  const gridStyle: React.CSSProperties = layout
    ? {
        gridTemplateColumns: `2fr repeat(${layout.x}, 1fr) 2fr`,

        gridTemplateRows: `2fr repeat(${layout.y}, 1fr) 2fr`,

        width: "100%",
        height: "100%",
      }
    : {};

  // =========================================================
  // ข้อ 4: ขนาดจริงของกรอบกระดาน
  //
  // เดิม boardRef ถูกบังคับให้ยืดเต็ม 100% ของพื้นที่ที่วัดได้ (wrapRef) เสมอ โดยไม่สนใจ
  // ค่า layout.boardWidth/boardHeight ที่คำนวณไว้แล้วว่าพอดีเป็นสี่เหลี่ยมจัตุรัสตามจำนวน
  // คอลัมน์/แถวจริง — พอ aspect ratio ของพื้นที่ไม่ตรงกับ cols/rows พอดี การยืดเต็มนี้ทำให้
  // ตาราง CSS Grid (fr-based) ต้องปัดเศษกระจายพื้นที่ส่วนเกินไปตกอยู่ที่แทร็กสุดท้าย (ขวา/ล่าง)
  // ทำให้ขอบกระดานงอกเกินพื้นที่จริงไปเล็กน้อย ("ตกขอบ") จึงเปลี่ยนมากำหนดขนาดกระดานให้เท่ากับ
  // layout.boardWidth/boardHeight ตรง ๆ (ซึ่งการันตีว่า <= พื้นที่ที่มีเสมอ) แล้วปล่อยให้ wrapRef
  // (flex + items-center + justify-center) จัดกึ่งกลางส่วนที่เหลือให้เอง
  // =========================================================

  const boardStyle: React.CSSProperties = layout
    ? ({
        width: layout.boardWidth,
        height: layout.boardHeight,
        // ความกว้างของช่องปกติ (1fr) ใช้กำหนดขนาดตัวหนังสือ/บ้าน/ตัวเดินให้ย่อขยายตามกระดาน
        "--u": `${Math.min(layout.boardWidth / (layout.x + 4), layout.boardHeight / (layout.y + 4) * 1.6)}px`,
      } as React.CSSProperties)
    : { width: "100%", height: "100%" };

  // =========================================================
  // Player Positions Dependency
  // =========================================================

  const positions = Object.values(state.players)
    .map((p) => `${p.id}:${p.position}:${p.status}`)
    .join(",");

  // =========================================================
  // Token Position / Animation
  // =========================================================

  useEffect(() => {
    const boardEl = boardRef.current;

    if (!boardEl) return;

    if (!boardSize.width || !boardSize.height) {
      return;
    }

    if (!layout) return;

    // -------------------------------------------------------
    // หา center ของ Tile
    // -------------------------------------------------------

    function coordsForTile(tileId: number): Coord | null {
      const el = boardEl!.querySelector(
        `[data-tile-id="${tileId}"]`,
      ) as HTMLElement | null;

      if (!el) return null;

      const tileRect = el.getBoundingClientRect();

      const boardRect = boardEl!.getBoundingClientRect();

      // วางค่อนไปทางแถบสี (ด้านในกระดาน) เพื่อไม่ให้บังชื่อช่อง
      const side = ringPosition(tileId, layout!.x, layout!.y).side;
      const nx = side === "left" ? 0.84 : side === "right" ? 0.16 : 0.5;
      const ny = side === "top" ? 0.8 : side === "bottom" ? 0.2 : side === "corner" ? 0.22 : 0.5;

      return {
        left: tileRect.left - boardRect.left + tileRect.width * nx,
        top: tileRect.top - boardRect.top + tileRect.height * ny,
      };
    }

    // -------------------------------------------------------
    // Group players ที่อยู่ช่องเดียวกัน
    // -------------------------------------------------------

    const byTile: Record<number, string[]> = {};

    Object.values(state.players).forEach((p) => {
      if (p.status === "BANKRUPT") {
        return;
      }

      (byTile[p.position] ||= []).push(p.id);
    });

    // -------------------------------------------------------
    // Final positions
    // -------------------------------------------------------

    const finalPos: Record<string, Coord> = {};

    Object.entries(byTile).forEach(([tileId, ids]) => {
      const base = coordsForTile(Number(tileId));

      if (!base) return;

      ids.forEach((id, index) => {
        const angle = (index / Math.max(ids.length, 1)) * Math.PI * 2;

        const spread = ids.length > 1 ? 11 : 0;

        finalPos[id] = {
          left: base.left + Math.cos(angle) * spread,

          top: base.top + Math.sin(angle) * spread,
        };
      });
    });

    // -------------------------------------------------------
    // ตรวจว่ารอบนี้มีการทอยลูกเต๋าใหม่หรือไม่ (เทียบ rollSeq)
    // -------------------------------------------------------

    const diceChanged =
      !!state.dice && state.dice.rollSeq !== prevDiceSeqRef.current;

    prevDiceSeqRef.current = state.dice?.rollSeq ?? prevDiceSeqRef.current;

    // -------------------------------------------------------
    // Update players
    // -------------------------------------------------------

    Object.values(state.players).forEach((p) => {
      if (p.status === "BANKRUPT") {
        return;
      }

      const previous = prevPosRef.current[p.id];
      const snap = () => {
        const final = finalPos[p.id];
        if (final) setTokenPos((current) => ({ ...current, [p.id]: final }));
      };

      // ตัวที่ยังเดินค้างอยู่และปลายทางไม่เปลี่ยน ปล่อยให้เดินต่อ (เดิมถูกตัดจบทุกครั้งที่คนอื่นขยับ)
      if (previous === p.position && timersRef.current[p.id]) return;
      prevPosRef.current[p.id] = p.position;

      if (timersRef.current[p.id]) {
        window.clearInterval(timersRef.current[p.id]);
        window.clearTimeout(timersRef.current[p.id]);
        delete timersRef.current[p.id];
        setHopping((current) => ({ ...current, [p.id]: false }));
      }

      if (previous === undefined || previous === p.position) {
        snap();
        return;
      }

      const byDice = diceChanged && p.id === state.currentPlayerId;
      const { walk } = planMove(
        previous, p.position, p.inJail, byDice && state.dice ? state.dice.d1 + state.dice.d2 : null,
      );

      const finish = () => {
        delete timersRef.current[p.id];
        setHopping((current) => ({ ...current, [p.id]: false }));
        snap();
      };

      const start = () => {
        if (walk === 0) { finish(); return; }
        setHopping((current) => ({ ...current, [p.id]: true }));
        let step = 0;
        const timer = window.setInterval(() => {
          step += 1;
          if (step > walk) {
            window.clearInterval(timer);
            finish();
            return;
          }
          const coord = coordsForTile((previous + step) % BOARD.length);
          if (coord) setTokenPos((current) => ({ ...current, [p.id]: coord }));
        }, STEP_MS);
        timersRef.current[p.id] = timer;
      };

      // ถ้ามาจากการทอยรอบใหม่ รอลูกเต๋าหยุดก่อนค่อยขยับ (รวมถึงตอนถูกส่งเข้าคุกด้วย)
      if (byDice) timersRef.current[p.id] = window.setTimeout(start, DICE_ROLL_MS);
      else start();
    });

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [positions, boardSize.width, boardSize.height]);

  // =========================================================
  // Cleanup
  // =========================================================

  useEffect(() => {
    return () => {
      Object.values(timersRef.current).forEach((timer) => {
        window.clearInterval(timer);
        window.clearTimeout(timer);
      });
      timersRef.current = {};
    };
  }, []);

  // =========================================================
  // Render
  // =========================================================

  const tokenSize = layout ? Math.max(20, Math.min(38, (layout.boardWidth / (layout.x + 4)) * 0.62)) : 34;

  return (
    <div ref={wrapRef} className="w-full h-full min-w-0 min-h-0 flex items-center justify-center">
      <div ref={boardRef} className="relative max-w-full max-h-full" style={boardStyle}>
        <div className="absolute inset-0 grid gap-[3px] p-1.5" style={gridStyle}>
          {/* กลางกระดาน: ฉากกรุงเทพฯ และแผงควบคุม */}
          <div
            className="relative min-w-0 min-h-0 m-1 overflow-hidden bg-sky shadow-[inset_0_3px_10px_rgb(var(--ink)/.45)] rounded-[4px]"
            style={{ gridColumn: "2 / -2", gridRow: "2 / -2" }}
          >
            <BangkokScene />
            <div className="relative w-full h-full min-w-0 min-h-0 overflow-y-auto overflow-x-hidden p-[clamp(6px,1.2vw,16px)] scrollbar-thin">
              <div className="w-full h-full min-w-0 flex items-start landscape:items-center justify-center">{children}</div>
            </div>
          </div>

          {layout &&
            BOARD.map((tile) => {
              const pos = ringPosition(tile.id, layout.x, layout.y);
              const ps = state.properties[tile.id];
              const owner = ps?.ownerId ? state.players[ps.ownerId] : undefined;
              return (
                <Tile
                  key={tile.id}
                  tile={tile}
                  col={pos.col}
                  row={pos.row}
                  side={pos.side}
                  houses={ps?.houses ?? 0}
                  hotel={ps?.hotel ?? false}
                  mortgaged={ps?.mortgaged ?? false}
                  ownerColor={owner?.color}
                  ownerIcon={owner?.tokenIcon}
                  ownerName={owner?.name}
                  onOpen={openTile}
                />
              );
            })}
        </div>

        {/* ตัวเดิน */}
        <div className="absolute inset-0 pointer-events-none z-20">
          {Object.values(state.players)
            .filter((p) => p.status !== "BANKRUPT" && tokenPos[p.id])
            .map((p) => (
              <div
                key={p.id}
                title={p.name}
                className={`absolute transition-[left,top] ease-linear ${hopping[p.id] ? "animate-token-hop" : ""} ${p.id === state.currentPlayerId ? "z-10" : ""}`}
                style={{
                  left: tokenPos[p.id].left,
                  top: tokenPos[p.id].top,
                  transform: "translate(-50%, -50%)",
                  transitionDuration: `${STEP_MS}ms`,
                }}
              >
                <Token icon={p.tokenIcon} color={p.color} size={tokenSize}
                  className={p.id === state.currentPlayerId ? "outline outline-2 outline-ink" : ""} />
              </div>
            ))}
        </div>
      </div>

      {viewTile !== null && (
        <DeedPreviewModal state={state} tileId={viewTile} onClose={() => setViewTile(null)} />
      )}
    </div>
  );
}
