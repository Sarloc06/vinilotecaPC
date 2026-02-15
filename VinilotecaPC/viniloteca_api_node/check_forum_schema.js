const db = require('./config/db');

async function checkSchema() {
    console.log("--- CHECKING COMENTARIOS SCHEMA ---");
    db.query("DESCRIBE COMENTARIOS", (err, result) => {
        if (err) console.error(err);
        else console.table(result);
        process.exit();
    });
}

checkSchema();
