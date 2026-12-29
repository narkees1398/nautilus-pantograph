export const GameState = Object.freeze({
  MENU: "menu",
  PLAYING: "playing",
  PAUSED: "paused",
  VICTORY: "victory",
  GAME_OVER: "game_over",
});

export class GameStateManager {
  constructor(initialState = GameState.MENU) {
    this.current = initialState;
    this.listeners = new Set();
  }

  get state() {
    return this.current;
  }

  is(state) {
    return this.current === state;
  }

  subscribe(listener) {
    this.listeners.add(listener);
    listener(this.current, null);
    return () => this.listeners.delete(listener);
  }

  setState(nextState) {
    if (!Object.values(GameState).includes(nextState)) {
      throw new Error(`Invalid game state: ${nextState}`);
    }
    if (this.current === nextState) return;

    const prevState = this.current;
    this.current = nextState;
    for (const listener of this.listeners) {
      listener(this.current, prevState);
    }
  }

  start() {
    this.setState(GameState.PLAYING);
  }

  pause() {
    if (this.current === GameState.PLAYING) {
      this.setState(GameState.PAUSED);
    }
  }

  resume() {
    if (this.current === GameState.PAUSED) {
      this.setState(GameState.PLAYING);
    }
  }

  togglePause() {
    if (this.current === GameState.PLAYING) {
      this.setState(GameState.PAUSED);
    } else if (this.current === GameState.PAUSED) {
      this.setState(GameState.PLAYING);
    }
  }

  victory() {
    if (this.current === GameState.PLAYING) {
      this.setState(GameState.VICTORY);
    }
  }

  gameOver() {
    if (this.current === GameState.PLAYING) {
      this.setState(GameState.GAME_OVER);
    }
  }

  returnToMenu() {
    this.setState(GameState.MENU);
  }
}
