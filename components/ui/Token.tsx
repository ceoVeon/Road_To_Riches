import { tokenEmoji } from "@/lib/boardData";

/** ตัวเดินของผู้เล่น: สติกเกอร์กระดาษกลมขอบขาว */
export default function Token({ icon, color, size = 36, className = "" }: {
  icon: string; color: string; size?: number; className?: string;
}) {
  return (
    <span
      className={`inline-flex flex-none items-center justify-center rounded-full border-paper-hi shadow-cut leading-none ${className}`}
      style={{ width: size, height: size, background: color, fontSize: size * 0.5, borderWidth: Math.max(1.5, size / 14), borderStyle: "solid" }}
    >
      {tokenEmoji(icon)}
    </span>
  );
}
