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

export async function saveMessage(message: Message): Promise<void> {
  return activeAdapter.saveMessage(message)
}

export async function saveMessages(messages: Message[]): Promise<void> {
  return activeAdapter.saveMessages(messages)
}

export async function getMessage(id: string): Promise<Message | null> {
  return activeAdapter.getMessage(id)
}

export async function getMessageByStanzaId(stanzaId: string): Promise<Message | null> {
  return activeAdapter.getMessageByStanzaId(stanzaId)
}

export async function getMessages(conversationId: string, options: GetMessagesOptions = {}): Promise<Message[]> {
  return activeAdapter.getMessages(conversationId, options)
}

export async function getMessageCount(conversationId: string): Promise<number> {
  return activeAdapter.getMessageCount(conversationId)
}

export async function getTotalMessageCount(): Promise<number> {
  return activeAdapter.getTotalMessageCount()
}

export async function updateMessage(id: string, updates: Partial<Message>): Promise<void> {
  return activeAdapter.updateMessage(id, updates)
}

export async function deleteMessage(id: string): Promise<void> {
  return activeAdapter.deleteMessage(id)
}

export async function deleteConversationMessages(conversationId: string): Promise<void> {
  return activeAdapter.deleteConversationMessages(conversationId)
}

// =============================================================================
// Room Message Operations
// =============================================================================

export async function saveRoomMessage(message: RoomMessage): Promise<void> {
  return activeAdapter.saveRoomMessage(message)
}

export async function flushPendingRoomMessages(): Promise<void> {
  return activeAdapter.flushPendingRoomMessages()
}

export async function saveRoomMessages(messages: RoomMessage[]): Promise<void> {
  return activeAdapter.saveRoomMessages(messages)
}

export async function getRoomMessage(id: string): Promise<RoomMessage | null> {
  return activeAdapter.getRoomMessage(id)
}

export async function getRoomMessageByStanzaId(stanzaId: string): Promise<RoomMessage | null> {
  return activeAdapter.getRoomMessageByStanzaId(stanzaId)
}

export async function getRoomMessages(roomJid: string, options: GetMessagesOptions = {}): Promise<RoomMessage[]> {
  return activeAdapter.getRoomMessages(roomJid, options)
}

export async function getRoomMessageCount(roomJid: string): Promise<number> {
  return activeAdapter.getRoomMessageCount(roomJid)
}

export async function updateRoomMessage(id: string, updates: Partial<RoomMessage>): Promise<void> {
  return activeAdapter.updateRoomMessage(id, updates)
}

export async function updateRoomMessageReactions(messageId: string, reactorNick: string, emojis: string[]): Promise<boolean> {
  return activeAdapter.updateRoomMessageReactions(messageId, reactorNick, emojis)
}

export async function deleteRoomMessage(id: string): Promise<void> {
  return activeAdapter.deleteRoomMessage(id)
}

export async function deleteRoomMessages(roomJid: string): Promise<void> {
  return activeAdapter.deleteRoomMessages(roomJid)
}

// =============================================================================
// Utility Functions
// =============================================================================

export async function clearAllMessages(): Promise<void> {
  return activeAdapter.clearAllMessages()
}

export async function getOldestMessageTimestamp(conversationId: string): Promise<Date | null> {
  return activeAdapter.getOldestMessageTimestamp(conversationId)
}

export async function getOldestRoomMessageTimestamp(roomJid: string): Promise<Date | null> {
  return activeAdapter.getOldestRoomMessageTimestamp(roomJid)
}

export async function iterateAllMessages(batchSize: number, onBatch: (messages: Message[]) => Promise<void>): Promise<void> {
  return activeAdapter.iterateAllMessages(batchSize, onBatch)
}

export async function iterateAllRoomMessages(batchSize: number, onBatch: (messages: RoomMessage[]) => Promise<void>): Promise<void> {
  return activeAdapter.iterateAllRoomMessages(batchSize, onBatch)
}

export { type GetMessagesOptions }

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
