// 화면 전환, 확인 창, 오류 창
import { ballerinaImg } from '../draw/playhead.js';

export function showScreen(id) {
  for (const el of document.querySelectorAll('.screen')) el.classList.toggle('active', el.id === id);
}

export function setLoading(ratio) {
  document.getElementById('load-bar').style.width = Math.round(ratio * 100) + '%';
  const msgs = ['악기들이 자리에 앉고 있어요 🎻', '하프 줄을 고르고 있어요 🪕', '호른을 닦고 있어요 📯', '조명을 켜고 있어요 💡'];
  document.getElementById('load-msg').textContent = msgs[Math.min(msgs.length - 1, Math.floor(ratio * msgs.length))];
}

export function initLoadingDancer() {
  document.querySelector('.spin-dancer').style.backgroundImage = `url("${ballerinaImg.src}")`;
}

export function confirmBox(text) {
  const modal = document.getElementById('modal');
  document.getElementById('modal-text').textContent = text;
  modal.hidden = false;
  return new Promise((resolve) => {
    const done = (v) => { modal.hidden = true; yes.onclick = no.onclick = null; resolve(v); };
    const yes = document.getElementById('modal-yes');
    const no = document.getElementById('modal-no');
    yes.onclick = () => done(true);
    no.onclick = () => done(false);
  });
}

export function showError(text) {
  document.getElementById('error-text').textContent = text;
  document.getElementById('error-box').hidden = false;
}
