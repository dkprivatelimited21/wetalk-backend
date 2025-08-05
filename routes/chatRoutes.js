const express = require('express');
const {
  getChats,
  getChat,
  createChat,
  sendMessage
} = require('../controllers/chatController');
const { protect } = require('../middleware/auth');
const router = express.Router();

router.use(protect);

router.route('/')
  .get(getChats)
  .post(createChat);

router.route('/:id')
  .get(getChat);

router.route('/:id/messages')
  .post(sendMessage);

module.exports = router;