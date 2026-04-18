const express = require('express');
const router = express.Router();
const { addWaterData, getWaterData } = require('../controllers/waterController');

// Route: /api/water
router.route('/')
    .post(addWaterData)
    .get(getWaterData);

module.exports = router;
