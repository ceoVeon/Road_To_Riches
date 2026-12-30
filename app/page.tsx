"use client";
import { type FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createRoom, findRoomByCode, getSavedName, saveName } from "@/lib/roomService";
import BangkokScene from "@/components/ui/BangkokScene";
import CutTitle from "@/components/ui/CutTitle";

export default function HomePage() {
  const router = useRouter();
  const [mode, setMode] = useState<"create" | "join">("create");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // อ่าน localStorage หลัง mount เท่านั้น ไม่อย่างนั้น HTML จากเซิร์ฟเวอร์กับเบราว์เซอร์จะไม่ตรงกัน
  useEffect(() => { setName((n) => n || getSavedName()); }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!name.trim()) { setError("กรอกชื่อผู้เล่นก่อน"); return; }
    if (mode === "join" && !code.trim()) { setError("กรอกรหัสห้องก่อน"); return; }
    setBusy(true);
    setError("");
    try {
      if (mode === "create") {
        const { roomId } = await createRoom(name.trim());
        router.push(`/room/${roomId}`);
      } else {
        const roomId = await findRoomByCode(code);
        if (!roomId) { setError("ไม่พบห้องรหัสนี้ ตรวจรหัสกับเจ้าของห้องอีกครั้ง"); setBusy(false); return; }
        saveName(name.trim()); // ส่งชื่อผ่าน localStorage ไม่ใส่ใน URL เพราะคนมักก๊อปลิงก์ไปแชร์ต่อ
        router.push(`/room/${roomId}`);
      }
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "เชื่อมต่อไม่สำเร็จ ลองอีกครั้ง");
      setBusy(false);
    }
  }

  function pick(next: "create" | "join") { setMode(next); setError(""); }

  return (
    <main className="relative min-h-screen overflow-hidden">
      <BangkokScene />
      <div className="relative z-10 min-h-screen max-w-[1120px] mx-auto px-6 pt-12 pb-[clamp(120px,22vw,250px)] flex flex-col lg:flex-row items-center justify-center gap-10 lg:gap-14">
        <div className="lg:flex-1 text-center lg:text-left">
          <CutTitle />
          <p className="paper paper-flat inline-block mt-7 mb-0 px-4 py-2 text-[1.02rem] font-semibold max-w-[34ch] -rotate-1">
            ซื้อที่ดินทั่วกรุงเทพฯ เก็บค่าเช่าเพื่อน เล่นออนไลน์ด้วยกัน 2–6 คน
          </p>
        </div>

        <form onSubmit={submit} className="paper w-full max-w-[390px] px-7 pt-9 pb-8 animate-paper-slap lg:rotate-[1.2deg]">
          <span className="tape -top-3 left-8 -rotate-6" />
          <span className="tape -top-3 right-8 rotate-3" />
          <div role="tablist" className="flex gap-2.5 mb-6">
            {(["create", "join"] as const).map((m) => (
              <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => pick(m)}
                className={`flex-1 py-2 text-[.95rem] font-semibold bg-transparent border-0 border-b-4 ${mode === m ? "border-seal text-ink" : "border-paper-line text-ink-soft hover:text-ink"}`}>
                {m === "create" ? "สร้างห้องใหม่" : "เข้าร่วมห้อง"}
              </button>
            ))}
          </div>
          {error && <div role="alert" className="note note-error mb-4">{error}</div>}
          <label className="block mb-4">
            <span className="block text-[.88rem] font-medium mb-1.5">ชื่อผู้เล่น</span>
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="เช่น สมชาย" maxLength={20} autoComplete="nickname" />
          </label>
          {mode === "join" && (
            <label className="block mb-4 animate-fade-in">
              <span className="block text-[.88rem] font-medium mb-1.5">รหัสห้อง</span>
              <input className="field tracking-[.3em] font-semibold" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="4F2A9" maxLength={5} autoComplete="off" />
            </label>
          )}
          <button type="submit" className="btn btn-primary w-full mt-2 !py-3 !text-base" disabled={busy}>
            {busy ? "กำลังเข้าห้อง..." : mode === "create" ? "สร้างห้อง" : "เข้าร่วมห้อง"}
          </button>
        </form>
      </div>
    </main>
  );
}
