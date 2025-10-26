import { createRouter, createWebHistory } from 'vue-router';
import DashboardView from '../views/DashboardView.vue';
import NoteDetailView from '../views/NoteDetailView.vue';

const routes = [
  {
    path: '/',
    name: 'Dashboard',
    component: DashboardView
  },
  {
    path: '/note/:id?',
    name: 'NoteDetail',
    component: NoteDetailView,
    props: true // để nhận :id thành prop
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

export default router;