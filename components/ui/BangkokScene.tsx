import { memo } from "react";

const C = {
  teal: "#14524e", teal2: "#2f7a74", mist: "#7fb9bd", sky2: "#b9dee0", white: "#fbfaf5",
  gold: "#f5b52e", tomato: "#cd3821", pink: "#f29cb0", ink: "#22303c", river: "#3d8f9c", river2: "#2b7583",
};

/** หน้าต่างอาคารเรียงเป็นตาราง */
function Windows({ x, y, cols, rows, dx = 16, dy = 20, w = 8, h = 11, fill }: {
  x: number; y: number; cols: number; rows: number; dx?: number; dy?: number; w?: number; h?: number; fill: string;
}) {
  const d: string[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if ((r * 7 + c * 3) % 5 !== 0) d.push(`M${x + c * dx} ${y + r * dy}h${w}v${h}h${-w}z`);
  }
  return <path d={d.join("")} fill={fill} />;
}

/** พระปรางค์ กว้าง 120 สูง 230 วางฐานที่ (0,0) */
function Prang({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-60 0 L-52 -26 L-44 -26 L-38 -54 L-30 -54 L-24 -88 C-22 -130 -14 -170 0 -200 C14 -170 22 -130 24 -88 L30 -54 L38 -54 L44 -26 L52 -26 L60 0Z" fill={C.white} />
      <path d="M-44 -26h88M-30 -54h60M-24 -88h48M-19 -120h38M-13 -150h26" stroke={C.gold} strokeWidth="6" />
      {/* นภศูล: ยอดสามง่ามโค้งขึ้น */}
      <path d="M0 -194v-40M-9 -224c0 12 4 16 9 16s9 -4 9 -16" stroke={C.gold} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M-9 -2v-18a9 9 0 0 1 18 0v18z" fill={C.tomato} />
    </g>
  );
}

function Palm({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-4 0 C-2 -30 2 -60 0 -88 l7 0 C9 -60 6 -30 6 0z" fill="#8a5a34" />
      {[-165, -125, -80, -35, 5].map((a) => (
        <path key={a} d="M0 0 C14 -14 40 -12 54 6 C36 0 16 4 0 0z" fill={C.teal2} transform={`translate(3 -88) rotate(${a})`} />
      ))}
    </g>
  );
}

function Cloud({ className, flip }: { className: string; flip?: boolean }) {
  return (
    <svg viewBox="0 0 200 90" className={`absolute ${className}`} aria-hidden>
      <path filter="url(#cut-layer)" transform={flip ? "translate(200 0) scale(-1 1)" : undefined}
        d="M22 72 C6 70 6 48 26 48 C26 28 54 22 64 36 C74 12 112 12 118 36 C136 26 158 36 154 52 C176 50 182 72 162 74Z" fill={C.white} />
    </svg>
  );
}

/**
 * ฉากกรุงเทพฯ แบบกระดาษตัดซ้อนชั้น วางเต็มพื้นที่ของตัวแม่ (ตัวแม่ต้องเป็น relative/fixed)
 * ชั้นที่ขยับ (เมฆ รถไฟฟ้า ตุ๊กตุ๊ก) แยกเป็น element ของตัวเอง เบราว์เซอร์จึงไม่ต้องวาดทั้งฉากใหม่ทุกเฟรม
 */
function BangkokScene() {
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden pointer-events-none">
      <svg viewBox="0 0 200 200" className="absolute right-[5%] top-[4%] w-[clamp(70px,13%,190px)]">
        <g filter="url(#cut-layer)">
          <path d={Array.from({ length: 24 }, (_, i) => {
            const a = (i / 24) * Math.PI * 2, r = i % 2 ? 66 : 92;
            return `${i ? "L" : "M"}${(100 + Math.cos(a) * r).toFixed(1)} ${(100 + Math.sin(a) * r).toFixed(1)}`;
          }).join("") + "Z"} fill={C.tomato} />
        </g>
        <circle cx="100" cy="100" r="56" fill={C.gold} filter="url(#cut-layer)" />
      </svg>
      <Cloud className="left-[4%] top-[9%] w-[clamp(90px,17%,260px)] animate-drift" />
      <Cloud className="left-[52%] top-[3%] w-[clamp(70px,12%,190px)] animate-drift [animation-delay:-5s]" flip />

      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[max(100%,820px)] aspect-[1600/500]">
        <svg viewBox="0 0 1600 500" className="absolute inset-0 w-full h-full overflow-visible">
          {/* ตึกไกล */}
          <path filter="url(#cut-layer)" fill={C.mist}
            d="M0 500V250h70v-60h80v90h60V130h50V90h20v40h50v150h90v-90h100v70h80V160h90v110h110V110l60-30v190h100v-80h80v60h90V140h90v130h100v-80h100v70h90V170h100v330Z" />
          {/* ตึกกลาง */}
          <g filter="url(#cut-layer)">
            <path d="M60 500V270h120v230z" fill={C.pink} />
            <path d="M330 500V170l100-34v364z" fill={C.white} />
            <path d="M560 500V230h110v270z" fill={C.gold} />
            <path d="M905 500V120h30v-24h26v-22h38v22h20v40h16v364z" fill={C.teal2} />
            <path d="M1080 500V250h130v250z" fill={C.pink} />
            <path d="M1400 500V190h110v310z" fill={C.white} />
          </g>
          <Windows x={76} y={288} cols={6} rows={4} fill={C.white} />
          <Windows x={346} y={196} cols={5} rows={8} fill={C.mist} />
          <Windows x={576} y={248} cols={5} rows={5} fill={C.white} />
          <Windows x={922} y={146} cols={7} rows={10} fill={C.gold} w={9} h={7} />
          <Windows x={1098} y={268} cols={6} rows={4} fill={C.tomato} />
          <Windows x={1418} y={210} cols={5} rows={7} fill={C.mist} />
          {/* วัดอรุณฯ */}
          <g filter="url(#cut-layer)">
            <Prang x={770} y={420} s={1.25} />
            <Prang x={690} y={420} s={0.6} />
            <Prang x={850} y={420} s={0.6} />
          </g>
          {/* ทางรถไฟฟ้า */}
          <g filter="url(#cut-layer)">
            <path d="M0 342h1600v16H0z" fill={C.ink} />
            {[60, 300, 540, 1000, 1240, 1480].map((x) => <path key={x} d={`M${x} 356h34l-8 80h-18z`} fill={C.ink} />)}
          </g>
        </svg>

        {/* รถไฟฟ้า */}
        <div className="absolute inset-x-0 top-[59.5%] h-[9.4%] animate-train will-change-transform">
          <svg viewBox="0 0 520 47" className="h-full overflow-visible">
            {[0, 172, 344].map((x, i) => (
              <g key={x} transform={`translate(${x} 0)`}>
                <path d={i === 0 ? "M16 2h152v42H0V22z" : i === 2 ? "M0 2h152l16 20v22H0z" : "M0 2h168v42H0z"} fill={C.white} stroke={C.ink} strokeWidth="2" />
                <path d="M4 32h162v6H4z" fill={C.tomato} />
                {[22, 56, 90, 124].map((wx) => <path key={wx} d={`M${wx} 10h24v15h-24z`} fill={C.ink} />)}
              </g>
            ))}
          </svg>
        </div>

        <svg viewBox="0 0 1600 500" className="absolute inset-0 w-full h-full overflow-visible">
          {/* ตึกแถว */}
          <g filter="url(#cut-layer)">
            {[[0, C.gold], [92, C.white], [184, C.tomato], [276, C.pink], [368, C.white], [1130, C.white], [1222, C.gold], [1314, C.pink], [1406, C.white], [1498, C.tomato]].map(([x, f], i) => (
              <path key={i} d={`M${x} 450V${372 - (i % 3) * 8}h${96}V450z`} fill={f as string} />
            ))}
          </g>
          {[0, 92, 184, 276, 368, 1130, 1222, 1314, 1406, 1498].map((x, i) => (
            <g key={x}>
              <path d={`M${x + 14} 384h18v18h-18zM${x + 40} 384h18v18h-18zM${x + 66} 384h18v18h-18z`} fill={C.ink} opacity="0.8" />
              <path d={`M${x + 4} 408h88l6 14h-100z`} fill={i % 2 ? C.teal : C.gold} />
            </g>
          ))}
          <g filter="url(#cut-layer)">
            <Palm x={510} y={452} /><Palm x={574} y={452} s={0.8} /><Palm x={1050} y={452} s={1.05} /><Palm x={996} y={452} s={0.75} />
          </g>
          {/* ถนนและแม่น้ำ */}
          <path filter="url(#cut-layer)" d="M-10 438h1620v80H-10z" fill={C.teal} />
          <path filter="url(#cut-layer)" d="M-10 466q40 -14 80 0t80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0V520H-10z" fill={C.river} />
        </svg>

        {/* เรือหางยาว */}
        <svg viewBox="0 0 220 70" className="absolute left-[60%] top-[82%] w-[13%] overflow-visible animate-bob">
          <path d="M2 34 C40 58 150 58 216 8 C196 62 168 68 110 68 C50 68 20 60 2 34z" fill={C.tomato} filter="url(#cut-layer)" />
          <path d="M62 24h76l8 8H54z" fill={C.gold} /><path d="M66 32v18M134 32v18" stroke={C.ink} strokeWidth="4" />
        </svg>
        <svg viewBox="0 0 1600 500" className="absolute inset-0 w-full h-full overflow-visible">
          <path filter="url(#cut-layer)" d="M-10 486q50 -14 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0V520H-10z" fill={C.river2} />
        </svg>
        {/* ตุ๊กตุ๊ก */}
        <svg viewBox="0 0 130 90" className="absolute left-[18%] top-[76%] w-[7.5%] overflow-visible animate-bob [animation-duration:.5s]">
          <g filter="url(#cut-layer)">
            <path d="M12 14h84l12 8H6z" fill={C.gold} />
            <path d="M16 22h5v24h-5zM80 22h5v24h-5z" fill={C.ink} />
            <path d="M8 44h58v10h16l8-28h8l20 28v18H8z" fill={C.tomato} />
          </g>
          <circle cx="30" cy="74" r="12" fill={C.ink} /><circle cx="100" cy="74" r="12" fill={C.ink} />
          <circle cx="30" cy="74" r="5" fill={C.white} /><circle cx="100" cy="74" r="5" fill={C.white} />
        </svg>
      </div>
    </div>
  );
}
export default memo(BangkokScene);
