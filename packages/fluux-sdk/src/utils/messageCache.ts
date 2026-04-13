import type { MessageStorageAdapter, GetMessagesOptions } from '../core/types/storage'
import { IndexedDBMessageAdapter } from './indexedDbAdapter'
import { InMemoryMessageAdapter } from './inMemoryAdapter'
import type { Message, RoomMessage } from '../core/types'

/**
 * Check if IndexedDB is available (useful for default fallback).
 */
export function isMessageCacheAvailable(): boolean {
  try {
    return typeof indexedDB !== 'undefined' && indexedDB !== null
  } catch {
    return false
  }
}

// Active storage adapter (defaults to IndexedDB if available, otherwise in-memory)
let activeAdapter: MessageStorageAdapter = isMessageCacheAvailable()
  ? new IndexedDBMessageAdapter()
  : new InMemoryMessageAdapter()

/**
 * Set a custom storage adapter for messages.
 * This is crucial for React Native where we might want to use SQLite.
 */
export function setMessageStorageAdapter(adapter: MessageStorageAdapter): void {
  activeAdapter = adapter
}

// Proxy all storage adapter operations to the active adapter

// =============================================================================
// Chat Message Operations
// =============================================================================

/**
 * Save a chat message to storage.
 * Upserts - will overwrite if message with same ID exists.
 */
export async function saveMessage(message: Message): Promise<void> {
  return activeAdapter.saveMessage(message)
}

/**
 * Save multiple chat messages to storage in a single transaction/batch.
 */
export async function saveMessages(messages: Message[]): Promise<void> {
  return activeAdapter.saveMessages(messages)
}

/**
 * Get a chat message by its client-generated ID.
 */
export async function getMessage(id: string): Promise<Message | null> {
  return activeAdapter.getMessage(id)
}

/**
 * Get a chat message by its server-assigned stanzaId (for MAM deduplication).
 */
export async function getMessageByStanzaId(stanzaId: string): Promise<Message | null> {
  return activeAdapter.getMessageByStanzaId(stanzaId)
}

/**
 * Get messages for a conversation with optional pagination.
 * Messages are returned in chronological order (oldest first).
 */
export async function getMessages(conversationId: string, options: GetMessagesOptions = {}): Promise<Message[]> {
  return activeAdapter.getMessages(conversationId, options)
}

/**
 * Get the count of messages for a conversation.
 */
export async function getMessageCount(conversationId: string): Promise<number> {
  return activeAdapter.getMessageCount(conversationId)
}

/**
 * Count all chat messages across all conversations.
 */
export async function getTotalMessageCount(): Promise<number> {
  return activeAdapter.getTotalMessageCount()
}

/**
 * Update specific fields of a chat message.
 */
export async function updateMessage(id: string, updates: Partial<Message>): Promise<void> {
  return activeAdapter.updateMessage(id, updates)
}

/**
 * Delete a chat message by ID.
 */
export async function deleteMessage(id: string): Promise<void> {
  return activeAdapter.deleteMessage(id)
}

/**
 * Delete all messages for a conversation.
 */
export async function deleteConversationMessages(conversationId: string): Promise<void> {
  return activeAdapter.deleteConversationMessages(conversationId)
}

// =============================================================================
// Room Message Operations
// =============================================================================

/**
 * Save a room message to storage.
 * May use a write buffer to batch rapid writes depending on the adapter.
 */
export async function saveRoomMessage(message: RoomMessage): Promise<void> {
  return activeAdapter.saveRoomMessage(message)
}

/**
 * Force flush any pending room messages immediately.
 * Call this before disconnect or when ensuring data persistence.
 */
export async function flushPendingRoomMessages(): Promise<void> {
  return activeAdapter.flushPendingRoomMessages()
}

/**
 * Save multiple room messages to storage in a single batch.
 */
export async function saveRoomMessages(messages: RoomMessage[]): Promise<void> {
  return activeAdapter.saveRoomMessages(messages)
}

/**
 * Get a room message by its client-generated ID.
 */
export async function getRoomMessage(id: string): Promise<RoomMessage | null> {
  return activeAdapter.getRoomMessage(id)
}

/**
 * Get a room message by its stanzaId.
 */
export async function getRoomMessageByStanzaId(stanzaId: string): Promise<RoomMessage | null> {
  return activeAdapter.getRoomMessageByStanzaId(stanzaId)
}

/**
 * Get messages for a room with optional pagination.
 * Messages are returned in chronological order (oldest first).
 */
export async function getRoomMessages(roomJid: string, options: GetMessagesOptions = {}): Promise<RoomMessage[]> {
  return activeAdapter.getRoomMessages(roomJid, options)
}

/**
 * Get the count of messages for a room.
 */
export async function getRoomMessageCount(roomJid: string): Promise<number> {
  return activeAdapter.getRoomMessageCount(roomJid)
}

/**
 * Update specific fields of a room message.
 */
export async function updateRoomMessage(id: string, updates: Partial<RoomMessage>): Promise<void> {
  return activeAdapter.updateRoomMessage(id, updates)
}

/**
 * Update reactions for a room message.
 * @returns true if the message was found and updated, false otherwise.
 */
export async function updateRoomMessageReactions(messageId: string, reactorNick: string, emojis: string[]): Promise<boolean> {
  return activeAdapter.updateRoomMessageReactions(messageId, reactorNick, emojis)
}

/**
 * Delete a room message by ID.
 */
export async function deleteRoomMessage(id: string): Promise<void> {
  return activeAdapter.deleteRoomMessage(id)
}

/**
 * Delete all messages for a room.
 */
export async function deleteRoomMessages(roomJid: string): Promise<void> {
  return activeAdapter.deleteRoomMessages(roomJid)
}

// =============================================================================
// Utility Functions
// =============================================================================

/**
 * Completely clear all stored chat and room messages.
 */
export async function clearAllMessages(): Promise<void> {
  return activeAdapter.clearAllMessages()
}

/**
 * Get the oldest chat message timestamp for a conversation.
 */
export async function getOldestMessageTimestamp(conversationId: string): Promise<Date | null> {
  return activeAdapter.getOldestMessageTimestamp(conversationId)
}

/**
 * Get the oldest room message timestamp for a room.
 */
export async function getOldestRoomMessageTimestamp(roomJid: string): Promise<Date | null> {
  return activeAdapter.getOldestRoomMessageTimestamp(roomJid)
}

/**
 * Iterate all stored chat messages in batches.
 * Used for search index backfill.
 */
export async function iterateAllMessages(batchSize: number, onBatch: (messages: Message[]) => Promise<void>): Promise<void> {
  return activeAdapter.iterateAllMessages(batchSize, onBatch)
}

/**
 * Iterate all stored room messages in batches.
 * Used for search index backfill.
 */
export async function iterateAllRoomMessages(batchSize: number, onBatch: (messages: RoomMessage[]) => Promise<void>): Promise<void> {
  return activeAdapter.iterateAllRoomMessages(batchSize, onBatch)
}

export { type GetMessagesOptions }

/**
 * Count all room messages across all rooms.
 */
export async function getTotalRoomMessageCount(): Promise<number> {
  return activeAdapter.getTotalRoomMessageCount()
}

// =============================================================================
// Testing utilities (not exported in production builds)
// =============================================================================

export async function _resetDBForTesting(): Promise<void> {
  if (activeAdapter.constructor.name === 'IndexedDBMessageAdapter') {
    const idb = await import('./idbMessages')
    idb._resetDBForTesting()
  }
}
