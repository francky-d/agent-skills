import { setInline } from './inline.js';

export default function renderSvg(block) {
  const wrap = document.createElement('figure');
  wrap.className = 'diagram';

  if (block.svg) {
    // Inline SVG markup string
    wrap.innerHTML = block.svg;
    const svg = wrap.querySelector('svg');
    if (svg) {
      svg.setAttribute('role', 'img');
      if (block.label) svg.setAttribute('aria-label', block.label);
      // Cap the scale, not the height: a diagram never renders wider than 1.25×
      // its viewBox, so text stays near its authored size on large screens.
      const vb = svg.viewBox && svg.viewBox.baseVal;
      if (vb && vb.width) svg.style.maxWidth = `${Math.round(vb.width * 1.25)}px`;
      // Floor for the desktop height cap: a very tall diagram may overflow a short
      // window rather than shrink below 0.75× (16 px authored text stays ≥ 12 px).
      if (vb && vb.height) svg.style.setProperty('--diagram-min-h', `${Math.round(vb.height * 0.75)}px`);
    }
  } else if (block.src) {
    const img = document.createElement('img');
    img.src = block.src;
    img.alt = block.label || '';
    img.setAttribute('role', 'img');
    wrap.appendChild(img);
  }

  if (block.caption) {
    const cap = document.createElement('figcaption');
    cap.className = 'diagram-caption';
    setInline(cap, block.caption);
    wrap.appendChild(cap);
  }

  return wrap;
}
