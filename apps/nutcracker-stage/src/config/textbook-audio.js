// ─────────────────────────────────────────────────────────────
//  교사 화면 공연장의 '교과서 음원' 재생 바
//  음원 파일은 이 앱에 넣지 않고, 교과서 출판사(지학사) QR 페이지의 파일을 그대로 재생해요.
//  (출판사 주소가 바뀌면 여기 url만 고치면 돼요. 다른 곡을 더하려면 줄을 추가하세요.)
// ─────────────────────────────────────────────────────────────
const BASE = 'https://code.jihak.co.kr/upload/public/qr/OKgWwY1Be01IFHqx/vjd9dFXTCNiidTcR/8QM8b3uNchDy18E8/p8/';

export const TEXTBOOK_TRACKS = [
  { title: '❄️ 러시아 춤 (교과서 감상 음원)', url: BASE + encodeURIComponent('3_4_7_02_호두까기_인형(활동2-러시아_춤).mp3') },
  { title: '🌸 꽃의 왈츠 (교과서 감상 음원)', url: BASE + encodeURIComponent('3_4_7_03_호두까기_인형(활동2-꽃의_왈츠).mp3') },
];
