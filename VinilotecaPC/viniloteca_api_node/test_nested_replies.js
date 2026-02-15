const baseURL = 'http://localhost:3000';

async function testNestedReplies() {
    console.log("--- TESTING NESTED REPLIES ---");

    try {
        const userId = 2; // Hardcoded
        const shopId = 1; // Hardcoded

        const request = async (url, method, body) => {
            const options = {
                method: method,
                headers: { 'Content-Type': 'application/json' }
            };
            if (body) options.body = JSON.stringify(body);

            const res = await fetch(baseURL + url, options);
            const text = await res.text();

            try {
                return JSON.parse(text);
            } catch (e) {
                console.error("Failed to parse JSON:", text.substring(0, 100));
                return null;
            }
        };

        // 1. Get a review to reply to
        let reviewsRes = await request(`/reviews?id_tienda=${shopId}`, 'GET');
        let review = reviewsRes.data[0];

        if (!review) {
            console.log("No reviews found. Creating one.");
            await request('/add_review', 'POST', { id_tienda: shopId, id_usuario: userId, text: "Root review for nesting", rating: 5 });
            reviewsRes = await request(`/reviews?id_tienda=${shopId}`, 'GET');
            review = reviewsRes.data[0];
        }

        const reviewId = review.id_resena;
        console.log(`Using Review ID: ${reviewId}`);

        // 2. Add a root reply
        console.log("Adding root reply...");
        await request('/reply_review', 'POST', {
            id_resena: reviewId,
            id_usuario: userId,
            texto: "Root Reply"
        });

        // 3. Get the reply ID (needed to reply to it)
        // Since my API doesn't return the ID on creation, I have to fetch reviews again.
        reviewsRes = await request(`/reviews?id_tienda=${shopId}`, 'GET');
        const rootReply = reviewsRes.data.find(r => r.id_resena === reviewId)
            .replies.find(r => r.texto === "Root Reply");

        if (!rootReply) {
            console.error("Failed to find root reply.");
            return;
        }

        const rootReplyId = rootReply.id_respuesta;
        console.log(`Root Reply ID: ${rootReplyId}`);

        // 4. Add a nested reply
        console.log("Adding nested reply...");
        await request('/reply_review', 'POST', {
            id_resena: reviewId,
            id_usuario: userId,
            texto: "Nested Reply",
            id_respuesta_padre: rootReplyId
        });

        // 5. Verify nesting
        reviewsRes = await request(`/reviews?id_tienda=${shopId}`, 'GET');
        const nestedReply = reviewsRes.data.find(r => r.id_resena === reviewId)
            .replies.find(r => r.texto === "Nested Reply");

        console.log("Nested Reply Parent ID:", nestedReply.id_respuesta_padre);

        if (nestedReply.id_respuesta_padre == rootReplyId) {
            console.log("SUCCESS: Nested reply linked correctly.");
        } else {
            console.error("FAILURE: Nested reply not linked.");
        }

        // Clean up
        await request('/add_review', 'POST', {
            // Actually, deleting requires direct DB access or new endpoint. Skipping cleanup for now.
        });

        process.exit(0);

    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}

testNestedReplies();
