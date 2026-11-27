export const todayRoute = {
	path: "dashboard",
	name: "dashboard",
	component: () => import("./pages/DashboardPage.vue"),
	meta: { breadcrumb: "Hoje" },
};
