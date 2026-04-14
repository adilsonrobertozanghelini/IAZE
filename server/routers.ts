import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import * as db from "./db";
import { storagePut } from "./storage";
import { nanoid } from "nanoid";

// ============ ADMIN PROCEDURE ============
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Admin access required' });
  }
  return next({ ctx });
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // ============ CATEGORIES ============
  categories: router({
    list: publicProcedure.query(async () => {
      return db.getAllCategories();
    }),

    create: adminProcedure
      .input(z.object({
        name: z.string().min(1, "Category name is required"),
        description: z.string().optional(),
        slug: z.string().min(1, "Slug is required"),
        displayOrder: z.number().default(0),
      }))
      .mutation(async ({ input }) => {
        return db.createCategory(input);
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().optional(),
        description: z.string().optional(),
        slug: z.string().optional(),
        displayOrder: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        return db.updateCategory(id, data);
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return db.deleteCategory(input.id);
      }),
  }),

  // ============ PHOTOS ============
  photos: router({
    listByCategory: publicProcedure
      .input(z.object({ categoryId: z.number() }))
      .query(async ({ input }) => {
        return db.getPhotosByCategory(input.categoryId);
      }),

    listAll: publicProcedure.query(async () => {
      return db.getAllPhotos();
    }),

    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return db.getPhotoById(input.id);
      }),

    upload: adminProcedure
      .input(z.object({
        categoryId: z.number(),
        title: z.string().min(1, "Title is required"),
        description: z.string().optional(),
        fileName: z.string().min(1, "File name is required"),
        fileData: z.string(), // Base64 encoded file
        mimeType: z.string().default("image/jpeg"),
        fileSizeBytes: z.number().default(0),
        displayOrder: z.number().default(0),
      }))
      .mutation(async ({ input }) => {
        try {
          // Decode base64 file data
          const buffer = Buffer.from(input.fileData, 'base64');
          
          // Generate unique file key for S3
          const fileExtension = input.fileName.split('.').pop() || 'jpg';
          const fileKey = `catalogo-fotos/${input.categoryId}/${nanoid()}-${Date.now()}.${fileExtension}`;
          
          // Upload to S3
          const { url } = await storagePut(fileKey, buffer, input.mimeType);
          
          // Save metadata to database
          return db.createPhoto({
            categoryId: input.categoryId,
            title: input.title,
            description: input.description,
            fileName: input.fileName,
            fileKey,
            fileUrl: url,
            mimeType: input.mimeType,
            fileSizeBytes: input.fileSizeBytes,
            displayOrder: input.displayOrder,
          });
        } catch (error) {
          console.error("Upload error:", error);
          throw new TRPCError({ 
            code: 'INTERNAL_SERVER_ERROR', 
            message: 'Failed to upload photo' 
          });
        }
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        title: z.string().optional(),
        description: z.string().optional(),
        displayOrder: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        return db.updatePhoto(id, data);
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return db.deletePhoto(input.id);
      }),

    downloadMultiple: protectedProcedure
      .input(z.object({ photoIds: z.array(z.number()) }))
      .query(async ({ input }) => {
        // Return photo data for download
        const photos = await Promise.all(
          input.photoIds.map(id => db.getPhotoById(id))
        );
        return photos.filter(Boolean);
      }),
  }),
});

export type AppRouter = typeof appRouter;
