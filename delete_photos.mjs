import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

async function deleteAllPhotos() {
  let connection;
  try {
    const dbUrl = process.env.DATABASE_URL;
    if (!dbUrl) {
      console.error('❌ DATABASE_URL não configurada');
      process.exit(1);
    }

    const url = new URL(dbUrl);
    const config = {
      host: url.hostname,
      user: url.username,
      password: url.password,
      database: url.pathname.slice(1),
      port: url.port || 3306,
      ssl: true,
    };

    connection = await mysql.createConnection(config);
    console.log('✅ Conectado ao banco de dados');

    const [result] = await connection.execute('DELETE FROM photos');
    console.log(`✅ Deletadas ${result.affectedRows} fotos`);

    const [photos] = await connection.execute('SELECT COUNT(*) as count FROM photos');
    console.log(`✅ Fotos restantes: ${photos[0].count}`);

  } catch (error) {
    console.error('❌ Erro:', error.message);
  } finally {
    if (connection) await connection.end();
  }
}

deleteAllPhotos();
