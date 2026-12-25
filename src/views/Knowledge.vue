<template>
  <div class="kb-page">
    <el-tabs v-model="activeTab">
      <el-tab-pane label="个人知识库" name="personal" />
      <el-tab-pane label="团队知识库" name="team" />
    </el-tabs>

    <!-- 团队选择器 -->
    <div v-if="activeTab === 'team'" class="team-select-row">
      <el-select v-model="selectedTeamId" placeholder="选择团队" @change="loadList">
        <el-option v-for="t in teamList" :key="t.team_id" :label="t.name" :value="t.team_id" />
      </el-select>
      <el-switch v-model="showPending" @change="loadList" label="显示待审核" />
    </div>

    <div class="toolbar">
      <el-button type="primary" @click="openCreateDialog">+ 创建知识库</el-button>
    </div>

    <el-table :data="list" v-loading="loading" border stripe>
      <el-table-column prop="name" label="名称" />
      <el-table-column prop="description" label="描述" />
      <el-table-column prop="visibility" label="可见性" />
      <el-table-column prop="kb_audit_status" label="审核状态" />
      <el-table-column prop="merged_into_kb_id" label="合并信息">
        <template #default="{ row }">
          <span v-if="row.merged_into_kb_id">已合并到 {{ row.merged_into_kb_id }}</span>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column prop="create_time" label="创建时间" />
      <el-table-column label="操作" width="320">
        <template #default="{ row }">
          <el-button size="small" @click="enterKb(row)">进入</el-button>
          <el-button size="small" @click="openRename(row)">重命名</el-button>
          <el-button size="small" @click="openVisibility(row)">可见性</el-button>
          <el-button size="small" @click="openMerge(row)">合并</el-button>
          <el-button size="small" @click="undoMerge(row)" v-if="row.merged_into_kb_id">撤销合并</el-button>
          <el-button size="small" type="danger" @click="delKb(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-empty v-if="!loading && list.length === 0" description="暂无知识库" />

    <!-- 新建弹窗 -->
    <el-dialog v-model="createDialogVisible" title="新建知识库" width="500px">
      <el-form :model="createForm" label-width="80px">
        <el-form-item label="名称">
          <el-input v-model="createForm.name" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="createForm.description" type="textarea" />
        </el-form-item>
        <el-form-item v-if="activeTab === 'team'" label="可见性">
          <el-select v-model="createForm.visibility">
            <el-option label="私有" value="private" />
            <el-option label="公开" value="public" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitCreate">确定</el-button>
      </template>
    </el-dialog>

    <!-- 重命名 -->
    <el-dialog v-model="renameDialogVisible" title="重命名" width="400px">
      <el-input v-model="renameForm.name" />
      <template #footer>
        <el-button @click="renameDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitRename">确定</el-button>
      </template>
    </el-dialog>

    <!-- 修改可见性 -->
    <el-dialog v-model="visibilityDialogVisible" title="修改可见性" width="400px">
      <el-select v-model="visibilityForm.visibility">
        <el-option label="私有" value="private" />
        <el-option label="公开" value="public" />
      </el-select>
      <template #footer>
        <el-button @click="visibilityDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitVisibility">确定</el-button>
      </template>
    </el-dialog>

    <!-- 合并弹窗 -->
    <el-dialog v-model="mergeDialogVisible" title="合并知识库" width="500px">
      <p>源知识库：{{ currentKb.name }}</p>
      <el-form-item label="合并到目标库">
        <el-select v-model="mergeForm.target_kb_id" placeholder="选择目标知识库">
          <el-option v-for="item in mergeCandidates" :key="item.kb_id" :label="item.name" :value="item.kb_id" />
        </el-select>
      </el-form-item>
      <template #footer>
        <el-button @click="mergeDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitMerge">确定合并</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import request from '@/utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'

const router = useRouter()

const activeTab = ref('personal')
const selectedTeamId = ref('')
const showPending = ref(false)
const loading = ref(false)
const list = ref([])
const teamList = ref([])

const currentKb = ref(null)
const createDialogVisible = ref(false)
const createForm = ref({ name: '', description: '', visibility: 'private' })

const renameDialogVisible = ref(false)
const renameForm = ref({ name: '' })

const visibilityDialogVisible = ref(false)
const visibilityForm = ref({ visibility: 'private' })

const mergeDialogVisible = ref(false)
const mergeForm = ref({ source_kb_id: '', target_kb_id: '' })
const mergeCandidates = ref([])

// 这里你需要自己实现 /team/list 接口，返回用户所属团队
const loadTeamList = async () => {
  try {
    const res = await request.get('/team/list')
    teamList.value = res.list || []
  } catch (err) {
    ElMessage.error('加载团队列表失败')
  }
}

const loadList = async () => {
  loading.value = true
  try {
    if (activeTab.value === 'personal') {
      const res = await request.get('/knowledge-base/personal')
      list.value = res.list || []
    } else {
      if (!selectedTeamId.value) {
        list.value = []
        return
      }
      const res = await request.get(`/knowledge-base/team/${selectedTeamId.value}`, {
        params: { pending: showPending.value }
      })
      list.value = res.list || []
    }
  } catch (err) {
    ElMessage.error(err.response?.data?.detail || '加载失败')
  } finally {
    loading.value = false
  }
}

watch(activeTab, () => loadList())

const openCreateDialog = () => {
  createForm.value = { name: '', description: '', visibility: 'private' }
  createDialogVisible.value = true
}

const submitCreate = async () => {
  try {
    if (activeTab.value === 'personal') {
      await request.post('/knowledge-base/personal', createForm.value)
    } else {
      await request.post('/knowledge-base/team', {
        team_id: selectedTeamId.value,
        ...createForm.value
      })
    }
    createDialogVisible.value = false
    ElMessage.success('创建成功')
    loadList()
  } catch (err) {
    ElMessage.error(err.response?.data?.detail || '创建失败')
  }
}

const enterKb = (row) => {
  // 跳转知识库详情页，后续在这里放【上传文件、文档列表】
  router.push({ path: '/kb-detail', query: { kb_id: row.kb_id } })
}

const openRename = (row) => {
  currentKb.value = row
  renameForm.value.name = row.name
  renameDialogVisible.value = true
}
const submitRename = async () => {
  try {
    await request.patch(`/knowledge-base/${currentKb.value.kb_id}/name`, { name: renameForm.value.name })
    renameDialogVisible.value = false
    ElMessage.success('已重命名')
    loadList()
  } catch (err) {
    ElMessage.error(err.response?.data?.detail || '重命名失败')
  }
}

const openVisibility = (row) => {
  currentKb.value = row
  visibilityForm.value.visibility = row.visibility
  visibilityDialogVisible.value = true
}
const submitVisibility = async () => {
  try {
    await request.patch(`/knowledge-base/${currentKb.value.kb_id}/visibility`, visibilityForm.value)
    visibilityDialogVisible.value = false
    ElMessage.success('已修改')
    loadList()
  } catch (err) {
    ElMessage.error(err.response?.data?.detail || '修改可见性失败')
  }
}

const openMerge = async (row) => {
  currentKb.value = row
  mergeForm.value.source_kb_id = row.kb_id
  // 候选列表：同 tab 下其他知识库，排除自己
  mergeCandidates.value = list.value.filter(item => item.kb_id !== row.kb_id)
  mergeDialogVisible.value = true
}
const submitMerge = async () => {
  try {
    await request.post('/knowledge-base/merge', {
      source_kb_id: mergeForm.value.source_kb_id,
      target_kb_id: mergeForm.value.target_kb_id
    })
    mergeDialogVisible.value = false
    ElMessage.success('合并成功')
    loadList()
  } catch (err) {
    ElMessage.error(err.response?.data?.detail || '合并失败')
  }
}

const undoMerge = async (row) => {
  try {
    await ElMessageBox.confirm('确定撤销合并？')
    await request.post(`/knowledge-base/${row.kb_id}/undo-merge`)
    ElMessage.success('撤销成功')
    loadList()
  } catch (err) {
    if (err !== 'cancel') ElMessage.error(err.response?.data?.detail || '撤销失败')
  }
}

const delKb = async (row) => {
  try {
    await ElMessageBox.confirm(`确定删除知识库【${row.name}】？`)
    await request.delete(`/knowledge-base/${row.kb_id}`)
    ElMessage.success('删除成功')
    loadList()
  } catch (err) {
    if (err !== 'cancel') ElMessage.error(err.response?.data?.detail || '删除失败')
  }
}

onMounted(() => {
  loadTeamList()
  loadList()
})
</script>

<style scoped>
.kb-page {
  padding: 16px;
}
.team-select-row {
  margin: 12px 0;
  display: flex;
  gap: 16px;
  align-items: center;
}
.toolbar {
  margin: 12px 0;
}
</style>
