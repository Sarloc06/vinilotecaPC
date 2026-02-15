const db = require('./config/db');

async function query(sql) {
    return new Promise((resolve, reject) => {
        db.query(sql, (err, res) => {
            if (err) return reject(err);
            resolve(res);
        });
    });
}

async function updateSchema() {
    console.log("--- UPDATING DATABASE SCHEMA (V3) ---");

    try {
        // 1. Check if 'resenas' table has 'id_resena'
        console.log("Checking 'resenas' table schema...");
        try {
            const columns = await query("SHOW COLUMNS FROM resenas LIKE 'id_resena'");
            if (columns.length === 0) {
                console.log("Adding 'id_resena' to 'resenas'...");
                // Add id_resena as UNIQUE AUTO_INCREMENT
                // This avoids dropping the existing composite PK
                await query(`
                    ALTER TABLE resenas 
                    ADD COLUMN id_resena INT AUTO_INCREMENT UNIQUE FIRST
                `);
                console.log("'resenas' table updated with id_resena.");
            } else {
                console.log("'resenas' table already has id_resena.");
            }
        } catch (e) {
            console.error("Error checking/updating resenas:", e);
            throw e;
        }

        // 2. Create tables
        // Note: FOREIGN KEY references resenas(id_resena) which is now a UNIQUE key. This is allowed in InnoDB.
        const queries = [
            `CREATE TABLE IF NOT EXISTS favoritos (
                id_favorito INT AUTO_INCREMENT PRIMARY KEY,
                id_usuario INT NOT NULL,
                id_tienda INT NOT NULL,
                UNIQUE KEY unique_fav (id_usuario, id_tienda),
                FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE,
                FOREIGN KEY (id_tienda) REFERENCES tienda(id_tienda) ON DELETE CASCADE
            )`,
            `CREATE TABLE IF NOT EXISTS interaccion_resena (
                id_interaccion INT AUTO_INCREMENT PRIMARY KEY,
                id_usuario INT NOT NULL,
                id_resena INT NOT NULL,
                tipo ENUM('like', 'dislike') NOT NULL,
                UNIQUE KEY unique_interaccion (id_usuario, id_resena),
                FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE,
                FOREIGN KEY (id_resena) REFERENCES resenas(id_resena) ON DELETE CASCADE
            )`,
            `CREATE TABLE IF NOT EXISTS respuestas_resena (
                id_respuesta INT AUTO_INCREMENT PRIMARY KEY,
                id_resena INT NOT NULL,
                id_usuario INT NOT NULL,
                texto TEXT NOT NULL,
                fecha DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (id_resena) REFERENCES resenas(id_resena) ON DELETE CASCADE,
                FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE
            )`
        ];

        for (const sql of queries) {
            await query(sql);
            console.log("Executed: " + sql.substring(0, 50) + "...");
        }

        console.log("--- SCHEMA UPDATE COMPLETE ---");
        process.exit(0);

    } catch (err) {
        console.error("FATAL ERROR:", err);
        process.exit(1);
    }
}

updateSchema();
