const db = require('./config/db');

async function updateSchema() {
    console.log("--- ADDING id_respuesta_padre to respuestas_resena ---");

    const sql = `
        ALTER TABLE respuestas_resena 
        ADD COLUMN id_respuesta_padre INT DEFAULT NULL,
        ADD FOREIGN KEY (id_respuesta_padre) REFERENCES respuestas_resena(id_respuesta) ON DELETE CASCADE
    `;

    db.query(sql, (err, res) => {
        if (err) {
            if (err.code === 'ER_DUP_FIELDNAME') {
                console.log("Column already exists.");
            } else {
                console.error("Error adding column:", err);
            }
        } else {
            console.log("Column added successfully.");
        }
        process.exit();
    });
}

updateSchema();
