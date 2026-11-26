/* =========================================================
   LEE YUNJU MODEL PORTFOLIO — main.js
   1. 무드 전환  2. Actor 띠 등장  3. Lovely 사진 드래그
   4. Lovely 조각 사진  5. 갤러리 탭  6. 크게 보기  7. 연락처 저장
   ========================================================= */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 1. 무드 전환 ----------
   - 주소 뒤 ?mood=lovely 처럼 붙이면 그 무드로 열림
   - 마지막으로 고른 무드는 브라우저에 기억 */
const MOODS = { actor: 'Actor', lovely: 'Lovely', street: 'Street' };
const moodBtns = document.querySelectorAll('.mood button');
const wipe = document.querySelector('.wipe');
const wipeLabel = document.querySelector('.wipe__label');
let switching = false;

function setMood(mood) {
  document.body.dataset.mood = mood;
  moodBtns.forEach((b) => b.setAttribute('aria-pressed', b.dataset.mood === mood));
  try { localStorage.setItem('yunju-mood', mood); } catch (e) { /* 저장 불가 환경은 무시 */ }
  const url = new URL(location.href);
  url.searchParams.set('mood', mood);
  history.replaceState(null, '', url);
}

function changeMood(mood) {
  if (!MOODS[mood] || switching || mood === document.body.dataset.mood) return;
  if (reduceMotion) { setMood(mood); return; }
  switching = true;

  // 1) 다음 무드 색의 막이 아래에서 올라와 화면을 덮음
  wipe.className = `wipe wipe--${mood}`;
  wipeLabel.textContent = MOODS[mood];
  void wipe.offsetWidth; // 애니메이션 재시작용
  wipe.classList.add('is-cover');

  // 2) 덮인 동안 무드 교체 + 맨 위로
  setTimeout(() => {
    setMood(mood);
    window.scrollTo({ top: 0, behavior: 'instant' });
    // (히어로는 숨김→보임으로 바뀌면서 등장 애니메이션이 자동으로 다시 재생됨)
    // 3) 막이 위로 빠지며 새 무드 등장
    wipe.classList.remove('is-cover');
    wipe.classList.add('is-leave');
    setTimeout(() => { wipe.className = 'wipe'; switching = false; }, 800);
  }, 650);
}

moodBtns.forEach((btn) => btn.addEventListener('click', () => changeMood(btn.dataset.mood)));

// 처음 열 때: 주소 → 기억한 무드 → actor
let startMood = new URLSearchParams(location.search).get('mood');
if (!MOODS[startMood]) { try { startMood = localStorage.getItem('yunju-mood'); } catch (e) { startMood = null; } }
setMood(MOODS[startMood] ? startMood : 'actor');

/* ---------- 2. Actor: 클로즈업 띠가 화면에 들어오면 양옆에서 등장 ---------- */
const strip = document.querySelector('.strip');
new IntersectionObserver((entries, io) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
}, { threshold: 0.3 }).observe(strip);

/* ---------- 3. Lovely: 폴라로이드 끌어서 옮기기 (마우스·터치 모두) ---------- */
const lvHero = document.querySelector('.hero--lovely');
document.querySelectorAll('.lv-pic').forEach((pic) => {
  let startX, startY, baseL, baseT;
  pic.addEventListener('pointerdown', (e) => {
    pic.setPointerCapture(e.pointerId);
    pic.classList.add('is-drag');
    startX = e.clientX; startY = e.clientY;
    baseL = pic.offsetLeft; baseT = pic.offsetTop;
  });
  pic.addEventListener('pointermove', (e) => {
    if (!pic.classList.contains('is-drag')) return;
    const w = lvHero.clientWidth, h = lvHero.clientHeight;
    // %로 저장해서 화면 크기가 바뀌어도 비율 유지
    pic.style.setProperty('--x', `${((baseL + e.clientX - startX) / w) * 100}%`);
    pic.style.setProperty('--y', `${((baseT + e.clientY - startY) / h) * 100}%`);
  });
  const drop = () => pic.classList.remove('is-drag');
  pic.addEventListener('pointerup', drop);
  pic.addEventListener('pointercancel', drop);
});

/* ---------- 4. Lovely: 한 장의 사진을 조각마다 맞는 위치로 잘라 보여주기 ---------- */
const tiles = document.querySelector('.lv-tiles');
function layoutTiles() {
  const W = tiles.clientWidth, H = tiles.clientHeight;
  if (!W) return; // Lovely가 아닐 땐 숨겨져 있어서 계산 안 함
  tiles.querySelectorAll('i').forEach((t) => {
    t.style.backgroundSize = `${W}px ${H}px`;
    t.style.backgroundPosition = `${-t.offsetLeft}px ${-t.offsetTop}px`;
  });
}
window.addEventListener('resize', layoutTiles);
new MutationObserver(layoutTiles).observe(document.body, { attributes: true, attributeFilter: ['data-mood'] });
layoutTiles();

/* ---------- 5. 갤러리 탭 ---------- */
const tabs = document.querySelectorAll('.tabs button');
const items = document.querySelectorAll('.gallery .g');
tabs.forEach((tab) => tab.addEventListener('click', () => {
  const cat = tab.dataset.cat;
  tabs.forEach((t) => t.classList.toggle('is-active', t === tab));
  items.forEach((it) => it.classList.toggle('is-out', !(cat === 'all' || it.dataset.cat === cat)));
}));

/* ---------- 6. 크게 보기 ---------- */
const lb = document.getElementById('lightbox');
const lbStage = document.getElementById('lb-stage');
const lbCap = document.getElementById('lb-cap');
let list = [];
let idx = 0;

function show(i) {
  idx = (i + list.length) % list.length;
  lbStage.innerHTML = list[idx].querySelector('.g__btn').innerHTML;
  lbCap.textContent = list[idx].querySelector('.g__cap').textContent;
}
items.forEach((li) => li.querySelector('.g__btn').addEventListener('click', () => {
  list = [...items].filter((it) => !it.classList.contains('is-out'));
  show(list.indexOf(li));
  lb.showModal();
}));
lb.querySelector('[data-close]').addEventListener('click', () => lb.close());
lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
lb.querySelectorAll('[data-move]').forEach((b) => b.addEventListener('click', () => show(idx + Number(b.dataset.move))));
document.addEventListener('keydown', (e) => {
  if (!lb.open) return;
  if (e.key === 'ArrowRight') show(idx + 1);
  if (e.key === 'ArrowLeft') show(idx - 1);
});

/* ---------- 7. 연락처 저장 (.vcf) — 아래 값만 바꾸면 됨 ---------- */
const CONTACT = {
  first: 'Yunju', last: 'Lee', title: 'Model',
  email: '[이메일]',
  phone: '',                                  // 공개 안 하면 비워두기
  url: 'https://mimzu.github.io/yunju',
  instagram: 'https://instagram.com/[아이디]',
};
document.getElementById('save-contact').addEventListener('click', () => {
  const lines = [
    'BEGIN:VCARD', 'VERSION:3.0',
    `N:${CONTACT.last};${CONTACT.first};;;`, `FN:${CONTACT.first} ${CONTACT.last}`, `TITLE:${CONTACT.title}`,
    CONTACT.email && `EMAIL:${CONTACT.email}`,
    CONTACT.phone && `TEL;TYPE=CELL:${CONTACT.phone}`,
    `URL:${CONTACT.url}`,
    `X-SOCIALPROFILE;TYPE=instagram:${CONTACT.instagram}`,
    'END:VCARD',
  ].filter(Boolean);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/vcard' }));
  a.download = 'lee_yunju.vcf';
  a.click();
  URL.revokeObjectURL(a.href);
});
