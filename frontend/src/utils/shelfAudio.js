/**
 * Efeitos sonoros táteis (Web Audio API) para a Estante Física.
 * Respeita o silêncio global do app e permite toggle local sem depender de MP3 externo.
 */
import { isAudioMuted as isGlobalAudioMuted } from './trophyAudio';
import { isTrophyToastActive } from './xpSystem';

const SHELF_SOUND_KEY = 'cine_physical_shelf_sound_enabled_v1';
let shelfCtx = null;

export function isShelfSoundEnabled() {
  if (typeof window === 'undefined') return true;
  if (isGlobalAudioMuted()) return false;
  try {
    const raw = localStorage.getItem(SHELF_SOUND_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function setShelfSoundEnabled(enabled) {
  try {
    localStorage.setItem(SHELF_SOUND_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

function getCtx() {
  if (typeof window === 'undefined') return null;
  if (!isShelfSoundEnabled()) return null;
  if (isTrophyToastActive()) return null;
  try {
    if (!shelfCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) shelfCtx = new AC();
    }
    if (shelfCtx && shelfCtx.state === 'suspended') {
      shelfCtx.resume().catch(() => {});
    }
    return shelfCtx;
  } catch {
    return null;
  }
}

export function playCaseSnap() {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.055);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  } catch {
    // ignore
  }
}

export function playCaseFlip() {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.075);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  } catch {
    // ignore
  }
}

export function playTrayEject() {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    // Zumbido sutil do mecanismo da bandeja + clique de engate
    const motor = ctx.createOscillator();
    const motorGain = ctx.createGain();
    motor.type = 'sine';
    motor.frequency.setValueAtTime(125, now);
    motor.frequency.linearRampToValueAtTime(210, now + 0.22);
    motorGain.gain.setValueAtTime(0.04, now);
    motorGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    motor.connect(motorGain);
    motorGain.connect(ctx.destination);
    motor.start(now);
    motor.stop(now + 0.26);

    const chime = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(660, now + 0.2);
    chime.frequency.exponentialRampToValueAtTime(880, now + 0.34);
    chimeGain.gain.setValueAtTime(0.001, now + 0.2);
    chimeGain.gain.linearRampToValueAtTime(0.06, now + 0.22);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    chime.connect(chimeGain);
    chimeGain.connect(ctx.destination);
    chime.start(now + 0.2);
    chime.stop(now + 0.4);
  } catch {
    // ignore
  }
}

export function playLockedVaultTone() {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(310, now);
    osc.frequency.exponentialRampToValueAtTime(185, now + 0.18);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  } catch {
    // ignore
  }
}
