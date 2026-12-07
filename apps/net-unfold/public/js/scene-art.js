// "우리 생활엔 다양한 입체도형으로 가득 차 있네~" 집 안 일러스트 (SVG 직접 제작)
// 물건을 누르면 어떤 입체도형인지 이름표가 나타납니다.
export const ROOM_ITEMS = [
  { id: 'bottle', name: '물병', shape: '원기둥', x: 455, y: 268 },
  { id: 'ball', name: '축구공', shape: '구', x: 250, y: 520, note: '구는 전개도를 만들 수 없어요!' },
  { id: 'fridge', name: '냉장고', shape: '직육면체', x: 1020, y: 140 },
  { id: 'corn', name: '꼬깔 과자', shape: '원뿔', x: 600, y: 330 },
  { id: 'tissue', name: '사각 휴지', shape: '직육면체', x: 745, y: 330 },
  { id: 'lamp', name: '전등 갓', shape: '원뿔', x: 130, y: 170 },
  { id: 'plant', name: '화분', shape: '원기둥', x: 860, y: 470 },
  { id: 'cube', name: '장난감 블록', shape: '정육면체', x: 380, y: 560 }
];

export function roomSVG() {
  return `
<svg viewBox="0 0 1200 700" class="room-svg" role="img" aria-label="입체도형이 가득한 집 안 그림">
  <defs>
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf3e6"/><stop offset="1" stop-color="#f3e5cf"/></linearGradient>
    <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9a875"/><stop offset="1" stop-color="#b98353"/></linearGradient>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd3ff"/><stop offset="1" stop-color="#d9f1ff"/></linearGradient>
    <linearGradient id="bottleG" x1="0" x2="1"><stop offset="0" stop-color="#5fb8f0" stop-opacity=".75"/><stop offset=".45" stop-color="#bfe6ff" stop-opacity=".85"/><stop offset="1" stop-color="#3d93cf" stop-opacity=".8"/></linearGradient>
    <linearGradient id="fridgeG" x1="0" x2="1"><stop offset="0" stop-color="#bfe7da"/><stop offset=".6" stop-color="#d9f3ea"/><stop offset="1" stop-color="#b3dccf"/></linearGradient>
    <linearGradient id="cornG" x1="0" x2="1"><stop offset="0" stop-color="#e7a43a"/><stop offset=".5" stop-color="#ffd27a"/><stop offset="1" stop-color="#d48b22"/></linearGradient>
    <linearGradient id="lampG" x1="0" x2="1"><stop offset="0" stop-color="#ff8f6b"/><stop offset=".5" stop-color="#ffb199"/><stop offset="1" stop-color="#e96d4c"/></linearGradient>
    <linearGradient id="potG" x1="0" x2="1"><stop offset="0" stop-color="#5b7cfa"/><stop offset=".5" stop-color="#8ea4ff"/><stop offset="1" stop-color="#4864d8"/></linearGradient>
    <radialGradient id="ballG" cx=".38" cy=".35" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d9dde6"/></radialGradient>
    <radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6c9" stop-opacity=".9"/><stop offset="1" stop-color="#fff6c9" stop-opacity="0"/></radialGradient>
    <pattern id="paper" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#e9dcc6" stroke-width="1"/></pattern>
    <pattern id="planks" width="160" height="40" patternUnits="userSpaceOnUse"><path d="M0 39.5H160M80 0V40" stroke="#a7724a" stroke-width="2" opacity=".45"/></pattern>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#5a3f22" flood-opacity=".18"/></filter>
  </defs>

  <rect width="1200" height="560" fill="url(#wall)"/>
  <rect width="1200" height="560" fill="url(#paper)"/>
  <rect y="540" width="1200" height="160" fill="url(#floor)"/>
  <rect y="540" width="1200" height="160" fill="url(#planks)"/>
  <rect y="530" width="1200" height="14" fill="#e8d4b6"/>

  <!-- 창문 -->
  <g filter="url(#soft)">
    <rect x="300" y="70" width="330" height="200" rx="14" fill="#fff"/>
    <rect x="314" y="84" width="302" height="172" rx="8" fill="url(#sky)"/>
    <circle cx="560" cy="130" r="26" fill="#ffe27a"/>
    <g fill="#fff" opacity=".95"><ellipse cx="390" cy="150" rx="44" ry="16"/><ellipse cx="420" cy="138" rx="30" ry="18"/><ellipse cx="500" cy="200" rx="36" ry="12"/></g>
    <path d="M465 84V256M314 170H616" stroke="#fff" stroke-width="10"/>
  </g>

  <!-- 벽 액자 -->
  <g filter="url(#soft)"><rect x="700" y="96" width="120" height="92" rx="8" fill="#fff"/><rect x="710" y="106" width="100" height="72" rx="4" fill="#ffd6c2"/><path d="M716 170l28-34 22 22 16-14 24 26z" fill="#f08a5d"/><circle cx="790" cy="124" r="8" fill="#ffe27a"/></g>

  <!-- 러그 -->
  <ellipse cx="560" cy="615" rx="360" ry="52" fill="#5b7cfa" opacity=".18"/>
  <ellipse cx="560" cy="615" rx="300" ry="38" fill="none" stroke="#5b7cfa" stroke-opacity=".3" stroke-width="4" stroke-dasharray="10 10"/>

  <!-- 테이블 -->
  <g filter="url(#soft)">
    <rect x="360" y="440" width="480" height="20" rx="6" fill="#8a5a3b"/>
    <rect x="352" y="428" width="496" height="18" rx="6" fill="#b07a52"/>
    <rect x="390" y="460" width="16" height="110" rx="4" fill="#7a4d31"/>
    <rect x="794" y="460" width="16" height="110" rx="4" fill="#7a4d31"/>
  </g>

  <!-- 전등 (원뿔) -->
  <g class="obj" data-item="lamp">
    <line x1="130" y1="0" x2="130" y2="120" stroke="#6b5b4b" stroke-width="3"/>
    <ellipse cx="130" cy="230" rx="110" ry="40" fill="url(#glow)"/>
    <path d="M130 118 L195 222 Q130 244 65 222 Z" fill="url(#lampG)"/>
    <ellipse cx="130" cy="222" rx="65" ry="14" fill="#c9553a"/>
    <ellipse cx="130" cy="222" rx="56" ry="10" fill="#fff4c4"/>
  </g>

  <!-- 냉장고 (직육면체) -->
  <g class="obj" data-item="fridge" filter="url(#soft)">
    <path d="M1110 170 L1150 150 L1150 530 L1110 556 Z" fill="#95c9b9"/>
    <path d="M930 170 L970 150 L1150 150 L1110 170 Z" fill="#d7f2e9"/>
    <rect x="930" y="170" width="180" height="386" rx="6" fill="url(#fridgeG)"/>
    <rect x="930" y="312" width="180" height="4" fill="#86b8a9"/>
    <rect x="948" y="200" width="10" height="80" rx="5" fill="#5c8f80"/>
    <rect x="948" y="336" width="10" height="110" rx="5" fill="#5c8f80"/>
    <rect x="1040" y="196" width="52" height="22" rx="5" fill="#26323f"/>
    <text x="1066" y="212" font-size="13" font-weight="700" fill="#8ef1ff" text-anchor="middle">3°C</text>
    <circle cx="1000" cy="380" r="12" fill="#ff6b6b"/><rect x="1030" y="400" width="34" height="24" rx="3" fill="#ffd166" transform="rotate(-8 1047 412)"/>
  </g>

  <!-- 물병 (원기둥) -->
  <g class="obj" data-item="bottle">
    <rect x="442" y="290" width="26" height="22" rx="4" fill="#2f6fb0"/>
    <ellipse cx="455" cy="290" rx="13" ry="4" fill="#4a8fd4"/>
    <path d="M430 330 Q430 312 446 312 H464 Q480 312 480 330 V420 A25 7 0 0 1 430 420 Z" fill="url(#bottleG)"/>
    <ellipse cx="455" cy="330" rx="25" ry="7" fill="#d8f0ff" opacity=".7"/>
    <rect x="430" y="360" width="50" height="26" fill="#ffffff" opacity=".85"/>
    <text x="455" y="378" font-size="11" font-weight="800" fill="#2f6fb0" text-anchor="middle">WATER</text>
    <rect x="438" y="336" width="6" height="78" rx="3" fill="#fff" opacity=".5"/>
  </g>

  <!-- 꼬깔 과자 (원뿔) -->
  <g class="obj" data-item="corn">
    <path d="M540 400 Q600 452 660 400 Z" fill="#f4f1ec"/>
    <ellipse cx="600" cy="400" rx="60" ry="12" fill="#e2ddd4"/>
    <g fill="url(#cornG)">
      <path d="M572 402 L586 344 L600 402 Z"/><path d="M592 400 L612 336 L630 400 Z"/><path d="M556 398 L566 360 L580 398 Z"/><path d="M618 398 L634 356 L648 398 Z"/>
    </g>
    <g stroke="#b26f12" stroke-width="1.5" opacity=".5" fill="none">
      <path d="M586 348 L582 400M586 348 L592 400"/><path d="M612 340 L606 398M612 340 L620 398"/>
    </g>
    <ellipse cx="600" cy="400" rx="60" ry="12" fill="none" stroke="#cfc8bb" stroke-width="2"/>
  </g>

  <!-- 사각 휴지 (직육면체) -->
  <g class="obj" data-item="tissue">
    <path d="M800 372 L826 358 L826 412 L800 428 Z" fill="#e9785a"/>
    <path d="M690 372 L716 358 L826 358 L800 372 Z" fill="#ffd3c2"/>
    <rect x="690" y="372" width="110" height="56" rx="3" fill="#ffb4a2"/>
    <g fill="#fff" opacity=".7"><circle cx="712" cy="392" r="7"/><circle cx="745" cy="408" r="6"/><circle cx="776" cy="390" r="7"/></g>
    <path d="M736 366 Q748 330 760 350 Q770 326 782 362 Z" fill="#fff" stroke="#e6e6e6"/>
  </g>

  <!-- 화분 (원기둥) -->
  <g class="obj" data-item="plant">
    <g fill="#3fae7a"><path d="M860 470 Q820 420 832 380 Q856 420 860 470Z"/><path d="M860 470 Q900 410 892 370 Q866 420 860 470Z"/><path d="M860 470 Q858 400 872 350 Q880 420 860 470Z"/></g>
    <path d="M826 476 H894 V546 A34 9 0 0 1 826 546 Z" fill="url(#potG)"/>
    <ellipse cx="860" cy="476" rx="34" ry="9" fill="#3a52b8"/>
    <ellipse cx="860" cy="476" rx="28" ry="6" fill="#6b4a2f"/>
  </g>

  <!-- 장난감 블록 (정육면체) -->
  <g class="obj" data-item="cube">
    <path d="M350 560 L380 545 L410 560 L380 575 Z" fill="#ffe27a"/>
    <path d="M350 560 L380 575 L380 610 L350 595 Z" fill="#f6b93b"/>
    <path d="M410 560 L380 575 L380 610 L410 595 Z" fill="#e58e26"/>
    <text x="365" y="592" font-size="16" font-weight="900" fill="#fff" transform="skewY(26) translate(0 -178)">A</text>
  </g>

  <!-- 축구공 (구) -->
  <g class="obj" data-item="ball">
    <ellipse cx="250" cy="652" rx="56" ry="10" fill="#000" opacity=".12"/>
    <circle cx="250" cy="596" r="56" fill="url(#ballG)" stroke="#2b2b2b" stroke-width="2"/>
    <g fill="#2b2b2b">
      <path d="M250 578 l17 12 -6 20 h-22 l-6 -20 z"/>
      <path d="M250 541 l12 8 -4 13 h-16 l-4 -13 z" opacity=".9"/>
      <path d="M298 572 l6 14 -8 12 -14 -4 0 -14 z"/>
      <path d="M202 572 l-6 14 8 12 14 -4 0 -14 z"/>
      <path d="M228 638 l6 -14 h32 l6 14 -22 12 z" opacity=".95"/>
    </g>
    <g stroke="#2b2b2b" stroke-width="2"><path d="M250 562v16M267 590l17-8M233 590l-17-8M261 610l10 16M239 610l-10 16"/></g>
  </g>
</svg>`;
}
