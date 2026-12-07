// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import type { LocaleHost } from '@parity/truapi-host';
import type { HostLocaleSubscribeItem } from '@parity/truapi';
import { getErrorMessage } from '@dotli/shared';
import { createResultStream } from './createResultStream.js';

// dotli has no language setting, so the browser preference is the only signal a product can localize against.
type Params = {
  /** The browser's preferred language tag, read on each change. The page's navigator language by default. */
  language?: () => string;
  /** The browser's current local time zone, read each time the context may have changed. */
  timeZone?: () => string;
  /** Where `languagechange` arrives. The page's window by default. */
  events?: () => EventTarget;
  /** The document that reports whether to sample while the page is visible. */
  visibility?: () => EventTarget & { visibilityState: DocumentVisibilityState };
};

/** Streams the browser's language and time zone, then each change to either. */
export function createLocaleSubscribe({
  language = () => navigator.language,
  timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone,
  events = () => window,
  visibility = () => document,
}: Params = {}): Required<LocaleHost>['subscribeLocale'] {
  return () =>
    createResultStream<HostLocaleSubscribeItem>([], (push, pushError) => {
      const target = events();
      const page = visibility();
      let previous: HostLocaleSubscribeItem | undefined;

      function readContext(): void {
        try {
          const next = { languageTag: language(), timeZone: timeZone() };
          if (next.languageTag !== previous?.languageTag || next.timeZone !== previous.timeZone) {
            previous = next;
            push(next);
          }
        } catch (error) {
          pushError({ reason: getErrorMessage(error) });
        }
      }

      function readWhenVisible(): void {
        if (page.visibilityState === 'visible') {
          readContext();
        }
      }

      target.addEventListener('languagechange', readContext);
      target.addEventListener('focus', readContext);
      page.addEventListener('visibilitychange', readWhenVisible);
      // Browsers have no timezonechange event, even while a tab stays focused.
      const interval = setInterval(readWhenVisible, 60_000);
      readContext();
      return () => {
        target.removeEventListener('languagechange', readContext);
        target.removeEventListener('focus', readContext);
        page.removeEventListener('visibilitychange', readWhenVisible);
        clearInterval(interval);
      };
    });
}
