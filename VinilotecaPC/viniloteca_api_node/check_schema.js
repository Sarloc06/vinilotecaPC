const db = require('./config/db');

async function checkSchema() {
    console.log("--- CHECKING DATABASE SCHEMAS ---");

    const tables = ['resenas', 'usuario', 'tienda'];

    for (const table of tables) {
        await new Promise((resolve) => {
            const sql = `DESCRIBE ${table}`;
            db.query(sql, (err, res) => {
                if (err) {
                    console.error(`Error describing ${table}:`, err.message);
                } else {
                    console.log(`Schema for ${table}:`, res);
                }
                resolve();
            });
        });
    }
    process.exit();
}

checkSchema();
