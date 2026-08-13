import { describe, expect, test } from "bun:test";
import { NotFoundError } from "@onetok/shared";
import { BranchService } from "../modules/auth/services/branch.service.js";
import { RoleService } from "../modules/auth/services/role.service.js";
import { UserService } from "../modules/auth/services/user.service.js";
import type { BranchRepository } from "../modules/auth/repositories/branch.repository.js";
import type { RoleRepository } from "../modules/auth/repositories/role.repository.js";
import type { RolePermissionRepository } from "../modules/auth/repositories/role-permission.repository.js";
import type { PermissionRepository } from "../modules/auth/repositories/permission.repository.js";
import type { UserRepository } from "../modules/auth/repositories/user.repository.js";
import type { UserRoleRepository } from "../modules/auth/repositories/user-role.repository.js";

const COMPANY = "c1";
const OTHER_COMPANY = "c2";

const branchRow = (companyId: string) => ({
  id: "branch-1",
  companyId,
  code: "HQ",
  name: "Head Office",
  address: null,
  phone: null,
  email: null,
  isHeadOffice: true,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
});

const roleRow = (companyId: string) => ({
  id: "role-1",
  companyId,
  name: "Manager",
  description: null,
  isSystem: false,
  createdAt: new Date(),
  updatedAt: new Date(),
});

const userRow = (companyId: string) => ({
  id: "user-1",
  companyId,
  branchId: null,
  email: "u1@example.com",
  passwordHash: "hash",
  isActive: true,
  firstName: "U",
  lastName: null,
  twoFactorEnabled: false,
  twoFactorSecret: null,
  createdAt: new Date(),
  updatedAt: new Date(),
});

const rolePermRepo = {} as RolePermissionRepository;
const permRepo = {} as PermissionRepository;

describe("BranchService (cross-tenant)", () => {
  test("getById rejects a branch owned by another company", async () => {
    const repo = {
      findByIdInCompany: async (_id: string, companyId: string) => (companyId === OTHER_COMPANY ? branchRow(OTHER_COMPANY) : null),
    } as unknown as BranchRepository;
    const svc = new BranchService(repo);

    await expect(svc.getById("branch-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
    const own = await svc.getById("branch-1", OTHER_COMPANY);
    expect(own.code).toBe("HQ");
  });

  test("update rejects a branch owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as BranchRepository;
    const svc = new BranchService(repo);

    await expect(svc.update("branch-1", { name: "renamed" }, COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("delete rejects a branch owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as BranchRepository;
    const svc = new BranchService(repo);

    await expect(svc.delete("branch-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("RoleService (cross-tenant)", () => {
  test("getById rejects a role owned by another company", async () => {
    const repo = {
      findByIdInCompany: async (_id: string, companyId: string) => (companyId === OTHER_COMPANY ? roleRow(OTHER_COMPANY) : null),
    } as unknown as RoleRepository;
    const svc = new RoleService(repo, rolePermRepo, permRepo);

    await expect(svc.getById("role-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
    const own = await svc.getById("role-1", OTHER_COMPANY);
    expect(own.name).toBe("Manager");
  });

  test("update rejects a role owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as RoleRepository;
    const svc = new RoleService(repo, rolePermRepo, permRepo);

    await expect(svc.update("role-1", { name: "renamed" }, COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("delete rejects a role owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as RoleRepository;
    const svc = new RoleService(repo, rolePermRepo, permRepo);

    await expect(svc.delete("role-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("assignPermission rejects a role owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as RoleRepository;
    const svc = new RoleService(repo, rolePermRepo, permRepo);

    await expect(svc.assignPermission("role-1", "perm-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("removePermission rejects a role owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as RoleRepository;
    const svc = new RoleService(repo, rolePermRepo, permRepo);

    await expect(svc.removePermission("role-1", "perm-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("getByIdWithPermissions returns null for a role owned by another company", async () => {
    const repo = {
      findByIdWithPermissionsInCompany: async () => null,
    } as unknown as RoleRepository;
    const svc = new RoleService(repo, rolePermRepo, permRepo);

    expect(await svc.getByIdWithPermissions("role-1", COMPANY)).toBeNull();
  });
});

describe("UserService (cross-tenant)", () => {
  test("getById rejects a user owned by another company", async () => {
    const userRepo = {
      findByIdInCompany: async (_id: string, companyId: string) => (companyId === OTHER_COMPANY ? userRow(OTHER_COMPANY) : null),
    } as unknown as UserRepository;
    const svc = new UserService(userRepo, {} as UserRoleRepository, {} as RoleRepository);

    await expect(svc.getById("user-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
    const own = await svc.getById("user-1", OTHER_COMPANY);
    expect(own.email).toBe("u1@example.com");
  });

  test("update rejects a user owned by another company", async () => {
    const userRepo = {
      findByIdInCompany: async () => null,
    } as unknown as UserRepository;
    const svc = new UserService(userRepo, {} as UserRoleRepository, {} as RoleRepository);

    await expect(svc.update("user-1", { firstName: "X" }, COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("getRoles rejects a user owned by another company", async () => {
    const userRepo = {
      findByIdInCompany: async () => null,
    } as unknown as UserRepository;
    const svc = new UserService(userRepo, {} as UserRoleRepository, {} as RoleRepository);

    await expect(svc.getRoles("user-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("assignRole rejects a user owned by another company", async () => {
    const userRepo = {
      findByIdInCompany: async () => null,
    } as unknown as UserRepository;
    const svc = new UserService(userRepo, {} as UserRoleRepository, {} as RoleRepository);

    await expect(svc.assignRole("user-1", "role-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("assignRole rejects a role owned by another company", async () => {
    const userRepo = {
      findByIdInCompany: async () => userRow(COMPANY),
    } as unknown as UserRepository;
    const roleRepo = {
      findByIdInCompany: async () => null,
    } as unknown as RoleRepository;
    const svc = new UserService(userRepo, {} as UserRoleRepository, roleRepo);

    await expect(svc.assignRole("user-1", "role-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("removeRole rejects a user owned by another company", async () => {
    const userRepo = {
      findByIdInCompany: async () => null,
    } as unknown as UserRepository;
    const svc = new UserService(userRepo, {} as UserRoleRepository, {} as RoleRepository);

    await expect(svc.removeRole("user-1", "role-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("getRoles filters roles to the caller company", async () => {
    const userRepo = {
      findByIdInCompany: async () => userRow(COMPANY),
    } as unknown as UserRepository;
    const userRoleRepo = {
      findByUserId: async () => [{ id: "ur-1", userId: "user-1", roleId: "role-1", createdAt: new Date() }],
    } as unknown as UserRoleRepository;
    const roleRepo = {
      findByIdInCompany: async (_id: string, companyId: string) => (companyId === COMPANY ? roleRow(COMPANY) : null),
    } as unknown as RoleRepository;
    const svc = new UserService(userRepo, userRoleRepo, roleRepo);

    const roles = await svc.getRoles("user-1", COMPANY);
    expect(roles).toHaveLength(1);
    expect(roles[0]?.id).toBe("role-1");
  });
});
