<template>
  <div class="audit-page">
    <el-card>
      <div class="header-bar">
        <el-row :gutter="16" align="middle">
          <el-col>
            <el-select v-model="teamId" placeholder="选择团队" @change="onTeamChange">
              <el-option
                v-for="t in teamList"
                :key="t.team_id"
                :label="t.team_name"
                :value="t.team_id"
              />
            </el-select>
          </el-col>
          <el-col>
            <el-select v-model="statusFilter" placeholder="全部状态" clearable>
              <el-option label="待审核" value="pending" />
              <el-option label="通过" value="pass" />
              <el-option label="reject" value="reject" />
            </el-select>
          </el-col>
          <el-col>
            <el-button type="primary" @click="loadList">刷新</el-button>
            <el-button type="success" @click="exportCsv">导出 CSV</el-button>
          </el-col>
        </el-row>
      </div>

      <el-table :data="tableData" border stripe style="width:100%" v-loading="loading">
        <el-table-column label="audit_id" prop="audit_id" min-width="200" />
        <el-table-column label="提问人" prop="ask_user_id" min-width="120" />
        <el-table-column label="问题" prop="question" min-width="240" show-overflow-tooltip />
        <el-table-column label="状态" prop="status" min-width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'pending' ? 'warning' : row.status === 'pass' ? 'success' : 'danger'">
              {{ row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" prop="create_time" min-width="180" />
        <el-table-column label="操作" min-width="160">
          <template #default="{ row }">
            <el-button size="small" @click="openDetail(row)">查看详情</el-button>
            <el-button
              v-if="row.status === 'pending'"
              size="small"
              type="primary"
              @click="openAudit(row)"
            >审核</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-model:current-page="page"
        v-model:page-size="limit"
        :total="total"
        :page-sizes="[10,20,50,100]"
        layout="total, sizes, prev, pager, next, jumper"
        @change="loadList"
        style="margin-top:16px"
      />
    </el-card>

    <!-- 详情弹窗 -->
    <el-dialog v-model="detailVisible" title="审核详情" width="70%">
      <el-descriptions :column="1" border>
        <el-descriptions-item label="audit_id">{{ currentDetail?.audit_id }}</el-descriptions-item>
        <el-descriptions-item label="问题">
          <pre>{{ currentDetail?.question }}</pre>
        </el-descriptions-item>
        <el-descriptions-item label="回答草稿">
          <pre>{{ currentDetail?.answer_draft || "无权限查看" }}</pre>
        </el-descriptions-item>
        <el-descriptions-item label="审核备注">{{ currentDetail?.audit_comment || "" }}</el-descriptions-item>
        <el-descriptions-item label="审核人">{{ currentDetail?.auditor_user_id || "" }}</el-descriptions-item>
        <el-descriptions-item label="审核时间">{{ currentDetail?.audited_at || "" }}</el-descriptions-item>
      </el-descriptions>
    </el-dialog>

    <!-- 审核弹窗（通过/驳回） -->
    <el-dialog v-model="auditVisible" title="执行审核" width="500px">
      <el-form>
        <el-form-item label="审核备注">
          <el-input v-model="auditComment" type="textarea" rows="4" placeholder="填写审核意见" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="auditVisible = false">取消</el-button>
        <el-button type="danger" @click="submitAudit(false)">驳回</el-button>
        <el-button type="success" @click="submitAudit(true)">通过</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import request from '@/utils/request'
import { useUserStore } from '@/store/user'

const userStore = useUserStore()

const teamList = ref([])
const teamId = ref('')
const statusFilter = ref(null)

const loading = ref(false)
const tableData = ref([])
const page = ref(1)
const limit = ref(20)
const total = ref(0)

const detailVisible = ref(false)
const currentDetail = ref(null)

const auditVisible = ref(false)
const pendingRow = ref(null)
const auditComment = ref('')

onMounted(() => {
  teamList.value = userStore.teams || []
  if (teamList.value.length) {
    teamId.value = teamList.value[0].team_id
    loadList()
  }
})

const onTeamChange = () => {
  page.value = 1
  loadList()
}

const loadList = async () => {
  if (!teamId.value) return
  loading.value = true
  try {
    const params = {
      team_id: teamId.value,
      page: page.value,
      limit: limit.value,
      status: statusFilter.value || undefined
    }
    const res = await request.get('/audit/list_all', { params })
    if (res.ok) {
      tableData.value = res.list
      total.value = res.total
    }
  } catch (err) {
    ElMessage.error('加载列表失败')
  } finally {
    loading.value = false
  }
}

const openDetail = async (row) => {
  try {
    const res = await request.get(`/audit/${row.audit_id}`)
    currentDetail.value = res
    detailVisible.value = true
  } catch {
    ElMessage.error('获取详情失败')
  }
}

const openAudit = (row) => {
  pendingRow.value = row
  auditComment.value = ''
  auditVisible.value = true
}

const submitAudit = async (passFlag) => {
  if (!pendingRow.value) return
  try {
    await request.post('/audit/approve', {
      audit_id: pendingRow.value.audit_id,
      pass_flag: passFlag,
      audit_comment: auditComment.value
    })
    ElMessage.success(passFlag ? '已通过' : '已驳回')
    auditVisible.value = false
    loadList()
  } catch (err) {
    ElMessage.error(err.response?.data?.detail || '审核提交失败')
  }
}

const exportCsv = async () => {
  if (!teamId.value) return
  try {
    const resp = await request.get('/audit/export_csv', {
      params: { team_id: teamId.value },
      responseType: 'blob'
    })
    const url = URL.createObjectURL(resp)
    const a = document.createElement('a')
    a.href = url
    a.download = `audit_${teamId.value}.csv`
    a.click()
    URL.revokeObjectURL(url)
  } catch {
    ElMessage.error('导出失败')
  }
}
</script>

<style scoped>
.audit-page {
  padding: 16px;
}
.header-bar {
  margin-bottom: 16px;
}
pre {
  white-space: pre-wrap;
  word-break: break-all;
}
</style>
