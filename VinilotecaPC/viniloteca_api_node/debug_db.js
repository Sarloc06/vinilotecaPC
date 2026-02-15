const db = require('./config/db');

async function testQuery() {
    console.log("--- DEBUGGING DATABASE ---");

    // 1. Check TIENDA
    db.query("SELECT id_tienda, nombre FROM tienda LIMIT 5", (err, res) => {
        if (err) console.error("Error TIENDA:", err);
        else console.log("TIENDA sample:", res);
    });

    // 2. Check TAG
    db.query("SELECT * FROM tag LIMIT 5", (err, res) => {
        if (err) console.error("Error TAG:", err);
        else console.log("TAG sample:", res);
    });

    // 3. Check UNION
    db.query("SELECT * FROM tags_tienda_union LIMIT 5", (err, res) => {
        if (err) console.error("Error UNION:", err);
        else console.log("UNION sample:", res);
    });

    // 4. Check FULL QUERY
    const sql = `
        SELECT 
            T.id_tienda, 
            T.nombre, 
            COALESCE(tag_list.nombres, 'NO TAGS') AS tags
        FROM tienda T
        LEFT JOIN (
            SELECT TU.id_tienda, GROUP_CONCAT(DISTINCT TG.nombre SEPARATOR ', ') as nombres
            FROM tags_tienda_union TU
            JOIN tag TG ON TU.id_tag = TG.id_tag
            GROUP BY TU.id_tienda
        ) tag_list ON T.id_tienda = tag_list.id_tienda
    `;

    db.query(sql, (err, res) => {
        if (err) console.error("Error COMPLEX QUERY:", err);
        else console.log("FULL RESULTS:", res);
        process.exit();
    });
}

testQuery();
