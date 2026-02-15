const db = require('./config/db');

async function updateSchema() {
    console.log("--- UPDATING DATABASE SCHEMA ---");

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
        await new Promise((resolve, reject) => {
            db.query(sql, (err, res) => {
                if (err) {
                    console.error("Error executing query:", sql, err);
                    reject(err);
                } else {
                    console.log("Success:", sql.substring(0, 50) + "...");
                    resolve(res);
                }
            });
        });
    }

    console.log("--- SCHEMA UPDATE COMPLETE ---");
    process.exit();
}

updateSchema();
