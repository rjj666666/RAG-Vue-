<template>
  <div class="dashboard">
    <el-row :gutter="20">
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="title">我的知识库</div>
          <div class="num">{{ stat.kbCount }}</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="title">文档数量</div>
          <div class="num">{{ stat.docCount }}</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="title">待审核</div>
          <div class="num">{{ stat.pendingCount }}</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="title">对话次数</div>
          <div class="num">{{ stat.chatCount }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top:20px;">
      <el-col :span="12">
        <el-card header="快捷操作">
          <el-space>
            <el-button type="primary" @click="$router.push('/knowledge')">上传文档</el-button>
            <el-button @click="$router.push('/chat')">开始问答</el-button>
            <el-button @click="$router.push('/team')">团队管理</el-button>
            <el-button @click="$router.push('/audit')">审核台账</el-button>
          </el-space>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card header="最近文档">
          <el-table :data="recentDocs" border stripe>
            <el-table-column prop="name" label="文档名称" />
            <el-table-column prop="status" label="状态" />
            <el-table-column prop="time" label="上传时间" />
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../utils/request'

const stat = ref({
  kbCount: 0,
  docCount: 0,
  pendingCount: 0,
  chatCount: 0
})
const recentDocs = ref([])

const loadData = async () => {
  // 这里后续对接你后端的统计接口，现在先用占位
  // const res = await request.get('/dashboard/stat')
  // stat.value = res.data
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.dashboard {
  padding: 16px;
}
.stat-card {
  text-align: center;
}
.title {
  color: #666;
}
.num {
  font-size: 28px;
  font-weight: bold;
  margin-top: 8px;
}
</style>
