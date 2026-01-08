var express = require('express');
var router = express.Router();

router.use('/send', require('./login/send/route'));
router.use('/verify', require('./login/verify/route'));

module.exports = router;
