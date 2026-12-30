const WORDS = [["ท", "า", "ง", "เ", "ดิ", "น"], ["เ", "ศ", "ร", "ษ", "ฐี"]];
const SHEETS = [
  ["#cd3821", "#fff"], ["#fbfaf5", "#22303c"], ["#14524e", "#fff"], ["#f5b52e", "#22303c"],
  ["#22303c", "#ffd060"], ["#f29cb0", "#22303c"], ["#fbfaf5", "#cd3821"],
];
const TILT = [-5, 3, -2, 6, -4, 2, -6, 4, -3, 5, -2];

/** ชื่อเกมจากตัวอักษรที่ตัดมาแปะทีละตัว */
export default function CutTitle({ size = "lg" }: { size?: "lg" | "sm" }) {
  let n = 0;
  const lg = size === "lg";
  return (
    <h1 aria-label="ทางเดินเศรษฐี"
      className={`m-0 flex flex-wrap ${lg ? "gap-x-5 gap-y-3 justify-center lg:justify-start text-[clamp(2.5rem,7.4vw,5.6rem)]" : "gap-x-1 text-[.95rem] sm:text-[1.1rem]"}`}>
      {WORDS.map((word, wi) => (
        <span key={wi} aria-hidden className={`flex ${lg ? "gap-[.06em]" : "gap-px"}`}>
          {word.map((ch) => {
            const i = n++;
            const [bg, fg] = SHEETS[(i * 3 + wi) % SHEETS.length];
            return (
              <span key={i}
                className={`inline-flex items-center justify-center shadow-cut leading-none px-[.14em] pt-[.42em] pb-[.3em] ${lg ? "animate-letter-drop" : ""}`}
                style={{
                  background: bg, color: fg, animationDelay: `${i * 55}ms`,
                  "--r": `${TILT[i]}deg`, transform: `rotate(${TILT[i]}deg)`,
                  borderRadius: i % 2 ? "2px 7px 3px 5px" : "6px 2px 5px 3px",
                } as React.CSSProperties}>
                {ch}
              </span>
            );
          })}
        </span>
      ))}
    </h1>
  );
}
