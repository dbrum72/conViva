<template>
  <CareShell
    class="today-page"
    title="Hoje"
    :subtitle="today?.recipient?.name"
    :request-status="store"
    @retry="load"
  >
    <template #actions>
      <RouterLink class="btn btn--outline" :to="{ name: 'organizations.select' }">
        Meus assistidos
      </RouterLink>
    </template>
    <p v-if="notice" role="status">{{ notice }}</p>
    <p v-if="today && !today.recipient" class="care-muted">
      Nenhum assistido ativo disponível neste grupo.
    </p>
    <template v-if="today?.recipient">
      <AppCard v-if="today.quick_facts.length" title="Registro rápido">
        <div class="care-actions">
          <AppButton
            v-for="kind in today.quick_facts"
            :key="kind"
            variant="outline"
            :disabled="!!store.pending"
            @click="openFact(kind)"
          >
            {{ factTitles[kind] }}
          </AppButton>
        </div>
      </AppCard>
      <div class="care-grid today-overview">
        <AppCard title="Próximos cuidados">
          <p v-if="!today.upcoming.length" class="care-muted">
            Nenhum cuidado programado nos próximos sete dias.
          </p>
          <div v-for="item in today.upcoming" :key="item.id" class="care-list-row">
            <AppIcon name="calendar" class="today-row-icon" />
            <div>
              <strong>{{ item.title }}</strong>
              <p class="care-muted">{{ format(item.due_at) }}</p>
              <p v-if="item.last_execution" class="care-muted">
                Último registro por {{ item.last_execution.author || 'autor indisponível' }}
                em {{ format(item.last_execution.occurred_at) }}
                <span v-if="item.last_execution.outcome === 'not_administered'"> · Não administrado</span>
              </p>
              <p v-if="item.execution_block || item.availability_conflict" class="care-muted">
                {{ item.execution_block || item.availability_conflict }}
              </p>
            </div>
            <AppButton
              v-if="item.can_execute"
              variant="outline"
              :disabled="!!store.pending"
              @click="openExecution(item, true)"
            >
              Registrar execução
            </AppButton>
          </div>
          <RouterLink :to="{ name: 'agenda' }">Abrir agenda</RouterLink>
        </AppCard>
        <AppCard title="Minhas decisões pendentes">
          <p v-if="!today.decision_count" class="care-muted">Nenhuma decisão pendente para você.</p>
          <ul v-else class="today-list">
            <li v-for="proposal in today.decisions" :key="`${proposal.type}-${proposal.id}`">
              <AppIcon name="file" class="today-row-icon" />
              <RouterLink :to="{ name: 'decisions', query: { type: proposal.type, proposal: proposal.id } }">
                {{ proposal.title }}
              </RouterLink>
            </li>
          </ul>
          <RouterLink class="btn btn--action today-decisions-link" :to="{ name: 'decisions' }">
            Abrir Central de Decisões<span v-if="today.decision_count"> ({{ today.decision_count }})</span>
          </RouterLink>
        </AppCard>
      </div>
      <AppCard v-if="handover" title="Passagem de cuidados">
        <div class="today-summary">
          <AppIcon name="info" :size="24" />
          <div>
            <strong>Resumo de passagem</strong>
            <p>O resumo reúne os registros dos últimos 7 dias.</p>
          </div>
        </div>
        <div class="today-handover">
          <section>
            <h3>Últimas execuções e fatos</h3>
            <p v-if="!recent.length" class="care-muted">Nenhum registro nos últimos sete dias.</p>
            <ul v-else class="today-list today-recent">
              <li v-for="item in recent" :key="item.key">
                <AppIcon name="check" class="today-row-icon" />
                <div>
                  <strong>{{ item.title }}</strong>
                  <p class="care-muted">{{ item.author || 'Autor indisponível' }} · {{ format(item.occurred_at) }}</p>
                  <p v-if="item.outcome">{{ item.outcome === 'not_administered' ? 'Não administrado' : 'Administrado' }}</p>
                  <p v-if="item.description" class="today-description">{{ item.description }}</p>
                </div>
              </li>
            </ul>
          </section>
          <section>
            <h3>Pendências de cuidados</h3>
            <p v-if="!handover.overdue.length && !handover.tasks.length" class="care-muted">
              Nenhuma pendência neste resumo.
            </p>
            <div v-for="item in handover.overdue" :key="`occurrence-${item.id}`" class="care-list-row today-pending">
              <AppIcon name="warning" class="today-row-icon" />
              <div>
                <strong>{{ item.title }}</strong>
                <p class="care-muted">{{ format(item.due_at) }} · Sem execução registrada</p>
                <p v-if="item.execution_block || item.availability_conflict" class="care-muted">
                  {{ item.execution_block || item.availability_conflict }}
                </p>
              </div>
              <AppButton
                v-if="item.can_execute"
                variant="outline"
                :disabled="!!store.pending"
                @click="openExecution(item, true)"
              >
                Registrar execução
              </AppButton>
            </div>
            <div v-for="item in handover.tasks" :key="`task-${item.id}`" class="care-list-row today-pending">
              <AppIcon name="warning" class="today-row-icon" />
              <div>
                <strong>{{ item.title }}</strong>
                <p class="care-muted">{{ item.execution_block || 'Tarefa sem data' }}</p>
              </div>
              <AppButton
                v-if="item.can_execute"
                variant="outline"
                :disabled="!!store.pending"
                @click="openExecution(item, false)"
              >
                Registrar execução
              </AppButton>
            </div>
          </section>
        </div>
        <div v-if="recent.length || handover.overdue.length || handover.tasks.length" class="care-actions">
          <p v-if="handover.read_at" role="status">Leitura registrada em {{ format(handover.read_at) }}.</p>
          <AppButton v-else variant="outline" :disabled="!!store.pending" @click="acknowledge">
            Registrar ciência da leitura
          </AppButton>
        </div>
      </AppCard>
      <CareFactDialog
        :kind="factKind"
        :title="factTitles[factKind]"
        :recipient-id="today.recipient.id"
        @close="factKind = null"
        @saved="saved('Registro salvo.')"
      />
      <CareExecutionDialog
        :entry="execution?.item"
        :occurrence="execution?.occurrence"
        :recipient-id="today.recipient.id"
        :refresh-entries="false"
        @close="execution = null"
        @saved="saved('Execução registrada.')"
      />
    </template>
  </CareShell>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { CareExecutionDialog, CareShell } from "@/modules/care/ui.js";
import CareFactDialog from "../components/CareFactDialog.vue";
import { AppButton, AppCard, AppIcon } from "@/components/ui";
import { useAuthStore } from "@/modules/auth";
import { useTodayStore } from "../store.js";

const auth = useAuthStore();
const store = useTodayStore();
const today = computed(() => store.today);
const handover = computed(() => today.value?.handover);
const execution = ref(null);
const factKind = ref(null);
const notice = ref("");
const factLabels = { feeding: "Alimentação", walk: "Passeio", observation: "Observação" };
const factTitles = {
  feeding: "Registrar alimentação",
  walk: "Registrar passeio",
  observation: "Registrar observação",
};

const recent = computed(() => [
  ...(handover.value?.executions ?? []).map((item) => ({ ...item, key: `execution-${item.id}` })),
  ...(handover.value?.facts ?? []).map((item) => ({
    ...item,
    title: factLabels[item.kind],
    key: `fact-${item.id}`,
  })),
].sort((a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at)));

function format(value) {
  return new Date(value).toLocaleString("pt-BR", {
    timeZone: today.value.timezone,
    dateStyle: "short",
    timeStyle: "short",
  });
}

function openFact(kind) {
  store.error = "";
  factKind.value = kind;
}

function openExecution(item, occurrence) {
  execution.value = { item, occurrence };
}

async function load() {
  try {
    await store.loadToday();
  } catch {
    // CareShell displays the error and provides a retry.
  }
}

function saved(message) {
  notice.value = message;
  store.today = null;
  return load();
}

async function acknowledge() {
  try {
    await store.readHandover(today.value.recipient.id, handover.value.version);
  } catch {
    // A stale summary can be refreshed using the retry in CareShell.
  }
}

watch(
  () => [auth.currentTenant, auth.user?.id],
  () => {
    execution.value = null;
    factKind.value = null;
    notice.value = "";
    if (auth.currentTenant) load();
  },
  { immediate: true },
);
</script>

<style scoped>
.today-page :deep(.care-heading h1) {
  font-size: clamp(2rem, 4vw, 3rem);
  line-height: var(--line-height-tight);
}

.today-page :deep(.card) {
  box-shadow: none;
}

.today-page :deep(.card__header) {
  border-bottom: 0;
  padding-bottom: 0;
}

.today-page :deep(.card__title) {
  font-size: var(--font-size-xl);
}

.today-overview {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.today-overview :deep(.card__body) {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-3);
}

.today-overview > .card {
  display: flex;
  flex-direction: column;
}

.today-decisions-link {
  margin-top: auto;
  text-align: center;
  line-height: var(--line-height-tight);
}

.today-decisions-link:hover {
  color: var(--color-on-brand);
}

.today-summary,
.today-handover {
  display: grid;
  gap: var(--space-4);
}

.today-summary {
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  padding: var(--space-4);
  margin-bottom: var(--space-5);
  border-radius: var(--radius-md);
  color: var(--color-info);
  background: var(--color-info-soft);
}

.today-summary p {
  color: inherit;
}

.today-handover h3 {
  margin-bottom: var(--space-2);
}

.today-list {
  display: grid;
  gap: var(--space-2);
  padding: 0;
  list-style: none;
}

.today-list li {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  overflow-wrap: anywhere;
}

.today-overview .today-list li {
  padding-block: var(--space-2);
  border-bottom: 1px solid var(--color-divider);
}

.today-row-icon {
  flex: none;
  color: var(--color-success);
}

.today-recent li,
.today-pending {
  border-radius: var(--radius-md);
  padding: var(--space-3) var(--space-4);
}

.today-recent li {
  background: var(--color-success-soft);
}

.today-pending {
  margin-top: var(--space-2);
  background: var(--color-surface-warning-soft);
  border-bottom: 0;
}

.today-pending .today-row-icon {
  color: var(--color-on-warning);
}

.today-description {
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.care-list-row {
  align-items: flex-start;
  flex-direction: row;
  flex-wrap: wrap;
}

.care-list-row > div {
  flex: 1 1 10rem;
  min-width: 0;
  overflow-wrap: anywhere;
}

@media (max-width: 48rem) {
  .today-overview {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
