<template>
  <div class="chat-container">
    <div class="select-area">
      <el-radio-group v-model="mode">
        <el-radio value="kb">知识库对话</el-radio>
        <el-radio value="team">团队对话</el-radio>
      </el-radio-group>

      <el-select
        v-if="mode === 'kb'"
        v-model="selectedKbId"
        placeholder="选择知识库"
        size="small"
        style="width:240px"
        filterable
      >
        <el-option
          v-for="item in userStore.kbList"
          :key="item.kb_id"
          :label="item.name"
          :value="item.kb_id"
        />
      </el-select>
      <span v-if="mode === 'kb' && userStore.kbList.length === 0" style="color:#999">
        暂无可用知识库
      </span>

      <el-select
        v-if="mode === 'team'"
        v-model="selectedTeamId"
        placeholder="选择团队"
        size="small"
        style="width:240px"
        filterable
      >
        <el-option
          v-for="item in userStore.teamList"
          :key="item.team_id"
          :label="item.name"
          :value="item.team_id"
        />
      </el-select>
      <span v-if="mode === 'team' && userStore.teamList.length === 0" style="color:#999">
        暂无可用团队
      </span>

      <!-- 新增：单文档提示 -->
      <el-tag v-if="currentDocId" type="info" size="small">
        当前：单文档对话
      </el-tag>
    </div>

    <div class="chat-box" ref="chatBoxRef">
      <div v-for="item in msgList" :key="item.id" class="msg-item" :class="item.type">
        <div class="msg-content">{{ item.content }}</div>
      </div>
      <div v-if="loading" class="msg-item bot">
        <div class="msg-content">思考中...</div>
      </div>
    </div>

    <div class="input-area">
      <el-input
        v-model="question"
        placeholder="输入问题..."
        @keyup.enter="send"
        :disabled="loading"
        clearable
      />
      <el-button type="primary" @click="send" :loading="loading">发送</el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, nextTick, onMounted } from 'vue'
import service from '@/utils/request'
import { useUserStore } from '@/store/user'
import { useRoute } from 'vue-router'

const userStore = useUserStore()
const route = useRoute()

const question = ref('')
const loading = ref(false)
const chatBoxRef = ref(null)
const msgList = ref([])
const sessionId = ref('')

const mode = ref('kb')
const selectedKbId = ref('')
const selectedTeamId = ref('')
// 保存传入的 doc_id
const currentDocId = ref('')

onMounted(async () => {
  await userStore.fetchAccessibleResources()
  const incomingKbId = route.query.kb_id
  const incomingDocId = route.query.doc_id
  if (incomingKbId) {
    mode.value = 'kb'
    selectedKbId.value = incomingKbId
  }
  if (incomingDocId) {
    currentDocId.value = incomingDocId
  }
})

watch(
  () => userStore.kbList,
  (list) => {
    const incomingKbId = route.query.kb_id
    if (incomingKbId) {
      const found = list.find(k => k.kb_id === incomingKbId)
      if (found) selectedKbId.value = found.kb_id
    } else if (list.length && !selectedKbId.value) {
      selectedKbId.value = list[0].kb_id
    }
  },
  { immediate: true }
)

watch(
  () => userStore.teamList,
  (list) => {
    if (list.length && !selectedTeamId.value) {
      selectedTeamId.value = list[0].team_id
    }
  },
  { immediate: true }
)

async function send() {
  const q = question.value.trim()
  if (!q || loading.value) return

  if (mode.value === 'kb') {
    if (!selectedKbId.value) {
      alert('请选择知识库，当前暂无可用知识库')
      return
    }
  } else {
    if (!selectedTeamId.value) {
      alert('请选择团队，当前暂无可用团队')
      return
    }
  }

  msgList.value.push({
    id: Date.now(),
    type: 'user',
    content: q
  })
  question.value = ''
  loading.value = true

  const body = {
    question: q,
    session_id: sessionId.value || undefined
  }
  if (mode.value === 'kb') {
    body.kb_id = selectedKbId.value
    // 有 doc_id 就带上
    if (currentDocId.value) {
      body.doc_id = currentDocId.value
    }
  } else {
    body.team_id = selectedTeamId.value
  }

  try {
    const res = await service.post('/chat/submit', body)
    if (res.ok) {
      sessionId.value = res.session_id
      if (res.status === 'done') {
        msgList.value.push({ id: Date.now(), type: 'bot', content: res.answer })
      } else if (res.status === 'pending') {
        msgList.value.push({ id: Date.now(), type: 'bot', content: res.msg })
      }
    } else {
      msgList.value.push({ id: Date.now(), type: 'bot', content: '请求失败' })
    }
  } catch (err) {
    console.error(err)
    msgList.value.push({
      id: Date.now(),
      type: 'bot',
      content: err.response?.data?.detail || '请求异常'
    })
  } finally {
    loading.value = false
  }
}

watch(msgList, async () => {
  await nextTick()
  if (chatBoxRef.value) {
    chatBoxRef.value.scrollTop = chatBoxRef.value.scrollHeight
  }
})
</script>

<style scoped>
.select-area {
  padding: 12px 16px;
  border-bottom: 1px solid #eee;
  display: flex;
  gap: 12px;
  align-items: center;
}
.chat-container {
  width: 700px;
  margin: 30px auto;
  display: flex;
  flex-direction: column;
  height: 650px;
  border: 1px solid #eee;
  border-radius: 10px;
  overflow: hidden;
}
.chat-box {
  flex: 1;
  padding: 16px;
  overflow-y: auto;
  background: #f8f9fa;
}
.msg-item {
  margin-bottom: 12px;
  display: flex;
}
.msg-item.user {
  justify-content: flex-end;
}
.msg-item.bot {
  justify-content: flex-start;
}
.msg-content {
  max-width: 70%;
  padding: 10px 14px;
  border-radius: 12px;
  white-space: pre-wrap;
}
.user .msg-content {
  background: #409eff;
  color: white;
}
.bot .msg-content {
  background: white;
  color: #333;
  border: 1px solid #e5e7eb;
}
.input-area {
  display: flex;
  gap: 8px;
  padding: 12px;
  background: white;
  border-top: 1px solid #eee;
}
.input-area :deep(.el-input) {
  flex: 1;
}
</style>
