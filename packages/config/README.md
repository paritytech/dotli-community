# `@dotli/config`

## Overview

Build-time and runtime configuration:

- the environment
- networks
- chain services
- user settings
- timeouts

## Responsibilities

- **Owns** the network table (dotNS contracts, chain services, TLD, whether it is a test network) and the active
  network.
- **Owns** each network's signed Trinity stack, which the TrUAPI core and the light client boot from.
- **Owns** the local roots, read by pages and the local servers.
- **Owns** the backend and cache settings with their storage keys. It also owns the settings' URL form.
- **Does not own**:
  - the host to sandbox wire
  - logging
  - metrics
  - product data storage

## Public API

### `@dotli/config`

| Export                                                                                         | What it does                  |
| ---------------------------------------------------------------------------------------------- | ----------------------------- |
| `BASE_DOMAIN`, `SITE_ID`, `SiteId`, `DEBUG`, `TIMEOUTS`                                        | Environment and shared waits. |
| `DEV_HOST_PORT`, `DEV_PROTOCOL_PORT`, `DEV_SANDBOX_PORT`                                       | Dev server ports.             |
| `LOCAL_ROOT`, `isLocalhost`, `getLocalRoot`                                                    | Local roots.                  |
| `getHostPlace`, `isSiteOrigin`, `isSandboxOrigin`                                              | What an origin is.            |
| `NETWORK_NAMES`, `Network`, `isValidNetwork`, `NETWORK_KEY`, `NETWORK_NAME_TO_SERVICES_CONFIG` | The network table.            |
| `getNetwork`, `getEnabledNetworks`, `getDefaultNetwork`, `setActiveNetwork`                    | The active network.           |
| `getActiveServicesConfig`, `getActiveTldSuffix`, `withActiveTld`                               | Its services and TLD.         |
| `getActiveSupportedGenesisHashes`, `getActiveGatewaySupportedGenesisHashes`                    | Genesis hashes for products.  |
| `loadStack`, `BundledStack`                                                                    | A network's signed stack.     |
| `getActiveCoreGatewayChains`, `getActiveCoreGatewaySupportedGenesisHashes`                     | Core gateway chains.          |
| `CHAIN_ROLES`, `ChainRole`, `CHAIN_ROLE_LABELS`, `getChainRoleForGenesis`                      | Chain roles.                  |
| `getActiveChainRoles`, `ActiveChainRole`                                                       | The active network's chains.  |
| `ChainService`, `FixedChainService`, `FixedServicesConfig`, `DotnsContracts`                   | Network table types.          |
| `getSettings`, `setSettings`, `subscribeSettings`                                              | The context's settings.       |
| `resolveSettings`, `ResolvedSettings`, `Settings`, `SettingsSources`                           | Resolves settings at boot.    |
| `getSharedSettings`, `SharedSettings`, `hasStoredSettings`, `writeLocalSettings`               | Stored settings.              |
| `parseSettingsFromSearch`, `writeSettingsToSearch`, `ParsedUrlSettings`                        | Settings in URL params.       |
| `getBackend`, `getDefaultBackend`, `parseBackend`, `Backend`, `BACKEND_KEY`, `BACKEND_FACTS`   | The backend setting.          |
| `hasLightClient`, `hasSharedWorker`, `isVerifiedSession`, `isSharedWorkerAvailable`            | What a backend can do.        |
| `getCacheSettings`, `CacheSettings`, `CACHE_KEY`                                               | Cache switches.               |

### `@dotli/config/fixed`

For a context without the runtime config. A name joins only once it reads no overridable field.

`DEBUG`, `CHAIN_ROLES`, `ChainRole`, `getChainRoleForGenesis`, `getActiveFixedServicesConfig`, `FixedServicesConfig`,
`getActiveSupportedGenesisHashes`, `isValidNetwork`, `Network`.

### `@dotli/config/local-roots`

Imports nothing, so pages, build configs and Node scripts load it.

`LOCAL_ROOTS`, `LOOPBACK_ROOT`, `getTrustedLocalRoots(dev)`.

### `@dotli/config/networks`

The network table for Node tooling. Reads no page state.

`NETWORK_NAME_TO_SERVICES_CONFIG`, `NETWORK_NAMES`, `isValidNetwork`, `Network`.

## Design

- **Base domain:** comes from the hostname and is never defaulted silently. The cross-origin allowlist is keyed on it.
- **Local roots:** `localhost` and `local.host` stand for the root domain. `local.host` is a public name, so only a
  development build trusts it.
- **Runtime config:** a build made for it reads a global that a blocking script sets. It may override endpoints and the
  enabled networks. It may also override `baseDomain`. A bad value stops the boot, since an ignored override would run
  against the public chain.
- **Settings:** a page resolves them once at boot. A change reloads the page. The settings are:
  - the network
  - `smoldot-direct`, `smoldot-shared-worker` or `rpc-gateway` as the backend
  - cache switches
- **Backend facts:** ask what a backend can do (`hasLightClient`), never compare its name.
- **Chain roles:** the stack's core services each have a role (`relay`, `assethub`, `bulletin`, `people`). A network can
  expose additional stack chains to products through the light client by listing their genesis hashes.
- **URL form:** settings travel between origins as URL params. Defaults are stripped, so a clean URL means defaults.
- **Fixed entry:** a worker never receives the runtime config, so it imports `./fixed`, never the bare entry.
- **Stacks:** each network's link and signed descriptor are build copies that the `trinity-stack` CLI keeps and
  verifies. The core and the light client start from the stored copy kept on their origin, refreshed behind each start,
  so a re-published descriptor reaches them without a new build. The bundled copy is the worst case, for a start with no
  stored copy whose live fetch fails. `npm run stacks:update` still fetches newer copies for first visits. A chain wipe
  needs one too, since the network table must name the genesis hashes the descriptor names and the chain pool serves
  only those. A page loads one network's copy as served, since the core checks its signature.
