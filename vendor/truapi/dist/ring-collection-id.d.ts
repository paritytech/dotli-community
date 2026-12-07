import { type HexString } from "./scale.js";
/**
 * Encode a ring collection name as its `CollectionId` junction value.
 *
 * A collection identifier is the UTF-8 name padded with spaces to 32 bytes, so
 * `"pop:polkadot.network/people"` is stored as
 * `"pop:polkadot.network/people     "`. Throws a `RangeError` for a name longer
 * than 32 bytes.
 */
export declare function ringCollectionId(name: string): HexString;
