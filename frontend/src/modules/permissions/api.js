import { authenticatedClient as apiClient } from "@/modules/http";

export const permissionsApi = {
	list: (id) => apiClient.get(`/recipients/${id}/accesses`),
	grant: (id, data) => apiClient.put(`/recipients/${id}/accesses`, data),
	revoke: (id, user) =>
		apiClient.delete(`/recipients/${id}/accesses/${user}`),
};
