import { createRouter, createWebHistory } from 'vue-router'
import Signin from './views/Signin.vue'
import Deliveries from './views/Deliveries.vue'
import DeliveryDetail from './views/DeliveryDetail.vue'
import Info from './views/Info.vue'
import PastDeliveries from './views/PastDeliveries.vue'
import Pizzeria from './views/Pizzeria.vue'
import Profile from './views/Profile.vue'

import store from './store/store.js'

const routes = [
  { path: '/signin', component: Signin },
  {
    // The map is home. Lazy: keeps MapLibre out of the main bundle.
    path: '/',
    component: () => import('./views/NightMap.vue'),
    meta: { requiresAuth: true, hideNav: true },
  },
  // Places (pizzeria, bakery, depot, bank) are not pages: they open as sheets
  // over the map when you reach them. Old addresses land on the map.
  { path: '/place', redirect: '/' },
  { path: '/bank', redirect: '/' },
  { path: '/map', redirect: '/' },
  {
    path: '/deliveries',
    component: Deliveries,
    meta: { requiresAuth: true },
  },
  {
    path: '/deliveries/:id',
    component: DeliveryDetail,
    meta: { requiresAuth: true },
  },
  {
    path: '/pizzeria',
    component: Pizzeria,
    meta: { requiresAuth: true },
  },
  {
    path: '/info',
    component: Info,
    meta: { requiresAuth: true },
  },
  {
    path: '/info/past-deliveries',
    component: PastDeliveries,
    meta: { requiresAuth: true },
  },
  {
    path: '/profile',
    component: Profile,
    meta: { requiresAuth: true },
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// The one place that decides where a signed-out or signed-in visitor may go.
router.beforeEach((to) => {
  const signedIn = store.getters.isAuthenticated;

  if (to.matched.some(record => record.meta.requiresAuth) && !signedIn) {
    // Remember where they were headed so sign-in can take them there.
    return { path: '/signin', query: to.fullPath === '/' ? {} : { redirect: to.fullPath } };
  }
  if (to.path === '/signin' && signedIn) return '/';
  return true;
})

export default router
