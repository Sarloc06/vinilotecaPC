const db = require('./config/db');

const baseURL = 'http://localhost:3000';

async function testAPI() {
    console.log("--- TESTING API ENDPOINTS (FETCH) ---");

    try {
        // 1. Get a user and a shop
        const user = await query("SELECT id_usuario FROM usuario LIMIT 1");
        const shop = await query("SELECT id_tienda FROM tienda LIMIT 1");

        if (!user.length || !shop.length) {
            console.error("No user or shop found to test.");
            return;
        }

        const userId = user[0].id_usuario;
        const shopId = shop[0].id_tienda;
        console.log(`Testing with User ID: ${userId}, Shop ID: ${shopId}`);

        // Helper for fetch
        const post = async (url, body) => {
            const res = await fetch(baseURL + url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            return res.json();
        };

        const get = async (url, params = {}) => {
            const query = new URLSearchParams(params).toString();
            const res = await fetch(`${baseURL}${url}?${query}`);
            return res.json();
        };

        // 2. Test Check Favorite (Initial)
        let checkRes = await get('/check_favorite', { id_usuario: userId, id_tienda: shopId });
        console.log("Initial Check Favorite:", checkRes);

        // 3. Test Toggle Favorite
        let toggleRes = await post('/toggle_favorite', { id_usuario: userId, id_tienda: shopId });
        console.log("Toggle Favorite (1):", toggleRes);

        toggleRes = await post('/toggle_favorite', { id_usuario: userId, id_tienda: shopId });
        console.log("Toggle Favorite (2 - Revert):", toggleRes);

        // 4. Test Get Reviews (Find a review to interact with)
        let reviewsRes = await get('/reviews', { id_tienda: shopId });
        let reviews = reviewsRes.data;
        let reviewId;

        if (reviews.length === 0) {
            console.log("No reviews found. Adding one...");
            await post('/add_review', {
                id_tienda: shopId,
                id_usuario: userId,
                text: "Test review for API check",
                rating: 5
            });
            reviewsRes = await get('/reviews', { id_tienda: shopId });
            reviews = reviewsRes.data;
        }

        reviewId = reviews[0].id_resena;
        console.log(`Testing with Review ID: ${reviewId}`);

        // 5. Test Vote Review
        console.log("Voting LIKE...");
        await post('/vote_review', { id_usuario: userId, id_resena: reviewId, tipo: 'like' });

        // callback to see effect
        reviewsRes = await get('/reviews', { id_tienda: shopId, id_usuario: userId });
        let myReview = reviewsRes.data.find(r => r.id_resena === reviewId);
        console.log(`Likes: ${myReview.likes_count}, Dislikes: ${myReview.dislikes_count}, My Vote: ${myReview.user_vote}`);

        console.log("Voting DISLIKE...");
        await post('/vote_review', { id_usuario: userId, id_resena: reviewId, tipo: 'dislike' });

        reviewsRes = await get('/reviews', { id_tienda: shopId, id_usuario: userId });
        myReview = reviewsRes.data.find(r => r.id_resena === reviewId);
        console.log(`Likes: ${myReview.likes_count}, Dislikes: ${myReview.dislikes_count}, My Vote: ${myReview.user_vote}`);

        // 6. Test Reply Review
        console.log("Replying to review...");
        await post('/reply_review', { id_resena: reviewId, id_usuario: userId, texto: "This is a test reply" });

        reviewsRes = await get('/reviews', { id_tienda: shopId });
        myReview = reviewsRes.data.find(r => r.id_resena === reviewId);
        console.log("Replies:", myReview.replies);

        console.log("--- TEST COMPLETE ---");
        process.exit(0);

    } catch (e) {
        console.error("Test Failed:", e.message);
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
