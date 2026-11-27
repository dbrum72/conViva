import { defineStore } from "pinia";
import { ref } from "vue";
import { createContextRequests } from "@/state/context-requests.js";
import { documentsApi } from "./api.js";

export const useDocumentsStore = defineStore("documents", () => {
  const documents = ref([]);
  let listRequest = 0;
  const { error, pending, version, run, resetRequests } = createContextRequests();

  async function loadDocuments(id, filters) {
    const g = version();
    const request = ++listRequest;
    const current = () => g === version() && request === listRequest;
    const { data } = await run(
      () => documentsApi.documents(id, filters),
      current,
    );
    if (current()) documents.value = data;
  }
  async function saveDocument(id, doc, metadata, file) {
    const g = version();
    await run(() =>
      doc
        ? documentsApi.updateDocument(id, doc, metadata)
        : documentsApi.upload(id, file, metadata),
    );
    return g === version();
  }
  async function download(id, doc) {
    const g = version();
    const { data } = await run(() => documentsApi.download(id, doc.id));
    if (g !== version()) return;
    const url = URL.createObjectURL(data);
    const a = document.createElement("a");
    a.href = url;
    a.download = doc.filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function removeDocument(id, doc) {
    const g = version();
    await run(() => documentsApi.removeDocument(id, doc));
    if (g !== version()) return;
    documents.value = documents.value.filter((d) => d.id !== doc);
    return true;
  }

  function clear() {
    resetRequests();
    documents.value = [];
  }

  return {
    documents,
    loadDocuments,
    saveDocument,
    download,
    removeDocument,
    error,
    pending,
    clear,
  };
});
