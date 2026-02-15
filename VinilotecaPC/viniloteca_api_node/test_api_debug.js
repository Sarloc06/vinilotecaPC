const db = require('./config/db');

const baseURL = 'http://localhost:3000';

async function testAPI() {
    console.log("--- TESTING API ENDPOINTS (FETCH DEBUG) ---");

    try {
        const user = await query("SELECT id_usuario FROM usuario LIMIT 1");
        const shop = await query("SELECT id_tienda FROM tienda LIMIT 1");

        if (!user.length || !shop.length) {
            console.error("No user/shop.");
            return;
        }

        const userId = user[0].id_usuario;
        const shopId = shop[0].id_tienda;
        console.log(`User: ${userId}, Shop: ${shopId}`);

        const request = async (url, method, body) => {
            const options = {
                method: method,
                headers: { 'Content-Type': 'application/json' }
            };
            if (body) options.body = JSON.stringify(body);

            console.log(`Request: ${method} ${baseURL}${url}`);
            const res = await fetch(baseURL + url, options);

            const text = await res.text();
            console.log(`Response Status: ${res.status}`);
            if (!res.ok) {
                console.error(`Error Body:`, text.substring(0, 200));
            }

            try {
                return JSON.parse(text);
            } catch (e) {
                console.error("Failed to parse JSON:", text.substring(0, 200));
                throw new Error("Invalid JSON");
            }
        };

        // Check Favorite
        await request(`/check_favorite?id_usuario=${userId}&id_tienda=${shopId}`, 'GET');

        // Toggle Favorite
        await request('/toggle_favorite', 'POST', { id_usuario: userId, id_tienda: shopId });

        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}

function query(sql) {
    return new Promise((resolve, reject) => {
        db.query(sql, (err, res) => {
            if (err) return reject(err);
            resolve(res);
        });
    });
}

testAPI();
