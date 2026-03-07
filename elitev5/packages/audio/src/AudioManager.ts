import type { IAudioManager, Vector3Like, Transform } from '@space/core';
import { SOUND_DEFS, type SoundId } from './sounds';

interface ActiveNode {
  osc: OscillatorNode;
  gain: GainNode;
  panner?: PannerNode;
}

export class AudioManager implements IAudioManager {
  private ctx?: AudioContext;
  private masterGain?: GainNode;
  private active = new Map<string, ActiveNode>();
  private looping = new Map<SoundId, ActiveNode>();

  init(): void {
    this.ctx = new AudioContext();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.3;
    this.masterGain.connect(this.ctx.destination);
    this.startAmbient();
  }

  play(id: string, position?: Vector3Like): void {
    if (!this.ctx || !this.masterGain) return;
    const def = SOUND_DEFS.find((d) => d.id === id);
    if (!def) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = def.type;
    osc.frequency.value = def.baseFreq;
    gain.gain.value = 0.15;

    if (position) {
      const panner = this.ctx.createPanner();
      panner.panningModel = 'HRTF';
      panner.positionX.value = position.x;
      panner.positionY.value = position.y;
      panner.positionZ.value = position.z;
      osc.connect(gain);
      gain.connect(panner);
      panner.connect(this.masterGain);
      this.active.set(id, { osc, gain, panner });
    } else {
      osc.connect(gain);
      gain.connect(this.masterGain);
      this.active.set(id, { osc, gain });
    }

    osc.start();
    if (!def.loop) {
      osc.stop(this.ctx.currentTime + def.duration);
      osc.onended = () => this.active.delete(id);
    }
  }

  stop(id: string): void {
    const node = this.active.get(id);
    if (node) {
      try { node.osc.stop(); } catch { /* already stopped */ }
      this.active.delete(id);
    }
  }

  setListener(t: Transform): void {
    if (!this.ctx) return;
    const listener = this.ctx.listener;
    listener.positionX?.setValueAtTime(t.position.x, this.ctx.currentTime);
    listener.positionY?.setValueAtTime(t.position.y, this.ctx.currentTime);
    listener.positionZ?.setValueAtTime(t.position.z, this.ctx.currentTime);
  }

  setMasterVolume(v: number): void {
    if (this.masterGain) this.masterGain.gain.value = v;
  }

  private startAmbient(): void {
    this.play('ambient_drone');
  }

  dispose(): void {
    for (const node of this.active.values()) {
      try { node.osc.stop(); } catch { /* ignore */ }
    }
    this.active.clear();
    this.ctx?.close();
  }
}
