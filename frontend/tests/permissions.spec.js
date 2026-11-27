import { beforeEach, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useGroupContext } from "@/modules/groups";
import { usePermissionsStore } from "@/modules/permissions";
import { permissionsApi } from "@/modules/permissions/api.js";

vi.mock("@/modules/permissions/api.js", () => ({
  permissionsApi: { list: vi.fn(), grant: vi.fn(), revoke: vi.fn() },
}));

beforeEach(() => {
  setActivePinia(createPinia());
  vi.resetAllMocks();
});

it("descarta acessos carregados antes da troca de grupo", async () => {
  let finish;
  permissionsApi.list.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  const store = usePermissionsStore();
  const previous = store.load(1);
  useGroupContext({}).clearTenantStores();
  permissionsApi.list.mockResolvedValueOnce({ data: [{ user_id: 2 }] });
  await store.load(2);
  finish({ data: [{ user_id: 1 }] });
  await previous;
  expect(store.accesses).toEqual([{ user_id: 2 }]);
  expect(store.ready).toBe(true);
});

it("não recarrega o assistido anterior após uma concessão atrasada", async () => {
  let finish;
  permissionsApi.list.mockResolvedValueOnce({ data: [] });
  permissionsApi.grant.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  const store = usePermissionsStore();
  await store.load(1);
  const previous = store.grant(1, { user_id: 1 });
  useGroupContext({}).clearTenantStores();
  finish({});
  await previous;
  expect(permissionsApi.list).toHaveBeenCalledTimes(1);
  expect(store.accesses).toEqual([]);
  expect(store.pending).toBe(0);
});
