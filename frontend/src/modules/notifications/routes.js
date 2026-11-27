export const notificationsRoute = {
  path: "notifications",
  name: "notifications",
  component: () => import("./pages/NotificationsPage.vue"),
  meta: { breadcrumb: "Notificações" },
};
