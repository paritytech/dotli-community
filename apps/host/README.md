# `@dotli/host`

The top-level shell of dotli, built with Astro. It owns the topbar and the session. It also owns the bridge. It opens a
product by `.dot` name inside a sandbox iframe. See the root [README](../../README.md) for the product as a whole.

## Responsibility

- **Routing:** send a page load to a product or the landing page. A local or preview target is routed too.
  - A product is named by its host (`<label>.<domain>`), or on the bare host by the first path segment
    (`<domain>/<name>`). It gets only the path after that.
  - A subname such as `pr16.my-app` opens by path only, since a wildcard certificate covers one label.
- **Product load:** take a `.dot` label to a product on screen, or to a screen that says why not.
- **Page chrome:**
  - the topbar
  - the URL pill
  - the product card
  - the loading screen
  - the settings view
  - the account view
  - the permissions view
  - the network view, which the landing page shows too
- **Building blocks:** domain views (account, chat, permission, appearance, signing, chain) and their icons. They take
  props and read no store. They report intent through callbacks.
- **Startup:** the protocol iframe and the TrUAPI bridge. On a page with a sign-in modal, also the auth controller.
- **TrUAPI host side:** the page core and the host callbacks.
- **Session:** sign-in and sign-out with Polkadot App or a local wallet. It also owns the signed-in flag and the wallet
  mode.
- **Name suggestions:** the landing page keeps a dotNS name list. Under its input it suggests the recently visited
  names, each with a way to forget it, then the names that publish an app. The landing page's settings can clear the
  list and reload.
- **Stores:**
  - auth
  - product
  - permission
  - theme
  - chat
- **Not owned:** content rendering. The sandbox does that.

## Design

### Layout

The source is grouped by what it is for:

- **Pages:** the three Astro pages. They compose features.
- **Shell:** the entries and their boot. It also holds the routes and the service worker. Chrome that composes several
  features sits there too.
- **Kit:** helpers several features use. It imports no feature at runtime.
- **Features:** one user flow each, behind one index. A feature holds its own views, islands and stores, with their
  logic and tests.

The features:

| Group             | Features                                                                            |
| ----------------- | ----------------------------------------------------------------------------------- |
| Opening a product | landing, product load, product identity, topbar, page                               |
| Signing in        | account, sign-in window, site sign-in                                               |
| Around a product  | signing, permissions, network, settings, chat, notifications, debug, product worker |

- **Product runtime:** the TrUAPI side whole. It holds the core connection and the host callbacks. The runtime bridge
  sits there too.
- **Chains:** the page's chain pool and the reads every flow shares, below product runtime. It holds the page's one
  archive reader, which the product worker and the debug panel read through.
- **Debug panel:** the panel's view of the page, above product runtime, loaded only in debug mode.

No feature imports another in a cycle, so each sits above the features it reads.

The page feature holds the state that every flow placing chrome reads:

- the shown product
- the topbar's state and slots
- the product frame's box
- topbar auto-hide

```mermaid
flowchart TD
  pages --> shell
  pages --> features
  shell --> features
  features -->|index only| features
  shell --> kit
  features --> kit
```

### Pages and boot

- Three Astro pages, each with its own entry:
  - the shell
  - the landing page
  - the session window
- Every entry starts Sentry first and picks the page's role before boot reads anything. It then runs the page start and
  the host start.
- The page start imports the shared stylesheet, so it goes first.
- The host start reads settings and starts the protocol iframe and the bridge. On a page with a sign-in modal, it also
  starts the auth controller.
- Static markup is Astro. Interactive controls are Solid islands.

### Settings

- Read once at boot from the link. Also read from the store every subdomain shares and from this origin's storage, and
  written back to both.
- A link that changes a saved choice wipes and reloads, as Save does.
- The protocol frame lives at `/p/` on the root domain. The landing page, the session window and products opened by path
  live there too. A settings wipe there clears only the host's own keys and databases.

### State

- **Session layer:** sits apart from the TrUAPI host callbacks. It holds:
  - the auth state
  - the signed-in flag
  - the restore rule
  - the session lease
- **Flow state** (auth, permissions, theme, wallet mode, URL pill, product card, chat panel, network) lives with the
  feature that owns it.
- **Page state** (the shown product, the topbar, the product frame's box) lives in the page feature.
- Each state is an entity object with a read-only store. It exposes getters and setters. Modules follow the code style
  guide.

### TrUAPI bridge and cores

- **Bridge chunk:** loads in parallel with boot. It holds the TrUAPI host, the session state and the codecs, so the boot
  chunk stays small.
- **Runtime:** one per page core. It is a signing host on the local wallet when there is one, else the pairing host.
- **Product id:** the core parses it, so the id's rules live in the core alone.
- **Lifetime:** a stale core is rebuilt on its own. A core outlives its last lease by a few seconds.
- **Chain pool:** every chain user leases from the page's pool. It owns the redial gates.
- **Local storage:** one instance per page, shared by every core, so a write reaches every runtime's subscribers.

### Page roles

Each entry picks one role:

- a product page
- the landing page
- a standalone preview
- a framed preview
- the sign-in window
- the sign-out window

The role alone decides where a sign-in runs and how the page treats the signed-in flag. It also decides whether the page
restores or offers to continue a session.

### Session

Safari keeps each product's sign-in apart, so a product's copy may not be the main store.

- **Presence flag:** a cookie on the root domain and every subdomain that says whether some sign-in exists. It holds
  presence only, never a secret. On a local root, Chromium refuses it, so it lives in the local server's store.
- **Restore rule:** clears a paired session the flag says is gone. It never clears the local wallet. An unreadable flag
  keeps everything. It runs on load. It runs again whenever the flag or the local wallet changes, and when page
  visibility changes.
- **Continue:** a page that shows signed out while the flag says a sign-in exists offers to continue it.
- **Flag writer:** pages that write the main store raise the flag before storing a sign-in and drop it after clearing
  the last one.
- **Sign-in:** a product signs in through the sign-in window, opened in the click's turn. The result goes into the
  page's copy. The landing page and a preview pair in place.
- **Sign-out:** opens the sign-out window and drops the flag in the same turn. In paired mode the page ends the session
  on its own core, so the phone hears. In local mode it waits for the window. Then it forgets the wallet and reloads.
- **Landing page lease:** the landing page holds a lease on its core while a paired session is stored, so it hears the
  phone end it.
- **Auth controller:** drives the sign-in modal and holds the blocking-modal lease, so one blocking prompt shows at a
  time. Its sign-in, phrase import and sign-out are the one interface every page and the debug panel use.

### Session windows

One page on the bare host serves `/s/auth` and `/s/signout`. It also serves `/s/manage` and `/s/sign`. It keeps its
request in session storage, so a reload answers the same round.

- **Trust:** it answers only an opener on an allowed origin, and replies to that origin alone.
- **dot.li's own page:** the window decides from the main store, never from the opener.
- **A site:** signs in for the vetted origin. It asks consent unless the site holds a grant. The site gets the main
  account's username at most, never the main session or anything signed.
- **Groups:** a site can declare a group to sign in once for its whole registrable domain, read from a bundled copy of
  the Public Suffix List (Mozilla Public License 2.0, refreshed each release).
- **Redirect:** a site that cannot keep a popup names a return address and a temporary key. The window checks the
  address against the site's well-known file, then sends one sealed answer in the address's fragment.
- **Signing (`/s/sign`):** a site asks to sign an Asset Hub transaction with the product account it names. The call is
  hex of 2 to 1 000 000 bytes. The phone signs, and the site gets the signed transaction to send itself.
- **Site list (`/s/manage`):** lists the sites with a grant, each with Revoke.
- **Sign-out window:** applies the restore rule to the main store and ends the session on a core of its own. When opened
  by dot.li's own page, and unless it kept the sign-in, it also forgets every site's grant.

### Permissions

- One permissions store over the core's permission store. The product frame, the prompts and the menu share it.
- The panel shows three presets on a slider, with every permission under Advanced. The preset is derived, never stored.
- Every change goes through one retrying write. The frame reloads only when its `allow` attribute changes.
- Each permission's facts are one table in the runtime.
- One list names the permissions dot.li does not support, such as NFC, whose browser API cannot run in a frame. The
  panel, the presets and the frame leave them out, and a product's request for one is denied with no dialog.
- A device the browser asks for itself, such as the camera, is left to the browser's own prompt. Its directive is in the
  frame unless the user blocks it in the panel, and a product's request for it is allowed once with no dialog. The panel
  says when the browser itself blocks it.
- The browser is asked for a permission the host serves itself, notifications, inside the click that grants it, from the
  permission dialog or the menu.
- A grant the browser denies shows a dialog to restrict it or retry, right after a grant in the permission dialog and
  when an app is first on show in a page load.

### Phone requests

- Each core taps its connections to infer phone requests, since the core does not report them. An approved review then
  shows a waiting step until the request ends.
- **Temporary:** remove this once [the core issue](https://github.com/paritytech/trinity-user-agents/issues/1552) lands.

### Product load

- The load is one state machine whose states are its steps. Its reports are side effects that one runner turns into the
  page's telemetry.
- The CID cache read and the product's core start early, so the core boots while the name resolves.
- A cached copy that revalidation finds cleared is evicted, then the page reloads onto the cold path.
- A redeploy is offered as soon as its new contenthash is known.
- **Silent sandbox:** no word for 30 seconds after the handoff fails the load.
- **Refused wire version:** the protocol frame refusing the page's version shows the reload screen. The product frame
  then halts until the user reloads.
- The product card's author is read and cached with the manifests.
- The product's worker executable is its worker manifest with the CID of its `worker` subname, read once per label in a
  page and cached per label. The load starts the read beside the CID, so the worker finds it done.
- The product frame connects every product as an App as soon as the core is leased. Only the product worker serves chat.
- **Unlock keys:** the page keeps the key that opened the encrypted content of a product, per product, and hands it only
  to the frame of that product on screen, for the content it was given. A reload, a new tab or a later visit then opens
  it without the password.

### Product worker

- A product page runs its product's worker in a QuickJS VM, in a Web Worker of its own, on a `Worker`-kind connection to
  the page core.
- The core's ledger alone starts and stops it. The page takes one reference on it at the product's first done, and the
  core counts the rest.
- A run that fails, or finds no worker, is not tried again until the demand turns wanted again.
- When the core goes down, the run goes with it, and the reference and the demand are taken again on the replacement.
- A run whose worker declares chat serves the page's chat on its own connection until the run ends. Chat images come
  from the archive the run read, or as single Bulletin blocks checked against their CID.
- The topbar shows the chat button once the product's worker registers chat and the product has a room, to a logged-in
  user.
- The worker's console output goes to the debug log, never to the always-on channels.

### Archives

- Every archive the host reads itself goes through the page's archive reader. A product load's blocks go through the
  sandbox's block relay instead.
- On a light client the reader takes each block from the block cache, else over bitswap, and hashes every one, since
  these blocks bypass the relay's checks. On the gateway backend it reads through the gateway.
- Overlapping reads of one archive share one read. Its files are kept for the page's life. A failed read keeps nothing,
  so the next read tries again.
- Skipping the archive cache in the settings bypasses the block cache, not the files the page keeps.

### Network

- The network monitor opens no chain. The bridge and the load progress report to it.
- A hidden page pauses its network after a grace, through `createNetworkPause`, unless something holds it awake. A load
  holds it, and so does a phone request. A product worker's open operation holds it too, until the operation ends or its
  core is gone.
- Recently visited names live in the store every subdomain shares, with a per-origin mirror.

### Loading and failures

- The bridge, chat store, panel bodies, product card, debug panel, local wallet, host runtime, chain client, QR encoder
  and product worker load on demand, each in its own chunk. The chat panel counts unread messages, and learns whether
  the product has a room, from once the chat store loads. CI startup size budgets guard what each page loads first.
- A shared lazy module loads once. A failed load is forgotten, so the next caller retries without a page reload.
- Islands that must stand in for themselves wrap their trees in an error boundary. An island whose code never ran offers
  a reload.
- The error page and the no-content page replace the page's content through one shared screen owner.

### Build

The Astro config adds:

- the web manifest
- the signing worker
- the dev SPA fallback
- a Sentry release upload
- a service worker that retires the one earlier releases installed

### Diagrams

```mermaid
flowchart LR
  url[URL] --> route["route switch"] --> loader[product loader]
  loader --> resolve["protocol iframe: resolve"] --> render["sandbox iframe: render"]
  loader --> checks["manifest gate, block verifier, load-failure screens"]
  startup --> bridge["runtime bridge and auth"]
  bridge --> page["dialogs, notifications, frame view, network monitor"]
  bridge -- "click: sign in or out" --> window["sign-in window on the root domain"]
  window -- "result into the page's copy" --> bridge
```

A round between a page and a session window, on version 1 of the wire protocol. The page puts its request in the window
URL's fragment. A window that speaks no version the page knows ends the round as refused.

```mermaid
sequenceDiagram
  participant P as page
  participant W as session window
  P->>W: open in the click's turn, the request in the fragment
  W->>P: ready with the versions it speaks, to any origin
  P->>W: hello with v 1 and the round from the request, to the root origin
  W->>W: vet the opener, decide from the main store
  W->>P: result to the vetted origin, or refused with the round and a reason
  P->>P: on focus or visible, a closed window ends the round as cancelled
```

## Entry points

| Entry          | Served for                                          |
| -------------- | --------------------------------------------------- |
| Shell page     | Product pages. Dev server on port 4001.             |
| Landing page   | The bare host's root.                               |
| Session window | The four session paths under the bare host's `/s/`. |
| Service worker | One file at the root. Retires the earlier one.      |

| Command                                                       | Purpose                                |
| ------------------------------------------------------------- | -------------------------------------- |
| `npm run dev`, `build`, `build:prod`, `typecheck`, `lint`     | Develop and build. Typecheck and lint. |
| `npm test`                                                    | Unit specs.                            |
| `test:functional`, `test:e2e`, `test:e2e:local`, `test:perf*` | Playwright suites.                     |

- **Trap:** a functional run needs the root `build:test` build, as CI does. It turns metrics on and sets a Sentry DSN.
  Without it, Sentry sends nothing and the light client gauge never reaches the preview server. The root
  `test:functional` builds it, then runs the suite.
- Component stories run in the one Storybook at the repo root.
