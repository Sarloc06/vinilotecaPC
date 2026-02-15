const db = require('./config/db');

async function showCreate() {
    console.log("--- SHOW CREATE TABLE RESPUESTAS_RESENA ---");
    db.query("SHOW CREATE TABLE respuestas_resena", (err, result) => {
        if (err) console.error(err);
        else console.log(result);
        process.exit();
    });
}

showCreate();
