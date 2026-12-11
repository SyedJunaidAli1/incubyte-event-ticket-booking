const express = require('express');
const {
  createEvent,
  listEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
} = require('../controllers/eventController');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { createEventSchema, updateEventSchema } = require('../validators/event');

const router = express.Router();

// Every event endpoint requires a logged-in user.
router.use(authenticate);

router.get('/', listEvents);
router.get('/search', searchEvents);

router.post('/', requireAdmin, validate(createEventSchema), createEvent);
router.put('/:id', requireAdmin, validate(updateEventSchema), updateEvent);
router.delete('/:id', requireAdmin, deleteEvent);

module.exports = router;
