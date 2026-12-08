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
`/polkavm-runtime/` match `@parity/polkavm-browser-runtime` 0.3.2-rc.11, including the distribution's license and
notices. Worker and Wasm URLs carry the asset hashes, and translation cache keys include the translator revision. The
TrUAPI client and host are pinned separately in `vendor/truapi-host.lock.json`. The compiler can run a translated
`host_validation` v2 child with its own memory and bounded host calls. The interpreter does not start apps that need
this child.

### JAM peer access

JAM peer transport runs inside the sandbox. Before dialing, it requests `JamPeers` through the app's authenticated
TrUAPI port. **Always allow** and **Deny** apply to this app and the requested network only. **Allow once** lasts for
this execution. Closing the prompt saves nothing. Peer access permits sending and receiving messages. It does not give
the app other permissions. Existing JAM grants are cleared on the move to TrUAPI 0.33, so affected apps ask again once.

Browsers without WebTransport show compatibility guidance instead of asking for permission. Chrome and Edge 100+,
Firefox 125+, and Safari/iOS 26.4+ support live updates. The app can fall back to its verified snapshot.

The **Network access** menu lists this execution's grants. Network updates continue while the display and sound are
paused. Stopping the app ends its connections and pending requests. The sandbox limits each execution to eight
connections and eight distinct network decisions. Each connection supports sixteen streams, with messages up to 1 MiB.
The ten-second dial limit includes the permission prompt. A late answer can authorize a retry, not the expired dial.

The browser handshake does not bind a peer to a JAM network. The app selects the peers and pins their TLS keys, and the
guest must verify the chain data it receives.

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

### Product updates

Ordinary notification clicks are scoped to the verified app revision, the current account, and the environment. The host
records the click and focuses or opens the app without following an app-supplied destination. An unchanged session
reload keeps notification authority. Changing the account or replacing a direct iframe invalidates its old scope.

On a [configured host](DEPLOYMENT.md#optional-browser-background-receiving), **Background receiving** in Settings
manages Web Push separately from each app's consent. Republishing an unchanged watch keeps it enrolled and preserves
clicks from already displayed notifications. Changed watches fence clicks from the previous policy.

### Permission decisions

The TrUAPI core owns durable decisions from its prompts. The browser reuses the active app execution unless a committed
grant changes its iframe policy. A notification approval does not replace the app. Host-owned settings and mediated
device requests still store their own decisions.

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

### Seity profiles

Apps ask before sharing a profile. This permission does not grant access to the user's identity, payments, or other
account actions. Closing the prompt does not record a decision. A user can choose several contacts without revealing the
rest of their list to the app.

The host reads the Seity registry on the active network and opens the shared profile outside the app. The app cannot
tell whether a contact has shared a profile. A contact without a received profile still opens the same drawer, with a
verified name if available. The host identifies who shared the profile, not who appears in its photo.

Contact names, avatars and mood rings are drawn by the host over the app. A mood ring disappears when its time is up.
Closing or replacing the app or changing the active account removes the previous session's content.

Profile uses prototype trait 69. The 0.33 Contacts wire keeps `pick` (0) and `usernames` (1) and adds `pick_many` (2)
and `place_labels` (3). Rebuild Seity and echat before switching to this host. See [MIGRATION.md](MIGRATION.md) for how
existing profile records are kept.

### Protected browser Media

The browser handles calls and keeps capture out of protected app frames. Apps can ask to use the camera or microphone,
but cannot read host video planes or the call's connection details. Changing capture ownership ends active calls and
reloads the app. In legacy capture mode the browser still asks which screen to share.

The host uses direct connectivity with optional TURN fallback. Its credentials come from the same-origin
`/__dotli-media/turn` endpoint. See [deployment](DEPLOYMENT.md#media-turn-credentials) for the relay and the temporary
[trusted RPC route](DEPLOYMENT.md#media-advertisement-lookups-over-trusted-rpc-temporary) for call advertisements. App
presence uses the selected backend without special routing.

### Automatic uploads

An app's permission to upload never makes uploads automatic by itself. You can allow one upload or allow this app to
upload automatically for the current account. Automatic uploads are limited to four per rolling hour and 256 KiB each.
Larger uploads and uploads above the limit still ask. Turn off automatic uploads in **Permissions**. Turning them back
on does not reset the limit.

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
- **Test accounts:** enable **Test account creation** in Advanced Settings, then open **Wallet** in the debug panel.
  Back up the recovery phrase before saving. The most recent tab to open the account can use it. Interact with an
  earlier tab to move the account back. On supported test networks, the panel can check or claim a username and show the
  open app’s usage and allowances.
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
