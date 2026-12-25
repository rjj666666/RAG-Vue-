<template>
  <el-container style="height: 100vh;">
    <el-aside width="200px" style="background-color: #001529;">
      <el-menu
        default-active="$route.path"
        class="el-menu-vertical-demo"
        background-color="#001529"
        text-color="#fff"
        active-text-color="#409eff"
        router
      >
        <el-menu-item index="/dashboard">
          <el-icon><House /></el-icon>
          <span>首页</span>
        </el-menu-item>
        <el-menu-item index="/plaza">
          <el-icon><Compass /></el-icon>
          <span>广场</span>
        </el-menu-item>
        <el-menu-item index="/kb-create-choose">
          <el-icon><Plus /></el-icon>
          <span>创建知识库</span>
        </el-menu-item>
        <el-menu-item index="/chat">
          <el-icon><ChatDotRound /></el-icon>
          <span>对话</span>
        </el-menu-item>
        <!-- 删掉原来的 /knowledge，换成下面两个 -->
        <el-menu-item index="/knowledge-personal">
          <el-icon><Document /></el-icon>
          <span>个人知识库</span>
        </el-menu-item>
        <el-menu-item index="/team">
          <el-icon><User /></el-icon>
          <span>团队管理</span>
        </el-menu-item>
        <el-menu-item index="/audit">
          <el-icon><Check /></el-icon>
          <span>审核</span>
        </el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header style="text-align:right; font-size:14px;">
        <el-button text @click="handleLogout">退出登录</el-button>
      </el-header>
      <el-main>
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { useUserStore } from '../store/user'
import { useRouter } from 'vue-router'
import { House, ChatDotRound, Document, User, Check, Compass, Plus } from '@element-plus/icons-vue'
const userStore = useUserStore()
const router = useRouter()

const handleLogout = () => {
  userStore.logout()
  router.push('/login')
}
</script>
