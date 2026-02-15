const express = require('express');
const router = express.Router();
const shopController = require('../controllers/shopController');

// Definimos las rutas
console.log("Registering shop routes...");
router.get('/stores', shopController.getStores);
router.get('/reviews', shopController.getReviews);
router.post('/add_review', shopController.addReview);
// Favorites
router.post('/toggle_favorite', shopController.toggleFavorite);
router.get('/check_favorite', shopController.checkFavorite);
// Review Interactions
router.post('/vote_review', shopController.voteReview);
router.post('/reply_review', shopController.replyReview);
router.post('/vote_reply', shopController.voteReply);
router.get('/debug_stores', shopController.debugStores);

module.exports = router;