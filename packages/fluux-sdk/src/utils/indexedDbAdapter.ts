import * as idbMessages from './idbMessages'
import type { MessageStorageAdapter, GetMessagesOptions } from '../core/types/storage'
import type { Message, RoomMessage } from '../core/types'

/**
 * Adapter that wraps the existing IndexedDB implementation.
 */
export class IndexedDBMessageAdapter implements MessageStorageAdapter {
  async saveMessage(message: Message) { return idbMessages.saveMessage(message) }
  async saveMessages(messages: Message[]) { return idbMessages.saveMessages(messages) }
  async getMessage(id: string) { return idbMessages.getMessage(id) }
  async getMessageByStanzaId(stanzaId: string) { return idbMessages.getMessageByStanzaId(stanzaId) }
  async getMessages(conversationId: string, options?: GetMessagesOptions) { return idbMessages.getMessages(conversationId, options) }
  async getMessageCount(conversationId: string) { return idbMessages.getMessageCount(conversationId) }
  async getTotalMessageCount() { return idbMessages.getTotalMessageCount() }
  async updateMessage(id: string, updates: Partial<Message>) { return idbMessages.updateMessage(id, updates) }
  async deleteMessage(id: string) { return idbMessages.deleteMessage(id) }
  async deleteConversationMessages(conversationId: string) { return idbMessages.deleteConversationMessages(conversationId) }

  async saveRoomMessage(message: RoomMessage) { return idbMessages.saveRoomMessage(message) }
  async saveRoomMessages(messages: RoomMessage[]) { return idbMessages.saveRoomMessages(messages) }
  async getRoomMessage(id: string) { return idbMessages.getRoomMessage(id) }
  async getRoomMessageByStanzaId(stanzaId: string) { return idbMessages.getRoomMessageByStanzaId(stanzaId) }
  async getRoomMessages(roomJid: string, options?: GetMessagesOptions) { return idbMessages.getRoomMessages(roomJid, options) }
  async getRoomMessageCount(roomJid: string) { return idbMessages.getRoomMessageCount(roomJid) }
  async getTotalRoomMessageCount() { return idbMessages.getTotalRoomMessageCount() }
  async updateRoomMessage(id: string, updates: Partial<RoomMessage>) { return idbMessages.updateRoomMessage(id, updates) }
  async updateRoomMessageReactions(messageId: string, reactorNick: string, emojis: string[]) { return idbMessages.updateRoomMessageReactions(messageId, reactorNick, emojis) }
  async deleteRoomMessages(roomJid: string) { return idbMessages.deleteRoomMessages(roomJid) }
  async deleteRoomMessage(id: string) { return idbMessages.deleteRoomMessage(id) }
  
  async flushPendingRoomMessages() { return idbMessages.flushPendingRoomMessages() }
  async clearAllMessages() { return idbMessages.clearAllMessages() }
  async getOldestMessageTimestamp(conversationId: string) { return idbMessages.getOldestMessageTimestamp(conversationId) }
  async getOldestRoomMessageTimestamp(roomJid: string) { return idbMessages.getOldestRoomMessageTimestamp(roomJid) }
  async iterateAllMessages(batchSize: number, onBatch: (messages: Message[]) => Promise<void>) { return idbMessages.iterateAllMessages(batchSize, onBatch) }
  async iterateAllRoomMessages(batchSize: number, onBatch: (messages: RoomMessage[]) => Promise<void>) { return idbMessages.iterateAllRoomMessages(batchSize, onBatch) }
}
