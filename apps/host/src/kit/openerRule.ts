// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { parseUrl } from '@dotli/shared';
import { getHostPlace, getLocalRoot } from '@dotli/config';
import { LOOPBACK_ROOT } from '@dotli/config/local-roots';

/** Why the window judged an opener as it did, a closed set so a count can carry it whatever the opener sent. */
export type SessionOpenerVerdict = 'allowed' | 'malformed' | 'insecure' | 'port' | 'localhost' | 'foreign' | 'app';

/**
 * Who opened the window: dot.li's own page (`first`), a site (`third`), or an origin of no party, refused with the
 * verdict that says why.
 */
export type OpenerParty =
  { party: 'first' } | { party: 'third' } | { party: null; verdict: Exclude<SessionOpenerVerdict, 'allowed'> };

/** The party of an opener the window serves: dot.li's own page (`first`) or a site (`third`). */
export type Party = Exclude<OpenerParty['party'], null>;

type GetSitePartyParams = {
  opener: string;
  self: string;
  /** The verdict of an opener that parses and is no product, which a site's origin may carry. */
  verdict: Exclude<SessionOpenerVerdict, 'allowed' | 'malformed' | 'app'>;
};

/**
 * How the sign-in window judges `opener` against its own origin `self`. Both must be bare origins whose hostname has no
 * trailing dot. In production the opener is https on the default port, on the root domain or a subdomain, never a
 * product origin under `app.`. Under a local root it sits under the window's own local root and shares the window's
 * protocol and port.
 */
export function getSessionOpenerVerdict(opener: string, self: string): SessionOpenerVerdict {
  const openerUrl = parseOrigin(opener);
  const selfUrl = parseOrigin(self);
  if (!openerUrl || !selfUrl) {
    return 'malformed';
  }
  const host = openerUrl.hostname;
  const root = getLocalRoot(selfUrl.hostname);
  // An opener under another local root is another site, as one off every local root is.
  if (getLocalRoot(host) !== root) {
    return root === null ? 'localhost' : 'foreign';
  }
  const local = root !== null;
  if (openerUrl.protocol !== (local ? selfUrl.protocol : 'https:')) {
    return 'insecure';
  }
  if (openerUrl.port !== (local ? selfUrl.port : '')) {
    return 'port';
  }
  const place = getHostPlace(host, root ?? selfUrl.hostname);
  return place === 'site' ? 'allowed' : place;
}

/**
 * The party of `opener` against the window's own origin `self`. A site is any https origin off the window's root
 * domain and its local root, on any port, or a localhost page on any port other than the window itself. A product's
 * sandbox under the window's own root domain or local root is never a site, and a page under that root on another
 * protocol or port is refused.
 */
export function getOpenerParty(opener: string, self: string): OpenerParty {
  const verdict = getSessionOpenerVerdict(opener, self);
  switch (verdict) {
    case 'allowed':
      return { party: 'first' };
    case 'malformed':
    case 'app':
      return { party: null, verdict };
    case 'insecure':
    case 'port':
    case 'localhost':
    case 'foreign':
      return getSiteParty({ opener, self, verdict });
  }
}

// A hostname with a trailing dot names the same host as the one without it, which the rule would read as another site,
// so such an origin is malformed.
function parseOrigin(value: string): URL | null {
  const url = parseUrl(value);
  return url !== null && url.origin === value && !url.hostname.endsWith('.') ? url : null;
}

/** A site's party for an opener off the window's own pages, or no party with `verdict` for one that is no site. */
function getSiteParty({ opener, self, verdict }: GetSitePartyParams): OpenerParty {
  // Both parse, since the verdict is not malformed.
  const { hostname, protocol } = new URL(opener);
  const selfHost = new URL(self).hostname;
  if (hostname === LOOPBACK_ROOT && (protocol === 'http:' || protocol === 'https:') && opener !== self) {
    return { party: 'third' };
  }
  if (protocol === 'https:' && getHostPlace(hostname, getLocalRoot(selfHost) ?? selfHost) === 'foreign') {
    return { party: 'third' };
  }
  return { party: null, verdict };
}
