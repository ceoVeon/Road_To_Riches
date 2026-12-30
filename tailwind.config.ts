import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        "felt": "rgb(var(--felt) / <alpha-value>)",
        "felt-deep": "rgb(var(--felt-deep) / <alpha-value>)",
        "paper": "rgb(var(--paper) / <alpha-value>)",
        "paper-hi": "rgb(var(--paper-hi) / <alpha-value>)",
        "paper-line": "rgb(var(--paper-line) / <alpha-value>)",
        "ink": "rgb(var(--ink) / <alpha-value>)",
        "ink-soft": "rgb(var(--ink-soft) / <alpha-value>)",
        "gold": "rgb(var(--gold) / <alpha-value>)",
        "gold-bright": "rgb(var(--gold-bright) / <alpha-value>)",
        "gold-deep": "rgb(var(--gold-deep) / <alpha-value>)",
        "seal": "rgb(var(--seal) / <alpha-value>)",
        "seal-soft": "rgb(var(--seal-soft) / <alpha-value>)",
        "peach": "rgb(var(--peach) / <alpha-value>)",
        "sky": "rgb(var(--sky) / <alpha-value>)",
      },
      fontFamily: {
        display: ["Chonburi", "Mali", "serif"],
        body: ["Mali", "sans-serif"],
      },
      boxShadow: {
        cut: "0 1px 0 rgb(var(--ink) / 0.3), 0 3px 5px rgb(var(--ink) / 0.28)",
      },
      keyframes: {
        "dice-shake": {
          "0%,100%": { transform: "translateY(0) rotate(0deg)" },
          "25%": { transform: "translateY(-9px) rotate(-18deg) scale(1.08)" },
          "50%": { transform: "translateY(0) rotate(12deg) scale(0.95)" },
          "75%": { transform: "translateY(-5px) rotate(-8deg)" },
        },
        "token-hop": {
          "0%,100%": { transform: "translate(-50%,-50%) scale(1)" },
          "50%": { transform: "translate(-50%,-95%) scale(1.15) rotate(-6deg)" },
        },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        // แปะกระดาษลงบนโต๊ะ: ตกลงมาเอียง ๆ แล้วแนบพื้น
        "paper-slap": {
          "0%": { opacity: "0", transform: "scale(1.22) rotate(-5deg)" },
          "60%": { opacity: "1", transform: "scale(0.985) rotate(0.8deg)" },
          "100%": { opacity: "1", transform: "scale(1) rotate(0deg)" },
        },
        // ตัวอักษรหล่นลงมาแปะ (ใช้ --r เป็นมุมเอียงของแต่ละตัว)
        "letter-drop": {
          "0%": { opacity: "0", transform: "translateY(-70px) rotate(calc(var(--r) * -4))" },
          "70%": { opacity: "1", transform: "translateY(5px) rotate(calc(var(--r) * 1.6))" },
          "100%": { opacity: "1", transform: "translateY(0) rotate(var(--r))" },
        },
        // ตราประทับเจ้าของที่ดิน / บ้านที่เพิ่งสร้าง
        stamp: {
          "0%": { opacity: "0", transform: "scale(2.6) rotate(-25deg)" },
          "60%": { opacity: "1", transform: "scale(0.88) rotate(4deg)" },
          "100%": { opacity: "1", transform: "scale(1) rotate(0deg)" },
        },
        "turn-strip": {
          "0%": { transform: "translateX(-110%) rotate(-2deg)" },
          "18%,78%": { transform: "translateX(0) rotate(-2deg)" },
          "100%": { transform: "translateX(110%) rotate(-2deg)" },
        },
        train: { from: { transform: "translateX(100%)" }, to: { transform: "translateX(-45%)" } },
        drift: { from: { transform: "translateX(-14px)" }, to: { transform: "translateX(26px)" } },
        bob: { from: { transform: "translateY(0) rotate(-1.5deg)" }, to: { transform: "translateY(4px) rotate(1.5deg)" } },
        confetti: {
          from: { transform: "translateY(-12vh) rotate(0deg)" },
          to: { transform: "translateY(112vh) rotate(var(--spin))" },
        },
      },
      animation: {
        "dice-shake": "dice-shake 0.35s ease-in-out infinite",
        "token-hop": "token-hop 0.28s ease-in-out infinite",
        "fade-in": "fade-in 0.2s ease-out",
        "paper-slap": "paper-slap 0.38s cubic-bezier(0.3,0.9,0.4,1) both",
        "letter-drop": "letter-drop 0.5s cubic-bezier(0.3,0.9,0.4,1) both",
        stamp: "stamp 0.4s cubic-bezier(0.3,0.9,0.4,1) both",
        "turn-strip": "turn-strip 1.9s cubic-bezier(0.3,0.9,0.4,1) both",
        train: "train 22s linear infinite",
        drift: "drift 9s ease-in-out infinite alternate",
        bob: "bob 2.4s ease-in-out infinite alternate",
        confetti: "confetti linear infinite both",
      },
    },
  },
  plugins: [],
};
export default config;
