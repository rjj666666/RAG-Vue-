import { defineStore } from 'pinia'
import service from '@/utils/request'

export const useUserStore = defineStore('user', {
  state: () => {
    let savedUserInfo = {}
    try {
      savedUserInfo = JSON.parse(localStorage.getItem('userInfo') || '{}')
    } catch {
      savedUserInfo = {}
    }
    return {
      token: localStorage.getItem('token') || '',
      userInfo: savedUserInfo
    }
  },
  getters: {
    userId: (state) => state.userInfo?.user_id || '',
    username: (state) => state.userInfo?.username || '',
    teamList: (state) => state.userInfo?.teams || [],
    kbList: (state) => state.userInfo?.kbs || []
  },
  actions: {
    setToken(token) {
      this.token = token
      localStorage.setItem('token', token)
    },
    setUserInfo(info) {
      this.userInfo = info
      localStorage.setItem('userInfo', JSON.stringify(info))
    },
    logout() {
      this.token = ''
      this.userInfo = {}
      localStorage.removeItem('token')
      localStorage.removeItem('userInfo')
    },
    // 新增：拉取可用知识库、团队资源，更新进 userInfo
    async fetchAccessibleResources() {
      const res = await service.get('/api/user/accessible-resources')
      this.userInfo = {
        ...this.userInfo,
        kbs: res.kbs || [],
        teams: res.teams || []
      }
      localStorage.setItem('userInfo', JSON.stringify(this.userInfo))
    }
  }
})
