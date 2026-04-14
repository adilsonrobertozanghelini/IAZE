import { getDb } from "./server/db";
import { photos } from "./drizzle/schema";

async function deleteAllPhotos() {
  try {
    const db = await getDb();
    if (!db) {
      console.error("❌ Banco de dados não disponível");
      process.exit(1);
    }

    const result = await db.delete(photos);
    console.log("✅ Todas as fotos foram deletadas");
    process.exit(0);
  } catch (error) {
    console.error("❌ Erro:", error);
    process.exit(1);
  }
}

deleteAllPhotos();
