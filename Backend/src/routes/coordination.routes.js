const express = require('express');
const { getTasks, createTask, getMessages, sendMessage } = require('../controllers/coordination.controller');
const router = express.Router();

router.get('/tasks', getTasks);
router.post('/tasks', createTask);
router.get('/messages', getMessages);
router.post('/messages', sendMessage);

module.exports = router;
