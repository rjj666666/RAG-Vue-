<template>
  <div class="audit-page">
    <el-tabs v-model="activeTab">
      <el-tab-pane label="待审核文档" name="pending">
        <div class="toolbar">
          <el-button type="primary" @click="loadPending">刷新待审核</el-button>
        </div>
        <el-table :data="pendingList" v-loading="pendingLoading" border stripe>
          <el-table-column prop="file_name" label="文件名" />
          <el-table-column prop="file_type" label="类型" />
          <el-table-column prop="owner_user_id" label="上传人ID" />
          <el-table-column prop="create_time" label="上传时间" />
          <el-table-column label="操作" width="380">
            <template #default="{ row }">
              <el-button size="small" @click="previewDoc(row)">预览</el-button>
              <el-button size="small" type="success" @click="openAuditModal(row, true)">通过</el-button>
              <el-button size="small" type="danger" @click="openAuditModal(row, false)">驳回</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-empty v-if="!pendingLoading && pendingList.length === 0" description="暂无待审核文档" />
      </el-tab-pane>

      <el-tab-pane label="审核日志" name="log">
        <div class="toolbar">
          <el-button type="primary" @click="loadAuditLog">刷新日志</el-button>
          <el-button @click="exportLog">导出 CSV</el-button>
        </div>
        <el-table :data="logList" v-loading="logLoading" border stripe>
          <el-table-column prop="doc_id" label="文档ID" />
          <el-table-column prop="owner_user_id" label="上传人" />
          <el-table-column prop="auditor_user_id" label="审核人" />
          <el-table-column prop="action" label="操作" />
          <el-table-column prop="comment" label="审核意见" />
          <el-table-column prop="create_time" label="审核时间" />
        </el-table>
        <el-empty v-if="!logLoading && logList.length === 0" description="暂无审核日志" />
      </el-tab-pane>
    </el-tabs>

    <!-- 审核弹窗：填写意见 -->
    <el-dialog v-model="auditModalVisible" title="审核确认" width="480px">
      <p>文档：<strong>{{ currentDoc?.file_name }}</strong></p>
      <p>审核结果：
        <el-tag :type="isPass ? 'success' : 'danger'">
          {{ isPass ? '通过' : '驳回' }}
        </el-tag>
      </p>
      <el-form label-width="80px">
        <el-form-item label="审核意见">
          <el-input
            v-model="auditComment"
            type="textarea"
            rows="4"
            placeholder="填写审核意见（可选）"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="auditModalVisible = false">取消</el-button>
        <el-button type="primary" @click="submitAudit">确认提交</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import request from '@/utils/request'

const activeTab = ref('pending')

// 待审核
const pendingList = ref([])
const pendingLoading = ref(false)

// 审核日志
const logList = ref([])
const logLoading = ref(false)

// 审核弹窗
const auditModalVisible = ref(false)
const currentDoc = ref(null)
const isPass = ref(false)
const auditComment = ref('')

const loadPending = async () => {
  pendingLoading.value = true
  try {
    const res = await request.get('/doc-audit/pending')
    pendingList.value = res.list || []
  } catch (err) {
    ElMessage.error(err.response?.data?.detail || '加载待审核列表失败')
  } finally {
    pendingLoading.value = false
  }
}

const loadAuditLog = async () => {
  logLoading.value = true
  try {
    const res = await request.get('/doc-audit/log-list')
    logList.value = res.list || []
  } catch (err) {
    ElMessage.error(err.response?.data?.detail || '加载审核日志失败')
  } finally {
    logLoading.value = false
  }
}

const exportLog = () => {
  const url = `${request.baseURL}/doc-audit/log-export-csv`
  window.open(url, '_blank')
}

const previewDoc = (row) => {
  window.open(`${request.baseURL}/document/${row.doc_id}/preview`, '_blank')
}

const openAuditModal = (row, pass) => {
  currentDoc.value = row
  isPass.value = pass
  auditComment.value = ''
  auditModalVisible.value = true
}

const submitAudit = async () => {
  if (!currentDoc.value) return
  try {
    await request.post('/doc-audit/action', {
      doc_id: currentDoc.value.doc_id,
      pass_flag: isPass.value,
      audit_comment: auditComment.value.trim()
    })
    ElMessage.success('审核提交成功')
    auditModalVisible.value = false
    loadPending()
    if (activeTab.value === 'log') loadAuditLog()
  } catch (err) {
    ElMessage.error(err.response?.data?.detail || '审核提交失败')
  }
}

onMounted(() => {
  loadPending()
  loadAuditLog()
})
</script>

<style scoped>
.audit-page {
  padding: 16px;
}
.toolbar {
  margin-bottom: 12px;
  display: flex;
  gap: 8px;
}
</style>
