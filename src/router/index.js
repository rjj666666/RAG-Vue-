import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  { path: '/login', component: () => import('../views/Login.vue') },
  { path: '/register', component: () => import('../views/Register.vue') },
  {
    path: '/',
    component: () => import('../components/Layout.vue'),
    redirect: '/dashboard',
    children: [
      { path: 'dashboard', component: () => import('../views/Dashboard.vue') },
      { path: 'plaza', component: () => import('../views/Plaza.vue') },
      { path: 'chat', component: () => import('../views/Chat.vue') },
      { path: 'knowledge', component: () => import('../views/Knowledge.vue') },
      { path: 'team', component: () => import('../views/Team.vue') },
      { path: 'audit', component: () => import('../views/Audit.vue') },
      { path: 'kb-create-choose', component: () => import('../views/KbCreateChoose.vue') },
      {path: '/kb-detail', component: () => import('@/views/KbDetail.vue')},
      {path: '/doc-audit',component: () => import('@/views/DocAudit.vue')},
      {path: '/knowledge-personal',name: 'KnowledgePersonal',component: () => import('@/views/KnowledgePersonal.vue')},
      {path: '/kb-detail/personal', name: 'KbDetailPersonal',component: () => import('@/views/KbDetailPersonal.vue')},
      {path: '/kb-detail/team',name: 'KbDetailTeam',component: () => import('@/views/KbDetailTeam.vue')}

    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  const publicPaths = ['/login', '/register']
  // 注意：不要在 beforeEach 里面调用 useUserStore，会有坑，改成从 store 导入
  next()
})

export default router
