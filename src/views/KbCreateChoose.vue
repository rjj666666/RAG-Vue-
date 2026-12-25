<template>
  <div class="content-wrap">
    <el-card style="width:480px;margin: 40px auto;">
      <h2 style="text-align:center;margin-bottom:24px">选择知识库</h2>
      <el-button type="primary" @click="openPersonalDialog" style="width:100%;margin-bottom:12px">
        创建个人知识库
      </el-button>
      <el-button @click="goTeamList" style="width:100%;margin-bottom:12px">
        进入我的团队，创建团队知识库
      </el-button>
      <el-button text @click="goPlaza" style="width:100%">
        跳过，直接浏览广场
      </el-button>
    </el-card>

    <el-dialog v-model="dialogVisible" title="新建个人知识库">
      <el-form :model="form" label-width="80px">
        <el-form-item label="名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入知识库名称" />
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input v-model="form.description" type="textarea" rows="4" placeholder="选填" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitCreate">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import request from '../utils/request'
import { ElMessage } from 'element-plus'

const router = useRouter()
const dialogVisible = ref(false)
const form = reactive({
  name: '',
  description: ''
})

const openPersonalDialog = () => {
  form.name = ''
  form.description = ''
  dialogVisible.value = true
}

const submitCreate = async () => {
  if (!form.name.trim()) {
    ElMessage.warning('名称不能为空')
    return
  }
  try {
    // 和你后端统一：POST /knowledge/personal
    await request.post('/knowledge/personal', {
      name: form.name.trim(),
      description: form.description.trim() || null
    })
    ElMessage.success('个人知识库创建成功')
    dialogVisible.value = false
    // 直接跳个人知识库列表页面
    router.push('/knowledge-personal')
  } catch (e) {
    ElMessage.error(e.response?.data?.detail || '创建失败')
  }
}

const goTeamList = () => {
  ElMessage.info('待开发：团队列表页')
}

const goPlaza = () => {
  router.push('/plaza')
}
</script>

<style scoped>
.content-wrap {
  padding: 20px;
}
</style>
