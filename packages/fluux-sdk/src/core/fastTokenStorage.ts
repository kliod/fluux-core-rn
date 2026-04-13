/**
 * FAST Token Storage (XEP-0484)
 *
 * Provides KVStorage-backed persistence for FAST authentication tokens.
 * Tokens allow password-less reconnection for up to 14 days on web.
 *
 * Storage key pattern: `fluux:fast-token:{bare-jid}`
 * Token format: { mechanism, token, expiry } as JSON
 *
 * @see https://xmpp.org/extensions/xep-0484.html
 */

import type { KVStorageAdapter } from './types/storage'

const STORAGE_PREFIX = 'fluux:fast-token:'

/** Maximum client-side token lifetime: 14 days */
const MAX_TTL_MS = 14 * 24 * 60 * 60 * 1000

export interface FastToken {
  /** SASL mechanism the token is bound to (e.g., 'HT-SHA-256-NONE') */
  mechanism: string
  /** The opaque token string issued by the server */
  token: string
  /** ISO 8601 expiry timestamp */
  expiry: string
}

function storageKey(jid: string): string {
  return `${STORAGE_PREFIX}${jid}`
}

// Global active KV storage adapter (defaults to synchronous localStorage if available)
let activeKVStorage: KVStorageAdapter = {
  getItem: (key) => typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null,
  setItem: (key, value) => { if (typeof localStorage !== 'undefined') localStorage.setItem(key, value) },
  removeItem: (key) => { if (typeof localStorage !== 'undefined') localStorage.removeItem(key) }
}

export function setKVStorageAdapter(adapter: KVStorageAdapter) {
  activeKVStorage = adapter
}

/**
 * Save a FAST token to KV storage for the given JID.
 *
 * The expiry is capped at 14 days from now. If the server provides
 * an earlier expiry, that is preserved.
 */
export async function saveFastToken(
  jid: string,
  tokenData: { mechanism: string; token: string; expiry?: string }
): Promise<void> {
  const maxExpiry = new Date(Date.now() + MAX_TTL_MS).toISOString()
  let expiry = maxExpiry

  if (tokenData.expiry) {
    const serverExpiry = new Date(tokenData.expiry)
    if (!isNaN(serverExpiry.getTime()) && serverExpiry.toISOString() < maxExpiry) {
      expiry = serverExpiry.toISOString()
    }
  }

  const stored: FastToken = {
    mechanism: tokenData.mechanism,
    token: tokenData.token,
    expiry,
  }

  try {
    await activeKVStorage.setItem(storageKey(jid), JSON.stringify(stored))
  } catch {
    // storage full or unavailable — token won't persist
  }
}

/**
 * Retrieve a FAST token from storage for the given JID.
 *
 * Returns null if no token exists or the token has expired.
 * Expired tokens are auto-deleted (lazy cleanup).
 */
export async function fetchFastToken(jid: string): Promise<FastToken | null> {
  try {
    const raw = await activeKVStorage.getItem(storageKey(jid))
    if (!raw) return null

    const stored: FastToken = JSON.parse(raw)

    // Validate required fields
    if (!stored.mechanism || !stored.token || !stored.expiry) {
      await activeKVStorage.removeItem(storageKey(jid))
      return null
    }

    // Check expiry
    if (new Date(stored.expiry) <= new Date()) {
      await activeKVStorage.removeItem(storageKey(jid))
      return null
    }

    return stored
  } catch {
    // Corrupted data — clean up
    try {
      await activeKVStorage.removeItem(storageKey(jid))
    } catch {}
    return null
  }
}

/**
 * Delete the FAST token for the given JID from storage.
 */
export async function deleteFastToken(jid: string): Promise<void> {
  try {
    await activeKVStorage.removeItem(storageKey(jid))
  } catch {}
}

/**
 * Check whether a non-expired FAST token exists for the given JID.
 *
 * This only checks client-side token existence and expiry.
 * Server-side FAST support is verified during SASL2 negotiation by xmpp.js.
 */
export async function hasFastToken(jid: string): Promise<boolean> {
  return (await fetchFastToken(jid)) !== null
}
