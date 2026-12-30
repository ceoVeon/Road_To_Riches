"use client";
import { useEffect, useRef, useState } from "react";
import { GameState } from "@/lib/types";
import { AVATAR_COLORS, TOKEN_ICONS, tokenEmoji } from "@/lib/boardData";
import { actions } from "@/lib/roomService";
import Token from "@/components/ui/Token";
import { useAction } from "@/components/ui/useAction";

const COLOR_LABELS: Record<string, string> = {
  "#D1685A": "สีแดงอิฐ",
  "#6FB8D9": "สีฟ้า",
  "#7FB88A": "สีเขียว",
  "#E6C15A": "สีเหลืองทอง",
  "#9B7BC4": "สีม่วง",
  "#ED9E5B": "สีส้ม",
  "#E38FBB": "สีชมพู",
  "#4C6FA0": "สีน้ำเงิน",
};

export default function Lobby({
  state,
  roomId,
  playerId,
  onLeave,
}: {
  state: GameState;
  roomId: string;
  playerId: string;
  onLeave: () => Promise<void>;
}) {
  const { busy, error, setError, run } = useAction();
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    };
  }, []);

  const me = state.players[playerId];
  const players = Object.values(state.players).sort((a, b) => Number(b.isHost) - Number(a.isHost));
  const usedColors = new Set(
    Object.values(state.players)
      .filter((p) => p.id !== playerId)
      .map((p) => p.color),
  );
  const usedIcons = new Set(
    Object.values(state.players)
      .filter((p) => p.id !== playerId)
      .map((p) => p.tokenIcon),
  );
  const allReady = players.every((p) => p.isReady);
  const canStart = Boolean(me?.isHost && players.length >= 2 && allReady);

  async function copyText(text: string, which: "code" | "link") {
    setError("");
    try {
      if (!navigator.clipboard) throw new Error("ไม่รองรับการคัดลอกอัตโนมัติ");
      await navigator.clipboard.writeText(text);
      setCopied(which);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(null), 1500);
    } catch {
      setError("คัดลอกไม่สำเร็จ กรุณาคัดลอกด้วยตนเอง");
    }
  }

  return (
    <div className="min-h-screen relative z-10 flex items-center justify-center p-6">
      <div className="paper w-full max-w-[640px] animate-paper-slap">
        <span className="tape -top-3 left-1/2 -ml-[42px] -rotate-2 z-10" />

        <div className="px-7 pt-7 pb-4 border-b border-dashed border-paper-line flex justify-between items-start gap-3 flex-wrap">
          <div>
            <p className="m-0 mb-1 text-ink-soft text-[.82rem]">ห้องเล่นออนไลน์</p>
            <h2 className="m-0 text-[1.7rem] leading-tight">รอผู้เล่นเข้าห้อง</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => copyText(state.roomCode, "code")}
              title="กดเพื่อคัดลอกรหัสห้อง"
            >
              {copied === "code" ? (
                "คัดลอกแล้ว"
              ) : (
                <>
                  <span>รหัสห้อง</span>
                  <span className="font-display tracking-widest">{state.roomCode}</span>
                </>
              )}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => copyText(`${window.location.origin}/room/${roomId}`, "link")}
            >
              {copied === "link" ? "คัดลอกแล้ว" : "คัดลอกลิงก์ห้อง"}
            </button>
          </div>
        </div>

        <div className="px-7 pt-5 pb-7">
          {error && (
            <div role="alert" className="note note-error mb-3.5">
              {error}
            </div>
          )}

          <h3 className="font-normal text-ink-soft text-base m-0 mb-2.5">
            ผู้เล่นในห้อง ({players.length}/6)
          </h3>

          <div className="flex flex-col gap-2">
            {players.map((p) => {
              const offline = !p.isBot && !p.connected;
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-3 px-3 py-2.5 ${
                    p.id === playerId ? "border-2 border-ink bg-gold/15" : "border border-paper-line bg-paper-hi"
                  }`}
                >
                  <Token icon={p.tokenIcon} color={p.color} size={38} />
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold flex items-center gap-1.5 flex-wrap">
                      <span className="truncate">{p.name}</span>
                      {p.isHost && <span className="tag bg-peach">หัวห้อง</span>}
                      {p.isBot && <span className="tag bg-sky">บอท</span>}
                      {offline && <span className="tag bg-seal text-white">ออฟไลน์</span>}
                    </div>
                  </div>
                  <span
                    className={`tag flex-none ${
                      p.isReady ? "bg-felt text-white" : "bg-paper-line text-ink"
                    }`}
                  >
                    {p.isReady ? "พร้อม" : "กำลังตั้งค่า"}
                  </span>
                  {me?.isHost && p.id !== playerId && (
                    <button
                      type="button"
                      className="btn btn-sm flex-none"
                      disabled={busy}
                      onClick={() => run(() => actions.removePlayer(roomId, playerId, p.id))}
                    >
                      นำออก
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {me && !me.isBot && (
            <>
              <p className="text-[.82rem] text-ink-soft mt-5 mb-1">เลือกสีตัวเดินของท่าน</p>
              <div className="flex gap-2 flex-wrap my-2.5">
                {AVATAR_COLORS.map((c, idx) => {
                  const selected = me.color === c;
                  const taken = usedColors.has(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      aria-label={COLOR_LABELS[c] || `สีตัวเดิน ${idx + 1}`}
                      aria-pressed={selected}
                      disabled={taken || busy}
                      onClick={() => run(() => actions.setChoice(roomId, playerId, { color: c }))}
                      className={`w-8 h-8 rounded-full border-2 transition-transform ${
                        selected
                          ? "border-ink outline outline-2 outline-ink outline-offset-2 -rotate-6 scale-110"
                          : "border-paper-hi shadow-cut"
                      } ${taken ? "opacity-30" : ""}`}
                      style={{ backgroundColor: c }}
                    />
                  );
                })}
              </div>

              <p className="text-[.82rem] text-ink-soft mt-3.5 mb-1">เลือกตัวเดินของท่าน</p>
              <div className="flex gap-2 flex-wrap my-2.5">
                {TOKEN_ICONS.map((icon) => {
                  const selected = me.tokenIcon === icon;
                  const taken = usedIcons.has(icon);
                  return (
                    <button
                      key={icon}
                      type="button"
                      aria-label={`ตัวเดิน ${icon}`}
                      aria-pressed={selected}
                      disabled={taken || busy}
                      onClick={() => run(() => actions.setChoice(roomId, playerId, { tokenIcon: icon }))}
                      title={icon}
                      className={`px-3 py-1.5 text-lg transition-transform ${
                        selected
                          ? "bg-gold/30 border-2 border-ink outline outline-1 outline-ink -rotate-3 shadow-cut"
                          : "bg-paper-hi border border-paper-line"
                      } ${taken ? "opacity-30" : ""}`}
                    >
                      {tokenEmoji(icon)}
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2.5 mt-5 flex-wrap">
                <button
                  type="button"
                  className="btn"
                  disabled={busy}
                  onClick={() => run(() => actions.setChoice(roomId, playerId, { isReady: !me.isReady }))}
                >
                  {me.isReady ? "ยกเลิกพร้อม" : "กดพร้อม"}
                </button>
                {me.isHost && (
                  <button
                    type="button"
                    className="btn"
                    disabled={players.length >= 6 || busy}
                    onClick={() => run(() => actions.addBot(roomId))}
                  >
                    + เพิ่มผู้เล่นบอท
                  </button>
                )}
                {me.isHost && (
                  <button
                    type="button"
                    className="btn btn-primary flex-1"
                    disabled={!canStart || busy}
                    onClick={() => run(() => actions.startGame(roomId, playerId))}
                  >
                    เริ่มเกม
                  </button>
                )}
                <button
                  type="button"
                  className="btn"
                  disabled={busy}
                  onClick={() => run(onLeave)}
                >
                  ออกจากห้อง
                </button>
              </div>

              {me.isHost && !canStart && (
                <p className="text-[.78rem] text-ink-soft mt-2.5 mb-0">
                  ต้องมีผู้เล่นอย่างน้อย 2 คน และทุกคนต้องกดพร้อมก่อนจึงจะเริ่มเกมได้
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
