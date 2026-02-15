const db = require('./config/db');

async function createTable() {
    // Drop if exists to be clean (optional, but good for retries if partial creation happened which is unlikely with engine=innodb)
    // await db.promise().query("DROP TABLE IF EXISTS interaccion_respuesta");

    const query = `
    CREATE TABLE IF NOT EXISTS interaccion_respuesta (
        id_interaccion INT AUTO_INCREMENT PRIMARY KEY,
        id_usuario INT NOT NULL,
        id_respuesta INT NOT NULL,
        tipo ENUM('like', 'dislike') NOT NULL,
        FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE,
        FOREIGN KEY (id_respuesta) REFERENCES respuestas_resena(id_respuesta) ON DELETE CASCADE,
        UNIQUE KEY unique_interaction (id_usuario, id_respuesta)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci`;

    try {
        await db.promise().query(query);
        console.log("Tabla 'interaccion_respuesta' creada exitosamente.");
        process.exit(0);
    } catch (err) {
        console.error("Error creando tabla:", err);
        process.exit(1);
    }
}

createTable();
