/**
 * Iconic Google-universe inspired mascots with distinct perks & procedural vector rendering.
 */

export const MASCOTS = [
  {
    id: 'dino',
    name: 'Rex',
    universe: 'Chrome Dino',
    perkTitle: 'Shockwave Stomp',
    perkDesc: 'Fast-drop slams shatter nearby ground hazards!',
    cost: 0,
    accent: '#4285F4',
    secondary: '#5F6368',
    maxJumps: 2,
    canHover: false,
    sparkMultiplier: 1.0,
    feverRate: 1.0,
    stompBlast: true,
    magnetBonus: 0
  },
  {
    id: 'bugdroid',
    name: 'Droidy',
    universe: 'Android Bot',
    perkTitle: 'Jetpack Glide',
    perkDesc: 'Hold jump in mid-air to hover + wider Spark pull.',
    cost: 0,
    accent: '#34A853',
    secondary: '#A4C639',
    maxJumps: 2,
    canHover: true,
    sparkMultiplier: 1.0,
    feverRate: 1.0,
    stompBlast: false,
    magnetBonus: 55
  },
  {
    id: 'gopher',
    name: 'Gophy',
    universe: 'Go Gopher',
    perkTitle: 'Lucky Sparks',
    perkDesc: '+25% bonus Sparks & snappy high-bounce jumps!',
    cost: 25,
    accent: '#00ADD8',
    secondary: '#7FD5EA',
    maxJumps: 2,
    canHover: false,
    sparkMultiplier: 1.25,
    feverRate: 1.05,
    stompBlast: false,
    magnetBonus: 20
  },
  {
    id: 'dash',
    name: 'Dashy',
    universe: 'Flutter Bird',
    perkTitle: 'Triple Flutter',
    perkDesc: 'Flap up to 3 times mid-air for effortless sky lines!',
    cost: 60,
    accent: '#4285F4',
    secondary: '#54C5F8',
    maxJumps: 3,
    canHover: false,
    sparkMultiplier: 1.05,
    feverRate: 1.1,
    stompBlast: false,
    magnetBonus: 15
  },
  {
    id: 'sparky',
    name: 'Sparky',
    universe: 'Firebase Flame',
    perkTitle: 'Blaze Fever',
    perkDesc: 'Charges Fever 35% faster with fiery speed trails!',
    cost: 100,
    accent: '#FBBC05',
    secondary: '#EA4335',
    maxJumps: 2,
    canHover: false,
    sparkMultiplier: 1.15,
    feverRate: 1.35,
    stompBlast: false,
    magnetBonus: 25
  }
];

export function getMascotById(id) {
  return MASCOTS.find((m) => m.id === id) || MASCOTS[0];
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/**
 * Draw any mascot centered around (0, 0) within roughly a 52x52 logical box.
 */
export function drawMascot(ctx, mascotId, opts = {}) {
  const {
    time = 0,
    isGrounded = true,
    vy = 0,
    isFever = false,
    hasShield = false,
    isHovering = false,
    scaleX = 1,
    scaleY = 1,
    tilt = 0
  } = opts;

  ctx.save();
  ctx.rotate(tilt);
  ctx.scale(scaleX, scaleY);

  // Fever rainbow aura
  if (isFever) {
    const pulse = 32 + Math.sin(time * 16) * 4;
    const grad = ctx.createRadialGradient(0, -2, 8, 0, -2, pulse + 10);
    grad.addColorStop(0, 'rgba(251, 188, 5, 0.45)');
    grad.addColorStop(0.5, 'rgba(66, 133, 244, 0.3)');
    grad.addColorStop(1, 'rgba(234, 67, 53, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -2, pulse + 10, 0, Math.PI * 2);
    ctx.fill();
  }

  const runSwing = isGrounded ? Math.sin(time * 18) : 0;
  const blink = Math.sin(time * 2.1) > 0.96;

  switch (mascotId) {
    case 'bugdroid':
      drawBugdroid(ctx, { time, runSwing, blink, isHovering, isFever });
      break;
    case 'gopher':
      drawGopher(ctx, { time, runSwing, blink, isFever });
      break;
    case 'dash':
      drawDash(ctx, { time, isGrounded, vy, blink, isFever });
      break;
    case 'sparky':
      drawSparky(ctx, { time, runSwing, blink, isFever });
      break;
    case 'dino':
    default:
      drawDino(ctx, { time, runSwing, blink, isFever });
      break;
  }

  // Incognito Shield bubble
  if (hasShield) {
    ctx.save();
    ctx.strokeStyle = 'rgba(138, 180, 248, 0.92)';
    ctx.fillStyle = 'rgba(66, 133, 244, 0.14)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -2, 31 + Math.sin(time * 6) * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawDino(ctx, { runSwing, blink, isFever }) {
  const bodyColor = isFever ? '#4285F4' : '#3C4043';
  const bellyColor = isFever ? '#D2E3FC' : '#9AA0A6';

  // Tail
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.moveTo(-12, 2);
  ctx.lineTo(-27, -7 + runSwing * 2);
  ctx.lineTo(-24, 9 + runSwing * 2);
  ctx.lineTo(-10, 12);
  ctx.closePath();
  ctx.fill();

  // Legs
  ctx.fillStyle = bodyColor;
  roundedRect(ctx, -9, 14 + runSwing * 4, 7, 12, 3);
  ctx.fill();
  roundedRect(ctx, 2, 14 - runSwing * 4, 7, 12, 3);
  ctx.fill();

  // Torso
  roundedRect(ctx, -14, -6, 26, 23, 8);
  ctx.fill();

  // Belly highlight
  ctx.fillStyle = bellyColor;
  roundedRect(ctx, -2, -1, 12, 14, 5);
  ctx.fill();

  // Tiny arm
  ctx.fillStyle = bodyColor;
  roundedRect(ctx, 10, 2, 8, 4, 2);
  ctx.fill();

  // Head
  roundedRect(ctx, -4, -24, 27, 20, 7);
  ctx.fill();

  // Mouth line
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(10, -10, 11, 2.2);

  // Eye
  ctx.fillStyle = '#FFFFFF';
  if (blink) {
    ctx.fillRect(8, -19, 5, 1.8);
  } else {
    ctx.beginPath();
    ctx.arc(10.5, -18, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#202124';
    ctx.beginPath();
    ctx.arc(11.4, -18, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Google-colored hero scarf!
  ctx.fillStyle = '#EA4335';
  roundedRect(ctx, -6, -7, 19, 5, 2.5);
  ctx.fill();
  ctx.fillStyle = '#FBBC05';
  roundedRect(ctx, -15, -6 + runSwing * 1.5, 10, 4, 2);
  ctx.fill();
}

function drawBugdroid(ctx, { time, runSwing, blink, isHovering }) {
  const green = '#34A853';
  const darkGreen = '#1E8E3E';

  // Jetpack flames when hovering or airborne
  if (isHovering) {
    const flicker = 8 + Math.sin(time * 40) * 4;
    ctx.fillStyle = '#FBBC05';
    ctx.beginPath();
    ctx.moveTo(-10, 18);
    ctx.lineTo(-5, 18 + flicker + 8);
    ctx.lineTo(0, 18);
    ctx.fill();

    ctx.fillStyle = '#EA4335';
    ctx.beginPath();
    ctx.moveTo(2, 18);
    ctx.lineTo(7, 18 + flicker + 8);
    ctx.lineTo(12, 18);
    ctx.fill();
  }

  // Antennae
  ctx.strokeStyle = green;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-7, -19);
  ctx.lineTo(-13, -27);
  ctx.moveTo(7, -19);
  ctx.lineTo(13, -27);
  ctx.stroke();

  // Legs
  ctx.fillStyle = darkGreen;
  roundedRect(ctx, -10, 14 + runSwing * 3.5, 7, 12, 3.5);
  ctx.fill();
  roundedRect(ctx, 3, 14 - runSwing * 3.5, 7, 12, 3.5);
  ctx.fill();

  // Body
  ctx.fillStyle = green;
  roundedRect(ctx, -15, -5, 30, 22, 6);
  ctx.fill();

  // Arms
  roundedRect(ctx, -22, -4 - runSwing * 2, 5.5, 16, 3);
  ctx.fill();
  roundedRect(ctx, 16.5, -4 + runSwing * 2, 5.5, 16, 3);
  ctx.fill();

  // Head dome
  ctx.beginPath();
  ctx.arc(0, -8, 15, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  // Visor seam
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-15, -7.5, 30, 2);

  // Eyes
  ctx.fillStyle = '#FFFFFF';
  if (blink) {
    ctx.fillRect(-8, -15, 4, 1.8);
    ctx.fillRect(4, -15, 4, 1.8);
  } else {
    ctx.beginPath();
    ctx.arc(-6, -14.5, 2.3, 0, Math.PI * 2);
    ctx.arc(6, -14.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGopher(ctx, { runSwing, blink }) {
  const cyan = '#00ADD8';
  const snout = '#FCE8D5';

  // Ears
  ctx.fillStyle = cyan;
  ctx.beginPath();
  ctx.arc(-13, -17, 5.5, 0, Math.PI * 2);
  ctx.arc(13, -17, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#007D9C';
  ctx.beginPath();
  ctx.arc(-13, -17, 2.5, 0, Math.PI * 2);
  ctx.arc(13, -17, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Feet
  ctx.fillStyle = '#F2C9A0';
  roundedRect(ctx, -12, 16 + runSwing * 3, 9, 9, 4);
  ctx.fill();
  roundedRect(ctx, 3, 16 - runSwing * 3, 9, 9, 4);
  ctx.fill();

  // Chubby capsule body
  ctx.fillStyle = cyan;
  roundedRect(ctx, -17, -21, 34, 40, 16);
  ctx.fill();

  // Paws
  ctx.fillStyle = '#F2C9A0';
  ctx.beginPath();
  ctx.arc(-14, 5 - runSwing * 2, 4, 0, Math.PI * 2);
  ctx.arc(14, 5 + runSwing * 2, 4, 0, Math.PI * 2);
  ctx.fill();

  // Big goofy eyes
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-6.5, -10, 6.2, 0, Math.PI * 2);
  ctx.arc(6.5, -10, 6.2, 0, Math.PI * 2);
  ctx.fill();

  if (blink) {
    ctx.fillStyle = '#202124';
    ctx.fillRect(-10, -10, 7, 2);
    ctx.fillRect(3, -10, 7, 2);
  } else {
    ctx.fillStyle = '#202124';
    ctx.beginPath();
    ctx.arc(-5, -10, 2.6, 0, Math.PI * 2);
    ctx.arc(8, -10, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-4.2, -11, 0.9, 0, Math.PI * 2);
    ctx.arc(8.8, -11, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Snout + signature buck teeth
  ctx.fillStyle = snout;
  roundedRect(ctx, -7, -3, 14, 8, 4);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  roundedRect(ctx, -3.5, 3, 3.2, 5.5, 1);
  ctx.fill();
  roundedRect(ctx, 0.5, 3, 3.2, 5.5, 1);
  ctx.fill();

  ctx.fillStyle = '#3C4043';
  ctx.beginPath();
  ctx.ellipse(0, -2, 3.4, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawDash(ctx, { time, isGrounded, vy, blink }) {
  const sky = '#4285F4';
  const light = '#7CC5FF';
  const flap = isGrounded ? Math.sin(time * 12) * 3 : Math.sin(time * 28) * 10 - (vy < 0 ? 4 : 0);

  // Tail feathers
  ctx.fillStyle = '#1967D2';
  ctx.beginPath();
  ctx.moveTo(-14, 2);
  ctx.lineTo(-27, -6);
  ctx.lineTo(-25, 4);
  ctx.lineTo(-14, 9);
  ctx.closePath();
  ctx.fill();

  // Head crest
  ctx.fillStyle = '#54C5F8';
  ctx.beginPath();
  ctx.moveTo(-4, -18);
  ctx.quadraticCurveTo(-9, -30, 3, -24);
  ctx.quadraticCurveTo(0, -18, 4, -17);
  ctx.fill();

  // Round body
  ctx.fillStyle = sky;
  ctx.beginPath();
  ctx.ellipse(0, 0, 18, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  // Belly
  ctx.fillStyle = '#E8F0FE';
  ctx.beginPath();
  ctx.ellipse(3, 5, 11, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.ellipse(-4, 1 + flap * 0.4, 11, 6.5, -0.35 + flap * 0.04, 0, Math.PI * 2);
  ctx.fill();

  // Beak
  ctx.fillStyle = '#FBBC05';
  ctx.beginPath();
  ctx.moveTo(15, -5);
  ctx.lineTo(27, -1);
  ctx.lineTo(15, 3);
  ctx.closePath();
  ctx.fill();

  // Eye
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(8, -6, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#202124';
  if (blink) {
    ctx.fillRect(5, -6, 6, 2);
  } else {
    ctx.beginPath();
    ctx.arc(9.2, -6, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(10, -7, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny feet
  ctx.strokeStyle = '#F29900';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-3, 16);
  ctx.lineTo(-5, 23);
  ctx.moveTo(4, 16);
  ctx.lineTo(5, 23);
  ctx.stroke();
}

function drawSparky(ctx, { time, runSwing, blink }) {
  const flicker = Math.sin(time * 24) * 2.5;

  // Outer flame silhouette
  const grad = ctx.createLinearGradient(0, -28, 0, 22);
  grad.addColorStop(0, '#FFCA28');
  grad.addColorStop(0.55, '#FFA000');
  grad.addColorStop(1, '#F57C00');
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.moveTo(0, -28 + flicker);
  ctx.bezierCurveTo(14, -14, 19, -1, 16, 11);
  ctx.quadraticCurveTo(13, 22, 0, 22);
  ctx.quadraticCurveTo(-13, 22, -16, 11);
  ctx.bezierCurveTo(-19, -1, -12, -15, -5, -22);
  ctx.quadraticCurveTo(-2, -14, 0, -28 + flicker);
  ctx.fill();

  // Inner bright core
  ctx.fillStyle = '#FFF59D';
  ctx.beginPath();
  ctx.moveTo(0, -13 + flicker * 0.5);
  ctx.bezierCurveTo(9, -3, 10, 8, 6, 16);
  ctx.quadraticCurveTo(0, 19, -6, 16);
  ctx.bezierCurveTo(-10, 8, -9, -3, 0, -13 + flicker * 0.5);
  ctx.fill();

  // Little shoes
  ctx.fillStyle = '#EA4335';
  roundedRect(ctx, -10, 19 + runSwing * 3, 8, 6, 3);
  ctx.fill();
  roundedRect(ctx, 2, 19 - runSwing * 3, 8, 6, 3);
  ctx.fill();

  // Friendly expressive eyes
  ctx.fillStyle = '#202124';
  if (blink) {
    ctx.fillRect(-7, 2, 4, 2);
    ctx.fillRect(3, 2, 4, 2);
  } else {
    ctx.beginPath();
    ctx.arc(-5, 2, 2.6, 0, Math.PI * 2);
    ctx.arc(5, 2, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-4.2, 1.2, 0.9, 0, Math.PI * 2);
    ctx.arc(5.8, 1.2, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cheerful smile
  ctx.strokeStyle = '#202124';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 5.5, 4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}

/** Render a static/animated preview avatar onto a small UI canvas. */
export function renderMascotAvatar(canvas, mascotId) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const size = 64;
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2, size / 2 + 4);
  ctx.scale(0.88, 0.88);
  drawMascot(ctx, mascotId, { time: 0.4, isGrounded: true });
  ctx.restore();
}
