import { GameEngine } from './engine.js';
import { MASCOTS, getMascotById, renderMascotAvatar } from './mascots.js';
import { sound } from './audio.js';

const STORAGE_KEY = 'mascots_save_v1';

const MISSIONS = [
  { id: 'sparks_20', text: 'Collect 20 Sparks in one run', reward: 25, check: (r) => r.sparks >= 20 },
  { id: 'dist_250', text: 'Dash 250m in a single run', reward: 30, check: (r) => r.distance >= 250 },
  { id: 'fever_1', text: 'Trigger Hyper Fever once', reward: 35, check: (r) => r.feverCount >= 1 },
  { id: 'smash_3', text: 'Smash 3 obstacles in one run', reward: 40, check: (r) => r.smashCount >= 3 },
  { id: 'dist_600', text: 'Reach 600m (Cloud Summit!)', reward: 50, check: (r) => r.distance >= 600 }
];

function loadSave() {
  const defaults = {
    bestScore: 0,
    totalSparks: 0,
    unlocked: ['dino', 'bugdroid'],
    selectedMascot: 'dino',
    missionIdx: 0
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      ...defaults,
      ...parsed,
      unlocked: Array.isArray(parsed.unlocked) ? parsed.unlocked : defaults.unlocked
    };
  } catch {
    return defaults;
  }
}

function writeSave(save) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage errors
  }
}

const save = loadSave();

const els = {
  canvas: document.getElementById('game-canvas'),
  hudScore: document.getElementById('hud-score'),
  hudBest: document.getElementById('hud-best'),
  hudSparks: document.getElementById('hud-sparks'),
  hudCombo: document.getElementById('hud-combo'),
  feverFill: document.getElementById('fever-fill'),
  feverLabel: document.getElementById('fever-label'),
  powerBadges: document.getElementById('power-badges'),
  btnMusic: document.getElementById('btn-music'),
  btnMute: document.getElementById('btn-mute'),
  btnPause: document.getElementById('btn-pause'),
  btnSlam: document.getElementById('btn-slam'),
  overlayMenu: document.getElementById('overlay-menu'),
  overlayPause: document.getElementById('overlay-pause'),
  menuTitle: document.getElementById('menu-title'),
  menuSubtitle: document.getElementById('menu-subtitle'),
  resultRow: document.getElementById('result-row'),
  resScore: document.getElementById('res-score'),
  resDist: document.getElementById('res-dist'),
  resSparks: document.getElementById('res-sparks'),
  missionBanner: document.getElementById('mission-banner'),
  mascotGrid: document.getElementById('mascot-grid'),
  perkText: document.getElementById('selected-perk'),
  btnPlay: document.getElementById('btn-play'),
  btnCloseMenu: document.getElementById('btn-close-menu'),
  idleDock: document.getElementById('idle-dock'),
  btnDockPlay: document.getElementById('btn-dock-play'),
  btnDockMenu: document.getElementById('btn-dock-menu'),
  btnResume: document.getElementById('btn-resume'),
  btnRestartPause: document.getElementById('btn-restart-pause'),
  btnQuitPause: document.getElementById('btn-quit-pause'),
  controlsHint: document.getElementById('controls-hint')
};

const engine = new GameEngine(els.canvas, {
  onHudUpdate: updateHud,
  onGameOver: handleGameOver,
  onPauseChange: handlePauseChange
});

engine.setMascot(save.selectedMascot);
engine.setBestScore(save.bestScore);
engine.startLoop();

function updateHud(hud) {
  els.hudScore.textContent = hud.score.toLocaleString();
  els.hudBest.textContent = `BEST ${Math.max(save.bestScore, hud.score).toLocaleString()}`;
  els.hudSparks.textContent = `${save.totalSparks + hud.sparks}`;

  if (hud.combo > 1) {
    els.hudCombo.textContent = `x${hud.combo}`;
    els.hudCombo.classList.remove('hidden');
  } else {
    els.hudCombo.classList.add('hidden');
  }

  els.feverFill.style.width = `${Math.min(100, Math.round(hud.fever))}%`;
  els.feverFill.classList.toggle('is-fever', hud.isFever);
  els.feverLabel.textContent = hud.isFever ? 'HYPER FEVER!' : 'FEVER';

  const badges = [];
  if (hud.hasShield) badges.push('<span class="p-badge shield">SHIELD</span>');
  if (hud.magnetTime > 0) badges.push(`<span class="p-badge magnet">MAGNET ${Math.ceil(hud.magnetTime)}s</span>`);
  if (hud.boostTime > 0) badges.push(`<span class="p-badge boost">2X ${Math.ceil(hud.boostTime)}s</span>`);
  els.powerBadges.innerHTML = badges.join('');
}

function handlePauseChange(paused) {
  els.overlayPause.classList.toggle('hidden', !paused);
}

function handleGameOver(run) {
  save.totalSparks += run.sparks;
  const isNewBest = run.score > save.bestScore;
  if (isNewBest) {
    save.bestScore = run.score;
    engine.setBestScore(save.bestScore);
  }

  const mission = MISSIONS[save.missionIdx % MISSIONS.length];
  let missionCompleteMsg = '';
  if (mission && mission.check(run)) {
    save.totalSparks += mission.reward;
    save.missionIdx = (save.missionIdx + 1) % MISSIONS.length;
    missionCompleteMsg = `Mission Complete! +${mission.reward} Sparks!`;
    sound.playUnlock();
  }

  writeSave(save);

  els.menuTitle.textContent = isNewBest ? 'New High Score!' : 'Nice Run!';
  els.menuSubtitle.textContent = missionCompleteMsg || 'One more dash to beat your best!';
  els.resScore.textContent = run.score.toLocaleString();
  els.resDist.textContent = `${run.distance}m`;
  els.resSparks.textContent = `+${run.sparks}`;
  els.resultRow.classList.remove('hidden');
  els.btnPlay.textContent = 'PLAY AGAIN';

  renderMenuState();
  els.overlayMenu.classList.remove('hidden');
  els.btnPause.classList.add('hidden');
  els.btnSlam.classList.add('hidden');
}

function startGame() {
  els.overlayMenu.classList.add('hidden');
  els.overlayPause.classList.add('hidden');
  els.idleDock.classList.add('hidden');
  els.btnPause.classList.remove('hidden');
  els.btnSlam.classList.remove('hidden');

  if (els.controlsHint) {
    els.controlsHint.classList.remove('hidden');
    clearTimeout(startGame._hintTimer);
    startGame._hintTimer = setTimeout(() => {
      els.controlsHint.classList.add('hidden');
    }, 3200);
  }

  engine.setMascot(save.selectedMascot);
  engine.setBestScore(save.bestScore);
  engine.startRun();
}

function renderMenuState() {
  els.hudBest.textContent = `BEST ${save.bestScore.toLocaleString()}`;
  els.hudSparks.textContent = `${save.totalSparks}`;

  const mission = MISSIONS[save.missionIdx % MISSIONS.length];
  els.missionBanner.innerHTML = `<strong>Goal:</strong> ${mission.text} <span class="reward">+${mission.reward} ✦</span>`;

  const selected = getMascotById(save.selectedMascot);
  els.perkText.innerHTML = `<strong>${selected.name} (${selected.universe})</strong> — ${selected.perkTitle}: ${selected.perkDesc}`;

  els.mascotGrid.innerHTML = '';
  for (const m of MASCOTS) {
    const unlocked = save.unlocked.includes(m.id);
    const active = save.selectedMascot === m.id;
    const canAfford = save.totalSparks >= m.cost;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `mascot-card ${active ? 'is-active' : ''} ${!unlocked ? 'is-locked' : ''}`;
    btn.setAttribute('aria-label', `${m.name} (${m.universe})`);

    const preview = document.createElement('canvas');
    preview.className = 'mascot-avatar';
    btn.appendChild(preview);

    const nameEl = document.createElement('span');
    nameEl.className = 'mascot-name';
    nameEl.textContent = m.name;
    btn.appendChild(nameEl);

    const tagEl = document.createElement('span');
    tagEl.className = 'mascot-tag';
    if (unlocked) {
      tagEl.textContent = active ? 'READY' : 'PICK';
    } else {
      tagEl.textContent = `${m.cost} ✦`;
      if (canAfford) tagEl.classList.add('can-unlock');
    }
    btn.appendChild(tagEl);

    btn.addEventListener('click', () => {
      sound.unlock();
      if (unlocked) {
        save.selectedMascot = m.id;
        engine.setMascot(m.id);
        sound.playClick();
        writeSave(save);
        renderMenuState();
      } else if (save.totalSparks >= m.cost) {
        save.totalSparks -= m.cost;
        save.unlocked.push(m.id);
        save.selectedMascot = m.id;
        engine.setMascot(m.id);
        sound.playUnlock();
        writeSave(save);
        renderMenuState();
      } else {
        sound.playClick();
        btn.classList.add('shake');
        setTimeout(() => btn.classList.remove('shake'), 320);
      }
    });

    els.mascotGrid.appendChild(btn);
    renderMascotAvatar(preview, m.id);
  }
}

function updateMuteUi() {
  els.btnMute.textContent = sound.muted ? '🔇' : '🔊';
  els.btnMute.classList.toggle('is-off', sound.muted);
  els.btnMute.setAttribute('aria-label', sound.muted ? 'Unmute sound effects' : 'Mute sound effects');
  els.btnMute.title = sound.muted ? 'SFX: Off (M)' : 'SFX: On (M)';

  els.btnMusic.textContent = '🎵';
  els.btnMusic.classList.toggle('is-off', !sound.musicEnabled);
  els.btnMusic.setAttribute('aria-label', sound.musicEnabled ? 'Turn music off' : 'Turn music on');
  els.btnMusic.title = sound.musicEnabled ? 'Music: On (N)' : 'Music: Off (N)';
}

function closeMenuCard() {
  sound.playClick();
  engine.returnToMenu();
  els.overlayMenu.classList.add('hidden');
  els.overlayPause.classList.add('hidden');
  els.btnPause.classList.add('hidden');
  els.btnSlam.classList.add('hidden');
  els.idleDock.classList.remove('hidden');
}

function quitToMenu() {
  sound.playClick();
  engine.returnToMenu();
  els.overlayPause.classList.add('hidden');
  els.idleDock.classList.add('hidden');
  els.btnPause.classList.add('hidden');
  els.btnSlam.classList.add('hidden');
  els.menuTitle.textContent = 'Mascots';
  els.menuSubtitle.textContent = 'Tap, jump & trigger Hyper Fever across 4 worlds!';
  els.resultRow.classList.add('hidden');
  els.btnPlay.textContent = 'PLAY NOW';
  renderMenuState();
  els.overlayMenu.classList.remove('hidden');
}

// Button bindings
els.btnPlay.addEventListener('click', startGame);
els.btnCloseMenu.addEventListener('click', closeMenuCard);
els.btnDockPlay.addEventListener('click', startGame);
els.btnDockMenu.addEventListener('click', quitToMenu);
els.btnResume.addEventListener('click', () => engine.togglePause());
els.btnRestartPause.addEventListener('click', startGame);
els.btnQuitPause.addEventListener('click', quitToMenu);
els.btnPause.addEventListener('click', () => engine.togglePause());
els.btnMusic.addEventListener('click', () => {
  sound.toggleMusic();
  updateMuteUi();
});
els.btnMute.addEventListener('click', () => {
  sound.toggleMute();
  updateMuteUi();
});

els.btnSlam.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  engine.fastDrop();
});

// Keyboard controls
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault();
    if (engine.state === 'idle' || engine.state === 'gameover') {
      startGame();
    } else if (engine.state === 'playing') {
      engine.pressJump();
    }
  } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
    e.preventDefault();
    engine.fastDrop();
  } else if (e.code === 'KeyP' || e.code === 'Escape') {
    if (engine.state === 'playing' || engine.state === 'paused') {
      engine.togglePause();
    }
  } else if (e.code === 'KeyM') {
    sound.toggleMute();
    updateMuteUi();
  } else if (e.code === 'KeyN') {
    sound.toggleMusic();
    updateMuteUi();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    engine.releaseJump();
  }
});

// Pointer / Touch controls on canvas (Tap to jump, swipe down to slam)
let touchStartY = null;
els.canvas.addEventListener('pointerdown', (e) => {
  if (engine.state !== 'playing') return;
  e.preventDefault();
  touchStartY = e.clientY;
  engine.pressJump();
});

els.canvas.addEventListener('pointermove', (e) => {
  if (touchStartY === null || engine.state !== 'playing') return;
  if (e.clientY - touchStartY > 36) {
    engine.fastDrop();
    touchStartY = null;
  }
});

window.addEventListener('pointerup', () => {
  touchStartY = null;
  engine.releaseJump();
});
window.addEventListener('pointercancel', () => {
  touchStartY = null;
  engine.releaseJump();
});

// Responsive resize & tab visibility audio handling
window.addEventListener('resize', () => engine.resize());
document.addEventListener('visibilitychange', () => sound.setTabHidden(document.hidden));

// Offline PWA Service Worker registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

updateMuteUi();
renderMenuState();
updateHud({
  score: 0,
  distance: 0,
  sparks: 0,
  combo: 1,
  fever: 0,
  isFever: false,
  hasShield: false,
  magnetTime: 0,
  boostTime: 0
});
