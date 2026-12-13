// Scroll flight into the brain, replacing the template's zoom into a letter.
// The camera flies through the point cloud, the greeting lifts away, and the
// screen fades to white before Selected work rises in.
import { setFlight } from './pointcloud.js';

const clamp = value => Math.min(1, Math.max(0, value));
const smooth = value => value * value * (3 - 2 * value);

export function createHomeZoom(home) {
  const greeting = home.querySelector('#greeting');
  const chrome = home.querySelectorAll('.enter-fields');
  const white = document.createElement('div');
  white.className = 'home-whiteout';
  white.setAttribute('aria-hidden', 'true');
  home.append(white);
  return {
    // progress runs from 0 to .84; the journey turns white at .76.
    render(progress, reduced) {
      if (reduced) { setFlight(0); white.style.opacity = '0'; greeting.style.opacity = ''; greeting.style.translate = ''; return false; }
      const t = clamp(progress / .76), e = smooth(t);
      setFlight(e);
      const lift = clamp(t * 2.4);
      greeting.style.opacity = String(1 - lift);
      greeting.style.translate = `0 ${(-lift * 90).toFixed(1)}px`;
      home.style.setProperty('--home-chrome-opacity', String(1 - clamp(t * 5)));
      white.style.opacity = String(smooth(clamp((t - .72) / .28)));
      return t < 1;
    },
    prepare() {},
    invalidate() {},
  };
}
