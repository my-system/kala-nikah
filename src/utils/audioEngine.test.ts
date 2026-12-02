import test from 'node:test';
import assert from 'node:assert/strict';
import { WeddingAudioEngine } from './audioEngine';

function createMockAudioContext(options?: {
  initialState?: AudioContextState;
  rejectResume?: boolean;
  throwOnOscillator?: boolean;
}) {
  let state: AudioContextState = options?.initialState ?? 'suspended';
  let resumeCalls = 0;
  let suspendCalls = 0;

  const mockParam = () => ({
    setValueAtTime: () => undefined,
    linearRampToValueAtTime: () => undefined,
    exponentialRampToValueAtTime: () => undefined,
  });

  const ctx = {
    get state() {
      return state;
    },
    currentTime: 0,
    destination: {},
    createGain: () => ({
      gain: mockParam(),
      connect: () => undefined,
    }),
    createBiquadFilter: () => ({
      type: 'lowpass',
      frequency: mockParam(),
      connect: () => undefined,
    }),
    createOscillator: () => {
      if (options?.throwOnOscillator) {
        throw new Error('Oscillator blocked');
      }
      return {
        type: 'sine',
        frequency: mockParam(),
        connect: () => undefined,
        start: () => undefined,
        stop: () => undefined,
      };
    },
    resume: () => {
      resumeCalls += 1;
      if (options?.rejectResume) {
        return Promise.reject(new Error('Autoplay policy blocked'));
      }
      state = 'running';
      return Promise.resolve();
    },
    suspend: () => {
      suspendCalls += 1;
      state = 'suspended';
      return Promise.resolve();
    },
  } as unknown as AudioContext;

  return {
    ctx,
    getStats: () => ({ state, resumeCalls, suspendCalls }),
  };
}

test('WeddingAudioEngine safely handles AudioContext constructor errors without crashing', () => {
  const engine = new WeddingAudioEngine(() => {
    throw new Error('AudioContext not allowed');
  });

  assert.equal(engine.start('piano-senja'), false);
  assert.equal(engine.isPlaying(), false);
  engine.dispose();
});

test('WeddingAudioEngine safely catches Web Audio node scheduling errors', () => {
  const mock = createMockAudioContext({ throwOnOscillator: true });
  const engine = new WeddingAudioEngine(() => mock.ctx);

  assert.equal(engine.start('gamelan-lembut'), true);
  assert.equal(engine.isPlaying(), true);
  engine.dispose();
});

test('WeddingAudioEngine invokes resume synchronously and stops cleanly on rejection', async () => {
  const mock = createMockAudioContext({ initialState: 'suspended', rejectResume: true });
  const engine = new WeddingAudioEngine(() => mock.ctx);
  const events: boolean[] = [];
  const unsubscribe = engine.subscribe((playing) => events.push(playing));

  engine.start('piano-senja');
  assert.equal(mock.getStats().resumeCalls, 1);

  // Wait one microtask for rejected resume promise catch handler
  await new Promise((resolve) => setTimeout(resolve, 10));

  assert.equal(engine.isPlaying(), false);
  assert.deepEqual(events, [true, false]);

  unsubscribe();
  engine.dispose();
});

test('WeddingAudioEngine pauses on visibilitychange/pagehide and resumes only if not manually muted', () => {
  const listeners = new Map<string, Set<() => void>>();
  let hidden = false;

  const originalDocument = globalThis.document;
  const originalWindow = globalThis.window;

  const addListener = (event: string, cb: () => void) => {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event)!.add(cb);
  };
  const removeListener = (event: string, cb: () => void) => {
    listeners.get(event)?.delete(cb);
  };
  const emit = (event: string) => {
    for (const cb of listeners.get(event) ?? []) cb();
  };

  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      get hidden() {
        return hidden;
      },
      addEventListener: addListener,
      removeEventListener: removeListener,
    },
  });
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      addEventListener: addListener,
      removeEventListener: removeListener,
    },
  });

  try {
    const mock = createMockAudioContext({ initialState: 'suspended' });
    const engine = new WeddingAudioEngine(() => mock.ctx);
    const states: boolean[] = [];
    engine.subscribe((playing) => states.push(playing));

    assert.equal(engine.start('dawai-akustik'), true);
    assert.equal(engine.isPlaying(), true);

    // Tab goes hidden -> auto-pause
    hidden = true;
    emit('visibilitychange');
    assert.equal(engine.isPlaying(), false);
    assert.equal(mock.getStats().suspendCalls, 1);

    // Tab returns visible -> auto-resume
    hidden = false;
    emit('visibilitychange');
    assert.equal(engine.isPlaying(), true);
    assert.equal(mock.getStats().resumeCalls, 2);

    // Pagehide on Safari iOS -> auto-pause
    emit('pagehide');
    assert.equal(engine.isPlaying(), false);

    // User manually mutes while paused -> returning visible must NOT auto-resume
    engine.stop();
    hidden = false;
    emit('visibilitychange');
    assert.equal(engine.isPlaying(), false);

    assert.ok(states.includes(true));
    assert.equal(states[states.length - 1], false);

    engine.dispose();
  } finally {
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: originalDocument,
    });
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: originalWindow,
    });
  }
});
