const db = require('./config/db');

async function checkSchema() {
    console.log("--- CHECKING RESPUESTAS_RESENA SCHEMA ---");
    db.query("DESCRIBE respuestas_resena", (err, result) => {
        if (err) console.error(err);
        else console.table(result);
        process.exit();
    });
}

checkSchema();
