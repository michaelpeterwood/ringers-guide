/**
 * When a new version of the app is waiting, take it only while he is not
 * ringing or listening (NFR-15). The page tells the gate when ringing starts
 * and stops; the gate tells the waiting worker to take over at the next quiet
 * moment, and reloads only then.
 */

export interface UpdateGateOptions {
  /** True while bells are ringing or about to. */
  isBusy(): boolean;
  /** Ask the waiting worker to take over. */
  activate(): void;
  /** Load the new version. */
  reload(): void;
}

export interface UpdateGate {
  /** A new version has installed and is waiting. */
  waiting(): void;
  /** The new version has taken over the page. */
  controllerChanged(): void;
  /** Call when ringing or listening stops. */
  quiet(): void;
  readonly state: 'current' | 'waiting' | 'activating' | 'reload-pending' | 'reloaded';
}

export function createUpdateGate(options: UpdateGateOptions): UpdateGate {
  let state: UpdateGate['state'] = 'current';
  const tryActivate = () => {
    if (state === 'waiting' && !options.isBusy()) {
      state = 'activating';
      options.activate();
    }
  };
  const tryReload = () => {
    if (state === 'reload-pending' && !options.isBusy()) {
      state = 'reloaded';
      options.reload();
    }
  };
  return {
    get state() {
      return state;
    },
    waiting() {
      if (state === 'current') state = 'waiting';
      tryActivate();
    },
    controllerChanged() {
      if (state === 'reloaded') return;
      state = 'reload-pending';
      tryReload();
    },
    quiet() {
      tryActivate();
      tryReload();
    },
  };
}
