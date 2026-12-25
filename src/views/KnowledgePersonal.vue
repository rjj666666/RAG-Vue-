<!-- KnowledgePersonal.vue -->
<template>
  <div class="kb-personal-page">
    <div class="toolbar">
      <el-button type="primary" @click="openCreateDialog">+ 创建个人知识库</el-button>
    </div>

    <el-table :data="list" v-loading="loading" border stripe>
      <el-table-column prop="name" label="名称" />
      <el-table-column prop="description" label="描述" />
      <el-table-column prop="visibility" label="可见性" />
      <el-table-column prop="merged_into_kb_id" label="合并信息">
        <template #default="{ row }">
          <span v-if="row.merged_into_kb_id">已合并到 {{ row.merged_into_kb_id }}</span>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column prop="create_time" label="创建时间" />
      <el-table-column label="操作" width="400">
        <template #default="{ row }">
          <el-button size="small" @click="enterKb(row)">进入</el-button>
          <el-button size="small" type="success" @click="startChat(row)">开始对话</el-button>
          <el-button size="small" @click="openRename(row)">重命名</el-button>
          <el-button size="small" @click="openMerge(row)">合并</el-button>
          <el-button size="small" @click="undoMerge(row)" v-if="row.merged_into_kb_id">撤销合并</el-button>
          <el-button size="small" type="danger" @click="delKb(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-empty v-if="!loading && list.length === 0" description="暂无个人知识库" />

    <!-- 新建弹窗 -->
    <el-dialog v-model="createDialogVisible" title="新建个人知识库" width="500px">
      <el-form :model="createForm" label-width="80px">
        <el-form-item label="名称">
          <el-input v-model="createForm.name" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="createForm.description" type="textarea" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitCreate">确定</el-button>
      </template>
    </el-dialog>

    <!-- 重命名弹窗 -->
    <el-dialog v-model="renameDialogVisible" title="重命名" width="400px">
      <el-input v-model="renameForm.name" />
      <template #footer>
        <el-button @click="renameDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitRename">确定</el-button>
      </template>
    </el-dialog>

    <!-- 合并弹窗 -->
    <el-dialog v-model="mergeDialogVisible" title="合并个人知识库" width="500px">
      <p>源知识库：{{ currentKb?.name }}</p>
      <el-form-item label="合并到目标库">
        <el-select v-model="mergeForm.target_kb_id" placeholder="选择目标知识库">
          <el-option
            v-for="item in mergeCandidates"
            :key="item.kb_id"
            :label="item.name"
            :value="item.kb_id"
          />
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
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import request from '@/utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'

const router = useRouter()

const loading = ref(false)
const list = ref([])
const currentKb = ref(null)

const createDialogVisible = ref(false)
const createForm = ref({ name: '', description: '' })

const renameDialogVisible = ref(false)
const renameForm = ref({ name: '' })

const mergeDialogVisible = ref(false)
const mergeForm = ref({ source_kb_id: '', target_kb_id: '' })
const mergeCandidates = ref([])

const loadList = async () => {
  loading.value = true
  try {
    const res = await request.get('/knowledge/personal')
    list.value = res.list || []
  } catch (err) {
    ElMessage.error(err.response?.data?.detail || '加载个人知识库失败')
  } finally {
    loading.value = false
  }
}

const openCreateDialog = () => {
  createForm.value = { name: '', description: '' }
  createDialogVisible.value = true
}

const submitCreate = async () => {
  try {
    await request.post('/knowledge/personal', createForm.value)
    createDialogVisible.value = false
    ElMessage.success('创建成功')
    loadList()
  } catch (err) {
    ElMessage.error(err.response?.data?.detail || '创建失败')
  }
}

const enterKb = (row) => {
  router.push({ path: '/kb-detail/personal', query: { kb_id: row.kb_id } })
}

const startChat = (row) => {
  router.push({
    path: '/chat',
    query: {
      kb_id: row.kb_id
    }
  })
}

const openRename = (row) => {
  currentKb.value = row
  renameForm.value.name = row.name
  renameDialogVisible.value = true
}

const submitRename = async () => {
  try {
    await request.patch(`/knowledge/personal/${currentKb.value.kb_id}/name`, {
      name: renameForm.value.name
    })
    renameDialogVisible.value = false
    ElMessage.success('已重命名')
    loadList()
  } catch (err) {
    ElMessage.error(err.response?.data?.detail || '重命名失败')
  }
}

const openMerge = async (row) => {
  currentKb.value = row
  mergeForm.value.source_kb_id = row.kb_id
  mergeCandidates.value = list.value.filter(item => item.kb_id !== row.kb_id)
  mergeDialogVisible.value = true
}

const submitMerge = async () => {
  try {
    await request.post('/knowledge/personal/merge', mergeForm.value)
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
    await request.post(`/knowledge/personal/${row.kb_id}/undo-merge`)
    ElMessage.success('撤销成功')
    loadList()
  } catch (err) {
    if (err !== 'cancel') {
      ElMessage.error(err.response?.data?.detail || '撤销失败')
    }
  }
}

const delKb = async (row) => {
  try {
    await ElMessageBox.confirm(`确定删除知识库【${row.name}】？`)
    await request.delete(`/knowledge/personal/${row.kb_id}`)
    ElMessage.success('删除成功')
    loadList()
  } catch (err) {
    if (err !== 'cancel') {
      ElMessage.error(err.response?.data?.detail || '删除失败')
    }
  }
}

onMounted(() => {
  loadList()
})
</script>

<style scoped>
.kb-personal-page {
  padding: 16px;
}
.toolbar {
  margin-bottom: 12px;
}
</style>
