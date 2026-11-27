import { authenticatedClient as client } from "@/modules/http";

export const documentsApi = {
	documents: (id, params) =>
		client.get("/recipients/" + id + "/documents", { params }),
	upload: (id, file, metadata) => {
		const data = new FormData();
		data.append("file", file);
		for (const [key, value] of Object.entries(metadata)) {
			if (value != null && value !== "") data.append(key, value);
		}
		return client.post("/recipients/" + id + "/documents", data);
	},
	updateDocument: (id, doc, metadata) =>
		client.patch("/recipients/" + id + "/documents/" + doc, metadata),
	download: (id, doc) =>
		client.get("/recipients/" + id + "/documents/" + doc + "/download", {
			responseType: "blob",
		}),
	removeDocument: (id, doc) =>
		client.delete("/recipients/" + id + "/documents/" + doc),
};
