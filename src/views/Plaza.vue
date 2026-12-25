<template>
  <div class="plaza-wrap">
    <el-tabs v-model="activeTab" @tab-change="onTabChange">
      <el-tab-pane label="广场" name="plaza" />
      <el-tab-pane label="我的收藏" name="collect" />
    </el-tabs>

    <el-row :gutter="20" class="card-wrap" v-loading="loading">
      <!-- 有数据 -->
      <el-col :span="6" v-for="item in list" :key="item.kb_id">
        <el-card class="kb-card" shadow="hover">
          <div class="kb-name">{{ item.name }}</div>
          <div class="kb-desc">{{ item.description || '暂无描述' }}</div>
          <div class="stat-row">
            <span>👍 {{ item.like_count }}</span>
            <span>⭐ {{ item.collect_count }}</span>
          </div>
          <div class="action-row">
            <el-button
              size="small"
              :type="item.user_action?.liked ? 'primary' : ''"
              @click="toggleLike(item)"
            >
              {{ item.user_action?.liked ? '已点赞' : '点赞' }}
            </el-button>
            <el-button
              size="small"
              :type="item.user_action?.collected ? 'primary' : ''"
              @click="toggleCollect(item)"
            >
              {{ item.user_action?.collected ? '已收藏' : '收藏' }}
            </el-button>
          </div>
          <div class="enter-row">
            <el-button size="small" @click="openDetail(item)">详情</el-button>
            <el-button size="small" type="primary" @click="goChat(item)">进入问答</el-button>
          </div>
        </el-card>
      </el-col>
      <!-- 空数据占位 -->
      <el-col :span="24" v-if="list.length === 0 && !loading">
        <div class="empty-tip">
          <el-empty description="暂无公开知识库" />
        </div>
      </el-col>
    </el-row>

    <el-pagination
      v-model:current-page="page"
      v-model:page-size="pageSize"
      :total="total"
      layout="total, prev, pager, next"
      @change="loadList"
      class="pagination"
    />

    <el-dialog v-model="detailVisible" title="知识库详情" width="500px">
      <div v-if="currentDetail">
        <p><b>名称：</b>{{ currentDetail.name }}</p>
        <p><b>描述：</b>{{ currentDetail.description || '暂无描述' }}</p>
        <p><b>创建时间：</b>{{ currentDetail.create_time }}</p>
        <p><b>点赞：</b>{{ currentDetail.like_count }}｜收藏：{{ currentDetail.collect_count }}</p>
      </div>
    </el-dialog>
  </div>
</template>


<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import request from '../utils/request'
import { ElMessage } from 'element-plus'

const router = useRouter()
const activeTab = ref('plaza')
const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const detailVisible = ref(false)
const currentDetail = ref(null)
const loading = ref(false)

const loadList = async () => {
  const offset = (page.value - 1) * pageSize.value
  try {
    loading.value = true
    if (activeTab.value === 'plaza') {
      const res = await request.get('/kb-plaza/list', { params: { limit: pageSize.value, offset } })
      list.value = res.list
      total.value = res.total
    } else {
      const res = await request.get('/kb-plaza/my-collect', { params: { limit: pageSize.value, offset } })
      list.value = res.list
      total.value = res.total
    }
  } catch (err) {
    ElMessage.error(err.response?.data?.detail || '加载失败')
  } finally {
    loading.value = false
  }
}

const onTabChange = () => {
  page.value = 1
  loadList()
}

const toggleLike = async (item) => {
  try {
    const res = await request.post('/kb-plaza/like', { kb_id: item.kb_id })
    if (!item.user_action) item.user_action = { liked: false, collected: false }
    item.user_action.liked = res.liked
    item.like_count += res.liked ? 1 : -1
  } catch (err) {
    ElMessage.error(err.response?.data?.detail || '点赞失败')
  }
}

const toggleCollect = async (item) => {
  try {
    const res = await request.post('/kb-plaza/collect', { kb_id: item.kb_id })
    if (!item.user_action) item.user_action = { liked: false, collected: false }
    item.user_action.collected = res.collected
    item.collect_count += res.collected ? 1 : -1
  } catch (err) {
    ElMessage.error(err.response?.data?.detail || '收藏失败')
  }
}

const openDetail = async (item) => {
  try {
    const res = await request.get(`/kb-plaza/detail/${item.kb_id}`)
    currentDetail.value = res
    detailVisible.value = true
  } catch (err) {
    ElMessage.error(err.response?.data?.detail || '获取详情失败')
  }
}

const goChat = async (item) => {
  try {
    await request.get('/kb-plaza/check-chat-access', { params: { kb_id: item.kb_id } })
    router.push({ path: '/chat', query: { kb_id: item.kb_id } })
  } catch (err) {
    ElMessage.error(err.response?.data?.detail || '不能使用该知识库问答')
  }
}

onMounted(() => {
  loadList()
})
</script>

<style scoped>
.plaza-wrap {
  padding: 16px;
}
.card-wrap {
  margin: 16px 0;
}
.kb-card {
  margin-bottom: 16px;
}
.kb-name {
  font-weight: bold;
  font-size: 16px;
  margin-bottom: 8px;
}
.kb-desc {
  color: #666;
  font-size: 13px;
  min-height: 40px;
  overflow: hidden;
}
.stat-row {
  margin: 8px 0;
  color: #888;
  font-size: 13px;
  display: flex;
  gap: 16px;
}
.action-row, .enter-row {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}
.pagination {
  margin-top: 16px;
  text-align: center;
}
</style>
