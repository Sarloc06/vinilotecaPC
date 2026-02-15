const db = require('./config/db');

async function deleteTestReply() {
    console.log("--- DELETING TEST DATA ---");

    // Delete test replies
    const sqlReplies = "DELETE FROM respuestas_resena WHERE texto IN ('Auto reply', 'This is a test reply', 'Root Reply', 'Nested Reply')";

    // Delete test reviews
    const sqlReviews = "DELETE FROM resenas WHERE texto IN ('Root review for nesting', 'Test review for API check', 'Autotest review')";

    db.query(sqlReplies, (err, result) => {
        if (err) {
            console.error("Error deleting replies:", err);
        } else {
            console.log(`Deleted ${result.affectedRows} replies.`);
        }

        db.query(sqlReviews, (err, result) => {
            if (err) {
                console.error("Error deleting reviews:", err);
            } else {
                console.log(`Deleted ${result.affectedRows} reviews.`);
            }
            process.exit();
        });
    });
}

deleteTestReply();
