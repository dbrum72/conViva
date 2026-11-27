import { authenticatedClient as client } from "@/modules/http";

export const todayApi = {
  today: () => client.get("/today"),
  recordFact: (id, data) => client.post(`/recipients/${id}/care-facts`, data),
  readHandover: (id, version) =>
    client.put(`/recipients/${id}/handover/read`, { version }),
};
