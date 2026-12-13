// About: the three columns sit side by side on one pinned screen. Scrolling
// through the section reveals their rows one line at a time; scrolling back
// hides them again. Phones, where three columns can't fit, stack the columns
// and reveal rows as they scroll into view.
import { pageScroll as scroll } from '../assets/page-scroll.js';
import { phone } from '../assets/device-mode.js';

const scene = document.querySelector('#profile');
const stage = scene.querySelector('.profile-stage');
const group = scene.querySelector('.profile-columns');
const credits = scene.querySelector('.profile-credits');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
scene.classList.add('profile-static');

const rows = [...scene.querySelectorAll('.profile-heading, .profile-photo, .profile-details > p, .profile-education > p, .profile-links > li, .profile-awards > li')];
rows.forEach(row => row.classList.add('profile-row'));
const pinned = () => !phone.matches && !reduced.matches;
let lines = [], frame = 0;

// Shrink the column group until it fits the screen without scrolling.
function fit() {
  group.style.setProperty('--about-scale', '1');
  scene.classList.toggle('profile-pinned', pinned());
  if (!pinned()) return;
  const top = group.offsetTop;
  const available = stage.clientHeight - top - (credits?.offsetHeight || 0) - 40;
  // The group's width depends on the scale, and its height on the width, so settle in a few passes.
  let scale = 1;
  for (let pass = 0; pass < 4; pass++) {
    group.style.setProperty('--about-scale', scale.toFixed(4));
    scale = Math.min(1.2, scale * available / (group.scrollHeight * scale));
  }
  scale = Math.min(scale, available / group.scrollHeight);
  group.style.setProperty('--about-scale', scale.toFixed(4));
  // Check the rendered result against the credits line and tighten if needed.
  const limit = credits ? credits.getBoundingClientRect().top - 24 : stage.getBoundingClientRect().bottom - 24;
  for (let pass = 0; pass < 6; pass++) {
    const bottom = Math.max(...[...group.querySelectorAll('.profile-row')].map(row => row.getBoundingClientRect().bottom - (row.classList.contains('is-in') ? 0 : 24 * scale)));
    if (bottom <= limit) break;
    const top = group.getBoundingClientRect().top;
    scale *= Math.max(.8, (limit - top) / (bottom - top));
    group.style.setProperty('--about-scale', scale.toFixed(4));
  }
}
// Group rows into visual lines, top to bottom, so each line appears together.
function measureLines() {
  const placed = rows.map(row => ({ row, top: row.getBoundingClientRect().top - (row.classList.contains('is-in') ? 0 : 24) }));
  placed.sort((a, b) => a.top - b.top);
  lines = [];
  for (const item of placed) {
    const line = lines.at(-1);
    if (line && item.top - line.top < 10) line.rows.push(item.row);
    else lines.push({ top: item.top, rows: [item.row] });
  }
}
function render() {
  frame = 0;
  if (!pinned()) return;
  const hidden = document.documentElement.classList.contains('is-3d') && !scene.hasAttribute('data-active');
  const travel = Math.max(1, scene.offsetHeight - stage.offsetHeight);
  const progress = hidden ? -1 : (scrollY - (scene.getBoundingClientRect().top + scrollY)) / travel;
  lines.forEach((line, index) => {
    // The first line shows on arrival; the rest are spread over the scroll.
    const threshold = index === 0 ? -.001 : index / lines.length * .85;
    const shown = progress > threshold;
    line.rows.forEach(row => row.classList.toggle('is-in', shown));
  });
}
const schedule = () => { if (!frame) frame = requestAnimationFrame(render); };
function layout() { fit(); measureLines(); if (pinned()) render(); else observeAll(); }

// Phone and reduced-motion fallback: reveal rows as they enter the view.
let observer;
function observeAll() {
  if (reduced.matches || !('IntersectionObserver' in window)) { rows.forEach(row => row.classList.add('is-in')); return; }
  observer ??= new IntersectionObserver(entries => {
    const hidden = document.documentElement.classList.contains('is-3d') && !scene.hasAttribute('data-active');
    for (const entry of entries) if (entry.isIntersecting && !hidden) { entry.target.classList.add('is-in'); observer.unobserve(entry.target); }
  }, { rootMargin: '0px 0px -8% 0px' });
  rows.filter(row => !row.classList.contains('is-in')).forEach(row => { observer.unobserve(row); observer.observe(row); });
}

addEventListener('scroll', schedule, { passive: true });
addEventListener('journey:scroll', schedule);
addEventListener('resize', layout, { passive: true });
new MutationObserver(() => { if (pinned()) schedule(); else observeAll(); }).observe(scene, { attributes: true, attributeFilter: ['data-active'] });
phone.addEventListener('change', layout);
reduced.addEventListener('change', layout);
document.fonts.ready.then(layout);
layout();

const clock = document.querySelector('#beijing-time');
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'America/Chicago', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
});
function updateClock() {
  const now = new Date();
  clock.textContent = timeFormat.format(now);
  clock.dateTime = now.toISOString();
  setTimeout(updateClock, 1000 - now.getMilliseconds() + 10);
}
updateClock();

function goProfile(focus = false) {
  scroll.to(scene, { onComplete: focus ? () => scene.focus({ preventScroll: true }) : undefined });
}
document.querySelectorAll('a[href="#profile"]').forEach(link => link.addEventListener('click', event => {
  event.preventDefault();
  history.replaceState({}, '', '#profile');
  goProfile(event.detail === 0);
}));
addEventListener('hashchange', () => { if (location.hash === '#profile') goProfile(); });
addEventListener('pageshow', () => {
  if (location.hash === '#profile' && !document.documentElement.dataset.intro) scroll.to(scene, { immediate: true });
});

const dialog = document.querySelector('#wechat-dialog');
const dialogButton = document.querySelector('#open-wechat');
dialogButton.addEventListener('click', () => { dialog.showModal(); scroll.stop(); });
dialog.querySelector('.wechat-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  const rect = dialog.getBoundingClientRect();
  if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
});
dialog.addEventListener('close', () => { scroll.start(); dialogButton.focus({ preventScroll: true }); });
