const axios = require('axios');
const db = require('./config/db');

const BASE_URL = 'http://localhost:3000';
// Mock user and topic for testing (assuming they exist or we insert them)
const TEST_USER_ID = 1; // Assuming user 1 exists
const TEST_TOPIC_TITLE = "Test Topic for Replies";

async function runTest() {
    try {
        console.log("--- STARTING FORUM REPLY TEST ---");

        // 1. Create a Topic
        console.log("Creating topic...");
        const createRes = await axios.post(`${BASE_URL}/crear_tema`, {
            titulo: TEST_TOPIC_TITLE,
            cuerpo: "Testing replies...",
            id_usuario: TEST_USER_ID,
            tags: "test"
        });

        // We need the ID. Ideally the API returns it. 
        // Current createTema returns { success: true, message: ... } but not list.
        // We have to query DB to get the ID.

        const topicId = await getTopicIdFromTitle(TEST_TOPIC_TITLE);
        console.log(`Topic ID: ${topicId}`);

        // 2. Post Root Comment
        console.log("Posting root comment...");
        await axios.post(`${BASE_URL}/publicar_comentario`, {
            id_tema: topicId,
            id_usuario: TEST_USER_ID,
            texto: "Root Comment",
            id_respuesta_a: null
        });

        const rootCommentId = await getLastCommentId();
        console.log(`Root Comment ID: ${rootCommentId}`);

        // 3. Post Reply to Root
        console.log("Posting reply to root...");
        await axios.post(`${BASE_URL}/publicar_comentario`, {
            id_tema: topicId,
            id_usuario: TEST_USER_ID,
            texto: "Reply to Root",
            id_respuesta_a: rootCommentId
        });

        // 4. Fetch and Verify
        console.log("Fetching comments...");
        const fetchRes = await axios.get(`${BASE_URL}/comentarios?id_tema=${topicId}&user_id=${TEST_USER_ID}`);
        const comments = fetchRes.data.data;

        console.log("Comments received:", comments.length);
        const root = comments.find(c => c.texto === "Root Comment");
        const reply = comments.find(c => c.texto === "Reply to Root");

        console.log("Root:", root ? "Found" : "Missing");
        console.log("Reply:", reply ? "Found" : "Missing");

        if (reply && reply.id_respuesta_a === rootCommentId) {
            console.log("SUCCESS: Reply correctly linked to parent.");
        } else {
            console.log("FAILURE: Reply not linked or id mismatch.");
            console.log("Expected Parent:", rootCommentId);
            console.log("Actual Parent:", reply ? reply.id_respuesta_a : "N/A");
        }

    } catch (e) {
        console.error("TEST FAILED:", e.message);
        if (e.response) console.error("Response data:", e.response.data);
    } finally {
        // Cleanup (optional, or manual)
        process.exit();
    }
}

function getTopicIdFromTitle(title) {
    return new Promise((resolve, reject) => {
        db.query("SELECT id_tema FROM TEMA WHERE titulo = ? ORDER BY id_tema DESC LIMIT 1", [title], (err, res) => {
            if (err) reject(err);
            else resolve(res[0].id_tema);
        });
    });
}

function getLastCommentId() {
    return new Promise((resolve, reject) => {
        db.query("SELECT id_comentario FROM COMENTARIOS ORDER BY id_comentario DESC LIMIT 1", [], (err, res) => {
            if (err) reject(err);
            else resolve(res[0].id_comentario);
        });
    });
}

runTest();
