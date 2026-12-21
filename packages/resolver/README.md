# `@dotli/resolver`

## Overview

Resolves a `.dot` name to its manifests and content hash from the dotNS contracts. Owns the dotNS naming rules.

## Responsibilities

- **Owns** dotNS reads:
  - Registry and ContentResolver storage
  - contenthash decoding
  - manifest records
  - a name's owner
  - an address's primary name, returned only while the address owns it
  - the names the label stores hold, and which of them publish an app
- **Owns** the wait for chain sync before a read, and the resolution errors.
- **Owns** the naming rules:
  - product hosts
  - valid labels and names
  - sandbox labels
  - manifest kinds
- **Does not own**:
  - chain connections
  - content fetching
  - the label to CID cache

## Public API

### `@dotli/resolver`

| Export                                                                                                      | What it does                                                          |
| ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `createDotnsResolver`, `DotnsResolver`, `ResolveOptions`, `ResolvePhase`, `ChainClient`, `LabelStoreCursor` | Resolves a name.                                                      |
| `toRootManifestResult`, `toExecutableManifestResult`                                                        | Validate manifest text.                                               |
| `RootManifest`, `ExecutableManifest`, `ManifestResult`, `AppVersion`                                        | Manifest types.                                                       |
| `dotNsUrl`                                                                                                  | Tells a product host from a website.                                  |
| `validateDotLabel`, `isValidDotLabel`, `validateDotName`, `isValidDotName`, `DotLabelResult`                | Name validation.                                                      |
| `getSandboxLabel`                                                                                           | A product's sandbox origin label.                                     |
| `isExecutableKind`                                                                                          | Whether a kind has an executable manifest.                            |
| `ResolverErrorName`, `isApiStoppedError`, `isExpectedReadError`                                             | Resolution errors, and whether the environment caused a read failure. |
| `loadResolve`                                                                                               | Lazy loader.                                                          |

## Design

- **Passed-in connection:** the resolver reads through the Asset Hub follow its owner already keeps.
- **Direct storage reads:** contracts are read from Revive storage slots, with no runtime call. A multi-slot read pins
  one block, so bytes are never torn.
- **Cleared records:** dotNS clears a name by raising a version and leaves the old bytes in storage. A record is
  returned only while it carries its name's current version and the name still resolves, read at the same block. So a
  cleared or revoked name, and a subname its parent ended, read as the contracts report them.
- **Checked primary names:** any address can store any text as its primary name, so a primary name is returned only when
  it passes the naming rules and the name's owner, read at the same block, is that address.
- **Composed reads:** a read built from other reads hands them a view of the API whose pin reuses the block it holds, so
  every part reads one state.
- **Batched reads:** a read of many slots sends a bounded number of keys in each storage call. A key the server discards
  goes out again.
- **Halts:** a read on a halted chain is retried a few times. The resolver spots a halt by the shared marker, so it
  never imports the chain pool.
- **Sync wait** has a timeout, since a chain with no peers never syncs.
- **Release:** a caller that is done ends the client, kept or building, so its lease closes.
- **Error names** are read verbatim by dashboards and Sentry filters. Never rename them.
- **Lazy loading:** the resolver is heavy and loads through `loadResolve`. Manifest validators stay off the chain code,
  so the eager path can take them.

### Naming rules

- **Label:** lowercase ASCII letters and digits, with inner hyphens. A registered label has at least 2 characters.
- **No `xn--`:** a punycode label can look like another name.
- **Subname sandbox label:** `sn--` plus a hash of the name, since a wildcard certificate covers one label. So no label
  may start with `sn--`.
- **Sandbox labels are frozen:** a product's origin and all its storage hang on its sandbox label. Changing how the
  label is made drops every user's data.
- **Contracts first:** check a rule change against the dotNS contracts (paritytech/dotns). Never refuse a name they can
  register.
