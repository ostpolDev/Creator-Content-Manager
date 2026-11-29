const router = require('express').Router();
const validation = require('../../modules/validation');

router.get("ping", (req, res) => {
    return res.status(200).json({success: true, msg: "pong"});
})

router.use("/users", require('./api_users'));
router.use("/assets", validation.ensureAuthenticated, require('./api_assets'));
router.use("/batches", validation.ensureAuthenticated, require('./api_batches'));
router.use("/channels", validation.ensureAuthenticated, require('./api_channels'));
router.use("/videos", validation.ensureAuthenticated, require('./api_videos'));
router.use("/resources", validation.ensureAuthenticated, require('./api_resources'));
router.use("/comments", validation.ensureAuthenticated, require('./api_comments'));
router.use("/games", validation.ensureAuthenticated, require('./api_games'));
router.use("/notes", validation.ensureAuthenticated, require('./api_notes'));
router.use("/general", validation.ensureAuthenticated, require('./api_general'));

module.exports = router;
