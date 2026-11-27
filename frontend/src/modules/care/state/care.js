import { defineStore } from "pinia";
import { ref } from "vue";
import { createContextRequests } from "@/state/context-requests.js";
import { careApi } from "../api/care.js";
export const useCareStore = defineStore("care", () => {
  const recipients = ref([]),
    recipient = ref(null),
    unavailabilities = ref([]),
    unavailabilityPage = ref(null),
    unavailabilityError = ref(""),
    entries = ref([]),
    decisions = ref(null),
    decision = ref(null);
  const { error, pending, version, run, resetRequests } = createContextRequests();
  let unavailabilityRequest = 0;
  let unavailabilityRecipient = null;
  let decisionRequest = 0;
  async function loadUnavailabilities(id, page = 1) {
    const g = version(),
      request = ++unavailabilityRequest;
    if (String(id) !== unavailabilityRecipient) {
      unavailabilities.value = [];
      unavailabilityPage.value = null;
    }
    unavailabilityRecipient = String(id);
    unavailabilityError.value = "";
    try {
      const { data } = await run(
        () => careApi.unavailabilities(id, page),
        () => request === unavailabilityRequest,
      );
      if (g !== version() || request !== unavailabilityRequest) return false;
      unavailabilities.value = data.data;
      unavailabilityPage.value = data;
      return true;
    } catch (e) {
      if (g === version() && request === unavailabilityRequest)
        unavailabilityError.value = error.value;
      throw e;
    }
  }
  async function changeUnavailability(id, operation) {
    const g = version(),
      target = String(id);
    unavailabilityError.value = "";
    try {
      await run(operation, () => target === unavailabilityRecipient);
      if (g !== version() || target !== unavailabilityRecipient) return false;
      await loadUnavailabilities(id);
      if (g !== version() || target !== unavailabilityRecipient) return false;
      if (String(recipient.value?.id) === target) await loadEntries(id);
      return g === version() && target === unavailabilityRecipient;
    } catch (e) {
      if (g === version() && target === unavailabilityRecipient)
        unavailabilityError.value = error.value;
      throw e;
    }
  }
  function saveUnavailability(id, data) {
    return changeUnavailability(id, () => careApi.saveUnavailability(id, data));
  }
  function cancelUnavailability(id, period) {
    return changeUnavailability(id, () =>
      careApi.cancelUnavailability(id, period),
    );
  }
  async function loadRecipients() {
    const g = version();
    const { data } = await run(() => careApi.recipients());
    if (g === version()) recipients.value = data;
  }
  async function loadRecipient(id) {
    const g = version();
    recipient.value = null;
    entries.value = [];
    const { data } = await run(() => careApi.recipient(id));
    if (g !== version()) return;
    recipient.value = data;
    await loadEntries(id);
  }
  async function loadEntries(id) {
    const g = version();
    const { data } = await run(() => careApi.entries(id));
    if (g === version()) entries.value = data;
  }
  async function saveRecipient(data) {
    const g = version();
    const response = await run(() => careApi.saveRecipient(data));
    if (g !== version()) return;
    await loadRecipients();
    return response.data;
  }
  async function archive(id) {
    const g = version();
    await run(() => careApi.archive(id));
    if (g !== version()) return;
    await loadRecipients();
  }
  async function saveEntry(id, data) {
    const g = version();
    await run(() => careApi.saveEntry(id, data));
    if (g !== version()) return;
    await loadEntries(id);
  }
  async function complete(id, entry) {
    const g = version();
    await run(() => careApi.complete(id, entry));
    if (g !== version()) return;
    await loadEntries(id);
  }
  async function removeEntry(id, entry) {
    const g = version();
    await run(() => careApi.removeEntry(id, entry));
    if (g !== version()) return;
    await loadEntries(id);
  }
  async function executeOccurrence(id, data, execution = null) {
    const g = version();
    await run(() =>
      execution
        ? careApi.correctOccurrence(id, execution, data)
        : careApi.executeOccurrence(id, data),
    );
    return g === version();
  }
  async function cancelOccurrence(id, scope) {
    const g = version();
    const { data } = await run(() => careApi.cancelOccurrence(id, scope));
    return g === version() ? data : null;
  }
  async function execute(
    id,
    entry,
    description,
    occurredAt,
    { refreshEntries = true } = {},
  ) {
    const g = version();
    await run(() => careApi.execute(id, entry, description, occurredAt));
    if (g !== version()) return false;
    if (refreshEntries) await loadEntries(id);
    return g === version();
  }
  async function decide(id, entry, proposal, data) {
    const g = version();
    await run(() => careApi.decide(id, entry, proposal, data));
    if (g === version()) await loadEntries(id);
  }
  async function withdraw(id, entry, proposal) {
    const g = version();
    await run(() => careApi.withdraw(id, entry, proposal));
    if (g === version()) await loadEntries(id);
  }
  async function loadDecisions(filters = {}) {
    const g = version(),
      request = ++decisionRequest;
    decisions.value = null;
    const { data } = await run(() => careApi.decisions(filters));
    if (g === version() && request === decisionRequest) decisions.value = data;
  }
  async function loadDecision(type, id) {
    const g = version(),
      request = ++decisionRequest;
    decision.value = null;
    const { data } = await run(() => careApi.decision(type, id));
    if (g === version() && request === decisionRequest) decision.value = data;
  }
  async function respondToProposal(proposal, data) {
    const g = version(),
      request = decisionRequest;
    await run(() =>
      proposal.type === "profile"
        ? careApi.decideProfile(proposal.care_recipient_id, proposal.id, data)
        : careApi.decide(
            proposal.care_recipient_id,
            proposal.entry_id,
            proposal.id,
            data,
          ),
    );
    if (g !== version() || request !== decisionRequest) return false;
    await loadDecision(proposal.type, proposal.id);
    return g === version();
  }
  async function withdrawProposal(proposal) {
    const g = version(),
      request = decisionRequest;
    await run(() =>
      proposal.type === "profile"
        ? careApi.withdrawProfile(proposal.care_recipient_id, proposal.id)
        : careApi.withdraw(
            proposal.care_recipient_id,
            proposal.entry_id,
            proposal.id,
          ),
    );
    if (g !== version() || request !== decisionRequest) return false;
    await loadDecision(proposal.type, proposal.id);
    return g === version();
  }
  async function proposeProfile(id, data) {
    const g = version();
    const response = await run(() => careApi.proposeProfile(id, data));
    if (g !== version()) return;
    await loadRecipients();
    return response.data;
  }
  function clear() {
    decisionRequest++;
    decisions.value = null;
    decision.value = null;
    resetRequests();
    unavailabilityRequest++;
    unavailabilityRecipient = null;
    unavailabilities.value = [];
    unavailabilityPage.value = null;
    unavailabilityError.value = "";
    recipients.value = [];
    recipient.value = null;
    entries.value = [];
  }
  return {
    unavailabilities,
    unavailabilityPage,
    unavailabilityError,
    loadUnavailabilities,
    saveUnavailability,
    cancelUnavailability,
    decisions,
    decision,
    loadDecisions,
    loadDecision,
    respondToProposal,
    withdrawProposal,
    proposeProfile,
    recipients,
    recipient,
    entries,
    executeOccurrence,
    cancelOccurrence,
    error,
    pending,
    loadRecipients,
    loadRecipient,
    loadEntries,
    saveRecipient,
    archive,
    saveEntry,
    decide,
    execute,
    withdraw,
    complete,
    removeEntry,
    clear,
  };
});
