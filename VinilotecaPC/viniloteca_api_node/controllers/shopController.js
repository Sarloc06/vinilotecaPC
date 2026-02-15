const db = require('../config/db');

// 1. OBTENER LISTA DE TIENDAS (Lógica de tu amigo adaptada a MVC)
exports.getStores = (req, res) => {
    // Consulta SQL proporcionada por tu amigo
    console.log("Fetching stores with dynamic tags (LOWERCASE tables)...");
    const sql = `
        SELECT 
            T.id_tienda AS id, 
            T.nombre AS title, 
            COALESCE(avg_rating.val, 0) AS rating, 
            COALESCE(tag_list.nombres, '') AS tags, 
            T.ruta_foto AS imagePath, 
            T.descripcion AS description,
            T.localizacion AS location 
        FROM tienda T
        LEFT JOIN (
            SELECT id_tienda, AVG(valoracion) as val
            FROM resenas
            GROUP BY id_tienda
        ) avg_rating ON T.id_tienda = avg_rating.id_tienda
        LEFT JOIN (
            SELECT TU.id_tienda, GROUP_CONCAT(DISTINCT TG.nombre SEPARATOR ', ') as nombres
            FROM tags_tienda_union TU
            JOIN tag TG ON TU.id_tag = TG.id_tag
            GROUP BY TU.id_tienda
        ) tag_list ON T.id_tienda = tag_list.id_tienda
    `;

    db.query(sql, (err, results) => {
        if (err) {
            console.error("SQL Error in getStores:", err);
            return res.json({ success: false, message: err.message, sql_error: err });
        }

        console.log("Stores found:", results.length);
        if (results.length > 0) {
            // console.log("First store sample:", results[0]);
        }

        // Procesamos la URL de la imagen para que sea completa (http://localhost...)
        const data = results.map(item => ({
            ...item,
            imagePath: item.imagePath
                ? (item.imagePath.startsWith('http') ? item.imagePath : `${req.protocol}://${req.get('host')}/${item.imagePath.replace(/^\/+/, '')}`)
                : `${req.protocol}://${req.get('host')}/uploads/logo.png`
        }));

        res.json({ success: true, data });
    });
};

exports.debugStores = (req, res) => {
    const sql = `
        SELECT 
            T.id_tienda AS id, 
            T.nombre,
            tag_list.nombres AS tags
        FROM tienda T
        LEFT JOIN (
            SELECT TU.id_tienda, GROUP_CONCAT(DISTINCT TG.nombre SEPARATOR ', ') as nombres
            FROM tags_tienda_union TU
            JOIN tag TG ON TU.id_tag = TG.id_tag
            GROUP BY TU.id_tienda
        ) tag_list ON T.id_tienda = tag_list.id_tienda
    `;
    db.query(sql, (err, results) => {
        if (err) return res.json({ error: err });
        res.json({ count: results.length, data: results });
    });
};

// 2. OBTENER RESEÑAS (MEJORADO CON REPLIES Y LIKES)
exports.getReviews = (req, res) => {
    const idTienda = req.query.id_tienda;
    // Si queremos saber si el usuario dio like/dislike, necesitamos su ID (opcional)
    const userId = req.query.id_usuario || 0;

    // 1. Obtener reseñas con conteos de likes y si el usuario votó
    const sql = `
        SELECT 
            R.*, 
            U.nombre as nombre_usuario, 
            U.ruta_foto,
            U.token_usuario,
            (SELECT COUNT(*) FROM interaccion_resena WHERE id_resena = R.id_resena AND tipo = 'like') as likes_count,
            (SELECT COUNT(*) FROM interaccion_resena WHERE id_resena = R.id_resena AND tipo = 'dislike') as dislikes_count,
            (SELECT tipo FROM interaccion_resena WHERE id_resena = R.id_resena AND id_usuario = ?) as user_vote
        FROM resenas R
        JOIN usuario U ON R.id_usuario = U.id_usuario
        WHERE R.id_tienda = ?
        ORDER BY R.likes DESC, R.id_resena DESC
    `;

    db.query(sql, [userId, idTienda], (err, reviews) => {
        if (err) {
            console.log("Error getting reviews: " + err);
            return res.status(500).json({ success: false, message: 'Error en servidor' });
        }

        if (reviews.length === 0) {
            return res.json({ success: true, data: [] });
        }

        // 2. Obtener respuestas para estas reseñas
        const reviewIds = reviews.map(r => r.id_resena);

        if (reviewIds.length === 0) { // Should be covered by check above but safe guard
            return res.json({ success: true, data: reviews });
        }

        const sqlReplies = `
            SELECT 
                RP.*, 
                U.nombre as nombre_usuario,
                U.ruta_foto,
                (SELECT COUNT(*) FROM interaccion_respuesta WHERE id_respuesta = RP.id_respuesta AND tipo = 'like') as likes_count,
                (SELECT COUNT(*) FROM interaccion_respuesta WHERE id_respuesta = RP.id_respuesta AND tipo = 'dislike') as dislikes_count,
                (SELECT tipo FROM interaccion_respuesta WHERE id_respuesta = RP.id_respuesta AND id_usuario = ?) as user_vote
            FROM respuestas_resena RP
            JOIN usuario U ON RP.id_usuario = U.id_usuario
            WHERE RP.id_resena IN (?)
            ORDER BY RP.fecha ASC
        `;

        db.query(sqlReplies, [userId, reviewIds], (err, replies) => {
            if (err) {
                console.log("Error getting replies: " + err);
                // Return reviews without replies if fail
                return res.json({ success: true, data: reviews });
            }

            // 3. Attach replies to reviews
            const reviewsWithReplies = reviews.map(review => {
                const reviewReplies = replies.filter(r => r.id_resena === review.id_resena).map(rep => ({
                    ...rep,
                    // Fix reply photo url
                    ruta_foto: rep.ruta_foto
                        ? (rep.ruta_foto.startsWith('http') ? rep.ruta_foto : `${req.protocol}://${req.get('host')}/${rep.ruta_foto.replace(/^\/+/, '')}`)
                        : null
                }));

                // Fix review photo url
                const reviewPhoto = review.ruta_foto
                    ? (review.ruta_foto.startsWith('http') ? review.ruta_foto : `${req.protocol}://${req.get('host')}/${review.ruta_foto.replace(/^\/+/, '')}`)
                    : null;

                return {
                    ...review,
                    ruta_foto: reviewPhoto,
                    replies: reviewReplies
                };
            });

            res.json({ success: true, data: reviewsWithReplies });
        });
    });
};

// 3. GUARDAR RESEÑA (MODIFICADO para ignorar likes/dislikes manuales)
exports.addReview = (req, res) => {
    const { id_tienda, id_usuario, text, rating } = req.body;

    console.log("Guardando reseña:", req.body);

    // Nota: 'likes' y 'dislikes' columnas en tabla resenas se pueden ignorar o usar como cache. 
    // Los inicializamos a 0.
    const sql = "INSERT INTO resenas (id_tienda, id_usuario, texto, valoracion, likes, dislikes) VALUES (?, ?, ?, ?, 0, 0)";

    db.query(sql, [id_tienda, id_usuario, text, rating], (err, result) => {
        if (err) {
            console.log("Error SQL:", err);
            return res.status(500).json({ success: false, message: 'Error al guardar en BD' });
        }
        res.json({ success: true, message: 'Reseña guardada correctamente' });
    });
};

// --- NUEVOS METODOS ---

// 4. FAVORITOS
exports.toggleFavorite = (req, res) => {
    const { id_usuario, id_tienda } = req.body;

    // Check if exists
    const checkSql = "SELECT id_favorito FROM favoritos WHERE id_usuario = ? AND id_tienda = ?";
    db.query(checkSql, [id_usuario, id_tienda], (err, results) => {
        if (err) return res.status(500).json({ success: false, error: err });

        if (results.length > 0) {
            // Delete
            const deleteSql = "DELETE FROM favoritos WHERE id_favorito = ?";
            db.query(deleteSql, [results[0].id_favorito], (err) => {
                if (err) return res.status(500).json({ success: false, error: err });
                return res.json({ success: true, isFavorite: false });
            });
        } else {
            // Add
            const insertSql = "INSERT INTO favoritos (id_usuario, id_tienda) VALUES (?, ?)";
            db.query(insertSql, [id_usuario, id_tienda], (err) => {
                if (err) return res.status(500).json({ success: false, error: err });
                return res.json({ success: true, isFavorite: true });
            });
        }
    });
};

exports.checkFavorite = (req, res) => {
    const { id_usuario, id_tienda } = req.query;
    const sql = "SELECT id_favorito FROM favoritos WHERE id_usuario = ? AND id_tienda = ?";
    db.query(sql, [id_usuario, id_tienda], (err, results) => {
        if (err) return res.status(500).json({ success: false, error: err });
        res.json({ success: true, isFavorite: results.length > 0 });
    });
};

// 5. VOTAR RESEÑA
exports.voteReview = (req, res) => {
    const { id_usuario, id_resena, tipo } = req.body; // tipo: 'like', 'dislike' or 'none' (to remove)

    if (tipo === 'none') {
        const sql = "DELETE FROM interaccion_resena WHERE id_usuario = ? AND id_resena = ?";
        db.query(sql, [id_usuario, id_resena], (err) => {
            if (err) return res.status(500).json({ success: false, error: err });
            res.json({ success: true });
        });
    } else {
        // Upsert (Insert on duplicate key update not ideal if we want to change type)
        // Check first
        const checkSql = "SELECT id_interaccion FROM interaccion_resena WHERE id_usuario = ? AND id_resena = ?";
        db.query(checkSql, [id_usuario, id_resena], (err, results) => {
            if (err) return res.status(500).json({ success: false, error: err });

            if (results.length > 0) {
                // Update
                const updateSql = "UPDATE interaccion_resena SET tipo = ? WHERE id_interaccion = ?";
                db.query(updateSql, [tipo, results[0].id_interaccion], (err) => {
                    if (err) return res.status(500).json({ success: false, error: err });
                    res.json({ success: true });
                });
            } else {
                // Insert
                const insertSql = "INSERT INTO interaccion_resena (id_usuario, id_resena, tipo) VALUES (?, ?, ?)";
                db.query(insertSql, [id_usuario, id_resena, tipo], (err) => {
                    if (err) return res.status(500).json({ success: false, error: err });
                    res.json({ success: true });
                });
            }
        });
    }
};

// 6. RESPONDER RESEÑA
exports.replyReview = (req, res) => {
    const { id_resena, id_usuario, texto, id_respuesta_padre } = req.body;

    // id_respuesta_padre es opcional (null si es respuesta directa a reseña)
    const sql = "INSERT INTO respuestas_resena (id_resena, id_usuario, texto, id_respuesta_padre) VALUES (?, ?, ?, ?)";

    db.query(sql, [id_resena, id_usuario, texto, id_respuesta_padre || null], (err) => {
        if (err) {
            console.error("Error saving reply:", err);
            return res.status(500).json({ success: false, error: err });
        }
        res.json({ success: true });
    });
};

// 7. VOTAR RESPUESTA
exports.voteReply = (req, res) => {
    const { id_usuario, id_respuesta, tipo } = req.body; // tipo: 'like', 'dislike' or 'none'

    if (tipo === 'none') {
        const sql = "DELETE FROM interaccion_respuesta WHERE id_usuario = ? AND id_respuesta = ?";
        db.query(sql, [id_usuario, id_respuesta], (err) => {
            if (err) return res.status(500).json({ success: false, error: err });
            res.json({ success: true });
        });
    } else {
        const checkSql = "SELECT id_interaccion FROM interaccion_respuesta WHERE id_usuario = ? AND id_respuesta = ?";
        db.query(checkSql, [id_usuario, id_respuesta], (err, results) => {
            if (err) return res.status(500).json({ success: false, error: err });

            if (results.length > 0) {
                // Update
                const updateSql = "UPDATE interaccion_respuesta SET tipo = ? WHERE id_interaccion = ?";
                db.query(updateSql, [tipo, results[0].id_interaccion], (err) => {
                    if (err) return res.status(500).json({ success: false, error: err });
                    res.json({ success: true });
                });
            } else {
                // Insert
                const insertSql = "INSERT INTO interaccion_respuesta (id_usuario, id_respuesta, tipo) VALUES (?, ?, ?)";
                db.query(insertSql, [id_usuario, id_respuesta, tipo], (err) => {
                    if (err) return res.status(500).json({ success: false, error: err });
                    res.json({ success: true });
                });
            }
        });
    }
};