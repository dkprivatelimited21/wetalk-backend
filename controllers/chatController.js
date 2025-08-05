const Chat = require('../models/Chat');
const User = require('../models/User');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');

// @desc    Get all chats for a user
// @route   GET /api/v1/chats
// @access  Private
exports.getChats = asyncHandler(async (req, res, next) => {
  const chats = await Chat.find({
    participants: { $in: [req.user.id] }
  })
    .populate('participants', 'name email isOnline status avatar')
    .populate('lastMessage')
    .sort('-updatedAt');

  res.status(200).json({
    success: true,
    count: chats.length,
    data: chats
  });
});

// @desc    Get single chat
// @route   GET /api/v1/chats/:id
// @access  Private
exports.getChat = asyncHandler(async (req, res, next) => {
  const chat = await Chat.findOne({
    _id: req.params.id,
    participants: { $in: [req.user.id] }
  })
    .populate('participants', 'name email isOnline status avatar')
    .populate('messages.sender', 'name avatar');

  if (!chat) {
    return next(
      new ErrorResponse(`Chat not found with id of ${req.params.id}`, 404)
    );
  }

  res.status(200).json({
    success: true,
    data: chat
  });
});

// @desc    Create new chat
// @route   POST /api/v1/chats
// @access  Private
exports.createChat = asyncHandler(async (req, res, next) => {
  const { participants, isGroup, name } = req.body;

  // Add current user to participants
  if (!participants.includes(req.user.id)) {
    participants.push(req.user.id);
  }

  // For direct chat, check if already exists
  if (!isGroup && participants.length === 2) {
    const existingChat = await Chat.findOne({
      isGroup: false,
      participants: { $all: participants, $size: 2 }
    });

    if (existingChat) {
      return res.status(200).json({
        success: true,
        data: existingChat
      });
    }
  }

  const chat = await Chat.create({
    name,
    isGroup,
    participants,
    admin: isGroup ? req.user.id : undefined
  });

  // Populate participants
  await chat.populate('participants', 'name email isOnline status avatar');

  res.status(201).json({
    success: true,
    data: chat
  });
});

// @desc    Send message
// @route   POST /api/v1/chats/:id/messages
// @access  Private
exports.sendMessage = asyncHandler(async (req, res, next) => {
  const { content } = req.body;

  let chat = await Chat.findOne({
    _id: req.params.id,
    participants: { $in: [req.user.id] }
  });

  if (!chat) {
    return next(
      new ErrorResponse(`Chat not found with id of ${req.params.id}`, 404)
    );
  }

  const message = {
    sender: req.user.id,
    content
  };

  chat.messages.push(message);
  chat.lastMessage = chat.messages[chat.messages.length - 1]._id;
  await chat.save();

  // Populate sender info
  await chat.populate('messages.sender', 'name avatar');

  res.status(201).json({
    success: true,
    data: chat.messages[chat.messages.length - 1]
  });
});