/** ฟิลเตอร์ SVG ที่ทำให้ขอบกระดาษหยักเหมือนฉีก/ตัดด้วยมือ ต้องอยู่ในหน้าเสมอเพราะ CSS อ้างด้วย id */
export default function PaperFilters() {
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <filter id="torn-edge" x="-3%" y="-3%" width="106%" height="106%">
        <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="4" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <filter id="cut-layer" x="-5%" y="-10%" width="110%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="9" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" result="c" />
        <feDropShadow in="c" dx="0" dy="3" stdDeviation="3" floodColor="#22303c" floodOpacity="0.38" />
      </filter>
    </svg>
  );
}
