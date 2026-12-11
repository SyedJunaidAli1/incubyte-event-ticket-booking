const express = require('express');
const { myBookings, cancelBooking } = require('../controllers/bookingController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/me', myBookings);
router.post('/:id/cancel', cancelBooking);

module.exports = router;
