// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it, vi } from 'vitest';
import { yielded } from '../../../testing/fixtures.js';
import { createLocaleSubscribe } from './createLocaleSubscribe.js';

describe('locale host callbacks', () => {
  it('As a dotli integrator, I subscribe to the locale and hear each language change until I unsubscribe', async () => {
    // Given
    const browser = createFakeBrowser('en');
    const iterator = browser.subscribeLocale()[Symbol.asyncIterator]();
    const first = await iterator.next();
    const next = iterator.next();

    // When
    browser.changeLanguage('zh-Hans');
    const changed = await next;
    await iterator.return?.();
    const afterReturn = await iterator.next();

    // Then
    expect([first, changed].map(step => yielded(step)._unsafeUnwrap())).toEqual([
      { languageTag: 'en', timeZone: 'America/New_York' },
      { languageTag: 'zh-Hans', timeZone: 'America/New_York' },
    ]);
    expect(afterReturn.done).toBe(true);
  });

  it.each(['focus', 'visibilitychange', 'timer'])(
    'As a traveler, my locale changes on %s without duplicate reports',
    async event => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      const browser = createFakeBrowser('en');
      const iterator = browser.subscribeLocale()[Symbol.asyncIterator]();
      try {
        expect(yielded(await iterator.next())._unsafeUnwrap().timeZone).toBe('America/New_York');
        browser.fire('focus');
        browser.fire('visibilitychange');
        vi.advanceTimersByTime(60_000);
        browser.setTimeZone('Asia/Tokyo');
        if (event === 'timer') {
          vi.advanceTimersByTime(60_000);
        } else {
          browser.fire(event);
        }
        expect(yielded(await iterator.next())._unsafeUnwrap().timeZone).toBe('Asia/Tokyo');
      } finally {
        await iterator.return?.();
        expect(vi.getTimerCount()).toBe(0);
        vi.useRealTimers();
      }
    },
  );

  it('As a product, I get an error rather than an invented timezone when locale data cannot be read', async () => {
    const subscribe = createLocaleSubscribe({
      language: () => 'en',
      timeZone() {
        throw new Error('Timezone data unavailable');
      },
      events: () => new EventTarget(),
      visibility: () => Object.assign(new EventTarget(), { visibilityState: 'visible' as const }),
    });
    const iterator = subscribe()[Symbol.asyncIterator]();
    expect(yielded(await iterator.next())._unsafeUnwrapErr()).toEqual({ reason: 'Timezone data unavailable' });
    expect((await iterator.next()).done).toBe(true);
  });
});

/** The locale stream over a browser whose language the test changes. */
function createFakeBrowser(initial: string) {
  let language = initial;
  let timeZone = 'America/New_York';
  const page = new EventTarget();
  const visibility = Object.assign(new EventTarget(), { visibilityState: 'visible' as const });
  return {
    /** The locale stream over this browser. */
    subscribeLocale: createLocaleSubscribe({
      language: () => language,
      timeZone: () => timeZone,
      events: () => page,
      visibility: () => visibility,
    }),
    /** Sets the browser's language and fires `languagechange`. */
    changeLanguage(tag: string): void {
      language = tag;
      page.dispatchEvent(new Event('languagechange'));
    },
    setTimeZone(zone: string): void {
      timeZone = zone;
    },
    fire(event: string): void {
      (event === 'visibilitychange' ? visibility : page).dispatchEvent(new Event(event));
    },
  };
}
