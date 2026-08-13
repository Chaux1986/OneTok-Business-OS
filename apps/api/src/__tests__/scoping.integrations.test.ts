import { describe, expect, test, beforeEach } from "bun:test";
import { NotFoundError } from "@onetok/shared";
import { encryptSecret, decryptSecret } from "../modules/common/encryption.js";
import { IntegrationCredentialService } from "../modules/integrations/services/credential.service.js";
import { IntegrationLogService } from "../modules/integrations/services/log.service.js";
import { IntegrationService } from "../modules/integrations/services/connection.service.js";
import { WebhookEndpointService } from "../modules/integrations/services/webhook.service.js";
import { IntegrationProviderService } from "../modules/integrations/services/provider.service.js";
import type { IntegrationCredentialRepository } from "../modules/integrations/repositories/credential.repository.js";
import type { IntegrationLogRepository } from "../modules/integrations/repositories/log.repository.js";
import type { IntegrationRepository } from "../modules/integrations/repositories/connection.repository.js";
import type { WebhookEndpointRepository } from "../modules/integrations/repositories/webhook.repository.js";
import type { IntegrationProviderRepository } from "../modules/integrations/repositories/provider.repository.js";

const COMPANY = "c1";
const OTHER_COMPANY = "c2";
const MASK = "********";

describe("IntegrationCredentialService (cross-tenant + secret masking)", () => {
  beforeEach(() => {
    process.env.ENCRYPTION_KEY = "test-encryption-key";
  });

  test("list masks the credential value instead of returning plaintext", async () => {
    const repo = {
      findByCompanyId: async (companyId: string) =>
        companyId === COMPANY ? [{ id: "cred-1", companyId, integrationId: "int-1", name: "API key", credentialValue: encryptSecret("topsecret"), isActive: true, createdAt: new Date(), updatedAt: new Date() }] : [],
    } as unknown as IntegrationCredentialRepository;
    const svc = new IntegrationCredentialService(repo);

    const rows = await svc.list(COMPANY);
    expect(rows[0].credentialValue).toBe(MASK);
    expect(rows[0].credentialValue).not.toBe("topsecret");
  });

  test("listByIntegration scopes the query to the caller company", async () => {
    const calls: Array<[string, string]> = [];
    const repo = {
      findByIntegrationIdInCompany: async (integrationId: string, companyId: string) => {
        calls.push([integrationId, companyId]);
        return [];
      },
    } as unknown as IntegrationCredentialRepository;
    const svc = new IntegrationCredentialService(repo);

    await svc.listByIntegration("int-1", COMPANY);
    expect(calls).toEqual([["int-1", COMPANY]]);
  });

  test("listByIntegration masks credential values", async () => {
    const repo = {
      findByIntegrationIdInCompany: async () => [{ id: "cred-1", companyId: COMPANY, integrationId: "int-1", name: "API key", credentialValue: encryptSecret("topsecret"), isActive: true, createdAt: new Date(), updatedAt: new Date() }],
    } as unknown as IntegrationCredentialRepository;
    const svc = new IntegrationCredentialService(repo);

    const rows = await svc.listByIntegration("int-1", COMPANY);
    expect(rows[0].credentialValue).toBe(MASK);
    expect(rows[0].credentialValue).not.toBe("topsecret");
  });

  test("getById rejects a credential owned by another company", async () => {
    const repo = {
      findById: async (id: string) => (id === "cred-1" ? { id, companyId: OTHER_COMPANY, integrationId: "int-1", name: "API key", credentialValue: encryptSecret("topsecret"), isActive: true, createdAt: new Date(), updatedAt: new Date() } : null),
    } as unknown as IntegrationCredentialRepository;
    const svc = new IntegrationCredentialService(repo);

    await expect(svc.getById("cred-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
    const own = await svc.getById("cred-1", OTHER_COMPANY);
    expect(own.credentialValue).toBe(MASK);
  });

  test("update with the masked sentinel preserves the stored secret", async () => {
    let applied: Record<string, unknown> = {};
    const repo = {
      findById: async (id: string) => ({ id, companyId: COMPANY, integrationId: "int-1", name: "API key", credentialValue: encryptSecret("topsecret"), isActive: true, createdAt: new Date(), updatedAt: new Date() }),
      update: async (_id: string, data: Record<string, unknown>) => {
        applied = data;
        return { id: _id, companyId: COMPANY, integrationId: "int-1", name: "API key", credentialValue: encryptSecret("topsecret"), isActive: true, createdAt: new Date(), updatedAt: new Date() };
      },
    } as unknown as IntegrationCredentialRepository;
    const svc = new IntegrationCredentialService(repo);

    await svc.update("cred-1", { name: "renamed", credentialValue: MASK }, COMPANY);
    expect(applied).not.toHaveProperty("credentialValue");
    expect(applied).toHaveProperty("name", "renamed");
  });

  test("update with a new value encrypts it before persisting", async () => {
    let applied: Record<string, unknown> = {};
    const repo = {
      findById: async (id: string) => ({ id, companyId: COMPANY, integrationId: "int-1", name: "API key", credentialValue: encryptSecret("old"), isActive: true, createdAt: new Date(), updatedAt: new Date() }),
      update: async (_id: string, data: Record<string, unknown>) => {
        applied = data;
        return { id: _id, companyId: COMPANY, integrationId: "int-1", name: "API key", credentialValue: encryptSecret("new"), isActive: true, createdAt: new Date(), updatedAt: new Date() };
      },
    } as unknown as IntegrationCredentialRepository;
    const svc = new IntegrationCredentialService(repo);

    await svc.update("cred-1", { credentialValue: "newsecret" }, COMPANY);
    expect(String(applied.credentialValue)).not.toBe("newsecret");
    expect(String(applied.credentialValue)).toMatch(/^enc:v1:/);
    expect(decryptSecret(String(applied.credentialValue))).toBe("newsecret");
  });

  test("update rejects a credential owned by another company", async () => {
    const repo = {
      findById: async () => ({ id: "cred-1", companyId: OTHER_COMPANY, integrationId: "int-1", name: "API key", credentialValue: encryptSecret("topsecret"), isActive: true, createdAt: new Date(), updatedAt: new Date() }),
    } as unknown as IntegrationCredentialRepository;
    const svc = new IntegrationCredentialService(repo);

    await expect(svc.update("cred-1", { name: "x" }, COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("IntegrationLogService (cross-tenant)", () => {
  test("listByIntegration scopes the query to the caller company", async () => {
    const calls: Array<[string, string]> = [];
    const repo = {
      findByIntegrationIdInCompany: async (integrationId: string, companyId: string) => {
        calls.push([integrationId, companyId]);
        return [];
      },
    } as unknown as IntegrationLogRepository;
    const svc = new IntegrationLogService(repo);

    await svc.listByIntegration("int-1", COMPANY);
    expect(calls).toEqual([["int-1", COMPANY]]);
  });

  test("getById rejects a log owned by another company", async () => {
    const repo = {
      findById: async () => ({ id: "log-1", companyId: OTHER_COMPANY, integrationId: "int-1", direction: "outbound", status: "success", message: null, ranAt: null, createdAt: new Date(), updatedAt: new Date() }),
    } as unknown as IntegrationLogRepository;
    const svc = new IntegrationLogService(repo);

    await expect(svc.getById("log-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("IntegrationService (cross-tenant)", () => {
  test("listByProvider scopes the query to the caller company", async () => {
    const calls: Array<[string, string]> = [];
    const repo = {
      findByProviderIdInCompany: async (providerId: string, companyId: string) => {
        calls.push([providerId, companyId]);
        return [];
      },
    } as unknown as IntegrationRepository;
    const svc = new IntegrationService(repo);

    await svc.listByProvider("provider-1", COMPANY);
    expect(calls).toEqual([["provider-1", COMPANY]]);
  });

  test("getById rejects an integration owned by another company", async () => {
    const repo = {
      findById: async () => ({ id: "int-1", companyId: OTHER_COMPANY, providerId: null, name: "Xero", status: "disconnected", lastSyncedAt: null, createdAt: new Date(), updatedAt: new Date() }),
    } as unknown as IntegrationRepository;
    const svc = new IntegrationService(repo);

    await expect(svc.getById("int-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("WebhookEndpointService (cross-tenant)", () => {
  const webhookRow = (companyId: string) => ({
    id: "wh-1",
    companyId,
    name: "Invoice created",
    url: "https://example.com/hook",
    events: null,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  test("getById rejects a webhook owned by another company", async () => {
    const repo = {
      findByIdInCompany: async (_id: string, companyId: string) => (companyId === OTHER_COMPANY ? webhookRow(OTHER_COMPANY) : null),
    } as unknown as WebhookEndpointRepository;
    const svc = new WebhookEndpointService(repo);

    await expect(svc.getById("wh-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
    const own = await svc.getById("wh-1", OTHER_COMPANY);
    expect(own.name).toBe("Invoice created");
  });

  test("update rejects a webhook owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as WebhookEndpointRepository;
    const svc = new WebhookEndpointService(repo);

    await expect(svc.update("wh-1", { name: "renamed" }, COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("delete rejects a webhook owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as WebhookEndpointRepository;
    const svc = new WebhookEndpointService(repo);

    await expect(svc.delete("wh-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("IntegrationProviderService (cross-tenant)", () => {
  const providerRow = (companyId: string) => ({
    id: "prov-1",
    companyId,
    name: "Xero",
    type: "accounting",
    description: null,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  test("getById rejects a provider owned by another company", async () => {
    const repo = {
      findByIdInCompany: async (_id: string, companyId: string) => (companyId === OTHER_COMPANY ? providerRow(OTHER_COMPANY) : null),
    } as unknown as IntegrationProviderRepository;
    const svc = new IntegrationProviderService(repo);

    await expect(svc.getById("prov-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
    const own = await svc.getById("prov-1", OTHER_COMPANY);
    expect(own.name).toBe("Xero");
  });

  test("update rejects a provider owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as IntegrationProviderRepository;
    const svc = new IntegrationProviderService(repo);

    await expect(svc.update("prov-1", { name: "renamed" }, COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("delete rejects a provider owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as IntegrationProviderRepository;
    const svc = new IntegrationProviderService(repo);

    await expect(svc.delete("prov-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });
});
