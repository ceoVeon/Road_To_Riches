"use client";
import { memo } from "react";
import { TileDef, isPropertyTile } from "@/lib/types";
import { GROUP_COLOR_VAR } from "@/lib/boardData";
import { TileVisualPos } from "@/lib/layout";
import Token from "@/components/ui/Token";

const STAMPS: Record<string, { sheet: string; fg: string; mark: string }> = {
  START: { sheet: "rgb(var(--gold))", fg: "rgb(var(--ink))", mark: "🏁" },
  JAIL: { sheet: "rgb(var(--paper-line))", fg: "rgb(var(--ink))", mark: "🔒" },
  GO_TO_JAIL: { sheet: "rgb(var(--seal))", fg: "#fff", mark: "🚔" },
  SPECIAL: { sheet: "#a9d6b4", fg: "rgb(var(--ink))", mark: "🌴" },
  CHANCE: { sheet: "rgb(var(--gold-bright))", fg: "rgb(var(--ink))", mark: "?" },
  TREASURE: { sheet: "rgb(var(--felt))", fg: "#fff", mark: "🎁" },
  TAX: { sheet: "rgb(var(--peach))", fg: "rgb(var(--ink))", mark: "%" },
};

// แถบสีกลุ่มหันเข้าหากลางกระดานเสมอ
const DIRECTION: Record<TileVisualPos["side"], string> = {
  top: "flex-col-reverse", bottom: "flex-col", left: "flex-row-reverse", right: "flex-row", corner: "flex-col",
};

type TileProps = {
  tile: TileDef;
  col: number;
  row: number;
  side: TileVisualPos["side"];
  houses: number;
  hotel: boolean;
  mortgaged: boolean;
  ownerColor?: string;
  ownerIcon?: string;
  ownerName?: string;
  onOpen: (tileId: number) => void;
};

function Tile({ tile, col, row, side, houses, hotel, mortgaged, ownerColor, ownerIcon, ownerName, onOpen }: TileProps) {
  const property = isPropertyTile(tile) ? tile : null;
  const stamp = STAMPS[tile.type];
  const vertical = side === "left" || side === "right";
  // เอียงนิด ๆ ต่างกันไปทีละช่องเหมือนแปะด้วยมือ (คำนวณจาก id จึงคงที่ทุกครั้งที่ render)
  const tilt = ((tile.id * 37) % 7 - 3) * 0.22;

  return (
    <button
      type="button"
      data-tile-id={tile.id}
      onClick={() => onOpen(tile.id)}
      aria-label={`${tile.name}${property ? ` ราคา ${property.price} บาท` : ""}${ownerName ? ` เจ้าของ ${ownerName}` : ""}`}
      className={`relative flex ${DIRECTION[side]} min-w-0 min-h-0 p-0 border-0 text-ink shadow-cut transition-transform duration-150 hover:scale-[1.07] hover:z-10 focus-visible:z-10`}
      style={{
        gridColumnStart: col, gridRowStart: row, rotate: `${tilt}deg`,
        background: property ? "rgb(var(--paper-hi))" : stamp.sheet,
        color: property ? undefined : stamp.fg,
        borderRadius: tile.id % 2 ? "2px 4px 3px 5px" : "4px 2px 5px 3px",
        boxShadow: ownerColor
          ? `inset 0 0 0 calc(var(--u) * .05) ${ownerColor}, 0 1px 0 rgb(var(--ink) / .3), 0 3px 5px rgb(var(--ink) / .28)`
          : undefined,
        // ช่องบน/ล่างแคบที่สุด ต้องยอมให้ตัวเล็กลงบนมือถือ ไม่อย่างนั้นชื่อจะถูกตัดกลางคำ
        fontSize: `clamp(${side === "top" || side === "bottom" ? 6.4 : 7.5}px, calc(var(--u) * .175), 17px)`,
      }}
    >
      {property ? (
        <>
          <span
            className="relative flex flex-none items-center justify-center gap-[2px]"
            style={{
              background: `var(${GROUP_COLOR_VAR[property.group]})`,
              flexDirection: vertical ? "column" : "row",
              [vertical ? "width" : "height"]: "calc(var(--u) * .36)",
              [vertical ? "height" : "width"]: "100%",
            }}
          >
            {hotel ? (
              <span key="hotel" className="animate-stamp leading-none" style={{ fontSize: "calc(var(--u) * .3)" }}>🏨</span>
            ) : (
              Array.from({ length: houses }, (_, i) => (
                <span key={i} className="animate-stamp block" style={{
                  width: "calc(var(--u) * .17)", height: "calc(var(--u) * .19)",
                  background: "rgb(var(--felt))", outline: "1px solid #fff",
                  clipPath: "polygon(50% 0, 100% 42%, 88% 42%, 88% 100%, 12% 100%, 12% 42%, 0 42%)",
                }} />
              ))
            )}
          </span>
          <span className={`flex flex-1 min-w-0 min-h-0 flex-col items-center justify-center px-px text-center leading-[1.25] overflow-hidden ${mortgaged ? "opacity-45" : ""}`}>
            <span className="font-semibold break-words max-w-full">{tile.name}</span>
            <span className="num text-[.92em]">{property.price.toLocaleString()}</span>
          </span>
          {ownerColor && ownerIcon && (
            <span key={ownerColor} className={`absolute z-[2] animate-stamp ${side === "right" ? "-right-1 -top-1" : side === "bottom" ? "-right-1 -bottom-1" : "-left-1 -top-1"}`}>
              <Token icon={ownerIcon} color={ownerColor} className="!w-[clamp(13px,calc(var(--u)*.34),24px)] !h-[clamp(13px,calc(var(--u)*.34),24px)] !text-[clamp(7px,calc(var(--u)*.18),13px)]" />
            </span>
          )}
          {mortgaged && (
            <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <span className="animate-stamp -rotate-12 border-2 border-seal text-seal font-bold px-1 bg-paper-hi/80">จำนอง</span>
            </span>
          )}
        </>
      ) : (
        <span className={`m-auto flex ${vertical ? "flex-row gap-1.5" : "flex-col gap-0.5"} items-center justify-center text-center leading-tight px-0.5`}>
          <span className="font-display leading-none" style={{ fontSize: "calc(var(--u) * .42)" }}>{stamp.mark}</span>
          <span className="font-semibold">{tile.name}</span>
        </span>
      )}
    </button>
  );
}
export default memo(Tile);
