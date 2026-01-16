/**
 * IndexedDB 数据库封装
 * 使用 Dexie.js 进行数据持久化
 *
 * 注意：需要先安装 dexie: npm install dexie
 */

// 动态导入 Dexie，如果未安装则使用 fallback
let Dexie;
let db;
let dbReady = false;

// 尝试初始化 Dexie
async function initDB() {
  if (dbReady) return db;

  try {
    // 动态导入 Dexie
    const dexieModule = await import('dexie');
    Dexie = dexieModule.default || dexieModule.Dexie;

    // 创建数据库实例
    db = new Dexie('ClaudeCodeUI');

    // 定义 Schema
    db.version(1).stores({
      // 消息表 - 按 sessionId 和 timestamp 索引
      messages: '++id, sessionId, timestamp, role, [sessionId+timestamp]',

      // 会话表
      sessions: 'id, projectPath, agentType, createdAt, updatedAt',

      // 草稿表 - 保存未发送的消息
      drafts: 'sessionId, content, attachments, updatedAt',

      // 缓存表 - 存储其他临时数据
      cache: 'key, value, expiresAt',
    });

    dbReady = true;
    console.log('IndexedDB initialized successfully');
    return db;
  } catch (error) {
    console.warn('Failed to initialize IndexedDB, using fallback:', error);
    dbReady = false;
    return null;
  }
}

// 确保数据库已初始化
async function ensureDB() {
  if (!dbReady) {
    await initDB();
  }
  return db;
}

// ============ 消息操作 ============

export const messagesDB = {
  /**
   * 批量添加消息
   */
  async addMessages(sessionId, messages) {
    const database = await ensureDB();
    if (!database) return fallbackStorage.addMessages(sessionId, messages);

    const items = messages.map(msg => ({
      ...msg,
      sessionId,
      timestamp: msg.timestamp || Date.now(),
    }));
    return database.messages.bulkAdd(items);
  },

  /**
   * 获取会话消息（分页）
   */
  async getMessages(sessionId, { limit = 50, before = null } = {}) {
    const database = await ensureDB();
    if (!database) return fallbackStorage.getMessages(sessionId, { limit, before });

    let query = database.messages
      .where('sessionId')
      .equals(sessionId)
      .reverse(); // 最新的在前

    if (before) {
      query = query.and(msg => msg.timestamp < before);
    }

    return query.limit(limit).toArray();
  },

  /**
   * 获取最新消息
   */
  async getLatestMessages(sessionId, limit = 50) {
    const database = await ensureDB();
    if (!database) return fallbackStorage.getLatestMessages(sessionId, limit);

    const messages = await database.messages
      .where('sessionId')
      .equals(sessionId)
      .reverse()
      .limit(limit)
      .toArray();

    return messages.reverse(); // 恢复正序
  },

  /**
   * 添加单条消息
   */
  async addMessage(sessionId, message) {
    const database = await ensureDB();
    if (!database) return fallbackStorage.addMessage(sessionId, message);

    return database.messages.add({
      ...message,
      sessionId,
      timestamp: message.timestamp || Date.now(),
    });
  },

  /**
   * 更新消息
   */
  async updateMessage(id, updates) {
    const database = await ensureDB();
    if (!database) return fallbackStorage.updateMessage(id, updates);

    return database.messages.update(id, updates);
  },

  /**
   * 删除会话所有消息
   */
  async deleteSessionMessages(sessionId) {
    const database = await ensureDB();
    if (!database) return fallbackStorage.deleteSessionMessages(sessionId);

    return database.messages.where('sessionId').equals(sessionId).delete();
  },

  /**
   * 获取消息数量
   */
  async getMessageCount(sessionId) {
    const database = await ensureDB();
    if (!database) return fallbackStorage.getMessageCount(sessionId);

    return database.messages.where('sessionId').equals(sessionId).count();
  },

  /**
   * 搜索消息
   */
  async searchMessages(sessionId, keyword) {
    const database = await ensureDB();
    if (!database) return fallbackStorage.searchMessages(sessionId, keyword);

    const messages = await database.messages
      .where('sessionId')
      .equals(sessionId)
      .toArray();

    const lowerKeyword = keyword.toLowerCase();
    return messages.filter(msg =>
      msg.content?.toLowerCase().includes(lowerKeyword)
    );
  },
};

// ============ 会话操作 ============

export const sessionsDB = {
  async save(session) {
    const database = await ensureDB();
    if (!database) return fallbackStorage.saveSession(session);

    return database.sessions.put({
      ...session,
      updatedAt: Date.now(),
    });
  },

  async get(id) {
    const database = await ensureDB();
    if (!database) return fallbackStorage.getSession(id);

    return database.sessions.get(id);
  },

  async getByProject(projectPath) {
    const database = await ensureDB();
    if (!database) return fallbackStorage.getSessionsByProject(projectPath);

    return database.sessions.where('projectPath').equals(projectPath).toArray();
  },

  async delete(id) {
    const database = await ensureDB();
    if (!database) return fallbackStorage.deleteSession(id);

    await messagesDB.deleteSessionMessages(id);
    return database.sessions.delete(id);
  },

  async getAll() {
    const database = await ensureDB();
    if (!database) return fallbackStorage.getAllSessions();

    return database.sessions.toArray();
  },
};

// ============ 草稿操作 ============

export const draftsDB = {
  async save(sessionId, content, attachments = []) {
    const database = await ensureDB();
    if (!database) return fallbackStorage.saveDraft(sessionId, content, attachments);

    return database.drafts.put({
      sessionId,
      content,
      attachments,
      updatedAt: Date.now(),
    });
  },

  async get(sessionId) {
    const database = await ensureDB();
    if (!database) return fallbackStorage.getDraft(sessionId);

    return database.drafts.get(sessionId);
  },

  async delete(sessionId) {
    const database = await ensureDB();
    if (!database) return fallbackStorage.deleteDraft(sessionId);

    return database.drafts.delete(sessionId);
  },
};

// ============ 缓存操作 ============

export const cacheDB = {
  async set(key, value, ttlMs = 3600000) { // 默认1小时
    const database = await ensureDB();
    if (!database) return fallbackStorage.setCache(key, value, ttlMs);

    return database.cache.put({
      key,
      value,
      expiresAt: Date.now() + ttlMs,
    });
  },

  async get(key) {
    const database = await ensureDB();
    if (!database) return fallbackStorage.getCache(key);

    const item = await database.cache.get(key);
    if (!item) return null;

    if (item.expiresAt < Date.now()) {
      await database.cache.delete(key);
      return null;
    }

    return item.value;
  },

  async delete(key) {
    const database = await ensureDB();
    if (!database) return fallbackStorage.deleteCache(key);

    return database.cache.delete(key);
  },

  // 清理过期缓存
  async cleanup() {
    const database = await ensureDB();
    if (!database) return;

    const now = Date.now();
    return database.cache.where('expiresAt').below(now).delete();
  },
};

// ============ 数据迁移 ============

export async function migrateFromLocalStorage() {
  const database = await ensureDB();
  if (!database) {
    console.warn('Cannot migrate: IndexedDB not available');
    return;
  }

  // 迁移 localStorage 中的消息数据
  const keys = Object.keys(localStorage);

  for (const key of keys) {
    if (key.startsWith('chat_messages_')) {
      try {
        const projectPath = key.replace('chat_messages_', '');
        const messagesJson = localStorage.getItem(key);
        const messages = JSON.parse(messagesJson);

        if (Array.isArray(messages) && messages.length > 0) {
          // 生成一个临时 sessionId
          const sessionId = `migrated_${projectPath}_${Date.now()}`;
          await messagesDB.addMessages(sessionId, messages);

          // 创建会话记录
          await sessionsDB.save({
            id: sessionId,
            projectPath,
            agentType: 'claude',
            createdAt: Date.now(),
          });

          // 删除旧数据
          localStorage.removeItem(key);
          console.log(`Migrated ${messages.length} messages from ${key}`);
        }
      } catch (error) {
        console.error(`Failed to migrate ${key}:`, error);
      }
    }
  }
}

// ============ Fallback 存储 (使用 localStorage) ============

const fallbackStorage = {
  // 消息
  addMessages(sessionId, messages) {
    const key = `idb_messages_${sessionId}`;
    const existing = JSON.parse(localStorage.getItem(key) || '[]');
    localStorage.setItem(key, JSON.stringify([...existing, ...messages]));
  },

  getMessages(sessionId, { limit = 50, before = null } = {}) {
    const key = `idb_messages_${sessionId}`;
    let messages = JSON.parse(localStorage.getItem(key) || '[]');
    if (before) {
      messages = messages.filter(m => m.timestamp < before);
    }
    return messages.slice(-limit);
  },

  getLatestMessages(sessionId, limit = 50) {
    return this.getMessages(sessionId, { limit });
  },

  addMessage(sessionId, message) {
    this.addMessages(sessionId, [message]);
  },

  updateMessage(id, updates) {
    // 简化实现：无法高效更新
    console.warn('updateMessage not fully supported in fallback mode');
  },

  deleteSessionMessages(sessionId) {
    localStorage.removeItem(`idb_messages_${sessionId}`);
  },

  getMessageCount(sessionId) {
    const messages = JSON.parse(localStorage.getItem(`idb_messages_${sessionId}`) || '[]');
    return messages.length;
  },

  searchMessages(sessionId, keyword) {
    const messages = JSON.parse(localStorage.getItem(`idb_messages_${sessionId}`) || '[]');
    const lowerKeyword = keyword.toLowerCase();
    return messages.filter(m => m.content?.toLowerCase().includes(lowerKeyword));
  },

  // 会话
  saveSession(session) {
    const sessions = JSON.parse(localStorage.getItem('idb_sessions') || '{}');
    sessions[session.id] = { ...session, updatedAt: Date.now() };
    localStorage.setItem('idb_sessions', JSON.stringify(sessions));
  },

  getSession(id) {
    const sessions = JSON.parse(localStorage.getItem('idb_sessions') || '{}');
    return sessions[id] || null;
  },

  getSessionsByProject(projectPath) {
    const sessions = JSON.parse(localStorage.getItem('idb_sessions') || '{}');
    return Object.values(sessions).filter(s => s.projectPath === projectPath);
  },

  deleteSession(id) {
    const sessions = JSON.parse(localStorage.getItem('idb_sessions') || '{}');
    delete sessions[id];
    localStorage.setItem('idb_sessions', JSON.stringify(sessions));
    this.deleteSessionMessages(id);
  },

  getAllSessions() {
    const sessions = JSON.parse(localStorage.getItem('idb_sessions') || '{}');
    return Object.values(sessions);
  },

  // 草稿
  saveDraft(sessionId, content, attachments) {
    const drafts = JSON.parse(localStorage.getItem('idb_drafts') || '{}');
    drafts[sessionId] = { content, attachments, updatedAt: Date.now() };
    localStorage.setItem('idb_drafts', JSON.stringify(drafts));
  },

  getDraft(sessionId) {
    const drafts = JSON.parse(localStorage.getItem('idb_drafts') || '{}');
    return drafts[sessionId] || null;
  },

  deleteDraft(sessionId) {
    const drafts = JSON.parse(localStorage.getItem('idb_drafts') || '{}');
    delete drafts[sessionId];
    localStorage.setItem('idb_drafts', JSON.stringify(drafts));
  },

  // 缓存
  setCache(key, value, ttlMs) {
    const cache = JSON.parse(localStorage.getItem('idb_cache') || '{}');
    cache[key] = { value, expiresAt: Date.now() + ttlMs };
    localStorage.setItem('idb_cache', JSON.stringify(cache));
  },

  getCache(key) {
    const cache = JSON.parse(localStorage.getItem('idb_cache') || '{}');
    const item = cache[key];
    if (!item) return null;
    if (item.expiresAt < Date.now()) {
      delete cache[key];
      localStorage.setItem('idb_cache', JSON.stringify(cache));
      return null;
    }
    return item.value;
  },

  deleteCache(key) {
    const cache = JSON.parse(localStorage.getItem('idb_cache') || '{}');
    delete cache[key];
    localStorage.setItem('idb_cache', JSON.stringify(cache));
  },
};

// 导出数据库实例获取函数
export { initDB, ensureDB };
export default { messagesDB, sessionsDB, draftsDB, cacheDB, migrateFromLocalStorage };
