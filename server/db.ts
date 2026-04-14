import { eq, desc, asc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, categories, photos, Category, Photo, InsertCategory, InsertPhoto } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ============ CATEGORIES ============

export async function getAllCategories(): Promise<Category[]> {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(categories).orderBy(asc(categories.displayOrder));
}

export async function getCategoryBySlug(slug: string): Promise<Category | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createCategory(data: InsertCategory): Promise<Category> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(categories).values(data);
  const categoryId = result[0].insertId;
  
  const created = await db.select().from(categories).where(eq(categories.id, Number(categoryId))).limit(1);
  return created[0];
}

export async function updateCategory(id: number, data: Partial<InsertCategory>): Promise<Category | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  await db.update(categories).set(data).where(eq(categories.id, id));
  
  const result = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function deleteCategory(id: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;

  await db.delete(categories).where(eq(categories.id, id));
  return true;
}

// ============ PHOTOS ============

export async function getPhotosByCategory(categoryId: number): Promise<Photo[]> {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(photos).where(eq(photos.categoryId, categoryId)).orderBy(asc(photos.displayOrder));
}

export async function getAllPhotos(): Promise<Photo[]> {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(photos).orderBy(desc(photos.createdAt));
}

export async function getPhotoById(id: number): Promise<Photo | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(photos).where(eq(photos.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createPhoto(data: InsertPhoto): Promise<Photo> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(photos).values(data);
  const photoId = result[0].insertId;
  
  const created = await db.select().from(photos).where(eq(photos.id, Number(photoId))).limit(1);
  return created[0];
}

export async function updatePhoto(id: number, data: Partial<InsertPhoto>): Promise<Photo | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  await db.update(photos).set(data).where(eq(photos.id, id));
  
  const result = await db.select().from(photos).where(eq(photos.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function deletePhoto(id: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;

  await db.delete(photos).where(eq(photos.id, id));
  return true;
}

export async function getPhotosByIds(ids: number[]): Promise<Photo[]> {
  const db = await getDb();
  if (!db) return [];

  if (ids.length === 0) return [];

  return db.select().from(photos).where(eq(photos.id, ids[0]));
}
