const express = require('express');
const { createEvaluation, getEvaluations, createGoal, getGoals, updateGoal, deleteGoal } = require('../controllers/performance.controller');
const { auth, authorize } = require('../middleware/auth.middleware');
const router = express.Router();

const MANAGER_ROLES = ['HR', 'ADMIN', 'SUPERVISOR'];

router.post('/evaluate', auth, authorize(MANAGER_ROLES), createEvaluation);
router.get('/', auth, getEvaluations);
router.post('/goal', auth, authorize(MANAGER_ROLES), createGoal);
router.get('/goals', auth, getGoals);
router.put('/goal/:id', auth, updateGoal); // open to all; controller enforces ownership
router.delete('/goal/:id', auth, authorize(MANAGER_ROLES), deleteGoal);

module.exports = router;
