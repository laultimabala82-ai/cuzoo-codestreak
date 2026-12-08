/* Bit, la mascota: cubo robot con ojos grandes y antena. 5 estados.
   mascotSVG(mood, size) -> string SVG inline; mascotSay(mood, text) -> globo breve. */
const MASCOT_LABELS = {
  happy: 'Bit contento', think: 'Bit pensando', cheer: 'Bit celebrando', oops: 'Bit con ánimo', sleep: 'Bit durmiendo'
};
function mascotFace(mood){
  const cheeks = '<circle class="b-cheek" cx="32" cy="63" r="4.5"/><circle class="b-cheek" cx="68" cy="63" r="4.5"/>';
  const eyes = (dx, dy) => '<ellipse class="b-eye" cx="38" cy="54" rx="5.5" ry="7.5"/><ellipse class="b-eye" cx="62" cy="54" rx="5.5" ry="7.5"/>' +
    '<circle class="b-shine" cx="' + (39.5 + dx) + '" cy="' + (51 + dy) + '" r="2"/><circle class="b-shine" cx="' + (63.5 + dx) + '" cy="' + (51 + dy) + '" r="2"/>';
  switch(mood){
    case 'think':
      return eyes(2, -1) + '<path class="b-line" d="M32 43 L44 45"/><path class="b-line" d="M56 41 L68 44"/>' +
        '<path class="b-line" d="M43 66 Q50 63 57 66"/>' +
        '<circle class="b-extra" cx="82" cy="20" r="3"/><circle class="b-extra" cx="90" cy="12" r="4.5"/>';
    case 'cheer':
      return '<path class="b-line" d="M31 57 Q38 46 45 57"/><path class="b-line" d="M55 57 Q62 46 69 57"/>' + cheeks +
        '<path class="b-ink" d="M40 63 Q50 78 60 63 Z"/><path class="b-cheek" d="M45 70 Q50 74 55 70 Q50 67 45 70 Z" style="opacity:1"/>' +
        '<path class="b-extra" d="M14 22 l2.4 5 5.2.6 -3.9 3.5 1.1 5.2 -4.8-2.7 -4.8 2.7 1.1-5.2 -3.9-3.5 5.2-.6z"/>' +
        '<path class="b-extra" d="M86 14 l1.8 3.8 4 .5 -3 2.7 .8 4 -3.6-2 -3.6 2 .8-4 -3-2.7 4-.5z"/>';
    case 'oops':
      return '<ellipse class="b-eye" cx="38" cy="55" rx="5.5" ry="7"/><ellipse class="b-eye" cx="62" cy="55" rx="5.5" ry="7"/>' +
        '<circle class="b-shine" cx="39.5" cy="52.5" r="2"/><circle class="b-shine" cx="63.5" cy="52.5" r="2"/>' +
        '<path class="b-line" d="M31 44 L44 41"/><path class="b-line" d="M56 41 L69 44"/>' +
        '<path class="b-line" d="M41 67 Q45.5 62 50 67 Q54.5 72 59 67"/>' +
        '<path class="b-drop" d="M84 30 Q90 40 84 44 Q78 40 84 30 Z"/>';
    case 'sleep':
      return '<path class="b-line" d="M31 54 Q38 60 45 54"/><path class="b-line" d="M55 54 Q62 60 69 54"/>' +
        '<ellipse class="b-ink" cx="50" cy="66" rx="3" ry="2.4"/>' +
        '<path class="b-line b-z" d="M72 24 h9 l-9 10 h9"/><path class="b-line b-z" d="M84 10 h6 l-6 7 h6"/>';
    default:
      return eyes(0, 0) + cheeks + '<path class="b-line" d="M41 63 Q50 72 59 63"/>';
  }
}
function mascotSVG(mood, size, decorative){
  const m = MASCOT_LABELS[mood] ? mood : 'happy';
  const sz = Math.max(16, Math.round(+size || 64));
  const a11y = decorative ? 'aria-hidden="true"' : 'role="img" aria-label="' + MASCOT_LABELS[m] + '"';
  const armsUp = m === 'cheer';
  return '<svg class="mascot m-' + m + '" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="' + sz + '" height="' + sz + '" ' + a11y + ' focusable="false">' +
    '<g class="b-all">' +
      '<path class="b-line" d="M50 24 L50 14"/><circle class="b-tip" cx="50" cy="10" r="5.5" stroke-width="3" stroke="#1a1b3d" fill="#ffd04d"/>' +
      (armsUp
        ? '<path class="b-line" d="M16 56 L6 38"/><path class="b-line" d="M84 56 L94 38"/><circle class="b-limb" cx="6" cy="37" r="5.5" stroke-width="3" stroke="#1a1b3d" fill="#38e0ff"/><circle class="b-limb" cx="94" cy="37" r="5.5" stroke-width="3" stroke="#1a1b3d" fill="#38e0ff"/>'
        : '<circle class="b-limb" cx="10" cy="60" r="6" stroke-width="3" stroke="#1a1b3d" fill="#38e0ff"/><circle class="b-limb" cx="90" cy="60" r="6" stroke-width="3" stroke="#1a1b3d" fill="#38e0ff"/>') +
      '<rect class="b-limb" x="28" y="82" width="16" height="10" rx="4" stroke-width="3" stroke="#1a1b3d" fill="#38e0ff"/><rect class="b-limb" x="56" y="82" width="16" height="10" rx="4" stroke-width="3" stroke="#1a1b3d" fill="#38e0ff"/>' +
      '<rect class="b-body" x="14" y="24" width="72" height="62" rx="18" stroke-width="3" stroke="#1a1b3d" fill="#2ee6a8"/>' +
      '<rect class="b-face" x="22" y="34" width="56" height="42" rx="14" stroke-width="3" stroke="#1a1b3d" fill="#f6f8ff"/>' +
      mascotFace(m) +
    '</g></svg>';
}
/* Fragmento para cabecera de feedback (decorativo: el texto ya dice el resultado). */
function mascotFb(mood, size){
  return '<span class="fb-bit">' + mascotSVG(mood, size || 44, true) + '</span>';
}
let mascotSayTimer = null;
function mascotSay(mood, text, ms){
  try{
    const old = document.querySelector('.mascot-say'); if(old) old.remove();
    clearTimeout(mascotSayTimer);
    const box = document.createElement('div');
    box.className = 'mascot-say';
    box.setAttribute('role', 'status');
    box.setAttribute('aria-live', 'polite');
    box.innerHTML = mascotSVG(mood, 40, true) + '<span class="say-txt">' + esc(String(text == null ? '' : text)) + '</span>';
    box.onclick = () => box.remove();
    document.body.appendChild(box);
    sfx('pop');
    mascotSayTimer = setTimeout(() => { box.classList.add('out'); setTimeout(() => box.remove(), 300); }, ms || 3200);
  }catch(e){}
}
