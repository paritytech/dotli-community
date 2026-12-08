// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import type { ProductId } from '@parity/truapi';
import type {
  AuthState,
  CoreStorageKey,
  MediaPlatform,
  PermissionAuthorizationRequest,
  PermissionAuthorizationStatus,
  ProductContext,
  TrUApiProductProvider,
} from '@parity/truapi-host';
import { createBrowserMediaBackend, type BrowserMediaGeometry } from '@parity/truapi-host/web';
import { modals, type ModalView } from '@dotli/ui';
import { log } from '@dotli/shared';
import type { BlockingModalCoordinator, BlockingModalScope } from '../../../kit/createBlockingModalCoordinator.js';
import { toBlockingModalAbortError } from '../../../kit/throwIfModalAborted.js';

type CallingRequest = Extract<PermissionAuthorizationRequest, { tag: 'Calling' }>;
type PermissionProvider = Pick<
  TrUApiProductProvider,
  'getPermissionAuthorizationStatus' | 'setPermissionAuthorizationStatus'
>;

/**
 * Sandbox of a protected Media container. No popups or top navigation: a
 * popup would be a top-level document outside the frame's capture denials.
 */
export const PROTECTED_MEDIA_SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-pointer-lock';

/** Permissions Policy denials appended to a protected container's `allow`. */
export const PROTECTED_MEDIA_ALLOW =
  "camera 'none'; microphone 'none'; display-capture 'none'; fullscreen 'none'; picture-in-picture 'none'";

/** Pure translations stay representable; any scale, rotation or skew blanks media. */
const TRANSLATION = /^matrix\(1, 0, 0, 1, -?[\d.e+-]+, -?[\d.e+-]+\)$/;

type StyleOf = (element: Element) => CSSStyleDeclaration;

/** Computed values that leave a stacking-context trigger off. */
const NEUTRAL = new Set(['', 'none', 'auto', 'normal', 'static']);

function active(value: string | undefined): boolean {
  return value !== undefined && !NEUTRAL.has(value);
}

/** The z-index an element is painted at in its parent context, if z-index applies. */
function zIndex(element: Element, styleOf: StyleOf): number | undefined {
  const style = styleOf(element);
  const parent = element.parentElement === null ? '' : styleOf(element.parentElement).display;
  return active(style.zIndex) && (active(style.position) || /^(inline-)?(flex|grid)$/.test(parent))
    ? Number(style.zIndex)
    : undefined;
}

/**
 * Whether `element` forms a stacking context; `undefined` when a property not
 * modelled here might make it one.
 */
function stackingContext(element: Element, styleOf: StyleOf): boolean | undefined {
  const style = styleOf(element);
  if (
    element === element.ownerDocument.documentElement ||
    style.position === 'fixed' ||
    style.position === 'sticky' ||
    zIndex(element, styleOf) !== undefined ||
    (style.opacity !== '' && Number(style.opacity) < 1) ||
    style.isolation === 'isolate' ||
    [
      style.mixBlendMode,
      style.transform,
      style.translate,
      style.rotate,
      style.scale,
      style.filter,
      style.backdropFilter,
      style.perspective,
      style.clipPath,
      style.maskImage,
    ].some(active)
  ) {
    return true;
  }
  return [style.willChange, style.contain, style.containerType].some(active) ? undefined : false;
}

function inTopLayer(element: Element): boolean {
  // The fullscreen root element keeps every relative order inside it.
  return (
    element !== element.ownerDocument.documentElement &&
    [':modal', ':popover-open', ':fullscreen'].some(selector => {
      try {
        return element.matches(selector);
      } catch {
        return false;
      }
    })
  );
}

/**
 * Stacking contexts from `element` itself up to the root; `undefined` when one
 * cannot be decided or the chain enters the top layer.
 */
function stackingContexts(element: Element, styleOf: StyleOf): Element[] | undefined {
  const chain: Element[] = [];
  for (let current: Element | null = element; current; current = current.parentElement) {
    const context = stackingContext(current, styleOf);
    if (context === undefined || inTopLayer(current)) {
      return undefined;
    }
    if (context) {
      chain.push(current);
    }
  }
  return chain;
}

function inTopLayerTree(element: Element): boolean {
  for (let current: Element | null = element; current; current = current.parentElement) {
    if (inTopLayer(current)) {
      return true;
    }
  }
  return false;
}

function positionedWithin(node: Element, common: Element, styleOf: StyleOf): Element | undefined {
  for (let current: Element | null = node; current !== null && current !== common; current = current.parentElement) {
    if (active(styleOf(current).position)) {
      return current;
    }
  }
  return undefined;
}

/**
 * Whether host `node` provably paints above the whole isolated stacking
 * context of `compositor` (CSS 2.2 Appendix E), so no plane confined to it can
 * cover `node`. Any doubt answers `false`.
 */
function paintsAbove(node: Element, compositor: Element, styleOf: StyleOf): boolean {
  const own = stackingContexts(compositor, styleOf);
  if (own === undefined) {
    return false;
  }
  const theirs = stackingContexts(node, styleOf);
  if (theirs === undefined) {
    // Host top-layer UI (modal dialogs, popovers) paints above every context.
    return inTopLayerTree(node);
  }
  // The nearest context holding both, and each side's participant in it: the
  // child context holding it, else the innermost positioned ancestor-or-self of
  // `node` (painted with its flow subtree). Flow content paints beneath every
  // positioned layer at z-index 0 or above.
  const common = theirs.find(context => own.includes(context));
  if (common === undefined) {
    return false;
  }
  const ours = own[own.indexOf(common) - 1];
  const childContext = theirs[theirs.indexOf(common) - 1];
  const participant = childContext ?? positionedWithin(node, common, styleOf);
  if (ours === undefined || participant === undefined) {
    return false;
  }
  const theirLevel = zIndex(participant, styleOf) ?? 0;
  const ourLevel = zIndex(ours, styleOf) ?? 0;
  return (
    theirLevel > ourLevel ||
    (theirLevel === ourLevel && (ours.compareDocumentPosition(participant) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0)
  );
}

type ClipBounds = Pick<DOMRectReadOnly, 'left' | 'top' | 'right' | 'bottom'>;

function hasVisibleProductAncestors(product: Element): boolean {
  for (let node: Element | null = product; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (
      style.display === 'none' ||
      style.visibility !== 'visible' ||
      Number(style.opacity) !== 1 ||
      (style.transform !== 'none' && !TRANSLATION.test(style.transform)) ||
      style.contentVisibility === 'hidden'
    ) {
      return false;
    }
  }
  return true;
}

function viewportClip(
  rect: DOMRectReadOnly,
  base: DOMRectReadOnly,
  { visual, indicator }: { visual: VisualViewport | null; indicator: HTMLElement },
): ClipBounds {
  const viewportLeft = visual?.offsetLeft ?? 0;
  const viewportTop = visual?.offsetTop ?? 0;
  return {
    left: Math.max(rect.left, base.left, viewportLeft),
    top: Math.max(rect.top, base.top, viewportTop),
    right: Math.min(rect.right, base.right, viewportLeft + (visual?.width ?? innerWidth)),
    bottom: Math.min(
      rect.bottom,
      base.bottom,
      viewportTop + (visual?.height ?? innerHeight),
      indicator.getBoundingClientRect().top,
    ),
  };
}

function isExternalOccluder(node: Element, compositor: Element, indicator: Element): boolean {
  return (
    node.isConnected &&
    node !== compositor &&
    !node.contains(compositor) &&
    !compositor.contains(node) &&
    !indicator.contains(node) &&
    node !== indicator
  );
}

function overlapsClip(box: DOMRectReadOnly, clip: ClipBounds): boolean {
  return !(
    !box.width ||
    !box.height ||
    box.left >= clip.right ||
    box.right <= clip.left ||
    box.top >= clip.bottom ||
    box.bottom <= clip.top
  );
}

export type CallingPermissionSetting = {
  productId: string;
  network: string;
  account: string;
  status: PermissionAuthorizationStatus;
  revoke(): Promise<void>;
};

type MediaDecision = 'dismissed' | 'denied' | 'granted';

/** One call or capture request; the host acts on the answer without revealing how it owns capture. */
export function getMediaConsentView(
  label: string,
  action: 'Calling' | 'Camera' | 'Microphone',
): ModalView<MediaDecision> {
  return {
    title:
      action === 'Calling'
        ? 'Allow calls from this app?'
        : action === 'Camera'
          ? 'Use your camera for this call?'
          : 'Use your microphone for this call?',
    fields: [{ label: 'App', value: label }],
    ...(action === 'Calling'
      ? { notice: 'The browser handles calls and keeps your camera and microphone private from the app.' }
      : {}),
    buttons: [
      { label: 'Not now', variant: 'cancel', result: 'dismissed' },
      { label: 'Don’t allow', variant: 'cancel', result: 'denied' },
      { label: 'Allow', variant: 'primary', result: 'granted' },
    ],
    dismissOnBackdrop: true,
    dismissResult: 'dismissed',
  };
}

export type BrowserMediaHost = {
  platform: Required<MediaPlatform>;
  bindProvider(provider: PermissionProvider): void;
  observeStorage(key: CoreStorageKey): void;
  authChanged(state: AuthState): void;
  attach(frame: HTMLIFrameElement, mount: HTMLElement): void;
  callingSettings(): Promise<CallingPermissionSetting[]>;
  dispose(): void;
  openWorker(productId: ProductId): BrowserMediaHost | undefined;
};

export type MediaConnection = Pick<
  BrowserMediaHost,
  'platform' | 'authChanged' | 'observeStorage' | 'bindProvider' | 'dispose'
>;
const mediaHosts = new Map<string, Set<BrowserMediaHost>>();

export function mediaOwnsCapture(label: string): boolean {
  return (mediaHosts.get(label)?.size ?? 0) > 0;
}

export async function callingPermissionSettings(label: string): Promise<CallingPermissionSetting[]> {
  const hosts = [...(mediaHosts.get(label) ?? [])];
  return (await Promise.all(hosts.map(host => host.callingSettings()))).flat();
}

/** Same-origin shell route that mints TURN credentials (nginx/snippets/dotli-media-turn.conf). */
export const MEDIA_TURN_PATH = '/__dotli-media/turn';

/** Credential lifetime in seconds, announced by the TURN route. */
const MEDIA_TURN_TTL_HEADER = 'Dotli-Media-Turn-Ttl';

function isMediaTurnUrl(value: unknown): value is string {
  if (typeof value !== 'string' || /\s/.test(value)) {
    return false;
  }
  // TURN URIs have no authority prefix, userinfo, path or fragment.
  const match =
    /^turns?:((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.?|\[[0-9a-f:.]+\])(?::([0-9]+))?(?:\?transport=(?:udp|tcp))?$/i.exec(
      value,
    );
  if (match?.[1] === undefined) {
    return false;
  }
  const port = match[2] === undefined ? undefined : Number(match[2]);
  // Port 53 relays collide with DNS filtering.
  if (port !== undefined && (port < 1 || port > 65535 || port === 53)) {
    return false;
  }
  try {
    // Validate IP literals too, rather than accepting malformed IPv6 brackets.
    new URL(`http://${match[1]}`);
    return true;
  } catch {
    return false;
  }
}

/**
 * Converts Cloudflare's `credentials/generate` response into optional TURN
 * servers: credentialed `turn:`/`turns:` URLs off port 53. This credential
 * endpoint does not configure STUN or the host's ICE transport policy. Accepts
 * both the array and the older single-object `iceServers` shapes.
 */
export function toMediaIceServers(response: unknown): RTCIceServer[] {
  const raw = (response as { iceServers?: unknown } | null)?.iceServers;
  const entries: unknown[] = Array.isArray(raw) ? raw : raw === undefined || raw === null ? [] : [raw];
  return entries.flatMap((entry): RTCIceServer[] => {
    if (typeof entry !== 'object' || entry === null) {
      return [];
    }
    const { urls, username, credential } = entry as Record<string, unknown>;
    if (typeof username !== 'string' || username === '' || typeof credential !== 'string' || credential === '') {
      return [];
    }
    const list = (typeof urls === 'string' ? [urls] : Array.isArray(urls) ? urls : []).filter(isMediaTurnUrl);
    return list.length === 0 ? [] : [{ urls: list, username, credential }];
  });
}

/**
 * TURN relays for the host Media backend, minted by the shell origin's
 * {@link MEDIA_TURN_PATH} route (the Cloudflare API token stays on the
 * server). Credentials are reused for the first two thirds of their announced
 * lifetime: a Cloudflare allocation ends when its credential expires, so a call
 * started from cached credentials keeps its relay for at least the last third.
 * Concurrent peers share one request. A failed, unconfigured (503) or relay-less
 * answer supplies no optional relays, allowing direct ICE setup to continue.
 * The backend limits each peer's optional wait to two seconds without cancelling
 * this shared request. Acquisition, including the response body, has its own
 * fifteen-second deadline; a late answer warms the cache for subsequent peers.
 */
export function mediaTurnIceServers(
  options: { fetch?: typeof fetch; now?: () => number; url?: string } = {},
): () => Promise<RTCIceServer[]> {
  const fetchImpl = options.fetch ?? ((input, init) => fetch(input, init));
  const now = options.now ?? Date.now;
  let cached: { servers: RTCIceServer[]; reuseUntil: number } | undefined;
  let pending: Promise<RTCIceServer[]> | undefined;
  async function mint(): Promise<RTCIceServer[]> {
    const requestedAt = now();
    const fail = (reason: string): RTCIceServer[] => {
      log.warn('[media]', `Media:TurnUnavailable: ${MEDIA_TURN_PATH} ${reason}. Continuing without TURN.`);
      return [];
    };
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      controller.abort(new DOMException('Timed out', 'TimeoutError'));
    }, 15_000);
    try {
      let response: Response;
      try {
        response = await fetchImpl(options.url ?? new URL(MEDIA_TURN_PATH, location.origin).href, {
          method: 'GET',
          credentials: 'same-origin',
          cache: 'no-store',
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });
      } catch {
        return fail('is unreachable');
      }
      if (!response.ok) {
        return fail(`answered HTTP ${String(response.status)}`);
      }
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        return fail('answered invalid JSON');
      }
      const servers = toMediaIceServers(body);
      if (servers.length === 0) {
        return fail('returned no credentialed turn:/turns: relay');
      }
      const ttl = Number(response.headers.get(MEDIA_TURN_TTL_HEADER));
      cached = { servers, reuseUntil: Number.isFinite(ttl) && ttl > 0 ? requestedAt + (ttl * 1000 * 2) / 3 : 0 };
      return servers;
    } finally {
      clearTimeout(timeout);
    }
  }
  return async () => {
    if (cached !== undefined && now() < cached.reuseUntil) {
      return cached.servers;
    }
    pending ??= mint().finally(() => {
      pending = undefined;
    });
    return pending;
  };
}

/** One credential cache per shell document, shared by its Media hosts. */
let shellTurnIceServers: (() => Promise<RTCIceServer[]>) | undefined;

/** Host-only adapter for an authenticated, cross-origin product execution. */
export function createMediaHost(options: {
  label: string;
  productId: ProductId;
  origin: string;
  coordinator: BlockingModalCoordinator;
  worker?: true;
  /** Supplied only by trusted host facilities, never product metadata/requests. */
  iceServers?: readonly RTCIceServer[] | ((runtimeId: bigint) => Promise<readonly RTCIceServer[]>);
}): BrowserMediaHost {
  const { productId, label } = options;
  if (new URL(options.origin).origin !== options.origin || options.origin === location.origin) {
    throw new Error('Media:UnsafeContainer');
  }
  // ICE configuration belongs to trusted host facilities, never products.
  // TURN is optional. Direct connectivity remains available without relays.
  const iceServers = options.iceServers ?? (shellTurnIceServers ??= mediaTurnIceServers());
  const indicator = document.createElement('div');
  indicator.className = 'host-media-indicator';
  indicator.setAttribute('aria-label', `${productId} trusted call controls`);
  indicator.style.cssText =
    'position:fixed;bottom:0;left:0;right:0;z-index:4000;isolation:isolate;pointer-events:auto;background:var(--chrome-solid);color:var(--chrome-text);max-height:40dvh;overflow:auto;';
  document.body.append(indicator);

  let disposed = false;
  let frame: HTMLIFrameElement | null = null;
  let mount: HTMLElement | null = null;
  let expectedSrc = '';
  let provider: PermissionProvider | undefined;
  let authIdentity: string | undefined;
  let authorityEpoch = 0;
  let runtimeId: bigint | undefined;
  let removeFrameListeners: (() => void) | undefined;
  const scopes = new Set<BlockingModalScope>();
  const workers = new Set<BrowserMediaHost>();
  const calling = new Map<string, CallingRequest>();
  let occluders: Element[] = [];
  const hex = (value: Uint8Array): string =>
    `0x${Array.from(value, byte => byte.toString(16).padStart(2, '0')).join('')}`;
  function authorize(product: ProductContext, id?: bigint): void {
    if (
      disposed ||
      product.productId !== productId ||
      product.executionKind !== (options.worker === true ? 'Worker' : 'App') ||
      (id !== undefined && runtimeId !== id)
    ) {
      throw new Error('Media:RuntimeMismatch');
    }
  }
  function observeCalling(request: CallingRequest): void {
    if (disposed || request.value.network.length !== 32 || request.value.account.length !== 32) {
      return;
    }
    const key = `${hex(request.value.network)}:${hex(request.value.account)}`;
    if (!calling.has(key)) {
      calling.set(key, {
        tag: 'Calling',
        value: { network: request.value.network.slice(), account: request.value.account.slice() },
      });
      window.dispatchEvent(new CustomEvent('dotli:permission-changed', { detail: { label } }));
    }
  }
  function isolated(element: Element, id: bigint): boolean {
    // Product DOM is cross-origin, with host capture/fullscreen/top navigation
    // and popups blocked for this entire execution. Host peers, tracks, media
    // elements and private callback values never enter its DOM or message port.
    // Independent product RTC cannot obtain those host-owned objects.
    return (
      !disposed &&
      id === runtimeId &&
      element === frame &&
      frame.src === expectedSrc &&
      new URL(frame.src).origin === options.origin &&
      frame.parentElement === mount &&
      frame.sandbox.value === PROTECTED_MEDIA_SANDBOX &&
      !frame.allowFullscreen
    );
  }
  // A rectangular media plane cannot leave holes for host UI that paints below it.
  function hasOccluders(compositor: Element, clip: ClipBounds): boolean {
    const styles = new Map<Element, CSSStyleDeclaration>();
    const styleOf = (element: Element): CSSStyleDeclaration => {
      let style = styles.get(element);
      if (style === undefined) {
        style = getComputedStyle(element);
        styles.set(element, style);
      }
      return style;
    };
    for (const node of occluders) {
      // Check geometry before computing styles. This runs on every animation frame.
      if (!isExternalOccluder(node, compositor, indicator) || !overlapsClip(node.getBoundingClientRect(), clip)) {
        continue;
      }
      const style = styleOf(node);
      if (
        style.display !== 'none' &&
        style.visibility === 'visible' &&
        Number(style.opacity) !== 0 &&
        !paintsAbove(node, compositor, styleOf)
      ) {
        return true;
      }
    }
    return false;
  }

  function measure(product: Element, compositor: Element): BrowserMediaGeometry | undefined {
    const rect = product.getBoundingClientRect();
    const base = compositor.getBoundingClientRect();
    const width = product.clientWidth;
    const height = product.clientHeight;
    if (!width || !height || !rect.width || !rect.height) {
      return undefined;
    }
    const scale = rect.width / width;
    if (Math.abs(rect.height / height - scale) > 0.001 || !hasVisibleProductAncestors(product)) {
      return undefined;
    }
    const visual = window.visualViewport;
    const clip = viewportClip(rect, base, { visual, indicator });
    if (hasOccluders(compositor, clip)) {
      return undefined;
    }
    const { left, top, right, bottom } = clip;
    return {
      left: rect.left - base.left + compositor.scrollLeft,
      top: rect.top - base.top + compositor.scrollTop,
      width,
      height,
      scale,
      deviceScale: devicePixelRatio * (visual?.scale ?? 1) * scale,
      clip: {
        x: (left - rect.left) / scale,
        y: (top - rect.top) / scale,
        width: Math.max(0, right - left) / scale,
        height: Math.max(0, bottom - top) / scale,
      },
      visible: document.visibilityState === 'visible',
    };
  }
  const backend = createBrowserMediaBackend({
    window,
    document,
    productId,
    indicatorMount: indicator,
    getProductElement: id => (id === runtimeId && frame?.isConnected === true ? frame : null),
    getCompositorMount: id => (id === runtimeId && mount?.isConnected === true ? mount : null),
    isProductIsolated: isolated,
    measureViewport: measure,
    iceServers,
    async requestConsent(request, context) {
      if (disposed || context.productId !== productId || context.runtimeId !== runtimeId || context.signal.aborted) {
        throw toBlockingModalAbortError();
      }
      if (request.tag === 'Calling') {
        observeCalling(request);
      }
      const scope = options.coordinator.createScope();
      scopes.add(scope);
      const abort = (): void => {
        scope.dispose('Media operation cancelled');
      };
      context.signal.addEventListener('abort', abort, { once: true });
      try {
        const { result } = await scope.enqueue(signal =>
          modals.open(getMediaConsentView(label, request.tag), { signal }),
        );
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- disposal and cancellation happen while the modal awaits.
        if (disposed || context.signal.aborted || context.runtimeId !== runtimeId || result === 'dismissed') {
          throw toBlockingModalAbortError();
        }
        return result === 'granted';
      } finally {
        context.signal.removeEventListener('abort', abort);
        scope.dispose();
        scopes.delete(scope);
      }
    },
  });
  const refresh = (): void => {
    if (runtimeId !== undefined && !disposed) {
      backend.refreshViewport(runtimeId);
    }
  };
  const observer = new MutationObserver(records => {
    // The compositor's own geometry is host layout; changes inside it are not.
    if (
      records.every(
        record =>
          (record.target !== mount && mount?.contains(record.target) === true) || indicator.contains(record.target),
      )
    ) {
      return;
    }
    occluders = [...document.querySelectorAll('body *')];
    refresh();
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'style', 'hidden', 'open'],
  });
  occluders = [...document.querySelectorAll('body *')];
  window.addEventListener('scroll', refresh, true);
  window.addEventListener('resize', refresh);
  window.visualViewport?.addEventListener('resize', refresh);
  window.visualViewport?.addEventListener('scroll', refresh);
  // Topbar auto-hide slides the compositor; settle on the final position.
  window.addEventListener('transitionend', refresh, true);
  const platform: Required<MediaPlatform> = {
    mediaBackendCapabilities(product) {
      authorize(product);
      return backend.mediaBackendCapabilities(product);
    },
    mediaBackendEvents(product, id) {
      authorize(product);
      if (runtimeId !== undefined && runtimeId !== id) {
        throw new Error('Media:RuntimeMismatch');
      }
      const first = runtimeId === undefined;
      const events = backend.mediaBackendEvents(product, id);
      runtimeId = id; // Only the trusted worker/core callback can supply this id.
      if (first && frame?.isConnected === true) {
        backend.attach(id);
      }
      return events;
    },
    async mediaBackendCommand(product, id, command) {
      if (command.tag === 'CloseRuntime' && !disposed && product.productId === productId) {
        const result = await backend.mediaBackendCommand(product, id, command);
        if (id === runtimeId) {
          runtimeId = undefined;
        }
        return result;
      }
      authorize(product, id);
      return backend.mediaBackendCommand(product, id, command);
    },
  };
  const host: BrowserMediaHost = {
    platform,
    bindProvider(value: PermissionProvider) {
      provider = value;
    },
    observeStorage(key: CoreStorageKey) {
      if (
        key.tag === 'PermissionAuthorization' &&
        key.value.scope === productId &&
        key.value.request.tag === 'Calling'
      ) {
        observeCalling(key.value.request);
      }
    },
    authChanged(state: AuthState) {
      if (disposed) {
        return;
      }
      const identity =
        state.tag === 'Connected' ? `${state.value.publicKey}:${state.value.identityAccountId ?? ''}` : undefined;
      if (authIdentity !== undefined && identity !== authIdentity) {
        authorityEpoch += 1;
        // The core authority watcher fences operations, stops sessions and
        // replaces signaling while retaining this product runtime's backend id.
        // An identity change must not manufacture a persisted permission denial.
        for (const scope of scopes) {
          scope.dispose('Media authority changed');
        }
        calling.clear();
        window.dispatchEvent(new CustomEvent('dotli:permission-changed', { detail: { label } }));
      }
      authIdentity = identity;
    },
    attach(element: HTMLIFrameElement, parent: HTMLElement) {
      if (disposed || frame !== null || new URL(element.src).origin !== options.origin) {
        throw new Error('Media:UnsafeContainer');
      }
      frame = element;
      mount = parent;
      expectedSrc = element.src;
      let loaded = false;
      const load = (): void => {
        if (loaded && runtimeId !== undefined) {
          host.dispose();
          return;
        }
        loaded = true;
        if (runtimeId !== undefined) {
          backend.attach(runtimeId);
        }
      };
      element.addEventListener('load', load);
      removeFrameListeners = () => {
        element.removeEventListener('load', load);
      };
      if (runtimeId !== undefined && element.isConnected) {
        backend.attach(runtimeId);
      }
    },
    async callingSettings() {
      const current = provider;
      const epoch = authorityEpoch;
      if (disposed || !current) {
        return [];
      }
      const result = await Promise.all(
        [...calling.values()].map(async request => ({
          productId,
          network: hex(request.value.network),
          account: hex(request.value.account),
          status: await current.getPermissionAuthorizationStatus(request),
          async revoke() {
            if (disposed || provider !== current || authorityEpoch !== epoch) {
              throw new Error('Media:RuntimeClosed');
            }
            await current.setPermissionAuthorizationStatus(request, 'NotDetermined');
            window.dispatchEvent(new CustomEvent('dotli:permission-changed', { detail: { label } }));
          },
        })),
      );
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- disposal can happen while statuses load.
      return disposed || provider !== current || authorityEpoch !== epoch ? [] : result;
    },
    openWorker(id) {
      if (options.worker === true || disposed || id !== productId || frame?.isConnected !== true || mount === null) {
        return;
      }
      const child = createMediaHost({ ...options, worker: true });
      child.attach(frame, mount);
      workers.add(child);
      return {
        ...child,
        dispose() {
          workers.delete(child);
          child.dispose();
        },
      };
    },
    dispose() {
      if (disposed) {
        return;
      }
      disposed = true;
      for (const scope of scopes) {
        scope.dispose('Media runtime closed');
      }
      scopes.clear();
      for (const worker of workers) {
        worker.dispose();
      }
      workers.clear();
      backend.dispose();
      observer.disconnect();
      removeFrameListeners?.();
      window.removeEventListener('pagehide', disposeOnPageHide);
      window.removeEventListener('scroll', refresh, true);
      window.removeEventListener('resize', refresh);
      window.visualViewport?.removeEventListener('resize', refresh);
      window.visualViewport?.removeEventListener('scroll', refresh);
      window.removeEventListener('transitionend', refresh, true);
      indicator.remove();
      calling.clear();
      provider = undefined;
      frame = null;
      mount = null;
      mediaHosts.get(label)?.delete(host);
      if ((mediaHosts.get(label)?.size ?? 0) === 0) {
        mediaHosts.delete(label);
      }
    },
  };
  const disposeOnPageHide = (): void => {
    host.dispose();
  };
  window.addEventListener('pagehide', disposeOnPageHide);
  const hosts = mediaHosts.get(label) ?? new Set<BrowserMediaHost>();
  hosts.add(host);
  mediaHosts.set(label, hosts);
  return host;
}

/** A worker has no display of its own; serve it only through its app's current protected container. */
export function createWorkerMediaConnection(label: string, productId: ProductId): MediaConnection {
  let host: BrowserMediaHost | undefined;
  let provider: PermissionProvider | undefined;
  let auth: AuthState | undefined;
  let disposed = false;
  function resolveHost(): BrowserMediaHost | undefined {
    if (disposed || host !== undefined) {
      return disposed ? undefined : host;
    }
    for (const parent of mediaHosts.get(label) ?? []) {
      host = parent.openWorker(productId);
      if (host !== undefined) {
        if (provider !== undefined) {
          host.bindProvider(provider);
        }
        if (auth !== undefined) {
          host.authChanged(auth);
        }
        break;
      }
    }
    return host;
  }
  return {
    platform: {
      mediaBackendCapabilities(product) {
        return (
          resolveHost()?.platform.mediaBackendCapabilities(product) ??
          Promise.resolve({
            supported: false,
            maxSessions: 0,
            maxRemoteParticipants: 0,
            maxSurfacesPerSession: 0,
          })
        );
      },
      mediaBackendEvents(product, id) {
        if (host === undefined) {
          throw new Error('Media:UnsafeContainer');
        }
        return host.platform.mediaBackendEvents(product, id);
      },
      mediaBackendCommand(product, id, command) {
        return (
          host?.platform.mediaBackendCommand(product, id, command) ?? Promise.reject(new Error('Media:UnsafeContainer'))
        );
      },
    },
    authChanged(state) {
      auth = state;
      host?.authChanged(state);
    },
    observeStorage(key) {
      host?.observeStorage(key);
    },
    bindProvider(value) {
      provider = value;
      host?.bindProvider(value);
    },
    dispose() {
      disposed = true;
      host?.dispose();
      host = undefined;
      provider = undefined;
      auth = undefined;
    },
  };
}
