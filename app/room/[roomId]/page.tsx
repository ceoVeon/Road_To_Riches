"use client";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { GameState } from "@/lib/types";
import {
  actions, subscribeRoom, getOrCreateLocalPlayerId, joinRoom, attachPresence, getSavedName, saveName,
} from "@/lib/roomService";
import Lobby from "@/components/Lobby/Lobby";
import GameScreen from "@/components/Game/GameScreen";
import BangkokScene from "@/components/ui/BangkokScene";

export default function RoomPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const router = useRouter();
  const [state, setState] = useState<GameState | null | undefined>(undefined);
  const [playerId, setPlayerId] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [removed, setRemoved] = useState(false);
  const wasMember = useRef(false);
  const joining = useRef(false);
  const isMember = !!(state && playerId && state.players[playerId]);
  const isMemberRef = useRef(false);
  isMemberRef.current = isMember;

  useEffect(() => {
    if (!roomId) return;
    setPlayerId(getOrCreateLocalPlayerId(roomId));
    setName(getSavedName());
    return subscribeRoom(roomId, setState, () => setError("เชื่อมต่อห้องไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วโหลดหน้าใหม่"));
  }, [roomId]);

  // เข้าร่วมเพียงครั้งเดียว — คนที่ออกเองหรือถูกนำออกแล้วต้องไม่ถูกดึงกลับเข้าห้องอัตโนมัติ
  useEffect(() => {
    if (!state || !playerId || error) return;
    if (isMember) { wasMember.current = true; return; }
    if (wasMember.current) { setRemoved(true); return; }
    if (!name || joining.current) return;
    joining.current = true;
    joinRoom(roomId, name)
      .catch((e) => setError(e.message || "เข้าร่วมห้องไม่สำเร็จ"))
      .finally(() => { joining.current = false; });
  }, [state, playerId, roomId, isMember, name, error]);

  useEffect(() => {
    if (!isMember) return;
    const detach = attachPresence(roomId, playerId);
    return () => detach(isMemberRef.current);
  }, [isMember, roomId, playerId]);

  async function leaveLobby() {
    await actions.removePlayer(roomId, playerId, playerId);
    router.push("/");
  }

  if (error) return <Notice text={error} />;
  if (state === undefined) return <Notice text="กำลังเชื่อมต่อห้อง..." loading />;
  if (removed) return <Notice text="ท่านออกจากห้องนี้แล้ว" />;
  if (state === null) return <Notice text="ไม่พบห้องนี้ อาจถูกลบไปแล้ว" />;
  if (!isMember) {
    if (state.status !== "WAITING") return <Notice text="เกมในห้องนี้เริ่มไปแล้ว รอให้จบเกมแล้วค่อยเข้าร่วม" />;
    // เปิดจากลิงก์ที่เพื่อนส่งมาโดยยังไม่เคยตั้งชื่อ
    if (!name) return <NameGate onSubmit={(n) => { saveName(n); setName(n); }} />;
    return <Notice text="กำลังเข้าร่วมห้อง..." loading />;
  }

  if (state.status === "WAITING" || state.status === "STARTING") {
    return (
      <div className="relative min-h-screen">
        <div className="fixed inset-0"><BangkokScene /></div>
        <Lobby state={state} roomId={roomId} playerId={playerId} onLeave={leaveLobby} />
      </div>
    );
  }
  return <GameScreen state={state} roomId={roomId} playerId={playerId} />;
}

function Sheet({ children }: { children: ReactNode }) {
  return (
    <main className="relative min-h-screen flex items-center justify-center p-6 overflow-hidden">
      <BangkokScene />
      <div className="paper z-10 w-full max-w-[400px] px-8 py-9 text-center animate-paper-slap">
        <span className="tape -top-3 left-1/2 -ml-[42px] -rotate-3" />
        {children}
      </div>
    </main>
  );
}

function Notice({ text, loading }: { text: string; loading?: boolean }) {
  return (
    <Sheet>
      <p role="status" className="m-0 font-medium">{text}</p>
      {!loading && <Link href="/" className="btn btn-primary mt-5 no-underline">กลับหน้าแรก</Link>}
    </Sheet>
  );
}

function NameGate({ onSubmit }: { onSubmit: (name: string) => void }) {
  const [value, setValue] = useState("");
  function submit(e: FormEvent) {
    e.preventDefault();
    if (value.trim()) onSubmit(value.trim());
  }
  return (
    <Sheet>
      <form onSubmit={submit}>
        <h2 className="m-0 mb-4 text-[1.4rem]">เพื่อนชวนมาเล่น</h2>
        <label className="block text-left mb-4">
          <span className="block text-[.88rem] font-medium mb-1.5">ชื่อผู้เล่น</span>
          <input autoFocus className="field" value={value} onChange={(e) => setValue(e.target.value)} placeholder="เช่น สมชาย" maxLength={20} />
        </label>
        <button className="btn btn-primary w-full" disabled={!value.trim()}>เข้าร่วมห้อง</button>
      </form>
    </Sheet>
  );
}
