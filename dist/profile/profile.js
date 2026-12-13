// About: a static, full-page section. The three columns sit at the top and their
// rows rise in as they scroll into view. The pinned statement animation now
// lives on its own screen before Selected work (home/statements.js).
import { pageScroll as scroll } from '../assets/page-scroll.js';

const scene = document.querySelector('#profile');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
scene.classList.add('profile-static');

// Rows: headings, then each item in every column, revealed as it enters the view.
const rows = [...scene.querySelectorAll('.profile-heading, .profile-photo, .profile-details > p, .profile-education > p, .profile-links > li, .profile-awards > li')];
rows.forEach(row => row.classList.add('profile-row'));
if (!reduced.matches && 'IntersectionObserver' in window) {
  // During the device transition the section waits, hidden, under the last screen.
  const hidden = () => document.documentElement.classList.contains('is-3d') && !scene.hasAttribute('data-active');
  const observer = new IntersectionObserver(entries => {
    // Rows that arrive together rise top to bottom, left to right, one line at a time.
    const arriving = entries.filter(entry => entry.isIntersecting && !hidden())
      .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);
    let line = -1, lastTop = -Infinity;
    for (const entry of arriving) {
      if (entry.boundingClientRect.top - lastTop > 12) { line++; lastTop = entry.boundingClientRect.top; }
      entry.target.style.transitionDelay = `${Math.min(line, 14) * 110}ms`;
      entry.target.classList.add('is-in');
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  rows.forEach(row => observer.observe(row));
  new MutationObserver(() => {
    if (hidden()) return;
    rows.filter(row => !row.classList.contains('is-in')).forEach(row => { observer.unobserve(row); observer.observe(row); });
  }).observe(scene, { attributes: true, attributeFilter: ['data-active'] });
} else rows.forEach(row => row.classList.add('is-in'));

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
