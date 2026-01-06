<script setup lang="ts">
import { ref, reactive, onMounted, nextTick, watch } from 'vue';
import { chatService, type ChatSession, type LocalChatMessage } from '../services/ai/chatService';
import { aiClient } from '../services/ai/apiClient';

const messages = ref<LocalChatMessage[]>([]);
const inputValue = ref('');
const loading = ref(false);
const error = ref<string | null>(null);
const sessions = ref<ChatSession[]>([]);
const currentSession = ref<ChatSession | null>(null);
const messagesEndRef = ref<HTMLElement | null>(null);
const isSessionsListExpanded = ref(true);
const showEmergency = ref(false);
const emergencyNote = ref('');
const selectedSymptoms = reactive<Record<string, string[]>>({});
const selectedGroup = ref('');
const abortController = ref<AbortController | null>(null);

const emergencyGroups: Record<string, string[]> = {
  '成人': ['胸痛', '呼吸困难', '严重出血', '昏迷', '剧烈腹痛', '抽搐', '严重过敏反应', '高烧不退', '头部外伤', '疑似中毒'],
  '儿童': ['高烧不退', '呼吸困难', '抽搐', '腹泻脱水', '过敏反应', '头部外伤', '误食中毒'],
  '孕妇': ['腹痛伴出血', '呼吸困难', '高血压头痛', '胎动异常', '严重呕吐脱水', '过敏反应', '晕厥'],
  '老年人': ['胸痛', '呼吸困难', '意识障碍', '跌倒外伤', '心悸气短', '高热谵妄', '严重过敏反应']
};

const quickTemplates = [
  { label: '症状自查', content: '请帮我进行症状自查：主要症状、持续时间、伴随症状、诱因、既往史、用药史、过敏史、近期体检结果。请按结构化步骤给出可能原因与就医建议。' },
  { label: '用药咨询', content: '我想进行用药咨询：请根据常见非处方药给出适应症、用法用量、禁忌与注意事项，并提醒阅读说明书和遵医嘱。' },
  { label: '健康建议', content: '请给出针对常见场景的健康建议：作息、饮食、运动、心理健康与压力管理，分项列点，含可执行清单。' },
  { label: '体检解读', content: '请帮我解读体检报告：按项目逐条说明可能意义、是否异常、建议随访或复查的时间与项目。' },
  { label: '疫苗咨询', content: '请提供疫苗接种咨询：适用人群、接种程序、常见不良反应与注意事项，并提醒咨询当地疾控机构。' }
];

const scrollToBottom = () => {
  nextTick(() => {
    messagesEndRef.value?.scrollIntoView({ behavior: 'smooth' });
  });
};

const loadSessions = () => {
  const allSessions = chatService.getAllSessions();
  sessions.value = allSessions;

  const current = chatService.getCurrentSession();
  if (current) {
    currentSession.value = current;
    messages.value = current.messages;
    setTimeout(scrollToBottom, 0);
  }
};

const handleSendMessage = async (overrideMessage?: string) => {
  const content = overrideMessage ?? inputValue.value.trim();
  if (!content || loading.value) return;

  inputValue.value = '';
  loading.value = true;
  error.value = null;

  if (abortController.value) {
    abortController.value.abort();
  }
  abortController.value = new AbortController();

  try {
    const sendMessagePromise = chatService.sendMessage(content, abortController.value.signal);
    const updatedHistory = chatService.getSessionHistory();

    messages.value = updatedHistory;
    setTimeout(scrollToBottom, 0);

    await sendMessagePromise;

    const finalHistory = chatService.getSessionHistory();
    messages.value = finalHistory;
    setTimeout(scrollToBottom, 0);
  } catch (err) {
    if (err instanceof Error && err.message !== 'API请求已取消') {
      error.value = err.message;
    }
  } finally {
    loading.value = false;
    abortController.value = null;
  }
};

const applyTemplate = (t: { label: string; content: string }) => {
  inputValue.value = t.content;
};

const handleCopy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
  } catch {}
};

const handleRegenerate = async () => {
  if (loading.value) return;
  loading.value = true;
  error.value = null;

  if (abortController.value) {
    abortController.value.abort();
  }
  abortController.value = new AbortController();

  try {
    await chatService.regenerateLastAssistantReply(abortController.value.signal);
    const finalHistory = chatService.getSessionHistory();
    messages.value = finalHistory;
    setTimeout(scrollToBottom, 0);
  } catch (err) {
    if (err instanceof Error) {
      error.value = err.message;
    } else {
      error.value = '重新生成失败';
    }
  } finally {
    loading.value = false;
    abortController.value = null;
  }
};

const handleKeyPress = (e: KeyboardEvent) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    handleSendMessage();
  }
};

const handleNewSession = () => {
  try {
    chatService.clearSession();
    const newSession = chatService.createSession();
    chatService.switchSession(newSession.id);

    messages.value = [];
    currentSession.value = newSession;
    sessions.value = chatService.getAllSessions();
  } catch (error) {
    console.error('创建新会话失败:', error);
  }
};

const toggleSessionsList = () => {
  isSessionsListExpanded.value = !isSessionsListExpanded.value;
};

const handleSwitchSession = (sessionId: string) => {
  try {
    chatService.switchSession(sessionId);
    const current = chatService.getCurrentSession();
    if (current) {
      currentSession.value = current;
      messages.value = current.messages;
      sessions.value = chatService.getAllSessions();
      setTimeout(scrollToBottom, 0);
    }
  } catch (error) {
    console.error('切换会话失败:', error);
  }
};

const handleDeleteSession = (sessionId: string) => {
  if (confirm('确定要删除这个会话吗？')) {
    try {
      chatService.deleteSession(sessionId);

      const allSessions = chatService.getAllSessions();
      sessions.value = allSessions;

      if (currentSession.value?.id === sessionId && allSessions.length > 0) {
        chatService.switchSession(allSessions[0].id);
        currentSession.value = allSessions[0];
        messages.value = allSessions[0].messages;
      } else if (allSessions.length === 0) {
        currentSession.value = null;
        messages.value = [];
      }
    } catch (error) {
      console.error('删除会话失败:', error);
    }
  }
};

const handleUpdateSessionName = (sessionId: string, newName: string) => {
  try {
    chatService.updateSessionName(sessionId, newName);
    const allSessions = chatService.getAllSessions();
    sessions.value = allSessions;

    if (currentSession.value?.id === sessionId) {
      currentSession.value = { ...currentSession.value, name: newName };
    }
  } catch (error) {
    console.error('更新会话名称失败:', error);
  }
};

const handleCancelGeneration = () => {
  if (abortController.value) {
    abortController.value.abort();
    abortController.value = null;
    loading.value = false;
  }
};

const toggleSymptom = (group: string, symptom: string) => {
  const current = selectedSymptoms[group] || [];
  if (current.includes(symptom)) {
    selectedSymptoms[group] = current.filter(s => s !== symptom);
  } else {
    selectedSymptoms[group] = [...current, symptom];
  }
};

const handleEmergencySubmit = () => {
  const symptoms = Object.values(selectedSymptoms).flat();
  if (symptoms.length === 0) {
    alert('请至少选择一个症状');
    return;
  }

  const symptomText = symptoms.join('、');
  let content = `我遇到可能的紧急情况：${symptomText}。`;
  if (emergencyNote.value) {
    content += ` 补充说明：${emergencyNote.value}`;
  }
  content += ' 请根据以下信息给出是否需要立即就医的建议，并提供急救要点与注意事项。';

  handleSendMessage(content);
  showEmergency.value = false;
  Object.keys(selectedSymptoms).forEach(key => {
    selectedSymptoms[key] = [];
  });
  emergencyNote.value = '';
  selectedGroup.value = '';
};

watch(messages, () => {
  setTimeout(scrollToBottom, 0);
});

onMounted(() => {
  loadSessions();

  const hebeiLocation = { latitude: 38.04, longitude: 115.48, city: '河北' };
  aiClient.setManualLocation(hebeiLocation);
});
</script>

<template>
  <div class="page-container">
      <div class="ai-chat-container">
      <div class="chat-header">
        <h2>🏥 AI医疗助手</h2>
        <div class="header-actions">
          <button class="emergency-btn" @click="showEmergency = true" title="紧急医疗助手">🚨 紧急医疗助手</button>
        </div>
      </div>

      <div class="medical-banner">
        ⚠️ 本助手仅提供医疗咨询建议，不能替代专业医生的诊断和治疗。如遇紧急情况，请立即拨打120或前往医院急诊。
      </div>

      <div class="chat-main-content">
        <div v-if="isSessionsListExpanded" class="sessions-list">
          <div class="sessions-header">
            <h3>会话列表</h3>
            <button class="new-session-mini-btn" @click="handleNewSession">+ 新建</button>
          </div>
          <div class="sessions-container">
            <div
              v-for="session in sessions"
              :key="session.id"
              class="session-item"
            >
              <input
                :value="session.name"
                class="session-name"
                :class="{ active: currentSession?.id === session.id }"
                @change="(e: Event) => handleUpdateSessionName(session.id, (e.target as HTMLInputElement).value)"
              />
              <div class="session-actions">
                <button
                  class="switch-btn"
                  :disabled="currentSession?.id === session.id"
                  @click="handleSwitchSession(session.id)"
                >
                  切换
                </button>
                <button class="delete-btn" @click="handleDeleteSession(session.id)">删除</button>
              </div>
            </div>
          </div>
        </div>

        <div class="chat-area">
          <div class="messages-list">
            <div
              v-for="message in messages"
              :key="message.id"
              class="chat-message"
              :class="message.role"
            >
              <div class="message-avatar" :class="message.role === 'user' ? 'user-avatar' : 'assistant-avatar'">
                <svg v-if="message.role === 'user'" viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                </svg>
                <span v-else>👨‍⚕️</span>
              </div>
              <div class="message-content">
                <div v-html="message.content.replace(/\n/g, '<br>')"></div>
                <div class="message-actions">
                  <button class="msg-icon-btn copy" title="复制" @click="handleCopy(message.content)">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                      <path d="M16 1H4c-1.1 0-2 .9-2 2v12h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 12H8V7h11v12z"/>
                    </svg>
                  </button>
                  <button
                    v-if="message.role === 'assistant' && messages.indexOf(message) === messages.length - 1"
                    class="msg-icon-btn regen"
                    title="重新生成"
                    @click="handleRegenerate"
                  >
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                      <path d="M12 6V3L8 7l4 4V8c2.76 0 5 2.24 5 5 0 .65-.13 1.27-.36 1.83l1.46 1.46C18.85 15.43 19 14.75 19 14c0-3.87-3.13-7-7-7zm-5 1.17l-1.46-1.46C5.15 8.57 5 9.25 5 10c0 3.87 3.13 7 7 7v3l4-4-4-4v3c-2.76 0-5-2.24-5-5 0-.65.13-1.27.36-1.83z"/>
                    </svg>
                  </button>
                </div>
                <div class="message-time">
                  {{ new Date(message.timestamp).toLocaleTimeString() }}
                </div>
              </div>
            </div>

            <div v-if="loading" class="chat-message assistant">
              <div class="message-avatar assistant-avatar">👨‍⚕️</div>
              <div class="message-content">
                <div class="loading-indicator">正在思考...</div>
              </div>
            </div>

            <div ref="messagesEndRef"></div>
          </div>

          <div class="chat-input-container">
            <div class="quick-templates">
              <button
                v-for="template in quickTemplates"
                :key="template.label"
                class="quick-btn"
                @click="applyTemplate(template)"
              >
                {{ template.label }}
              </button>
            </div>
            <textarea
              v-model="inputValue"
              class="chat-input"
              placeholder="请输入您的问题..."
              @keypress="handleKeyPress"
            ></textarea>
            <div class="chat-actions">
              <button v-if="loading" class="cancel-btn" @click="handleCancelGeneration">取消</button>
              <button class="send-btn" :disabled="!inputValue.trim() || loading" @click="handleSendMessage">
                {{ loading ? '发送中...' : '发送' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showEmergency" class="modal-overlay" @click.self="showEmergency = false">
      <div class="modal">
        <div class="modal-title">🚨 紧急医疗助手</div>
        <div class="modal-content">
          <p>请选择您遇到的症状，我们将为您提供紧急医疗建议：</p>

          <div class="group-tabs">
            <button
              v-for="(symptoms, group) in emergencyGroups"
              :key="group"
              class="group-tab"
              :class="{ active: selectedGroup === group }"
              @click="selectedGroup = group"
            >
              {{ group }}
            </button>
          </div>

          <div v-if="selectedGroup" class="group-sections">
            <div class="group-section">
              <div class="group-title">{{ selectedGroup }}症状</div>
              <div class="option-list">
                <button
                  v-for="symptom in emergencyGroups[selectedGroup]"
                  :key="symptom"
                  class="option-btn"
                  :class="{ active: selectedSymptoms[selectedGroup]?.includes(symptom) }"
                  @click="toggleSymptom(selectedGroup, symptom)"
                >
                  {{ symptom }}
                </button>
              </div>
            </div>
          </div>

          <div class="note-input">
            <textarea
              v-model="emergencyNote"
              placeholder="请补充其他症状或详细信息..."
            ></textarea>
          </div>
        </div>
        <div class="modal-actions">
          <button class="cancel-btn" @click="showEmergency = false">取消</button>
          <button class="send-btn" @click="handleEmergencySubmit">获取建议</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page-container {
  height: 100%;
  width: 100%;
  background: transparent;
  padding: 0;
  margin: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.ai-chat-container {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: calc(100vh - 48px);
  background-color: #f8fafc;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  font-size: 15px;
  line-height: 1.6;
  color: #1e293b;
  overflow: hidden;
  border-radius: 16px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.06);
  border: 1px solid #eef1eb;
}

.chat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  background-color: #ffffff;
  border-bottom: 1px solid #e2e8f0;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  flex-shrink: 0;
}

.chat-header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #0f172a;
  display: flex;
  align-items: center;
  gap: 12px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.emergency-btn {
  padding: 8px 16px;
  border: none;
  border-radius: 6px;
  background-color: #fee2e2;
  color: #dc2626;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 6px;
  transition: all 0.2s ease;
  font-size: 14px;
  font-weight: 500;
}

.emergency-btn:hover {
  background-color: #fecaca;
  transform: translateY(-1px);
}

.medical-banner {
  padding: 10px 16px;
  background-color: #fff7ed;
  color: #9a3412;
  border-bottom: 1px solid #fde68a;
  font-size: 13px;
  text-align: center;
}

.chat-main-content {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.sessions-list {
  width: 200px;
  background-color: #ffffff;
  border-right: 1px solid #e2e8f0;
  display: flex;
  flex-direction: column;
}

.sessions-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 12px;
  border-bottom: 1px solid #f1f5f9;
}

.sessions-header h3 {
  margin: 0;
  padding: 0;
  font-size: 13px;
  font-weight: 600;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.new-session-mini-btn {
  background-color: #00796b;
  color: white;
  border: none;
  padding: 4px 10px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.2s ease;
}

.new-session-mini-btn:hover {
  background-color: #00695c;
  transform: translateY(-1px);
}

.sessions-container {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.session-item {
  padding: 10px;
  margin-bottom: 4px;
  border-radius: 6px;
  border: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: background-color 0.2s;
  cursor: pointer;
}

.session-item:hover {
  background-color: #f8fafc;
}

.session-name {
  width: 100%;
  padding: 8px 10px;
  border: 1px solid transparent;
  border-radius: 4px;
  font-size: 14px;
  background-color: transparent;
  color: #334155;
  transition: all 0.2s;
}

.session-name:hover,
.session-name:focus {
  background-color: #ffffff;
  border-color: #cbd5e1;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

.session-name.active {
  color: #00796b;
  font-weight: 500;
  background-color: #e0f2f1;
}

.session-actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
  opacity: 0;
  transition: opacity 0.2s;
}

.session-item:hover .session-actions {
  opacity: 1;
}

.switch-btn,
.delete-btn {
  padding: 4px 8px;
  border: none;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  background-color: #e2e8f0;
  color: #475569;
  transition: all 0.2s;
}

.switch-btn:hover {
  background-color: #cbd5e1;
  color: #1e293b;
}

.switch-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.delete-btn:hover {
  background-color: #fee2e2;
  color: #ef4444;
}

.chat-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  background-color: #f8fafc;
}

.messages-list {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.chat-message {
  display: flex;
  gap: 16px;
  align-items: flex-start;
  width: 100%;
  max-width: 800px;
  margin: 0 auto;
}

.chat-message.user {
  flex-direction: row-reverse;
}

.message-avatar {
  width: 60px;
  height: 60px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  flex-shrink: 0;
}

.user-avatar {
  background-color: #00796b;
  color: white;
}

.assistant-avatar {
  background-color: white;
  border: 1px solid #e2e8f0;
}

.message-content {
  max-width: 90%;
  padding: 16px 20px;
  border-radius: 10px;
  font-size: 14px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-wrap: break-word;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  position: relative;
  padding-bottom: 36px;
  padding-right: 44px;
}

.user .message-content {
  background-color: #00796b;
  color: white;
  border-top-right-radius: 2px;
}

.assistant .message-content {
  background-color: #ffffff;
  color: #1e293b;
  border: 1px solid #e2e8f0;
  border-top-left-radius: 2px;
}

.message-time {
  font-size: 11px;
  color: #94a3b8;
  margin-top: 6px;
  text-align: right;
}

.assistant .message-time {
  text-align: left;
}

.message-actions {
  position: absolute;
  bottom: 8px;
  right: 10px;
  display: flex;
  gap: 6px;
  align-items: center;
}

.msg-icon-btn {
  width: 28px;
  height: 28px;
  border: 1px solid #cbd5e1;
  background-color: #ffffff;
  color: #64748b;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
}

.msg-icon-btn.copy {
  background-color: #eff6ff;
  border-color: #93c5fd;
  color: #1d4ed8;
}

.msg-icon-btn.copy:hover {
  background-color: #dbeafe;
  border-color: #60a5fa;
}

.msg-icon-btn.regen {
  background-color: #f0fdf4;
  border-color: #86efac;
  color: #16a34a;
}

.msg-icon-btn.regen:hover {
  background-color: #dcfce7;
  border-color: #4ade80;
}

.loading-indicator {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #64748b;
  font-size: 14px;
}

.loading-indicator::after {
  content: '';
  width: 16px;
  height: 16px;
  border: 2px solid #e2e8f0;
  border-top: 2px solid #00796b;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.chat-input-container {
  padding: 24px;
  background-color: #ffffff;
  border-top: 1px solid #e2e8f0;
  box-shadow: 0 -4px 12px rgba(0, 0, 0, 0.02);
  flex-shrink: 0;
}

.quick-templates {
  max-width: 800px;
  margin: 0 auto 12px auto;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.quick-btn {
  padding: 6px 12px;
  border: 1px solid #cbd5e1;
  background-color: #ffffff;
  color: #334155;
  border-radius: 16px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.quick-btn:hover {
  background-color: #f8fafc;
  border-color: #94a3b8;
}

.chat-input {
  width: 100%;
  min-height: 80px;
  padding: 12px 16px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 15px;
  color: #1e293b;
  background-color: #ffffff;
  margin-bottom: 12px;
  transition: all 0.2s ease;
  resize: vertical;
  font-family: inherit;
}

.chat-input:hover {
  border-color: #94a3b8;
}

.chat-input:focus {
  outline: none;
  border-color: #00796b;
  box-shadow: 0 0 0 3px rgba(0, 121, 107, 0.1);
}

.chat-input::placeholder {
  color: #94a3b8;
}

.chat-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.cancel-btn,
.send-btn {
  padding: 8px 20px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.cancel-btn {
  background-color: #ffffff;
  color: #64748b;
  border: 1px solid #cbd5e1;
}

.cancel-btn:hover {
  background-color: #f1f5f9;
  color: #475569;
}

.send-btn {
  background-color: #00796b;
  color: white;
}

.send-btn:hover {
  background-color: #00695c;
  transform: translateY(-1px);
}

.send-btn:active {
  transform: translateY(0);
}

.send-btn:disabled {
  background-color: #cbd5e1;
  cursor: not-allowed;
  transform: none;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 16px;
}

.modal {
  width: 100%;
  max-width: 520px;
  background-color: #ffffff;
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.12);
  overflow: hidden;
}

.modal-title {
  padding: 16px 20px;
  font-size: 16px;
  font-weight: 600;
  color: #0f172a;
  border-bottom: 1px solid #f1f5f9;
}

.modal-content {
  padding: 16px 20px;
  color: #334155;
  font-size: 14px;
  line-height: 1.7;
}

.group-tabs {
  display: flex;
  gap: 8px;
  margin-top: 12px;
  flex-wrap: wrap;
}

.group-tab {
  padding: 6px 12px;
  border: 1px solid #cbd5e1;
  background-color: #ffffff;
  color: #334155;
  border-radius: 16px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.group-tab:hover {
  background-color: #f8fafc;
  border-color: #94a3b8;
}

.group-tab.active {
  background-color: #e0f2f1;
  color: #00796b;
  border-color: #99f6e4;
}

.group-sections {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px 16px;
  margin-top: 12px;
}

.group-section {
  background-color: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 10px;
}

.group-title {
  font-size: 13px;
  font-weight: 600;
  color: #0f172a;
  margin-bottom: 8px;
}

.option-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.option-btn {
  padding: 6px 12px;
  border: 1px solid #cbd5e1;
  background-color: #ffffff;
  color: #334155;
  border-radius: 16px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.option-btn:hover {
  background-color: #f8fafc;
  border-color: #94a3b8;
}

.option-btn.active {
  background-color: #e0f2f1;
  color: #00796b;
  border-color: #99f6e4;
}

.note-input {
  margin-top: 12px;
}

.note-input textarea {
  width: 100%;
  min-height: 80px;
  padding: 10px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 14px;
  color: #1e293b;
  outline: none;
  transition: all 0.2s ease;
  resize: vertical;
  font-family: inherit;
}

.note-input textarea:focus {
  border-color: #00796b;
  box-shadow: 0 0 0 3px rgba(0, 121, 107, 0.08);
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 14px 20px 20px 20px;
  border-top: 1px solid #f1f5f9;
}

@media (max-width: 1400px) {
  .ai-chat-container {
    width: 800px;
    height: 750px;
    max-height: 85vh;
  }
}

@media (max-width: 1200px) {
  .ai-chat-container {
    width: 700px;
    height: 700px;
    max-height: 85vh;
  }
}

@media (max-width: 1024px) {
  .ai-chat-container {
    width: 600px;
    height: 650px;
    max-height: 85vh;
  }
}

@media (max-width: 900px) {
  .ai-chat-container {
    width: 500px;
    height: 600px;
    max-height: 85vh;
  }
}

@media (max-width: 768px) {
  .ai-chat-container {
    width: 95vw;
    height: 80vh;
    max-height: 85vh;
    bottom: 10px;
    right: 2.5vw;
  }

  .chat-main-content {
    flex-direction: column;
  }

  .sessions-list {
    width: 100%;
    height: auto;
    max-height: 200px;
    border-right: none;
    border-bottom: 1px solid #e2e8f0;
  }

  .chat-message {
    max-width: 100%;
  }

  .message-content {
    max-width: 85%;
  }

  .message-avatar {
    width: 50px;
    height: 50px;
    font-size: 24px;
  }
}

@media (max-width: 480px) {
  .ai-chat-container {
    width: 98vw;
    height: 85vh;
    max-height: 90vh;
    bottom: 5px;
    right: 1vw;
  }

  .message-avatar {
    width: 40px;
    height: 40px;
    font-size: 20px;
  }
}
</style>
