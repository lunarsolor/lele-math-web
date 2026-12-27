import { assetUrl } from './assets';
import { sfx } from './sfx';

type Listener = (playingKey: string | null) => void;

const BGM_VOL_IDLE = 0.14;
const BGM_VOL_DUCK = 0.035;

/**
 * Singleton audio manager handling:
 * - Pre-generated multi-character Edge TTS MP3 playback (single or queued)
 * - Automatic ducking of looping Ghibli BGM while voice speaks
 * - Active-key subscription so UI can animate speaking characters & soundwaves
 * - Graceful Web Speech API fallback if an audio asset fails to load
 */
class AudioManager {
  private bgmEl: HTMLAudioElement | null = null;
  private voiceEl: HTMLAudioElement | null = null;
  private muted = false;
  private bgmStarted = false;
  private playingKey: string | null = null;
  private listeners = new Set<Listener>();
  private queueToken = 0;

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.playingKey);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private setPlayingKey(key: string | null) {
    this.playingKey = key;
    this.listeners.forEach((fn) => fn(key));
    this.updateBgmVolume();
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    sfx.setMuted(muted);
    if (this.bgmEl) {
      this.bgmEl.muted = muted;
      if (!muted && this.bgmStarted) {
        this.bgmEl.play().catch(() => {});
      }
    }
    if (muted) {
      this.stopVoice();
    } else {
      this.updateBgmVolume();
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  unlockAndStartBgm() {
    sfx.unlock();
    if (typeof window === 'undefined') return;
    if (!this.bgmEl) {
      const el = new Audio(assetUrl('audio/bgm_orchard.mp3'));
      el.loop = true;
      el.preload = 'auto';
      el.volume = BGM_VOL_IDLE;
      el.muted = this.muted;
      this.bgmEl = el;
    }
    this.bgmStarted = true;
    if (!this.muted) {
      this.bgmEl.play().catch(() => {});
    }
    this.updateBgmVolume();
  }

  private updateBgmVolume() {
    if (!this.bgmEl) return;
    this.bgmEl.volume = this.playingKey ? BGM_VOL_DUCK : BGM_VOL_IDLE;
  }

  stopVoice() {
    this.queueToken += 1;
    if (this.voiceEl) {
      this.voiceEl.onended = null;
      this.voiceEl.onerror = null;
      this.voiceEl.pause();
      try {
        this.voiceEl.currentTime = 0;
      } catch {
        // ignore
      }
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    if (this.playingKey !== null) {
      this.setPlayingKey(null);
    }
  }

  playClip(relPath: string, key?: string, fallbackText?: string): Promise<void> {
    this.stopVoice();
    const token = this.queueToken;
    return this.playSingleInternal(relPath, key ?? relPath, fallbackText, token);
  }

  async playSequence(
    items: Array<{ audio: string; key?: string; fallbackText?: string }>,
    onStep?: (index: number) => void
  ): Promise<void> {
    this.stopVoice();
    const token = this.queueToken;
    for (let i = 0; i < items.length; i += 1) {
      if (this.queueToken !== token) return;
      onStep?.(i);
      const item = items[i];
      await this.playSingleInternal(item.audio, item.key ?? item.audio, item.fallbackText, token);
      if (this.queueToken !== token) return;
      await new Promise((r) => setTimeout(r, 180));
    }
  }

  private playSingleInternal(
    relPath: string,
    key: string,
    fallbackText: string | undefined,
    token: number
  ): Promise<void> {
    if (this.muted || this.queueToken !== token) {
      return Promise.resolve();
    }
    this.unlockAndStartBgm();

    return new Promise((resolve) => {
      const el = new Audio(assetUrl(relPath));
      el.preload = 'auto';
      this.voiceEl = el;
      this.setPlayingKey(key);

      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        if (this.queueToken === token) {
          this.setPlayingKey(null);
        }
        resolve();
      };

      el.onended = done;
      el.onerror = () => {
        if (this.queueToken !== token) {
          done();
          return;
        }
        this.fallbackSpeak(fallbackText, done);
      };

      el.play().catch(() => {
        if (this.queueToken !== token) {
          done();
          return;
        }
        // Mobile autoplay may silently reject before user gesture; fallback only if allowed
        done();
      });
    });
  }

  private fallbackSpeak(text: string | undefined, done: () => void) {
    if (
      !text ||
      this.muted ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window)
    ) {
      done();
      return;
    }
    try {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'zh-CN';
      utter.rate = 0.95;
      utter.onend = done;
      utter.onerror = done;
      window.speechSynthesis.speak(utter);
    } catch {
      done();
    }
  }
}

export const audioManager = new AudioManager();
