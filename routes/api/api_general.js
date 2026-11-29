const router = require('express').Router();
const hints = require('../../modules/hints');

router.get('/hint', (req, res) => {
    return res.status(200).json({ success: true, hint: hints.getHint() });
})

module.exports = router;
