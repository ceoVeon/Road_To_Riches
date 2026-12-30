"use client";
import { useState } from "react";

/** รัน Action หนึ่งครั้ง กันกดซ้ำระหว่างรอเซิร์ฟเวอร์ และเก็บข้อความผิดพลาดไว้แสดง */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(fn: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "ทำรายการไม่สำเร็จ ลองอีกครั้ง");
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, setError, run };
}
