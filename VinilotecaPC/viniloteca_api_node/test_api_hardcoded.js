const baseURL = 'http://localhost:3000';

async function testAPI() {
    console.log("--- TESTING API ENDPOINTS (HARDCODED) ---");

    try {
        const userId = 2; // Hardcoded from previous log
        const shopId = 1; // Hardcoded from previous log
        console.log(`User: ${userId}, Shop: ${shopId}`);

        const request = async (url, method, body) => {
            const options = {
                method: method,
                headers: { 'Content-Type': 'application/json' }
            };
            if (body) options.body = JSON.stringify(body);

            console.log(`Request: ${method} ${baseURL}${url}`);
            try {
                const res = await fetch(baseURL + url, options);

                const text = await res.text();
                // console.log(`Response Status: ${res.status}`);
                if (!res.ok) {
                    console.error(`Error ${res.status}:`, text.substring(0, 100));
                }

                try {
                    const json = JSON.parse(text);
                    console.log(`Success ${url}:`, JSON.stringify(json).substring(0, 100));
                    return json;
                } catch (e) {
                    console.error("Failed to parse JSON:", text.substring(0, 100));
                    // throw new Error("Invalid JSON");
                }
            } catch (networkErr) {
                console.error("Network Error:", networkErr.message);
            }
        };

        // Check Favorite
        await request(`/check_favorite?id_usuario=${userId}&id_tienda=${shopId}`, 'GET');

        // Toggle Favorite
        await request('/toggle_favorite', 'POST', { id_usuario: userId, id_tienda: shopId });

        // Vote Review (need valid resena id)
        // Hard to guess resena ID without DB. But we can Add Review then Vote.
        await request('/add_review', 'POST', {
            id_tienda: shopId,
            id_usuario: userId,
            text: "Autotest review",
            rating: 4
        });

        // Get reviews to find the ID
        const reviews = await request(`/reviews?id_tienda=${shopId}`, 'GET');
        if (reviews && reviews.data && reviews.data.length > 0) {
            const rid = reviews.data[0].id_resena;
            console.log("Voting on review:", rid);
            await request('/vote_review', 'POST', { id_usuario: userId, id_resena: rid, tipo: 'like' });
            await request('/reply_review', 'POST', { id_resena: rid, id_usuario: userId, texto: "Auto reply" });
        }

        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}

testAPI();
