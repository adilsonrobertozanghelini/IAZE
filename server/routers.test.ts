import { describe, expect, it, beforeEach, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAdminContext(): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "admin-user",
    email: "admin@example.com",
    name: "Admin User",
    loginMethod: "manus",
    role: "admin",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as TrpcContext["res"],
  };

  return { ctx };
}

function createUserContext(): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: 2,
    openId: "regular-user",
    email: "user@example.com",
    name: "Regular User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as TrpcContext["res"],
  };

  return { ctx };
}

describe("Categories Router", () => {
  it("should allow admin to create a category", async () => {
    const { ctx } = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const uniqueSlug = `test-category-${Date.now()}`;
    const result = await caller.categories.create({
      name: "Test Category",
      slug: uniqueSlug,
      description: "A test category",
      displayOrder: 0,
    });

    expect(result).toBeDefined();
    expect(result.name).toBe("Test Category");
    expect(result.slug).toBe(uniqueSlug);
  });

  it("should deny regular user from creating a category", async () => {
    const { ctx } = createUserContext();
    const caller = appRouter.createCaller(ctx);

    try {
      const uniqueSlug = `test-category-${Date.now()}-user`;
      await caller.categories.create({
        name: "Test Category",
        slug: uniqueSlug,
        displayOrder: 0,
      });
      expect.fail("Should have thrown an error");
    } catch (error: any) {
      expect(error.code).toBe("FORBIDDEN");
    }
  });

  it("should allow authenticated users to list categories", async () => {
    const { ctx } = createUserContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.categories.list();
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("Photos Router", () => {
  it("should allow authenticated users to list all photos", async () => {
    const { ctx } = createUserContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.photos.listAll();
    expect(Array.isArray(result)).toBe(true);
  });

  it("should allow authenticated users to list photos by category", async () => {
    const { ctx } = createUserContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.photos.listByCategory({ categoryId: 1 });
    expect(Array.isArray(result)).toBe(true);
  });

  it("should deny regular user from uploading photos", async () => {
    const { ctx } = createUserContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.photos.upload({
        categoryId: 1,
        title: "Test Photo",
        fileName: "test.jpg",
        fileData: "base64encodeddata",
        mimeType: "image/jpeg",
        fileSizeBytes: 1024,
        displayOrder: 0,
      });
      expect.fail("Should have thrown an error");
    } catch (error: any) {
      expect(error.code).toBe("FORBIDDEN");
    }
  });

  it("should deny regular user from deleting photos", async () => {
    const { ctx } = createUserContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.photos.delete({ id: 1 });
      expect.fail("Should have thrown an error");
    } catch (error: any) {
      expect(error.code).toBe("FORBIDDEN");
    }
  });

  it("should allow admin to delete photos", async () => {
    const { ctx } = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    // This will return true or false depending on whether the photo exists
    const result = await caller.photos.delete({ id: 999 });
    expect(typeof result).toBe("boolean");
  });
});

describe("Auth Router", () => {
  it("should return current user info", async () => {
    const { ctx } = createUserContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.me();
    expect(result).toBeDefined();
    expect(result?.role).toBe("user");
  });

  it("should allow user to logout", async () => {
    const { ctx } = createUserContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.logout();
    expect(result.success).toBe(true);
  });
});
