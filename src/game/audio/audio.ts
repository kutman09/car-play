import { Howl } from "howler";
import { useGame } from "../../stores/game";
class AudioEngine {
  ctx: AudioContext | null = null;
  osc: OscillatorNode | null = null;
  gain: GainNode | null = null;
  ui: Howl | null = null;
  music: GainNode | null = null;
  menu = true;
  unlock() {
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext();
        this.osc = this.ctx.createOscillator();
        this.gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 600;
        this.osc.type = "sawtooth";
        this.osc.connect(filter);
        filter.connect(this.gain);
        this.gain.connect(this.ctx.destination);
        this.gain.gain.value = 0;
        this.osc.start();
        this.ui = new Howl({ src: ["/audio/click.wav"], volume: 0.18 });
        this.music = this.ctx.createGain();
        this.music.connect(this.ctx.destination);
        this.music.gain.value = 0;
        for (const frequency of [55, 82.4, 110.1]) {
          const oscillator = this.ctx.createOscillator();
          oscillator.type = "sine";
          oscillator.frequency.value = frequency;
          oscillator.connect(this.music);
          oscillator.start();
        }
        this.setMenu(this.menu);
      }
      void this.ctx.resume();
    } catch {
      /* Audio is optional on unsupported devices. */
    }
  }
  click() {
    this.unlock();
    const s = useGame.getState().settings;
    this.ui?.volume(s.volume * s.effectsVolume * 0.3);
    this.ui?.play();
  }
  setMenu(menu: boolean) {
    this.menu = menu;
    const s = useGame.getState().settings;
    if (this.music && this.ctx)
      this.music.gain.setTargetAtTime(
        menu ? s.volume * s.musicVolume * 0.025 : 0,
        this.ctx.currentTime,
        0.3,
      );
  }
  tone(frequency = 440, duration = 0.12, volume = 0.08) {
    if (!this.ctx) return;
    try {
      const o = this.ctx.createOscillator(),
        g = this.ctx.createGain();
      o.frequency.value = frequency;
      o.connect(g);
      g.connect(this.ctx.destination);
      g.gain.setValueAtTime(
        Math.max(0.0001, volume * useGame.getState().settings.effectsVolume),
        this.ctx.currentTime,
      );
      g.gain.exponentialRampToValueAtTime(
        0.001,
        this.ctx.currentTime + duration,
      );
      o.start();
      o.stop(this.ctx.currentTime + duration);
      o.onended = () => {
        o.disconnect();
        g.disconnect();
      };
    } catch {
      /* Context can be suspended by browser. */
    }
  }
  update(
    speed: number,
    throttle: number,
    volume: number,
    active: boolean,
    boost: boolean,
    tone = 1,
  ) {
    if (!this.ctx || !this.gain || !this.osc) return;
    const now = this.ctx.currentTime;
    this.osc.frequency.setTargetAtTime(
      (32 + (speed % 45) * 2.1 + throttle * 12 + (boost ? 20 : 0)) * tone,
      now,
      0.08,
    );
    this.gain.gain.setTargetAtTime(
      active ? volume * (0.025 + throttle * 0.045) : 0,
      now,
      0.1,
    );
  }
  mute() {
    if (this.gain && this.ctx)
      this.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
  }
}
export const audio = new AudioEngine();
