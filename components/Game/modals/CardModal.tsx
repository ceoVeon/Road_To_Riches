"use client";
import { useEffect, useState } from "react";
import { GameState, Card } from "@/lib/types";
import { actions } from "@/lib/roomService";
import { Overlay } from "@/components/ui/Modal";
import { useAction } from "@/components/ui/useAction";

export default function CardModal({
  state,
  roomId,
  playerId,
  card,
}: {
  state: GameState;
  roomId: string;
  playerId: string;
  card: Card;
}) {
  void state;
  const [flipped, setFlipped] = useState(false);
  const { busy, error, run } = useAction();

  useEffect(() => {
    setFlipped(false);
    const t = setTimeout(() => setFlipped(true), 150);
    return () => clearTimeout(t);
  }, [card.id]);

  const isChance = card.deck === "CHANCE";
  const deckName = isChance ? "ประตูดวง" : "หีบสมบัติ";

  return (
    <Overlay>
      <div className="w-[260px] max-w-full flex flex-col items-center animate-paper-slap">
        <div className="w-[220px] mx-auto perspective-800" style={{ aspectRatio: "3/4.2" }}>
          <div
            className={`relative w-full h-full preserve-3d transition-transform duration-[550ms] ${
              flipped ? "[transform:rotateY(180deg)]" : ""
            }`}
          >
            {/* ด้านหลังการ์ด */}
            <div
              className={`absolute inset-0 backface-hidden flex flex-col items-center justify-center text-center p-5 border-2 border-ink shadow-cut ${
                isChance ? "bg-gold text-ink" : "bg-felt text-white"
              }`}
              style={{ backgroundImage: "var(--paper-grain)" }}
            >
              <div className="font-display text-[3.5rem] leading-none mb-2">
                {isChance ? "?" : "🎁"}
              </div>
              <div className="font-display text-[1.15rem]">{deckName}</div>
            </div>

            {/* ด้านหน้าการ์ด */}
            <div
              className="absolute inset-0 backface-hidden flex flex-col bg-paper-hi border-2 border-ink shadow-cut text-ink [transform:rotateY(180deg)]"
              style={{ backgroundImage: "var(--paper-grain)" }}
            >
              <div
                className={`flex-none px-3 py-2 text-center font-display text-[.86rem] border-b-2 border-ink ${
                  isChance ? "bg-gold text-ink" : "bg-felt text-white"
                }`}
              >
                {deckName}
              </div>
              <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
                <div className="font-display text-[1.05rem] leading-snug mb-2">
                  {card.title}
                </div>
                <div className="text-[.83rem] text-ink-soft leading-relaxed">
                  {card.description}
                </div>
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div role="alert" className="note note-error w-full mt-3">
            {error}
          </div>
        )}

        <div className="text-center mt-4">
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy}
            onClick={() => run(() => actions.acknowledgeCard(roomId, playerId))}
          >
            รับทราบ
          </button>
        </div>
      </div>
    </Overlay>
  );
}
