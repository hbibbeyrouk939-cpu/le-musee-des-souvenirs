import * as THREE from 'three';
import { MuseumLang } from '../store/useMuseumStore';

export interface SpeechState {
  playing: boolean;
  exhibitId: string | null;
}

type SpeechListener = (state: SpeechState) => void;

/**
 * Spatial Audio & Studio Curator Narration Engine
 * - Plays studio-quality enthusiastic curator MP3 narration (/audio/{lang}/{id}.mp3)
 *   loaded lazily on-demand (0 KB initial bundle impact) with graceful Web Speech fallback.
 * - Renders a warm cathedral harmonic soundscape + spatial wing ambience via Web Audio API.
 */
class SpatialAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private listener: THREE.AudioListener | null = null;
  private cosmicPositional: THREE.PositionalAudio | null = null;
  private waterPositional: THREE.PositionalAudio | null = null;
  private cosmicOscs: OscillatorNode[] = [];
  private waterSource: AudioBufferSourceNode | null = null;
  private enabled = false;

  private activeAudio: HTMLAudioElement | null = null;
  private speechState: SpeechState = { playing: false, exhibitId: null };
  private speechListeners = new Set<SpeechListener>();

  public getSpeechState(): SpeechState {
    return this.speechState;
  }

  public subscribeSpeech(listener: SpeechListener): () => void {
    this.speechListeners.add(listener);
    listener(this.speechState);
    return () => {
      this.speechListeners.delete(listener);
    };
  }

  private emitSpeechState(playing: boolean, exhibitId: string | null): void {
    this.speechState = { playing, exhibitId };
    this.duckAmbient(playing);
    this.speechListeners.forEach((fn) => fn(this.speechState));
  }

  private duckAmbient(duck: boolean): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.linearRampToValueAtTime(duck ? 0.16 : 0.48, now + 0.35);
    if (this.cosmicPositional) {
      this.cosmicPositional.setVolume(duck ? 0.08 : 0.22);
    }
    if (this.waterPositional) {
      this.waterPositional.setVolume(duck ? 0.05 : 0.13);
    }
  }

  public unlock(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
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

    // 1. Warm Cathedral Harmonic Pad positioned in the Grand Rotunda / Espace wing
    const cosmicAnchor = new THREE.Object3D();
    cosmicAnchor.position.set(0, 6, 8);
    scene.add(cosmicAnchor);

    const cosmicAudio = new THREE.PositionalAudio(this.listener);
    cosmicAudio.setRefDistance(9);
    cosmicAudio.setMaxDistance(46);
    cosmicAudio.setVolume(this.enabled ? 0.22 : 0);

    const padMerger = cosmicAudio.context.createGain();
    padMerger.gain.value = 0.28;
    const cosmicFilter = cosmicAudio.context.createBiquadFilter();
    cosmicFilter.type = 'lowpass';
    cosmicFilter.frequency.value = 340;
    cosmicFilter.Q.value = 0.7;

    // Warm C2 - G2 - D3 open fifth ethereal museum chord
    const chordFreqs = [65.41, 98.0, 146.83];
    this.cosmicOscs = chordFreqs.map((freq, i) => {
      const osc = cosmicAudio.context.createOscillator();
      const oscGain = cosmicAudio.context.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = (i - 1) * 4;
      oscGain.gain.value = i === 0 ? 0.55 : i === 1 ? 0.26 : 0.14;
      osc.connect(oscGain);
      oscGain.connect(padMerger);
      osc.start();
      return osc;
    });

    padMerger.connect(cosmicFilter);
    cosmicAudio.setNodeSource(cosmicFilter as unknown as AudioScheduledSourceNode);
    cosmicAnchor.add(cosmicAudio);
    this.cosmicPositional = cosmicAudio;

    // 2. Soft filtered water whisper positioned in Terre & Climat wing
    const waterAnchor = new THREE.Object3D();
    waterAnchor.position.set(16, 2.5, 0);
    scene.add(waterAnchor);

    const waterAudio = new THREE.PositionalAudio(this.listener);
    waterAudio.setRefDistance(7);
    waterAudio.setMaxDistance(34);
    waterAudio.setVolume(this.enabled ? 0.13 : 0);

    const sampleRate = waterAudio.context.sampleRate;
    const bufferLen = sampleRate * 2;
    const noiseBuffer = waterAudio.context.createBuffer(1, bufferLen, sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferLen; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= 1.65;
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
    this.masterGain.gain.linearRampToValueAtTime(on ? 0.48 : 0.0, now + 0.35);

    if (this.cosmicPositional) {
      this.cosmicPositional.setVolume(on ? 0.22 : 0);
    }
    if (this.waterPositional) {
      this.waterPositional.setVolume(on ? 0.13 : 0);
    }
    if (!on) {
      this.stopSpeech();
    }
  }

  /**
   * Ascending crystalline harp-chime played when stabilizing a 2046 memory.
   */
  public playRestoreChime(): void {
    const ctx = this.unlock();
    if (!ctx || !this.masterGain) return;

    // Ensure chime is gently audible even if user triggered restore directly
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51]; // C5 - E5 - G5 - C6 - E6

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.075);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3200, now + idx * 0.075);

      gain.gain.setValueAtTime(0.001, now + idx * 0.075);
      gain.gain.linearRampToValueAtTime(0.15, now + idx * 0.075 + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.075 + 1.05);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + idx * 0.075);
      osc.stop(now + idx * 0.075 + 1.1);
    });
  }

  /**
   * Plays warm, enthusiastic studio curator voiceover MP3 for the given exhibit.
   * Clicking the same exhibit while playing toggles pause/stop.
   * Falls back cleanly to enhanced Web Speech API if an audio file is unavailable.
   */
  public playExhibitNarration(exhibitId: string, lang: MuseumLang, fallbackText: string): void {
    if (typeof window === 'undefined') return;

    // Toggle stop if user clicks the currently playing exhibit
    if (this.speechState.playing && this.speechState.exhibitId === exhibitId) {
      this.stopSpeech();
      return;
    }

    this.stopSpeech();

    const audioUrl = `/audio/${lang}/${exhibitId}.mp3`;
    const audio = new Audio(audioUrl);
    audio.preload = 'auto';
    audio.volume = 0.96;
    this.activeAudio = audio;
    this.emitSpeechState(true, exhibitId);

    const onEnd = () => {
      if (this.activeAudio === audio) {
        this.activeAudio = null;
        this.emitSpeechState(false, null);
      }
    };

    const onError = () => {
      if (this.activeAudio === audio) {
        this.activeAudio = null;
      }
      // Graceful fallback to Web Speech API
      this.speakTextFallback(fallbackText, lang, exhibitId);
    };

    audio.addEventListener('ended', onEnd);
    audio.addEventListener('error', onError);

    void audio.play().catch(() => {
      onError();
    });
  }

  /**
   * Backward-compatible wrapper for text-only speech calls.
   */
  public speakText(text: string, lang: MuseumLang, exhibitId?: string): void {
    if (exhibitId) {
      this.playExhibitNarration(exhibitId, lang, text);
      return;
    }
    this.speakTextFallback(text, lang, null);
  }

  private speakTextFallback(text: string, lang: MuseumLang, exhibitId: string | null): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.emitSpeechState(false, null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === 'fr' ? 'fr-FR' : 'ar-SA';
    utterance.rate = 1.03;
    utterance.pitch = 1.08;

    const voices = window.speechSynthesis.getVoices();
    const prefix = lang === 'fr' ? 'fr' : 'ar';
    const preferred =
      voices.find((v) => v.lang.toLowerCase().startsWith(prefix) && /natural|neural|google|amelie|thomas|salma/i.test(v.name)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
    if (preferred) utterance.voice = preferred;

    utterance.onstart = () => this.emitSpeechState(true, exhibitId);
    utterance.onend = () => this.emitSpeechState(false, null);
    utterance.onerror = () => this.emitSpeechState(false, null);

    window.speechSynthesis.speak(utterance);
  }

  public stopSpeech(): void {
    if (this.activeAudio) {
      try {
        this.activeAudio.pause();
        this.activeAudio.currentTime = 0;
      } catch {
        // Ignore cleanup errors
      }
      this.activeAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (this.speechState.playing) {
      this.emitSpeechState(false, null);
    }
  }

  public dispose(camera?: THREE.Camera): void {
    this.stopSpeech();
    try {
      this.cosmicOscs.forEach((o) => o.stop());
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
    this.cosmicOscs = [];
    this.waterSource = null;
  }
}

export const spatialAudio = new SpatialAudioEngine();
