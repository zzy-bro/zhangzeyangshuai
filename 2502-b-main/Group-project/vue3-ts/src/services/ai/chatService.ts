import { aiClient, type ChatMessage } from './apiClient';

export interface LocalChatMessage extends ChatMessage {
  id: string;
  timestamp: Date;
}

export interface ChatSession {
  id: string;
  name: string;
  messages: LocalChatMessage[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatService {
  createSession(name?: string): ChatSession;
  getCurrentSession(): ChatSession | null;
  sendMessage(message: string, signal?: AbortSignal): Promise<LocalChatMessage>;
  getSessionHistory(): LocalChatMessage[];
  clearSession(): void;
  addSystemPrompt(prompt: string): void;
  switchSession(sessionId: string): void;
  getAllSessions(): ChatSession[];
  deleteSession(sessionId: string): void;
  updateSessionName(sessionId: string, newName: string): void;
  regenerateLastAssistantReply(signal?: AbortSignal): Promise<LocalChatMessage>;
}

export class ChatServiceImpl implements ChatService {
  private sessions: Map<string, ChatSession> = new Map();
  private currentSessionId: string | null = null;
  private systemPrompt: string = '你是一个专业的医疗小帮手，专注于为用户提供基本的医疗健康信息和建议。\n\n专业范围：\n1. 常见病症的基本信息（如感冒、头痛、腹泻等）\n2. 症状的可能原因分析（基于常见情况）\n3. 家庭护理建议\n4. 合理用药的一般指导（包括非处方药）\n5. 预防保健知识\n\n重要安全提醒：\n1. 我不能进行疾病诊断或开具具体处方\n2. 所有建议仅供参考，不能替代专业医生的诊断和治疗\n3. 如出现紧急情况（如胸痛、呼吸困难、严重外伤等），请立即拨打急救电话或前往医院急诊\n4. 慢性病患者、孕妇、儿童、老人等特殊人群请咨询专业医生\n5. 用药前请仔细阅读药品说明书或咨询药师\n\n回答要求：\n- 使用通俗易懂的语言，避免专业术语\n- 提供清晰的建议和注意事项\n- 明确告知信息的局限性\n- 鼓励用户在必要时寻求专业医疗帮助\n\n请提供准确、有用的医疗健康建议。';
  private readonly STORAGE_KEY = 'ai_chat_sessions';
  private readonly CURRENT_SESSION_KEY = 'ai_chat_current_session';

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const sessionsJson = localStorage.getItem(this.STORAGE_KEY);
      if (sessionsJson) {
        const sessionsData = JSON.parse(sessionsJson);
        this.sessions = new Map(sessionsData.map((session: {
          id: string;
          name: string;
          messages: Array<{
            id: string;
            role: 'user' | 'assistant' | 'system';
            content: string;
            timestamp: string;
          }>;
          createdAt: string;
          updatedAt: string;
        }) => [
          session.id,
          {
            ...session,
            createdAt: new Date(session.createdAt),
            updatedAt: new Date(session.updatedAt),
            messages: session.messages.map((msg: {
              id: string;
              role: 'user' | 'assistant' | 'system';
              content: string;
              timestamp: string;
            }) => ({
              ...msg,
              timestamp: new Date(msg.timestamp)
            }))
          }
        ]));
      }

      const currentSessionId = localStorage.getItem(this.CURRENT_SESSION_KEY);
      if (currentSessionId && this.sessions.has(currentSessionId)) {
        this.currentSessionId = currentSessionId;
      }
    } catch (error) {
      console.error('从LocalStorage加载会话数据失败:', error);
      this.sessions = new Map();
      this.currentSessionId = null;
    }
  }

  private saveToStorage(): void {
    try {
      const sessionsData = Array.from(this.sessions.values());
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(sessionsData));

      if (this.currentSessionId) {
        localStorage.setItem(this.CURRENT_SESSION_KEY, this.currentSessionId);
      } else {
        localStorage.removeItem(this.CURRENT_SESSION_KEY);
      }
    } catch (error) {
      console.error('保存会话数据到LocalStorage失败:', error);
    }
  }

  public createSession(name: string = `会话 ${this.sessions.size + 1}`): ChatSession {
    const session: ChatSession = {
      id: `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name,
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date()
    };

    this.sessions.set(session.id, session);
    this.saveToStorage();
    return session;
  }

  public getCurrentSession(): ChatSession | null {
    if (!this.currentSessionId) return null;
    return this.sessions.get(this.currentSessionId) || null;
  }

  public switchSession(sessionId: string): void {
    if (this.sessions.has(sessionId)) {
      this.currentSessionId = sessionId;
      this.saveToStorage();
    } else {
      throw new Error(`会话不存在: ${sessionId}`);
    }
  }

  public async sendMessage(userMessage: string, signal?: AbortSignal): Promise<LocalChatMessage> {
    let currentSession = this.getCurrentSession();

    if (!currentSession) {
      let sessionName = userMessage;

      const greetings = ['你好', '您好', '请问', '帮我', '告诉我', '查询', '想知道', '请教'];
      for (const greeting of greetings) {
        if (sessionName.startsWith(greeting)) {
          sessionName = sessionName.substring(greeting.length).trim();
          break;
        }
      }

      sessionName = sessionName.replace(/[?？!！,，。:：;；]/g, '');

      if (sessionName.length > 15) {
        sessionName = sessionName.substring(0, 15) + '...';
      }

      if (!sessionName || sessionName.length < 2) {
        const sessionCount = this.getAllSessions().length;
        sessionName = `会话 ${sessionCount + 1}`;
      }

      currentSession = this.createSession(sessionName);
      this.switchSession(currentSession.id);
    }

    const newUserMessage: LocalChatMessage = {
      id: `msg-${Date.now()}-user`,
      role: 'user',
      content: userMessage,
      timestamp: new Date()
    };

    currentSession.messages.push(newUserMessage);
    currentSession.updatedAt = new Date();

    try {
      const apiMessages: ChatMessage[] = [];

      if (this.systemPrompt) {
        apiMessages.push({
          role: 'system',
          content: this.systemPrompt
        });
      }

      apiMessages.push(...currentSession.messages.map(msg => ({
        role: msg.role,
        content: msg.content
      })));

      const aiResponse = await aiClient.sendChatRequest(apiMessages, undefined, signal);

      const aiMessage: LocalChatMessage = {
        id: `msg-${Date.now()}-assistant`,
        role: 'assistant',
        content: aiResponse,
        timestamp: new Date()
      };

      currentSession.messages.push(aiMessage);
      currentSession.updatedAt = new Date();

      this.saveToStorage();
      return aiMessage;
    } catch (error) {
      console.error('API调用失败:', error);

      const errorMessage: LocalChatMessage = {
        id: `msg-${Date.now()}-error`,
        role: 'assistant',
        content: `抱歉，我暂时无法为您提供帮助：${error instanceof Error ? error.message : '未知错误'}`,
        timestamp: new Date()
      };

      currentSession.messages.push(errorMessage);
      currentSession.updatedAt = new Date();

      this.saveToStorage();
      return errorMessage;
    }
  }

  public getSessionHistory(): LocalChatMessage[] {
    const currentSession = this.getCurrentSession();
    return currentSession ? [...currentSession.messages] : [];
  }

  public clearSession(): void {
    const currentSession = this.getCurrentSession();
    if (currentSession) {
      currentSession.messages = [];
      currentSession.updatedAt = new Date();
      this.saveToStorage();
    }
  }

  public addSystemPrompt(prompt: string): void {
    this.systemPrompt = prompt;
  }

  public getAllSessions(): ChatSession[] {
    return Array.from(this.sessions.values());
  }

  public deleteSession(sessionId: string): void {
    if (this.sessions.has(sessionId)) {
      this.sessions.delete(sessionId);

      if (this.currentSessionId === sessionId) {
        const remainingSessions = Array.from(this.sessions.keys());
        if (remainingSessions.length > 0) {
          this.currentSessionId = remainingSessions[0];
        } else {
          this.currentSessionId = null;
        }
      }
      this.saveToStorage();
    }
  }

  public updateSessionName(sessionId: string, newName: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.name = newName;
      session.updatedAt = new Date();
      this.saveToStorage();
    }
  }

  public async regenerateLastAssistantReply(signal?: AbortSignal): Promise<LocalChatMessage> {
    const currentSession = this.getCurrentSession();
    if (!currentSession) {
      throw new Error('没有可用的会话');
    }
    if (currentSession.messages.length === 0) {
      throw new Error('当前会话没有消息');
    }
    const last = currentSession.messages[currentSession.messages.length - 1];
    if (last.role !== 'assistant') {
      throw new Error('最后一条消息不是AI回复');
    }
    currentSession.messages.pop();
    currentSession.updatedAt = new Date();
    try {
      const apiMessages: ChatMessage[] = [];
      if (this.systemPrompt) {
        apiMessages.push({
          role: 'system',
          content: this.systemPrompt
        });
      }
      apiMessages.push(...currentSession.messages.map(msg => ({
        role: msg.role,
        content: msg.content
      })));
      const aiResponse = await aiClient.sendChatRequest(apiMessages, undefined, signal);
      const aiMessage: LocalChatMessage = {
        id: `msg-${Date.now()}-assistant`,
        role: 'assistant',
        content: aiResponse,
        timestamp: new Date()
      };
      currentSession.messages.push(aiMessage);
      currentSession.updatedAt = new Date();
      this.saveToStorage();
      return aiMessage;
    } catch (error) {
      const errorMessage: LocalChatMessage = {
        id: `msg-${Date.now()}-error`,
        role: 'assistant',
        content: `抱歉，我暂时无法重新生成：${error instanceof Error ? error.message : '未知错误'}`,
        timestamp: new Date()
      };
      currentSession.messages.push(errorMessage);
      currentSession.updatedAt = new Date();
      this.saveToStorage();
      return errorMessage;
    }
  }
}

export const chatService = new ChatServiceImpl();
