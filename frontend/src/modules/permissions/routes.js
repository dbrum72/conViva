export const permissionsRoute = {
  path: "settings",
  name: "settings",
  component: () => import("./pages/PermissionsPage.vue"),
  meta: { permission: "roles.view", breadcrumb: "Permissões" },
};
