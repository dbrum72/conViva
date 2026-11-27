import { useTodayStore } from "@/modules/today";
import { todayApi } from "@/modules/today/api.js";
import { useDocumentsStore } from "@/modules/documents";
import { documentsApi } from "@/modules/documents/api.js";
import { useGroupContext } from "@/modules/groups";
vi.mock("@/modules/today/api.js", () => ({ todayApi: { today: vi.fn(), readHandover: vi.fn() } }));
vi.mock("@/modules/documents/api.js", () => ({ documentsApi: { documents: vi.fn() } }));
import { useNotificationsStore } from "@/modules/notifications";
import { notificationApi } from "@/modules/notifications/api.js";
vi.mock("@/modules/notifications/api.js", () => ({ notificationApi: { read: vi.fn(), unreadCount: vi.fn() } }));
import {beforeEach,describe,it,expect,vi} from 'vitest'
import {createPinia,setActivePinia} from 'pinia'
import {useCareStore} from '@/modules/care/state/care.js'
import {careApi} from '@/modules/care/api/care.js'
vi.mock('@/modules/care/api/care.js',()=>({careApi:{recipients:vi.fn(),recipient:vi.fn(),entries:vi.fn(),notifications:vi.fn(),read:vi.fn(),saveEntry:vi.fn()}}))
beforeEach(()=>{setActivePinia(createPinia());vi.clearAllMocks()})
describe('estado dos cuidados',()=>{
 it('descarta a resposta do grupo anterior após limpar o contexto',async()=>{
  let finish;careApi.recipients.mockReturnValue(new Promise(resolve=>{finish=resolve}));const store=useCareStore();const pending=store.loadRecipients();store.clear();finish({data:[{id:99,name:'Outro grupo'}]});await pending;expect(store.recipients).toEqual([])
 })
 it('mantém os assistidos disponíveis entre consumidores do mesmo Pinia',async()=>{
  careApi.recipients.mockResolvedValue({data:[{id:1,name:'Luna'}]});const first=useCareStore();await first.loadRecipients();expect(useCareStore().recipients[0].name).toBe('Luna')
 })
 it('exibe erro de validação e encerra o carregamento',async()=>{
  careApi.saveEntry.mockRejectedValue({response:{data:{errors:{shares:['O rateio não corresponde ao total.']}}}});const store=useCareStore();await expect(store.saveEntry(1,{kind:'expense'})).rejects.toBeDefined();expect(store.error).toContain('rateio');expect(store.pending).toBe(0)
 })
 it('só marca a notificação como lida após resposta do servidor',async()=>{
  const store=useNotificationsStore();store.notifications=[{id:1,read_at:null}];notificationApi.read.mockRejectedValue(new Error('offline'));await expect(store.read(1)).rejects.toThrow();expect(store.notifications[0].read_at).toBeNull();notificationApi.read.mockResolvedValue({});await store.read(1);expect(store.notifications[0].read_at).toBeTruthy()
 })
 it('carrega o assistido sem consultar documentos pela store de Care', async () => {
  const store = useCareStore();
  careApi.recipient.mockResolvedValue({ data: { id: 1, capabilities: { documents: { view: false } } } });
  careApi.entries.mockResolvedValue({ data: [] });
  await store.loadRecipient(1);
  expect(store.recipient.id).toBe(1);
  expect(documentsApi.documents).not.toHaveBeenCalled();
 })
})

it('não recarrega registros do grupo antigo após uma gravação atrasada',async()=>{
 let finish;careApi.saveEntry.mockReturnValue(new Promise(resolve=>{finish=resolve}));const store=useCareStore();const request=store.saveEntry(99,{kind:'task'});store.clear();finish({data:{}});await request;expect(careApi.entries).not.toHaveBeenCalled();expect(store.entries).toEqual([])
});
it('ignora erros atrasados do grupo anterior',async()=>{
 let fail;careApi.recipients.mockReturnValue(new Promise((resolve,reject)=>{fail=reject}));const store=useCareStore();const request=store.loadRecipients();store.clear();fail(new Error('offline'));await expect(request).rejects.toThrow();expect(store.error).toBe('');expect(store.pending).toBe(0)
});

it("não exibe a passagem de cuidados do grupo anterior", async () => {
  let finish;
  todayApi.today.mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
  todayApi.today.mockResolvedValueOnce({ data: { recipient: { id: 2 } } });
  const store = useTodayStore();
  const old = store.loadToday();
  useGroupContext({}).clearTenantStores();
  await store.loadToday();
  finish({ data: { recipient: { id: 1 }, handover: { facts: [{ id: 10 }] } } });
  await old;
  expect(store.today).toEqual({ recipient: { id: 2 } });
});

it("descarta a listagem privada ao limpar o contexto do grupo", async () => {
  let finish;
  documentsApi.documents.mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
  const store = useDocumentsStore();
  const old = store.loadDocuments(1, {});
  useGroupContext({}).clearTenantStores();
  documentsApi.documents.mockResolvedValueOnce({ data: [{ id: 2 }] });
  await store.loadDocuments(2, { category: "Rotina" });
  finish({ data: [{ id: 1 }] });
  await old;
  expect(store.documents).toEqual([{ id: 2 }]);
  expect(store.pending).toBe(0);
});

it("recarrega Hoje após confirmar a versão exibida da passagem", async () => {
  todayApi.readHandover.mockResolvedValueOnce({});
  todayApi.today.mockResolvedValueOnce({ data: { handover: { read: true } } });
  const store = useTodayStore();
  await store.readHandover(2, "summary-version");
  expect(todayApi.readHandover).toHaveBeenCalledWith(2, "summary-version");
  expect(store.today.handover.read).toBe(true);
});
