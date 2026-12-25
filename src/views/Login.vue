<template>
  <div class="login-wrap">
    <el-card style="width:400px;">
      <h2 style="text-align:center;margin-bottom:24px;">Keeper-RAG 登录</h2>
      <el-form ref="formRef" :model="form" label-width="80px">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input v-model="form.password" type="password" />
        </el-form-item>
        <el-form-item>
          <el-button
            type="primary"
            @click="login"
            style="width:100%"
            :loading="loginLoading"
            :disabled="loginLoading"
          >
            登录
          </el-button>
        </el-form-item>
        <div style="text-align:center;margin-top:12px">
          <router-link to="/register">没有账号？去注册</router-link>
        </div>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import request from '../utils/request'
import { useUserStore } from '../store/user'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'

const form = ref({ username: '', password: '' })
const userStore = useUserStore()
const router = useRouter()
const loginLoading = ref(false)

const login = async () => {
  loginLoading.value = true
  try {
    const res = await request.post('/auth/login', form.value)
    userStore.setToken(res.access_token)
    userStore.setUserInfo({
      user_id: res.user_id,
      username: res.username,
      teams: res.teams
    })

    const kbRes = await request.get('/knowledge-base/personal/exist')
    if (kbRes.has_personal) {
      router.push('/plaza')
    } else {
      router.push('/kb-create-choose')
    }
  } catch (err) {
    ElMessage.error(err.response?.data?.detail || '登录失败，请检查账号密码或后端服务')
  } finally {
    loginLoading.value = false
  }
}
</script>

<style scoped>
.login-wrap {
  display:flex;
  align-items:center;
  justify-content:center;
  height:100vh;
  background:#f5f7fa;
}
</style>
