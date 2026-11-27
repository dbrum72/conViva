import { authenticatedClient as client } from "@/modules/http";

export const careApi = {
	unavailabilities: (id, page = 1) =>
		client.get(`/recipients/${id}/unavailabilities`, { params: { page } }),
	saveUnavailability: (id, data) =>
		client.post(`/recipients/${id}/my-unavailabilities`, data),
	cancelUnavailability: (id, period) =>
		client.post(`/recipients/${id}/my-unavailabilities/${period}/cancel`),
	decisions: (params) => client.get("/decisions", { params }),
	decision: (type, id) => client.get(`/decisions/${type}/${id}`),
	proposeProfile: (id, data) =>
		client.post(`/recipients/${id}/profile-proposals`, data),
	decideProfile: (id, proposal, data) =>
		client.post(
			`/recipients/${id}/profile-proposals/${proposal}/decision`,
			data,
		),
	withdrawProfile: (id, proposal) =>
		client.post(`/recipients/${id}/profile-proposals/${proposal}/withdraw`),
	execute: (id, entry, description, occurredAt) =>
		client.post("/recipients/" + id + "/entries/" + entry + "/execution", {
			description,
			...(occurredAt ? { occurred_at: occurredAt } : {}),
		}),
	decide: (id, entry, proposal, data) =>
		client.post(
			"/recipients/" +
				id +
				"/entries/" +
				entry +
				"/proposals/" +
				proposal +
				"/decision",
			data,
		),
	withdraw: (id, entry, proposal) =>
		client.post(
			"/recipients/" +
				id +
				"/entries/" +
				entry +
				"/proposals/" +
				proposal +
				"/withdraw",
		),
	recipients: () => client.get("/recipients"),
	recipient: (id) => client.get("/recipients/" + id),
	saveRecipient: (data) =>
		data.id
			? client.put("/recipients/" + data.id, data)
			: client.post("/recipients", data),
	archive: (id) => client.delete("/recipients/" + id),
	entries: (id) => client.get("/recipients/" + id + "/entries"),
	saveEntry: (id, data) =>
		data.id
			? client.put("/recipients/" + id + "/entries/" + data.id, data)
			: client.post("/recipients/" + id + "/entries", data),
	complete: (id, entry) =>
		client.patch("/recipients/" + id + "/entries/" + entry + "/complete"),
	removeEntry: (id, entry) =>
		client.delete("/recipients/" + id + "/entries/" + entry),
	executeOccurrence: (id, data) =>
		client.post(`/occurrences/${id}/execution`, data),
	correctOccurrence: (id, execution, data) =>
		client.post(
			`/occurrences/${id}/execution/${execution}/corrections`,
			data,
		),
	cancelOccurrence: (id, scope) =>
		client.post(`/occurrences/${id}/cancellation`, { scope }),
};
