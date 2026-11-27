export type Intent = {
  throttle: number;
  brake: number;
  steer: number;
  handbrake: boolean;
  nitro: boolean;
};
class InputManager {
  keys = new Set<string>();
  touch = new Set<string>();
  read(): Intent {
    const has = (...keys: string[]) =>
      keys.some((k) => this.keys.has(k) || this.touch.has(k));
    const pad = navigator.getGamepads?.()[0];
    const axis = pad?.axes[0] ?? 0;
    return {
      throttle: Math.max(
        has("KeyW", "ArrowUp") ? 1 : 0,
        pad?.buttons[7]?.value ?? 0,
      ),
      brake: Math.max(
        has("KeyS", "ArrowDown") ? 1 : 0,
        pad?.buttons[6]?.value ?? 0,
      ),
      steer:
        (has("KeyD", "ArrowRight") ? 1 : 0) -
        (has("KeyA", "ArrowLeft") ? 1 : 0) +
        (Math.abs(axis) > 0.12 ? axis : 0),
      handbrake: has("Space") || !!pad?.buttons[0]?.pressed,
      nitro: has("ShiftLeft", "ShiftRight") || !!pad?.buttons[1]?.pressed,
    };
  }
  clear() {
    this.keys.clear();
    this.touch.clear();
  }
  bind(onAction: (key: string) => void) {
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).matches("input,select,textarea")) return;
      if (
        [
          "Space",
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
          "Escape",
        ].includes(e.code)
      )
        e.preventDefault();
      this.keys.add(e.code);
      if (!e.repeat) onAction(e.code);
    };
    const up = (e: KeyboardEvent) => this.keys.delete(e.code);
    const blur = () => {
      this.clear();
      onAction("Blur");
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      this.clear();
    };
  }
}
export const input = new InputManager();
