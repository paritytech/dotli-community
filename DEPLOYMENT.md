# Deployment

One-shot provisioning of a fresh server using `make provision`. The target is idempotent and safe to re-run, so the same
command works for the first boot and for later top-ups.

## Requirements

### Remote server

- Ubuntu 24.04+ (Noble).
- The SSH user must have **passwordless `sudo`**. The provisioning steps run `sudo` non-interactively over SSH (no TTY),
  so a password prompt makes them fail. Either grant the user `NOPASSWD` sudo (e.g. a drop-in in `/etc/sudoers.d/`), or
  connect as `root` directly (`REMOTE=root@<ip>`).
- Reachable over SSH from your machine without a password (key-based auth).
- Public IP with ports `22`, `80`, and `443` open (the firewall step opens these via `ufw`).

### DNS

- The zone for the env's base domain (e.g. `paseo.li`) managed in Cloudflare.
- `A` / `AAAA` records pointing to the box for the apex.
- A Cloudflare API token with the **Zone / DNS / Edit** permission on that zone.

**Important:** The token needs to exist for all the time this is hosted as it will be required to renew the
certificates.

### Local machine

- `make`, `ssh`, `rsync`, and Node 26.3+ with npm 11.16+.
- SSH agent loaded with the key the remote accepts (`ssh-add`).
- This repo checked out and on the branch/commit you want to deploy.

### Inputs you pass to the command

| Variable               | Required | Notes                                                                                                                                                                                               |
| ---------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ENV`                  | no       | One of `paseo`, `dev-paseo`, `fyi-paseo` (`paseo.fyi`), `dev-test` (`testnet.li`). Defaults to `paseo`.                                                                                             |
| `ADMIN_EMAIL`          | yes      | Let's Encrypt contact email.                                                                                                                                                                        |
| `CLOUDFLARE_API_TOKEN` | yes      | Cloudflare token with DNS edit on the zone.                                                                                                                                                         |
| `REMOTE`               | no       | `user@host` override. When unset, the target resolves from `REMOTE_PRD` / `REMOTE_STG` (see [Configure deploy targets](#configure-deploy-targets)). Pass this to deploy a box not covered by those. |
| `SENTRY_DSN`           | no       | Optional Sentry DSN (same value CI uses for `VITE_SENTRY_DSN`). `deploy-nginx` derives the `/t` tunnel proxy target from it. Can also live in `deploy.env`.                                         |

## Configure deploy targets

The production and staging SSH targets are not committed to the repo. Provide them in one of two ways:

- **`deploy.env`** (recommended for repeat deploys): copy `deploy.env.example` to `deploy.env` (gitignored) and set
  `REMOTE_PRD` / `REMOTE_STG`. The `Makefile` includes it automatically.
- **`REMOTE=user@host`** on the command line: overrides both for a single run, useful for a one-off or a brand-new box.

If neither is set, `make deploy` / `make provision` fails fast with a message telling you to configure a target. CI
deploys do not use these: the GitHub Actions path reads `DEPLOY_HOST` / `DEPLOY_USER` from repository secrets via the
`ci-deploy` target.

## What `make provision` does

`Makefile:81` chains these targets in order:

1. `provision-prereqs`: apt-installs nginx (with brotli modules), certbot, the Cloudflare DNS plugin, rsync, ufw and
   curl, and removes the default nginx site.
2. `provision-firewall`: allows `OpenSSH` and `Nginx Full`, then enables `ufw`. SSH is whitelisted before enable so you
   don't lock yourself out.
3. `provision-cloudflare-creds`: writes `/etc/letsencrypt/cloudflare.ini` (`0600`, `root:root`) from the token you pass
   in.
4. `provision-cert`: issues a Let's Encrypt cert via DNS-01 covering the apex, `*.<base>`, and `*.app.<base>`.
   `--keep-until-expiring --expand` makes re-runs cheap.
5. `provision-renewal`: enables `certbot.timer` for auto-renewal.
6. `deploy`: reinstalls the pinned dependencies with `npm ci`, which also drops a local TrUAPI link, runs
   `npm run build:prod` on your machine, forced so Turbo cannot reuse a dist cached from a linked build, and rsyncs the
   `dist/` outputs into the env's web root.
7. `deploy-nginx`: renders `nginx/nginx.conf.template` for the env (envsubst) and installs it plus `nginx/snippets/`
   into `/etc/nginx/`, runs `nginx -t`, and reloads nginx. Preview the result with `make render-nginx ENV=<env>`.

## Run it

```sh
make provision \
  ENV=paseo \
  REMOTE=ubuntu@ip.for.machine \
  ADMIN_EMAIL=ops@example.com \
  CLOUDFLARE_API_TOKEN=cf_xxxxxxxxxxxxxxxxxxxxxxxxxxx
```

On success the last line is `Provisioning complete for ENV=<env>.` and the site is live at `https://<base-domain>`.

## Re-runs and follow-ups

- `make provision` is idempotent. Re-run it to pick up nginx config or build changes.
- For code-only redeployments (no infra changes), `make deploy ENV=<env>` is enough.
- For nginx-only updates to sites offered in the **Deploy nginx** workflow, dispatch it from the ref the site uses,
  behind that environment's approval. It never deploys `paseo.fyi` or `paseoli.dev`. Their frontend rollout must install
  nginx from the same revision so it includes the identity proxy, Media TURN, and receiving policy.
- To renew a certificate by hand, `make renew-cert ENV=<env>`, or run the **Renew certificate** workflow the same way.
  certbot renews only when the cert is within 30 days of expiry, and nginx reloads so it serves the new one.

## Media TURN credentials

Host Media calls support direct connectivity with optional TURN fallback for networks that need a relay. NGINX serves
`GET /__dotli-media/turn` on the apex and shell (`*.<site>`) servers only (`nginx/snippets/dotli-media-turn.conf`). App
subdomains answer 404. This is not a protocol-frame RPC. Each request mints 12-hour Cloudflare TURN credentials: NGINX
adds the API token and a fixed `{"ttl":43200}` body and posts to
`https://rtc.live.cloudflare.com/v1/turn/keys/<key id>/credentials/generate`. The shell reuses them for two thirds of
that lifetime. Nothing is baked into the frontend build, so credentials never go stale and no periodic redeploy is
needed.

- The route accepts same-origin browser requests only (no or matching `Origin`, `Sec-Fetch-Site` empty, `same-origin` or
  `none`), `GET` without a query. Responses are `Cache-Control: no-store` and
  `Cross-Origin-Resource-Policy: same-origin`. Each client IP gets 6 requests per minute (burst 10). Excess gets 429.
  Non-browser clients can still mint relay credentials. The per-IP limit bounds that.
- `make deploy-nginx` reads `DOTLI_TURN_CLOUDFLARE_KEY_ID` and `DOTLI_TURN_CLOUDFLARE_API_TOKEN` from `deploy.env` or
  the environment, and the CI config rollout passes the environment secrets of the same names. It pipes them over SSH
  into `/etc/nginx/dotli-private/<site>-media-turn.conf` (`root:root`, `0600`). The token is not in the rendered site
  config, `/tmp`, rsync uploads, the frontend build or the make log, and the route has access and error logging off.
- Set both secrets or neither. Unset, `deploy-nginx` warns and writes the file empty. The route answers 503 and calls
  continue setup without TURN. Removing the secrets and redeploying disables the route, not direct connectivity.
- The token is the Cloudflare Realtime TURN key's API token (`Authorization: Bearer`), paired with that key's id. Rotate
  it by updating both secrets and rerunning the config rollout.

## Media advertisement lookups over trusted RPC (temporary)

On the light client backends, Media sends its advertisement lookups (requests whose id starts with
`truapi:media-advertisement-lookup:`, statement subscribe/unsubscribe only) to the People chain's trusted RPC node,
because smoldot returns no stored statements in a subscription snapshot. No server configuration is involved: the
browser dials the same People RPC endpoint the Trusted Providers backend uses. That operator learns which callee
advertisement topics a caller looks up and when, and can withhold advertisements (calls then fail `NotConnected`, as
they do on the light client today). It cannot forge an endpoint. Mention this in release notes for any deploy carrying
it, and remove `apps/host/src/features/productRuntime/callbacks/media-advertisement-lookup.ts` with its one use in
`createChainConnect.ts` once the light client serves stored statements. See
[README.md](README.md#protected-browser-media).

The full `deploy.yml` rollout for the integration PR can install the site config when the `paseo.fyi` environment sets
`DEPLOY_NGINX=true`. It validates `DEPLOY_PATH=/var/www/paseofyi`, keeps snippets in `/etc/nginx/snippets/paseo.fyi/`,
and checks the public TURN route when the relay secrets are set. Don't use the separate manual nginx workflow for
`paseo.fyi`.

`paseo.fyi` sets `VITE_PROTOCOL_ORIGIN=https://host.paseo.fyi` in the PR build. The same nginx rollout serves `/p/` and
`/s/` session pages from that origin, preserving paired sessions, signing accounts, and private Chat state. Other sites
use the default apex origin. Existing local accounts move from the cache database into the dedicated account database on
the same origin. Their original record is removed only after the encrypted copy is verified.

## Qualify and deploy Chat on paseo.fyi

Chat-specific browser integration belongs to `paritytech/dotli-community#255`, head `feat/chat-v2-host-runtime`, base
`feat/pvm-wasm` (#185, PolkaVM runtime on `main`). Forward changes through Seity #287 into #291
(`feat/jam-peer-transport-on-seity`), and from there into the umbrella #335, which alone carries `deploy: paseo.fyi`.
The wallet layer #367 (`feat/pwa-wallet`) sits on `main` beside this stack and reaches only #335. Never put the deploy
label on #185, #255, #287, #290, #291 or #367. Updating these branches does not merge their feature PRs into their
bases.

Each browser layer must vendor a matching client/host package set from its corresponding native layer:

| Browser layer           | Native host source                                        |
| ----------------------- | --------------------------------------------------------- |
| #185 PolkaVM runtime    | `host-rust-core#540`, `feat/pvm-app-runtime`              |
| #255 Chat               | `host-rust-core#709`, `feat/chat-v2-product-authority`    |
| #287 Seity profiles     | `host-rust-core#1001`, `feat/chat-seity-profile`          |
| #290 JAM PeerTransport  | `host-rust-core#1010`, `feat/pvm-peer-transport`          |
| #291 Deploy integration | `host-rust-core#1011`, `feat/jam-peer-transport-on-seity` |

Keep #291 and native #1011 integration-only: merge their refreshed Seity and PeerTransport parents with `--no-ff`, then
refresh the matching vendored packages. Never copy Chat, Seity, or PeerTransport APIs into a lower layer.

Before publishing the Chat layer:

1. Rebuild the matched packages from the committed Chat host revision using `scripts/build-vendored-truapi-host.sh`.
   Check `vendor/truapi-host.lock.json` for the source, package and Wasm revisions, features, and hashes. Do not mix
   pairing and signing artifacts from different revisions. Use production signing Wasm for deployments.
2. Run the repository quality gate against the candidate head and verify the vendored generated client exposes
   `account.deviceChat` (method 12), `MainPurseChatPayment` review, private storage slots through `NativeChatProducts`,
   and per-product platform callbacks on the shared signing runtime. The independent PolkaVM renderer/runtime asset lock
   is not a substitute for the Host Wasm pin.
3. Use a debug build with `VITE_NETWORKS=paseo-next-v2`. Confirm People genesis
   `0x4a2b5b737de1da59e209b0000a876ec2fa20035dc34fd292a848da32d255ad48`, Coinage instance `0` (`pUSD`, six chain
   decimals), and bare identity suffix `paseo`. Native Chat runs on the debug panel's local wallet. It does not claim
   hardware-backed spending approval.
4. In the actual browser surface, qualify invitation/acceptance, text and attachments, then a rejected payment. Every
   spend must show the exact requesting product, recipient identity, amount, maximum debit, chain, asset instance and
   operation. A prior Chat grant must not skip this review. Only an explicitly authorized real-funds exercise may
   approve a payment. Check actual settlement in both directions, not merely a sent message.
5. Close the product connection while keeping the page core open and verify that receiving continues in the background.
   Reload and verify authorized native Chat devices resume without prompting, and that pending payments reconcile rather
   than show as cleared. Open the same local wallet in a second tab: its Chat must fail as held elsewhere while the
   first tab keeps receiving, never run a second Chat signer or overwrite inventory. Test storage/crypto failures in an
   isolated profile, never by clearing an existing wallet's storage.

Verify the repository, PR number, head, base, vendor provenance, and deployment label before publishing the approved
candidate to #335's existing head branch. Its `pull_request/synchronize` event selects `paseo.fyi` from that label and
deploys the PR head SHA after the quality gate. Do not use `workflow_dispatch` for this operation: it routes to
**westendli.dev**, not paseo.fyi. Do not fall back to another environment if paseo.fyi qualification or deployment
fails.

## Optional browser background receiving

Receiving is host-owned and opt-in. When both build settings are absent, receiving is unsupported. Partial configuration
fails the build. There is no default relay or provider credential:

```dotenv
VITE_RECEIVING_RELAY_URL=https://relay.example.org
VITE_RECEIVING_PUSH_ORIGIN=https://browser-smoke.receiving.test
VITE_RECEIVING_VAPID_PUBLIC_KEY=
```

These are illustrative addresses, not deployed services. Use the approved relay and product-subdomain host origins. Set
both variables for the host build (or leave both empty). URLs must use HTTPS without credentials, query strings, or
fragments. The push origin must equal the actual product host's `location.origin`, without a trailing slash, and the
relay's `PUSH_ORIGIN`. For the local HTTPS qualification route this is exactly `https://browser-smoke.receiving.test`,
not the root landing page `https://receiving.test`, the protocol iframe origin, or a `/product` path. The root landing
page does not expose the product host Settings. Configure the relay's allowed origin/product for that same route. The
relay must allow that origin through CORS and expose the canonical receiving transport endpoints. Set
`VITE_RECEIVING_VAPID_PUBLIC_KEY` to the relay operator's public base64url VAPID application-server key to enable
user-click Web Push enrollment. When omitted, enrollment reports an unsupported configuration. Keep VAPID private keys
and provider credentials on the relay, out of `VITE_*`, product frames, and notification payloads. Existing build and
deployment environments do not acquire these settings automatically.

For GitHub deployments, set the environment-scoped `RECEIVING_RELAY_URL`, `RECEIVING_PUSH_ORIGIN`, and
`RECEIVING_VAPID_PUBLIC_KEY`. The workflow passes them to the corresponding `VITE_*` build settings. Enable
`DEPLOY_NGINX` so the same deployment runs `make deploy-nginx` with the worker CSP generated by that build. Dist-only
upload does not update nginx policy.

For a loopback relay exposed at the configured product origin's `/__receiving`, also set `RECEIVING_PROXY_PORT` to its
listening port. The nginx deployment requires the matching generated CSP and an HTTPS product subdomain of the
deployment site. Only that exact hostname can reach the relay. Other product hosts receive 404. The relay owns CORS, and
receiving request paths are excluded from nginx access logs. With no proxy port, `/__receiving/` returns 404. Provision
the relay, persistent private keys, and database separately. The frontend workflow never creates or rotates provider
credentials.

The vendored `@parity/truapi-host` JS, generated bindings, and PVM web WASM must have compatible receiving-enabled
contracts and exact recorded source provenance. Required exports are `browser-receiving-worker` and
`WasmNotificationReceiver` from `wasm/web`. This top integration vendors both SDK archives and upstream's standard
`wasm/web` (runtime) and `wasm/testing` (local signing worker) bundles from the #1011 port. The exact revision and
archive, generated client, and WASM checksums are in `vendor/truapi-host.lock.json`. The only package override is the
host SDK's local `@parity/truapi` dependency. Do not reuse the integration artifact on a lower feature layer. The build
bundles `host-receiving.js` as a standalone classic IIFE and copies its matching WASM to a content-hashed, same-origin
`assets/receiving-<sha256>.wasm`. `/host-sw.js` imports the bundle on the configured origin without a second
registration or a shell precache. Deploy the complete host output together.

For CSP-enforcing hosting, the build also emits `host-receiving-csp.conf`, an nginx `add_header` directive with the
exact relay origin. `deploy-nginx` installs this file as the site-specific `dotli-receiving-csp.conf` when
`RECEIVING_CSP_FILE` is set. `/host-sw.js` includes it alongside its existing headers. The CI workflow sets this path
from the matching configured host build. An unconfigured nginx deployment reinstalls the empty policy rather than
retaining an old relay. It permits only same-origin scripts, WASM compilation (`'wasm-unsafe-eval'`), and connections to
self and the configured relay. Regenerate the policy when the relay changes. If an existing page CSP is enforced by a
proxy, preserve its other directives while permitting `worker-src 'self'` and the relay in `connect-src`. HTML meta
policies do not set a service worker's CSP. Static hosting other than nginx must translate the generated policy into the
`/host-sw.js` response header.

Receiving requires HTTPS, service workers, Push API, Notifications, IndexedDB, and Web Locks. A configured build still
requires separate host receiving consent and OS notification permission. A host-origin mismatch or unavailable Web Locks
leaves receiving unsupported. The host preserves the registration and its subscription on the configured origin.
Exercise receiving with a built host served over the approved HTTPS origin.

The shell exposes **Background receiving** in Settings. Enabling Web Push must come from that button's user gesture and
does not enroll products. Enrollment requires separate trusted host consent. Revocation, explicit sign-out, network
replacement, and full reset disable durable registrations locally before relay synchronization. A full reset retains
local revocation records so pending remote deletions are not lost. Closing a product or suspending a page does not erase
consent or enrollments.

Only the native core's authenticated `identityAccountId` can select an account. The host independently runs the existing
CID content verifier, off the ordinary startup and messaging path, before using a validated SHA-256 root multihash as
the artifact identity. This applies equally to HTML and PolkaVM archives. URL/development products, unsupported CID
provenance, and missing authenticated identity report receiving unsupported. Product frames never supply receiving
authority. Each connection retains its initial account/artifact/environment snapshot and is fenced on host navigation or
account replacement.

Notification activation only focuses or opens the host-retained verified product descriptor in the already selected
unlocked account. It never unlocks, switches accounts, or follows a sender route as a URL. Once that execution is ready,
the shared worker queues the canonical notification Activation event for the product to consume.

### Publication and qualification gates

This is local source work, not a published SDK or an approved rollout. Before publication, record accessible source
revisions, archive hashes, and WASM provenance in the vendor lock. Obtain explicit approval for the exact publication
and deployment environment. A local successful build does not authorize either.

After matching artifacts are available, run UI typechecks and receiving tests, then build with the exact
product-subdomain origin, relay URL, and public VAPID key. Qualify Settings enable/permission denial/revoke, explicit
product consent, authenticated account/artifact binding, account replacement fences, and the root-scoped `/host-sw.js`
on that origin. Demonstrate actual provider delivery with no open host page, deduplication, and safe activation after
readiness. Provider acceptance alone is not notification display. Exercise unsupported configuration and local
revocation during relay failure separately. Do not infer mobile or fully quit browser delivery from a worker smoke test.

## Checking what is deployed

Every origin serves its own build's `host_version.json` at the root:

```sh
curl -fsS https://paseo.li/host_version.json
# {"build":"host","version":"0.7.4","hash":"9f2c41e0…"}
```

`hash` is a SHA-256 of the build's output, so it changes whenever the bundle's contents do. It is written by the build
(`config/vite/src/buildInfoPlugin.ts`) and served `no-cache` (`nginx/snippets/dotli-host-version.conf`). The three
builds are rsynced separately, so check each origin to cover all of them:

| URL                                      | Build    |
| ---------------------------------------- | -------- |
| `https://<base>/host_version.json`       | host     |
| `https://<base>/p/host_version.json`     | protocol |
| `https://x.app.<base>/host_version.json` | app      |

The protocol build is served under `/p/` on `<base>`, from the same folder as before, so the rsync layout is unchanged.
`host.<base>` no longer serves it, so `host` is an ordinary product label.
