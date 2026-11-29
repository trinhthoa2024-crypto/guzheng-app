/* 2D virtual teacher (SVG). moods: idle | happy | cheer | oops */
(() => {
'use strict';
const HAIR = '#2b2220', SKIN = '#f8dcc4', RED = '#b4262f', CREAM = '#f6e7cf', INK = '#2b2220', MOUTH = '#c2414b';

function eyes(mood) {
  const filled = (x) => `<ellipse cx="${x}" cy="68" rx="3.4" ry="4.2" fill="${INK}"/><circle cx="${x + 1.2}" cy="66.6" r="1.2" fill="#fff"/>`;
  const arc = (x) => `<path d="M${x - 4} 69 Q${x} 63 ${x + 4} 69" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  if (mood === 'happy' || mood === 'cheer') return arc(60) + arc(80);
  if (mood === 'oops') {
    return filled(60) + filled(80) +
      `<path d="M54 60 L64 57" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>` +
      `<path d="M86 60 L76 57" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`;
  }
  return filled(60) + filled(80);
}
function mouth(mood) {
  if (mood === 'cheer') return `<path d="M63 79 Q70 91 77 79 Z" fill="${MOUTH}"/>`;
  if (mood === 'oops') return `<ellipse cx="70" cy="82" rx="3" ry="3.5" fill="${MOUTH}"/>`;
  if (mood === 'happy') return `<path d="M63 79 Q70 87 77 79" stroke="${MOUTH}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  return `<path d="M65 80 Q70 84 75 80" stroke="${MOUTH}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
}
function arm(mood) {
  if (mood !== 'cheer') return '';
  return `<path d="M100 122 Q118 108 120 88" stroke="${RED}" stroke-width="14" fill="none" stroke-linecap="round"/>` +
         `<circle cx="120" cy="84" r="7" fill="${SKIN}"/>`;
}

GZ.teacher = (mood = 'idle') => `
<svg class="teacher-svg" viewBox="0 0 140 180" role="img" aria-label="teacher">
  <circle cx="70" cy="16" r="14" fill="${HAIR}"/>
  <path d="M58 14 L92 6" stroke="#d9a21b" stroke-width="2.5" stroke-linecap="round"/>
  <circle cx="86" cy="18" r="6" fill="#d8323c"/><circle cx="86" cy="18" r="2" fill="#f3c74c"/>
  <path d="M38 70 Q36 28 70 26 Q104 28 102 70 L104 104 Q70 114 36 104 Z" fill="${HAIR}"/>
  <rect x="63" y="90" width="14" height="16" fill="${SKIN}"/>
  <path d="M28 180 Q30 120 52 106 L70 112 L88 106 Q110 120 112 180 Z" fill="${RED}"/>
  <path d="M54 106 L70 140 L86 106 L80 104 L70 126 L60 104 Z" fill="${CREAM}"/>
  <rect x="42" y="146" width="56" height="10" rx="2" fill="#e9b949"/>
  <ellipse cx="70" cy="66" rx="27" ry="29" fill="${SKIN}"/>
  <path d="M43 64 Q42 34 70 34 Q98 34 97 64 Q88 48 72 50 Q56 46 43 64 Z" fill="${HAIR}"/>
  <ellipse cx="55" cy="76" rx="5" ry="3" fill="#f4a3a3" opacity=".65"/>
  <ellipse cx="85" cy="76" rx="5" ry="3" fill="#f4a3a3" opacity=".65"/>
  ${eyes(mood)}${mouth(mood)}${arm(mood)}
</svg>`;

// Teacher with speech bubble
GZ.teacherBlock = (mood, text, cls = '') =>
  `<div class="teacher ${cls}"><div class="bubble">${GZ.esc(text)}</div>${GZ.teacher(mood)}</div>`;
})();
