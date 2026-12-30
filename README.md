# ทางเดินเศรษฐี — เว็บเกมออนไลน์ (Next.js + Firebase Realtime Database)

โปรเจกต์นี้พัฒนาโปรโตไทป์กระดาน "ซุปเปอร์เศรษฐี" (จากเอกสารกติกาและ HTML โปรโตไทป์ที่ให้มา) ให้กลายเป็น
เว็บเกมผู้เล่นหลายคนแบบเรียลไทม์ ด้วย **Next.js (App Router) + TypeScript + Firebase Realtime Database**

## เริ่มใช้งาน

1. `npm install`
2. คัดลอก `.env.local.example` เป็น `.env.local` แล้วใส่ค่าจาก Firebase Console
3. `npm run dev` แล้วเปิด http://localhost:3000

## โครงสร้าง

- `lib/gameEngine.ts` กติกาเกมทั้งหมด (ฟังก์ชันล้วน ไม่ผูกกับ Firebase)
- `lib/roomService.ts` อ่าน/เขียนห้องผ่าน Firebase transaction
- `lib/useAutoPlay.ts` บอทและการเล่นแทนเมื่อหมดเวลา
- `components/ui/` ชิ้นส่วนธีมกระดาษตัดแปะ (Modal, ฉากกรุงเทพฯ, ตัวเดิน, ฟิลเตอร์ขอบฉีก)
- `app/globals.css` สีและคลาสหลัก เช่น `paper`, `btn`, `tape`, `deed-row`
