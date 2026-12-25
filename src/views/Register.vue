<template>
  <div class="register-wrap">
    <el-card style="width: 420px;">
      <h2 style="text-align: center;margin-bottom:24px;">注册账号</h2>
      <el-form ref="formRef" :model="form" label-width="80px">
        <el-form-item label="user_id" prop="user_id">
          <el-input v-model="form.user_id" />
        </el-form-item>
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input v-model="form.password" type="password" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleRegister" style="width:100%">注册</el-button>
        </el-form-item>
        <div style="text-align:center">
          <router-link to="/login">去登录</router-link>
        </div>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useRouter } from 'vue-router'
import request from '@/utils/request'

const router = useRouter()
const form = ref({
  user_id: '',
  username: '',
  password: ''
})

const checkPwd = (pwd) => {
  if (pwd.length < 6) return '密码至少 6 位'
  if (!/[a-z]/.test(pwd)) return '密码必须包含小写字母'
  if (!/[A-Z]/.test(pwd)) return '密码必须包含大写字母'
  if (!/[0-9]/.test(pwd)) return '密码必须包含数字'
  return null
}

const handleRegister = async () => {
  const v = form.value
  if (v.user_id.length < 2) {
    ElMessage.warning('user_id 至少 2 个字符')
    return
  }
  if (v.username.length < 2) {
    ElMessage.warning('用户名至少 2 个字符')
    return
  }
  const pwdErr = checkPwd(v.password)
  if (pwdErr) {
    ElMessage.warning(pwdErr)
    return
  }

  try {
    await request.post('/auth/register', form.value)
    ElMessage.success('注册成功，请登录')
    router.push('/login')
  } catch (err) {
    // FastAPI 校验返回的 detail 有可能是数组，兼容一下
    const detail = err.response?.data?.detail
    let msg = '注册失败'
    if (Array.isArray(detail)) {
      msg = detail.map(x => x.msg).join('；')
    } else if (detail) {
      msg = detail
    }
    ElMessage.error(msg)
  }
}
</script>


<style scoped>
.register-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100vh;
}
</style>
