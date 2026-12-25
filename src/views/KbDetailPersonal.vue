<template>
  <div class="kb-detail-page">
    <div class="header-row">
      <el-button @click="$router.back()">← 返回个人知识库列表</el-button>
      <h2>{{ kbInfo?.name }}</h2>
      <el-upload
        class="upload-btn"
        :show-file-list="false"
        :before-upload="beforeUpload"
        :http-request="uploadFile"
        accept=".pdf,.txt,.docx"
      >
        <el-button type="primary">上传文档</el-button>
      </el-upload>
    </div>

    <el-table :data="docList" v-loading="loading" border stripe>
      <el-table-column prop="file_name" label="文件名" />
      <el-table-column prop="file_type" label="类型" />
      <el-table-column prop="vector_sync_status" label="向量状态" />
      <el-table-column prop="create_time" label="上传时间" />
      <el-table-column label="操作" width="440">
        <template #default="{ row }">
          <el-button size="small" @click="previewDoc(row)">预览</el-button>
          <el-button size="small" @click="downloadDoc(row)">下载</el-button>
          <el-button size="small" @click="chatWithDoc(row)">文档对话</el-button>
          <el-button size="small" @click="reIngestDoc(row)" :disabled="row.vector_sync_status === 'pending'">重跑向量</el-button>
          <el-button size="small" type="danger" @click="delDoc(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-empty v-if="!loading && docList.length === 0" description="该知识库暂无文档" />

    <!-- 预览弹窗 -->
    <el-dialog v-model="previewVisible" title="文档预览" width="700px">
      <div class="preview-title">{{ previewFileName }}</div>
      <el-scrollbar height="500px">
        <pre class="preview-text">{{ previewContent }}</pre>
      </el-scrollbar>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import request from '@/utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'

const route = useRoute()
const router = useRouter()
const kbId = computed(() => route.query.kb_id)

const loading = ref(false)
const kbInfo = ref(null)
const docList = ref([])

const previewVisible = ref(false)
const previewFileName = ref('')
const previewContent = ref('')

// 加载知识库信息 + 文档列表
const loadData = async () => {
  if (!kbId.value) return
  loading.value = true
  try {
    // 知识库详情
    const kbRes = await request.get(`/knowledge/personal/${kbId.value}`)
    kbInfo.value = kbRes
    // 放开文档列表请求
    const docRes = await request.get(`/knowledge/personal/${kbId.value}/docs`)
    docList.value = docRes.list || []
  } catch (err) {
    ElMessage.error(err.response?.data?.detail || '加载失败')
  } finally {
    loading.value = false
  }
}

// 单文档对话跳转
const chatWithDoc = (row) => {
  router.push({
    path: '/chat',
    query: {
      kb_id: kbId.value,
      doc_id: row.doc_id
    }
  })
}

// 上传
const beforeUpload = (file) => {
  const allow = ['pdf', 'txt', 'docx']
  const ext = file.name.split('.').pop().toLowerCase()
  if (!allow.includes(ext)) {
    ElMessage.error('仅支持 pdf、txt、docx')
    return false
  }
  if (file.size > 20 * 1024 * 1024) {
    ElMessage.error('文件不能超过 20MB')
    return false
  }
  return true
}

const uploadFile = async (options) => {
  const formData = new FormData()
  formData.append('file', options.file)
  const meta = JSON.stringify({
    knowledge_type: 'personal',
    team_id: null,
    kb_id: kbId.value
  })
  formData.append('meta', meta)
  try {
    await request.post('/knowledge/personal/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    ElMessage.success('上传成功，向量正在处理')
    loadData()
  } catch (err) {
    ElMessage.error(err.response?.data?.detail || '上传失败')
  }
}

const previewDoc = async (row) => {
  try {
    const res = await request.get(`/knowledge/personal/document/${row.doc_id}/preview`)
    previewFileName.value = res.file_name
    previewContent.value = res.content
    previewVisible.value = true
  } catch (err) {
    ElMessage.error(err.response?.data?.detail || '预览失败')
  }
}

const downloadDoc = async (row) => {
  try {
    const res = await request.get(`/knowledge/personal/document/${row.doc_id}/download`, {
      responseType: 'blob'
    })
    const url = window.URL.createObjectURL(new Blob([res]))
    const a = document.createElement('a')
    a.href = url
    a.download = row.file_name
    a.click()
  } catch (err) {
    ElMessage.error(err.response?.data?.detail || '下载失败')
  }
}

const reIngestDoc = async (row) => {
  try {
    await request.post(`/knowledge/personal/document/${row.doc_id}/re-ingest`)
    ElMessage.success('重跑向量任务已下发')
    loadData()
  } catch (err) {
    ElMessage.error(err.response?.data?.detail || '重跑失败')
  }
}

const delDoc = async (row) => {
  try {
    await ElMessageBox.confirm(`确定删除文档【${row.file_name}】？`)
    await request.delete(`/document/${row.doc_id}`)
    ElMessage.success('删除成功，向量清理任务已下发')
    loadData()
  } catch (err) {
    if (err !== 'cancel') ElMessage.error(err.response?.data?.detail || '删除文档失败')
  }
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.kb-detail-page {
  padding: 16px;
}
.header-row {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
}
.preview-text {
  white-space: pre-wrap;
  line-height: 1.6;
}
</style>
