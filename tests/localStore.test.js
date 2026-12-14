import test from 'node:test';
import assert from 'node:assert/strict';
import { loadAppState, resetAppState, saveAppState } from '../src/storage/localStore.js';
import { bookSession, getOpenFutureSlots } from '../src/domain/skillSwapRules.js';

function installMockLocalStorage() {
  const store = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
      clear: () => store.clear(),
    },
  };
}

test('localStore persists updates across reloads and resetAppState restores demo data', () => {
  installMockLocalStorage();

  const initial = loadAppState();
  assert.equal(initial.offers.length, 14);

  const offer = initial.offers.find((o) => o.id === 'off-2');
  const slot = getOpenFutureSlots(offer)[0];
  const booked = bookSession(initial, {
    learnerId: 'm-elena',
    offerId: offer.id,
    slotId: slot.id,
  });
  assert.equal(booked.ok, true);

  saveAppState(booked.state);

  const reloaded = loadAppState();
  assert.ok(reloaded.sessions.some((s) => s.id === booked.bookingId));

  const reset = resetAppState();
  assert.equal(reset.sessions.some((s) => s.id === booked.bookingId), false);
  assert.equal(loadAppState().sessions.length, 4);
});
