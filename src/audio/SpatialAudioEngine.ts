import * as THREE from 'three';
import { MuseumLang } from '../store/useMuseumStore';

/**
 * Procedural Spatial Audio Engine built directly on Three.js AudioListener / PositionalAudio
 * and Web Audio API (zero external copyrighted audio files, zero extra npm bundle weight).
 */
class SpatialAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private listener: THREE.AudioListener | null = null;
  private cosmicPositional: THREE.PositionalAudio | null = null;
  private waterPositional: THREE.PositionalAudio | null = null;
  private cosmicOsc: OscillatorNode | null = null;
  private waterSource: AudioBufferSourceNode | null = null;
  private enabled = false;

  public unlock(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public attachToCamera(camera: THREE.Camera, scene: THREE.Scene): void {
    const ctx = this.unlock();
    if (!ctx || this.listener) return;

    this.listener = new THREE.AudioListener();
    camera.add(this.listener);

    // 1. Cosmic low-frequency harmonic drone positioned in Espace & Énergie wing
    const cosmicAnchor = new THREE.Object3D();
    cosmicAnchor.position.set(0, 2.5, 16);
    scene.add(cosmicAnchor);

    const cosmicAudio = new THREE.PositionalAudio(this.listener);
    cosmicAudio.setRefDistance(6);
    cosmicAudio.setMaxDistance(34);
    cosmicAudio.setVolume(this.enabled ? 0.25 : 0);

    const osc = cosmicAudio.context.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 65.41; // C2 deep cosmic hum
    const cosmicFilter = cosmicAudio.context.createBiquadFilter();
    cosmicFilter.type = 'lowpass';
    cosmicFilter.frequency.value = 210;
    osc.connect(cosmicFilter);
    cosmicAudio.setNodeSource(cosmicFilter as unknown as AudioScheduledSourceNode);
    osc.start();
    cosmicAnchor.add(cosmicAudio);

    this.cosmicPositional = cosmicAudio;
    this.cosmicOsc = osc;

    // 2. Soft filtered water whisper positioned in Terre & Climat wing
    const waterAnchor = new THREE.Object3D();
    waterAnchor.position.set(16, 2.5, 0);
    scene.add(waterAnchor);

    const waterAudio = new THREE.PositionalAudio(this.listener);
    waterAudio.setRefDistance(6);
    waterAudio.setMaxDistance(30);
    waterAudio.setVolume(this.enabled ? 0.14 : 0);

    const sampleRate = waterAudio.context.sampleRate;
    const bufferLen = sampleRate * 2;
    const noiseBuffer = waterAudio.context.createBuffer(1, bufferLen, sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferLen; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= 1.8;
    }

    const noiseSrc = waterAudio.context.createBufferSource();
    noiseSrc.buffer = noiseBuffer;
    noiseSrc.loop = true;

    const waterFilter = waterAudio.context.createBiquadFilter();
    waterFilter.type = 'bandpass';
    waterFilter.frequency.value = 460;
    waterFilter.Q.value = 0.85;

    noiseSrc.connect(waterFilter);
    waterAudio.setNodeSource(waterFilter as unknown as AudioScheduledSourceNode);
    noiseSrc.start();
    waterAnchor.add(waterAudio);

    this.waterPositional = waterAudio;
    this.waterSource = noiseSrc;
  }

  public setEnabled(on: boolean): void {
    this.enabled = on;
    const ctx = this.unlock();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.linearRampToValueAtTime(on ? 0.5 : 0.0, now + 0.35);

    if (this.cosmicPositional) {
      this.cosmicPositional.setVolume(on ? 0.25 : 0);
    }
    if (this.waterPositional) {
      this.waterPositional.setVolume(on ? 0.14 : 0);
    }
    if (!on) {
      this.stopSpeech();
    }
  }

  /**
   * Ascending crystalline triad chime played when stabilizing a 2046 memory.
   */
  public playRestoreChime(): void {
    if (!this.enabled) return;
    const ctx = this.unlock();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 - E5 - G5 - C6

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2600, now + idx * 0.09);

      gain.gain.setValueAtTime(0.001, now + idx * 0.09);
      gain.gain.linearRampToValueAtTime(0.14, now + idx * 0.09 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.09 + 0.85);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);

      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.9);
    });
  }

  /**
   * RGAA-friendly free speech synthesis via Web Speech API (paired with full visible transcript).
   */
  public speakText(text: string, lang: MuseumLang): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === 'fr' ? 'fr-FR' : 'ar-SA';
    utterance.rate = 0.98;
    window.speechSynthesis.speak(utterance);
  }

  public stopSpeech(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
  }

  public dispose(camera?: THREE.Camera): void {
    this.stopSpeech();
    try {
      this.cosmicOsc?.stop();
      this.waterSource?.stop();
    } catch {
      // Already stopped
    }
    if (camera && this.listener) {
      camera.remove(this.listener);
    }
    this.listener = null;
    this.cosmicPositional = null;
    this.waterPositional = null;
    this.cosmicOsc = null;
    this.waterSource = null;
  }
}

export const spatialAudio = new SpatialAudioEngine();
