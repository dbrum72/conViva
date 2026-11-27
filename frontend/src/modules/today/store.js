import { defineStore } from "pinia";
import { ref } from "vue";
import { createContextRequests } from "@/state/context-requests.js";
import { todayApi } from "./api.js";

export const useTodayStore = defineStore("today", () => {
	const today = ref(null);
	let todayRequest = 0;
	const { error, pending, version, run, resetRequests } =
		createContextRequests();

	async function loadToday() {
		const g = version();
		const request = ++todayRequest;
		const current = () => g === version() && request === todayRequest;
		await run(async () => {
			try {
				const { data } = await todayApi.today();
				if (current()) today.value = data;
			} catch (error) {
				if (current()) today.value = null;
				throw error;
			}
		}, current);
	}
	async function recordFact(id, data) {
		const g = version();
		await run(() => todayApi.recordFact(id, data));
		return g === version();
	}
	async function readHandover(id, summaryVersion) {
		const g = version();
		await run(() => todayApi.readHandover(id, summaryVersion));
		if (g === version()) await loadToday();
	}

	function clear() {
		resetRequests();
		today.value = null;
	}

	return {
		today,
		loadToday,
		recordFact,
		readHandover,
		error,
		pending,
		clear,
	};
});
