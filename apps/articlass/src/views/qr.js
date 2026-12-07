import qrcode from 'qrcode-generator';
import { S } from '../main.js';
import { modal, html, toast, $ } from '../ui.js';

export function qrSvg(text) {
  const q = qrcode(0, 'M');
  q.addData(text);
  q.make();
  return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}
export function qrInto(box, text) { box.innerHTML = qrSvg(text); }

export function showQR() {
  const code = S.code;
  const url = `${location.origin}/?c=${code}`;
  const m = modal(html`<div class="qr-big">
    <div class="kicker">${S.meta?.className || ''} 뉴스 · 학생 입장</div>
    <div class="qr-img">${{ __raw: qrSvg(url) }}</div>
    <div class="qr-code">${code}</div>
    <div class="qr-url">${url}</div>
    <p class="qr-tip">카메라로 QR을 찍거나, 처음 화면에서 반 코드를 입력해요.<br>연결이 끊긴 친구는 다시 찍으면 원래 계정으로 돌아가요.</p>
    <div class="row center"><button class="btn ghost" data-copy>링크 복사</button></div></div>`, { wide: true });
  $('[data-copy]', m.body).onclick = () => navigator.clipboard?.writeText(url).then(() => toast('링크를 복사했어요.'), () => toast(url));
}
