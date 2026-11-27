import { defineStore } from "pinia";
import { ref } from "vue";
import { createContextRequests } from "@/state/context-requests.js";
import { permissionsApi } from "./api.js";

export const usePermissionsStore = defineStore("permissions", () => {
	const accesses = ref([]);
	const ready = ref(false);
	const { error, pending, version, run, resetRequests } =
		createContextRequests();

	function clear() {
		resetRequests();
		accesses.value = [];
		ready.value = false;
	}

	async function refresh(id) {
		const generation = version();
		ready.value = false;
		const { data } = await run(() => permissionsApi.list(id));
		if (generation !== version()) return;
		accesses.value = data;
		ready.value = true;
	}

	function load(id) {
		clear();
		return refresh(id);
	}

	async function grant(id, data) {
		if (pending.value || !ready.value) return;
		const generation = version();
		await run(() => permissionsApi.grant(id, data));
		if (generation === version()) await refresh(id);
	}

	async function revoke(id, user) {
		if (pending.value || !ready.value) return;
		const generation = version();
		await run(() => permissionsApi.revoke(id, user));
		if (generation !== version()) return;
		accesses.value = accesses.value.filter(
			(access) => access.user_id !== user,
		);
	}

	return { accesses, ready, error, pending, load, grant, revoke, clear };
});
