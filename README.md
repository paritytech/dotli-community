> [!WARNING] The following is a prototype, reference implementation, and proof-of-concept. This open source code is
> provided for research, experimentation, and developer education only. This code has not been audited, is actively
> experimental, and may contain bugs, vulnerabilities, or incomplete features. Use at your own risk.

<div align="center">

# dotli

[![Website](https://img.shields.io/badge/paseo.li-online-blue?style=flat-square)](https://paseo.li)
[![License](https://img.shields.io/badge/license-AGPL--3.0-blue?style=flat-square)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/typescript-strict-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org)
[![Polkadot](https://img.shields.io/badge/polkadot-ecosystem-E6007A?style=flat-square&logo=polkadot)](https://polkadot.com)

A decentralized web browser that runs in your browser. Visit any Polkadot application with fully trustless, client-side
resolution, with no servers in the loop.

[Website](https://paseo.li) | [Report an Issue](https://github.com/paritytech/dotli-community/issues)

</div>

---

## How it works

The `.dot` name is the subdomain: `host-playground.paseo.li` opens `host-playground.dot`. The root `paseo.li` is a
landing page with search and recent apps. You also log in there.

```mermaid
flowchart LR
  host["name.paseo.li: host build<br/>topbar, dotNS resolution, smoldot, bridge"]
  app["name.app.paseo.li: app build<br/>content fetch, render"]
  content["bitswap or IPFS gateway"]
  host -- "sends the verified app contract to the sandbox after it authenticates the parent" --> app
  app -- fetches --> content
```

1. **Resolve:** an in-browser [smoldot](https://github.com/paritytech/smoldot) light client reads the name's CID from
   the dotNS contracts on Asset Hub Paseo.
2. **Fetch:** the app origin loads the content from the
   [Bulletin Chain](https://github.com/paritytech/polkadot-bulletin-chain) by bitswap or an IPFS gateway.
3. **Render:** the app runs in a sandboxed iframe. The TrUAPI bridge gives it accounts and signing. It also gives it
   chain connections and scoped storage.

```mermaid
sequenceDiagram
  participant Host as host-playground.paseo.li
  participant App as host-playground.app.paseo.li
  Host->>Host: smoldot resolves dotNS to an IPFS CID
  Host->>App: answers the sandbox's request for the app contract
  App->>App: fetches content via smoldot bitswap_v1_get or an IPFS gateway
  App->>App: renders the dApp in a sandboxed iframe with the container bridge
```

Key decisions:

- **One origin per product** (`<label>.app.paseo.li`), so products are isolated from each other.
- **Multi-file apps** are CAR archives, served by a Service Worker as a virtual file system.
- **One TrUAPI bridge per product frame.** The app context replaces its own document with the dApp, so there is no extra
  iframe level. Iframes the dApp nests are opaque to the host and share the product's core.
- **Repeat web visits** render from the IndexedDB cache and re-resolve in the background. A changed CID shows **New
  version available**. App v2 rechecks the executable record before selecting a runtime.
- **The topbar shield** is green when the light client verified the page, orange when an RPC provider or gateway served
  it.

What it is not:

- **Not a wallet.** Per-app keys are derived on demand. Polkadot App signs.
- **No backends.** No RPC servers. No pinning or hosting.
- **Not production-hardened.** See [Security](#security).

## PolkaVM apps

A verified App v2 record can declare either an HTML entrypoint or a PolkaVM application using runtime ABI 1. The host
sends the verified executable manifest and matching content reference over the authenticated sandbox handshake, not in
the URL. The sandbox verifies the archive and launches its declared runtime. A native launch never executes the
package's HTML. It translates the program to WebAssembly in a worker, with a bounded interpreter fallback. Native apps
are opt-in on `dot.li` and on by default on test sites. The **Native apps** switch applies the next time an app opens.

The runtime supports framebuffer, Tri2D and WebGPU, along with keyboard, pointer, touch, motion, audio and file input.
Supported games expose virtual controls on touch devices. Interrupted contacts release their controls without disturbing
live keyboard, mouse or pen input. The host relays safe-area and keyboard insets to the current frame. Clipboard and
camera operations stay on the host. The guest receives a scanned item, not the camera feed. Neither the guest ABI nor
the sandbox contract replaces the matched TrUAPI wire SDK.

Apps register their file handlers at runtime. **Open file** and drag-and-drop appear only when an active registration
accepts a file. Approved files stay on the device. A restart requested by the runtime keeps the selected file within the
iframe. A fresh TrUAPI port gets its own execution without replacing the iframe or carrying over temporary grants.
**Return to launcher** reopens the original archive. Imported files and app bytes are not attached to error reports.

`scripts/polkavm-runtime.lock.json` records the pinned distribution and checksums. Runtime files served under
`/polkavm-runtime/` match `@parity/polkavm-browser-runtime` 0.3.2-rc.9, including the distribution's license and
notices. Worker and Wasm URLs carry the asset hashes, and translation cache keys include the translator revision. The
TrUAPI client and host are pinned separately in `vendor/truapi-host.lock.json`.

For local qualification, first install Playwright's Chromium and the pinned Rust/LLVM toolchain, then run:

```bash
npm run prepare:polkavm-qualification
VITE_NETWORKS=paseo-next-v2,previewnet VITE_APP_DEBUG=true npm run build
npm run test:polkavm-qualification
```

Preparation builds the exact guest source pinned by
`apps/host/tests/functional/fixtures/polkavm/qualification.lock.json`. Use `-- --source <clean-checkout>` to point it at
a local copy of the same revision. The headed suite exercises the real SDK handshake and storage, rendering and audio,
file consent, restart, foreground recovery and teardown. It does not qualify cartridge-save isolation or native hosts.
The Doom performance gate samples presented frames over 30 seconds against the guest's 35-tic cadence rather than the
debug panel's instantaneous FPS.

More:

- [resolution design](docs/resolution-design.md)
- [chain connections](docs/chain-connections.md)
- the README in each app and package

## TrUAPI bridge

Apps talk to dotli over postMessage. Handlers:

- `accountGet`
- `getLegacyAccounts`
- `signPayload`
- `signRaw`
- `chainConnection`
- `localStorageRead/Write/Clear`
- `navigateTo`
- `featureSupported`
- `connectionStatus`
- `chat.*`

**Product chat:** a product that declares `includes.chat` in its `worker.<label>.<tld>` manifest gets a chat panel in
the topbar. Chat needs a login. Messages stay on the device.

### Native Chat

Native Chat runs with the local signer. When Polkadot App holds the session, the phone holds its Chat data and contacts.
The browser stores its own private Chat records in the protocol frame's database, not the app's storage. Records are
encrypted. Attachment source blobs are private to the host but are not encrypted at rest.

One tab can hold Chat custody at a time. If another tab already holds it, Chat is unavailable there without interrupting
the other app features. Closing an app connection closes its picker and prompts but leaves receiving active while the
page's core remains open. The picker shares only the chosen contact. Each payment needs a separate review, even if the
app already has access to the Chat identity.

The signed-out `echat` smoke cancels a host prompt, retries, and checks the guest redraws and resizes. A demand-driven
guest can redraw before the host response is observed and does not need to publish frames while idle.

This layer's matched Chat artifacts are recorded in `vendor/truapi-host.lock.json`. See the
[Chat qualification guide](DEPLOYMENT.md#qualify-and-deploy-chat-on-paseofy) before publishing.

### Protected browser Media

The bridge installs `@parity/truapi-host/web`'s `createBrowserMediaBackend` for each cross-origin HTML and PolkaVM app
connection. A worker can use Media only while its own app has a protected frame. The Media service (prototype wire
trait 218) needs the matching vendored client, host callbacks, worker bridge and WASM from the native Media layer.
Updating a single vendored file is unsafe.

A protected product iframe has no camera, microphone, display-capture, fullscreen or picture-in-picture permission and
no popups or top navigation. Its other device grants still apply. Capture grants authorize the trusted host, not raw
iframe capture: a raw camera or microphone request fails with an error rather than a denial, so it never records a
durable device denial that would block host Media. Host video planes are siblings of the product inside an isolated
compositor that takes the frame's layout. Neither product DOM/canvas readback nor the product's own RTC connections
reach host tracks, peers, SDP, ICE or decoded pictures. Host UI that paints above the compositor's stacking context
(toasts, popovers, modals) covers the planes while pictures keep rendering. Any other visible host element over the
product, or one whose stacking order cannot be established, blanks them. Viewport edges and the call bar clip the
planes, scaled, rotated or skewed layouts blank them, and the call, screen-picker, audio-resume and end-call controls
stay above the product.

Calling consent shows the exact product, sr25519 account and network genesis. Each prompt is cancelled with its
operation, never reloads the product, and persists nothing in browser UI code: the core owns scoped authorization. The
permissions menu lists the Calling scopes the core used and revokes them. Withdrawing Calling, microphone or camera
authority ends active calls. Runtime replacement, navigation, identity changes and teardown fence pending consent and
capture.

Core storage implements exact-byte compare-exchange. Browser slots serialize per physical slot on cross-document Web
Locks, the shared auth session on its protocol-origin slot lock, and test-wallet custody in the protocol frame's custody
lock. An explicit policy change queues its scoped notification with the successful commit. Unanswered Ask initialization
stays silent. Cores sharing that storage refresh authorization through a host-private, acknowledged BroadcastChannel,
and the settings setter returns only after that fan-out. Plain non-permission slots still work without Web Locks.
Permission reads, writes and the one-time removal of legacy Calling grants fail closed without coordinated storage.

Products needing legacy raw capture can select **Let this app handle capture** in the permissions menu. This ends
protected calls and reloads into an execution where Media is unsupported and existing device grants govern raw capture.
**Keep capture private** reloads back. The choice is execution-local, not a remembered consent. Same-origin frames never
advertise Media.

The host Media backend supports direct ICE connectivity with optional TURN fallback. Peer hosts can learn each other's
network addresses. Products never receive SDP, ICE candidates, IP addresses or transport statistics, and never supply
ICE settings. When a call opens a peer, the shell fetches short-lived Cloudflare TURN credentials from its own origin at
`/__dotli-media/turn` (`nginx/snippets/dotli-media-turn.conf`). The Cloudflare API token stays on the server. Only
credentialed, valid `turn:`/`turns:` URLs off port 53 are used from that endpoint. Credentials are reused for two thirds
of their 12-hour lifetime, so a call keeps its relay for at least four hours. Each peer waits at most two seconds for
optional relays before continuing direct setup. The shared credential request, including the response body, can finish
within its own fifteen-second deadline and cache a late answer for later peers without refetching. A failed,
unconfigured (503), malformed or relay-less response continues setup without TURN, and the next peer retries. Networks
that require a relay still need working TURN. The local dev and preview servers do not serve the route. See
[DEPLOYMENT.md](DEPLOYMENT.md#media-turn-credentials).

Calls find the callee's endpoint through its signed advertisement in the People chain's Statement Store. The light
client (smoldot, `@parity/truapi-provider` 0.3.1) answers a statement subscription with no stored statements, only later
gossip, so on the light client backends the host TEMPORARILY sends these advertisement lookups, and nothing else, to the
People chain's trusted RPC node (`apps/host/src/features/productRuntime/callbacks/media-advertisement-lookup.ts`). The
core opens a separate connection per lookup and marks its requests with the id prefix
`truapi:media-advertisement-lookup:`. Only statement subscribe/unsubscribe requests carrying it leave the light client.
Chat, product statement subscriptions, live call signaling and the chain itself stay on the light client. **Privacy:**
the RPC operator sees which callee advertisement topics are looked up and when (the topic derives from the callee's
account and product), and can withhold advertisements. It cannot forge one, since the core verifies each statement proof
and advertisement signature. Remove the module and its single use in `createChainConnect.ts` once the light client
serves stored statements. On Trusted Providers every request already uses RPC.

## Development

### Prerequisites

- **Node 26** (see `.nvmrc`, 26.3+ or 24.16+) and **npm 11.16+**.
- **No funded account** is needed to browse. Polkadot App is needed only to log in and sign.
- **Network:** Paseo testnet by default. Edit `packages/config` for another chain.
- **Tooling:** npm workspaces and [Turborepo](https://turbo.build).

### Run it

```bash
nvm use                  # or any Node 26 install
npm install -g npm@latest
npm install
export VITE_NETWORKS=paseo-next-v2,previewnet
npm run dev              # Dev servers with hot reload on https://localhost:4001
npm run preview          # Production build served on localhost:5173, as the Playwright suites use it
HOST=0.0.0.0 npm run preview   # The same, reachable from a phone on the LAN
```

| Port | Server (`npm run dev`)                         |
| ---- | ---------------------------------------------- |
| 4001 | Shell                                          |
| 4002 | Sandbox (`*.app.localhost`)                    |
| 4003 | Protocol iframe, proxied by the shell at `/p/` |

- **Local apps:** `host-playground.localhost:4001` (dev) or `:5173` (preview) opens `host-playground.dot`.
- **Production behaviour:** test it with `npm run preview`.
- **HTTPS:** the first `npm run dev` installs an [mkcert](https://github.com/FiloSottile/mkcert) certificate for
  `*.localhost` and `*.local.host`. It asks for your password once. Preview stays on http.
- **Safari sign-in:** use `https://browse.local.host:4001`. Safari needs https for it. Only dev builds trust
  `local.host`.

### Scripts

| Command                                  | Purpose                                                                           |
| ---------------------------------------- | --------------------------------------------------------------------------------- |
| `npm run link:truapi`                    | Use a local truapi checkout (set `TRUAPI_REPO` if not under `truapi/hosts/dotli`) |
| `npm run unlink:truapi`                  | Back to the versions in `package-lock.json`                                       |
| `npm run preview:debug`                  | Preview with `VITE_APP_DEBUG=true`                                                |
| `npm run build:prod`                     | Production build of both apps                                                     |
| `npm run test:functional`                | Build with the test env, then run the host functional suite                       |
| `npm run check:polkavm-runtime`          | Verify the pinned runtime assets                                                  |
| `npm run sync:polkavm-runtime`           | Synchronize the checked-in runtime assets from the pinned distribution            |
| `node scripts/updatePublicSuffixList.ts` | Refresh the Public Suffix List shipped with each release                          |

### Host-playground E2E

`npm run test:e2e:local` runs the CI host-product suite against a local product checkout. It pairs a headless signer
that auto-signs.

It needs the product at `../host-playground` and `SIGNING_HOST_BIN` pointing to a `truapi-host` CLI built from the
`upstreamRevision` in `vendor/truapi-host.lock.json`, so the product, browser host and CLI use the same wire.

| Env var                | Purpose                                                                                       |
| ---------------------- | --------------------------------------------------------------------------------------------- |
| `E2E_ORIGIN`           | A deployed dot.li to test instead of a local build, such as `https://paseo.li`                |
| `E2E_PRODUCT_REPO`     | Product checkout path                                                                         |
| `E2E_PRODUCT_URL`      | Product server URL (default `http://localhost:5199`)                                          |
| `E2E_CHAIN_BACKEND`    | Chain backend (default `rpc-gateway`)                                                         |
| `SIGNING_HOST_BIN`     | A local `truapi-host` binary instead of the installed one                                     |
| `SIGNING_HOST_NETWORK` | The network the signer attests on, the host's default (`test:e2e:local` sets `paseo-next-v2`) |

The first run registers a test account on the network and can take a few minutes. Later runs reuse it from
`apps/host/tests/e2e/.auth/signing-host`.

With `E2E_ORIGIN` set, `npm run test:e2e` from `apps/host` needs no build and starts no server.

### Releases

- **Deploy:** pushing a `vX.Y.Z` tag runs the Tests suite on it, then deploys to `paseo.li` and `testnet.li`. The GitHub
  Release is published once both deploys succeed.
- **Live check:** after every deploy except to `paseo.fyi`, Live E2E runs the host-playground suite against the deployed
  site. Live E2E daily runs it at 06:00 UTC on `paseo.li` and `testnet.li` from the latest release and on `paseoli.dev`
  from `main`. A failure opens a `live-e2e` issue for that site, or comments on the open one, and the next pass closes
  it. Run it by hand from the Actions tab, from the ref the site deploys from.
- **Verify:** check out the tag from the [Releases page](https://github.com/paritytech/dotli-community/releases), then
  run `npm ci && npm run build:prod`.

## Debug tools

| Tool                | Turn on                                                             | Shows                                 |
| ------------------- | ------------------------------------------------------------------- | ------------------------------------- |
| TrUAPI debug panel  | `?debug=true` or Settings menu. On in `VITE_APP_DEBUG=true` builds. | Host events and host-product messages |
| Sandbox API checker | `VITE_SANDBOX_CHECKER=true` at build time                           | Web APIs a dApp calls past the bridge |

- **Debug panel:** auto-mounts collapsed on `paseoli.dev` and `npm run preview:debug`. The choice lasts for the tab.
  `?debug=off` ends it. See [the panel's README](packages/truapi-debug-ui/README.md). The **Runtime** tab appears while
  a PolkaVM app reports startup, frame timing and audio diagnostics.
- **Sandbox checker:** logs network, worker, storage, iframe and wallet API calls, and lets them through. It is not in
  production builds.

## Network configuration

`VITE_NETWORKS` (required, set at deploy time) lists the networks a build offers. The first is the default. All
addresses and endpoints live in `packages/config/src/networkServices.ts`.

| Service               | Value                                          |
| --------------------- | ---------------------------------------------- |
| dotNS Registry        | `0xf34054fd76BbF85f216cf9908226D5f0A72E50CA`   |
| dotNS ContentResolver | `0x7F74D7CD50f5a834270E2ad395a01b01891AB37d`   |
| Bulletin Chain RPC    | `wss://paseo-bulletin-next-rpc.polkadot.io`    |
| IPFS gateway          | `https://paseo-bulletin-next-ipfs.polkadot.io` |

### Prebuilt bundles

Each release ships a container and a tarball. Both take `DOTLI_NETWORK` at run time to point at any chain:

```bash
# container
docker run -p 5173:5173 -e DOTLI_NETWORK='{…}' ghcr.io/paritytech/dotli-community:0.7.4

# tarball: needs only node >= 22 or bun
DOTLI_NETWORK='{…}' node serve.mjs
```

The override changes endpoints only. Genesis hashes and contract addresses stay fixed, as the trust root. See
[docs/docker.md](docs/docker.md).

## Security

Before you deploy it for real use, **you are responsible** for:

- **Reviewing** the code. This is a reference, not a hardened build.
- **Checking** dependencies for known vulnerabilities.
- **Securing** your fork or deployment:
  - keys
  - secrets
  - network configuration
- **Tracking** the latest release for security fixes. Older releases get no backports.

See Parity's [Bug Bounty](https://parity.io/bug-bounty). **Do not** open a public issue for a security report. Follow
[SECURITY](./SECURITY.md).

## License

**AGPL-3.0-only.** See [LICENSE](./LICENSE). Third-party licenses are in
[THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
