import type { MessageStorageAdapter, GetMessagesOptions } from '../core/types/storage'
import type { Message, RoomMessage } from '../core/types'

/**
 * In-Memory storage adapter used as a fallback for React Native
 * when no SQLite adapter is provided, or when IndexedDB is unavailable.
 */
export class InMemoryMessageAdapter implements MessageStorageAdapter {
  private messages: Map<string, Message> = new Map()
  private roomMessages: Map<string, RoomMessage> = new Map()

  private getRoomMessageCacheKey(message: { stanzaId?: string; roomJid: string; from: string; id: string }): string {
    return message.stanzaId || `${message.roomJid}:${message.from}:${message.id}`
  }

  async saveMessage(message: Message): Promise<void> {
    this.messages.set(message.id, { ...message })
  }

  async saveMessages(messages: Message[]): Promise<void> {
    for (const msg of messages) {
      this.messages.set(msg.id, { ...msg })
    }
  }

  async getMessage(id: string): Promise<Message | null> {
    return this.messages.get(id) || null
  }

  async getMessageByStanzaId(stanzaId: string): Promise<Message | null> {
    return Array.from(this.messages.values()).find(m => m.stanzaId === stanzaId) || null
  }

  async getMessages(conversationId: string, options?: GetMessagesOptions): Promise<Message[]> {
    let filtered = Array.from(this.messages.values()).filter(m => m.conversationId === conversationId)
    // Sort by timestamp
    filtered.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())

    if (options?.before) {
      filtered = filtered.filter(m => m.timestamp < options.before!)
    }
    if (options?.after) {
      filtered = filtered.filter(m => m.timestamp > options.after!)
    }

    if (options?.latest && !options.after && !options.before) {
      filtered = filtered.slice(-(options.limit || 50))
    } else if (options?.limit) {
      filtered = filtered.slice(0, options.limit)
    }

    return filtered
  }

  async getMessageCount(conversationId: string): Promise<number> {
    return Array.from(this.messages.values()).filter(m => m.conversationId === conversationId).length
  }

  async getTotalMessageCount(): Promise<number> {
    return this.messages.size
  }

  async updateMessage(id: string, updates: Partial<Message>): Promise<void> {
    const existing = this.messages.get(id)
    if (existing) {
      this.messages.set(id, { ...existing, ...updates })
    }
  }

  async deleteMessage(id: string): Promise<void> {
    this.messages.delete(id)
  }

  async deleteConversationMessages(conversationId: string): Promise<void> {
    for (const [id, msg] of this.messages.entries()) {
      if (msg.conversationId === conversationId) {
        this.messages.delete(id)
      }
    }
  }

  async saveRoomMessage(message: RoomMessage): Promise<void> {
    const key = this.getRoomMessageCacheKey(message)
    this.roomMessages.set(key, { ...message })
  }

  async saveRoomMessages(messages: RoomMessage[]): Promise<void> {
    for (const msg of messages) {
      const key = this.getRoomMessageCacheKey(msg)
      this.roomMessages.set(key, { ...msg })
    }
  }

  async getRoomMessage(id: string): Promise<RoomMessage | null> {
    return Array.from(this.roomMessages.values()).find(m => m.id === id) || null
  }

  async getRoomMessageByStanzaId(stanzaId: string): Promise<RoomMessage | null> {
    return Array.from(this.roomMessages.values()).find(m => m.stanzaId === stanzaId) || null
  }

  async getRoomMessages(roomJid: string, options?: GetMessagesOptions): Promise<RoomMessage[]> {
    let filtered = Array.from(this.roomMessages.values()).filter(m => m.roomJid === roomJid)
    filtered.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())

    if (options?.before) {
      filtered = filtered.filter(m => m.timestamp < options.before!)
    }
    if (options?.after) {
      filtered = filtered.filter(m => m.timestamp > options.after!)
    }

    if (options?.latest && !options.after && !options.before) {
      filtered = filtered.slice(-(options.limit || 50))
    } else if (options?.limit) {
      filtered = filtered.slice(0, options.limit)
    }

    return filtered
  }

  async getRoomMessageCount(roomJid: string): Promise<number> {
    return Array.from(this.roomMessages.values()).filter(m => m.roomJid === roomJid).length
  }

  async getTotalRoomMessageCount(): Promise<number> {
    return this.roomMessages.size
  }

  async updateRoomMessage(id: string, updates: Partial<RoomMessage>): Promise<void> {
    const existing = Array.from(this.roomMessages.values()).find(m => m.id === id)
    if (existing) {
      const key = this.getRoomMessageCacheKey(existing)
      this.roomMessages.set(key, { ...existing, ...updates })
    }
  }

  async updateRoomMessageReactions(messageId: string, reactorNick: string, emojis: string[]): Promise<boolean> {
    const existing = await this.getRoomMessage(messageId) || await this.getRoomMessageByStanzaId(messageId)
    if (!existing) return false

    const newReactions: Record<string, string[]> = {}
    if (existing.reactions) {
      for (const [emoji, reactors] of Object.entries(existing.reactions)) {
        const filtered = reactors.filter((nick) => nick !== reactorNick)
        if (filtered.length > 0) newReactions[emoji] = filtered
      }
    }
    for (const emoji of emojis) {
      if (!newReactions[emoji]) newReactions[emoji] = []
      newReactions[emoji].push(reactorNick)
    }

    const key = this.getRoomMessageCacheKey(existing)
    this.roomMessages.set(key, { ...existing, reactions: Object.keys(newReactions).length > 0 ? newReactions : undefined })
    return true
  }

  async deleteRoomMessages(roomJid: string): Promise<void> {
    for (const [key, msg] of this.roomMessages.entries()) {
      if (msg.roomJid === roomJid) this.roomMessages.delete(key)
    }
  }

  async deleteRoomMessage(id: string): Promise<void> {
    const existing = Array.from(this.roomMessages.values()).find(m => m.id === id)
    if (existing) {
      this.roomMessages.delete(this.getRoomMessageCacheKey(existing))
    }
  }

  async flushPendingRoomMessages(): Promise<void> {
    // In memory adapter handles everything synchronously, no flush needed
  }

  async clearAllMessages(): Promise<void> {
    this.messages.clear()
    this.roomMessages.clear()
  }

  async getOldestMessageTimestamp(conversationId: string): Promise<Date | null> {
    const filtered = Array.from(this.messages.values()).filter(m => m.conversationId === conversationId)
    if (filtered.length === 0) return null
    filtered.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
    return filtered[0].timestamp
  }

  async getOldestRoomMessageTimestamp(roomJid: string): Promise<Date | null> {
    const filtered = Array.from(this.roomMessages.values()).filter(m => m.roomJid === roomJid)
    if (filtered.length === 0) return null
    filtered.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
    return filtered[0].timestamp
  }

  async iterateAllMessages(batchSize: number, onBatch: (messages: Message[]) => Promise<void>): Promise<void> {
    const all = Array.from(this.messages.values())
    for (let i = 0; i < all.length; i += batchSize) {
      await onBatch(all.slice(i, i + batchSize))
    }
  }

  async iterateAllRoomMessages(batchSize: number, onBatch: (messages: RoomMessage[]) => Promise<void>): Promise<void> {
    const all = Array.from(this.roomMessages.values())
    for (let i = 0; i < all.length; i += batchSize) {
      await onBatch(all.slice(i, i + batchSize))
    }
  }
}
