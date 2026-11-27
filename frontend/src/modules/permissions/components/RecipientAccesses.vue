<template>
  <AppCard title="Acesso por assistido">
    <p>
      Responsáveis vinculados participam das decisões do assistido. Para
      cuidadores e observadores, conceda somente as áreas necessárias.
    </p>
    <p v-if="store.error" class="care-error" role="alert">{{ store.error }}</p>
    <p v-if="busy" class="care-muted" role="status">Carregando…</p>
    <AppButton
      v-if="store.error && !store.ready"
      variant="outline"
      :disabled="busy"
      @click="load"
      >Tentar novamente</AppButton
    >
    <CareAccessForm
      :current-user-id="currentUserId"
      :recipient-id="recipientId"
      :members="members"
      :accesses="store.accesses"
      :ready="store.ready"
      :busy="busy"
      @save="store.grant(recipientId, $event).catch(() => {})"
    />
    <div
      v-for="access in store.accesses"
      :key="access.id"
      class="care-list-row"
    >
      <div>
        <strong>{{ access.user.name }}</strong>
        <p>
          {{ access.areas.map((area) => areas[area]).join(", ") }} ·
          {{ access.can_edit ? "Edição" : "Leitura" }}
        </p>
        <p v-if="access.expires_at">Até {{ dateTime(access.expires_at) }}</p>
      </div>
      <AppButton
        v-if="
          !members.some(
            (member) =>
              member.id === access.user_id && member.role === 'responsavel',
          )
        "
        variant="danger"
        :disabled="busy || !store.ready"
        @click="store.revoke(recipientId, access.user_id).catch(() => {})"
        >Revogar</AppButton
      >
    </div>
  </AppCard>
</template>

<script setup>
import { computed, onBeforeUnmount, watch } from "vue";
import { AppButton, AppCard } from "@/components/ui";
import { areas, dateTime } from "@/modules/care";
import { usePermissionsStore } from "../state.js";
import CareAccessForm from "./CareAccessForm.vue";

const props = defineProps({
  recipientId: { type: [String, Number], required: true },
  currentUserId: [String, Number],
  members: { type: Array, required: true },
});
const store = usePermissionsStore();
const busy = computed(() => Boolean(store.pending));

function load() {
  store.load(props.recipientId).catch(() => {});
}

watch(() => props.recipientId, load, { immediate: true });
onBeforeUnmount(store.clear);
</script>
