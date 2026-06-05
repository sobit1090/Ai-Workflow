const express = require('express');
const router = express.Router();
const { getDashboardStats, getOperationalInsights } = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');

router.get('/stats', protect, getDashboardStats);
router.get('/insights', protect, getOperationalInsights);

module.exports = router;
