const express = require('express');
const router = express.Router();

const authMiddleware = require('../middleware/authMiddleware');

const {
  createForm,
  getAllForms,
  getFormForEditing,
  getDashboardStats,
  getFormById,
  deleteForm,
  updateForm
} = require('../controllers/formController');

// protected route
router.post('/', authMiddleware, createForm);
router.get('/', authMiddleware, getAllForms);
router.get('/dashboard-stats', authMiddleware, getDashboardStats);
router.get('/manage/:id', authMiddleware, getFormForEditing);
router.delete('/:id', authMiddleware, deleteForm);
router.put('/:id', authMiddleware, updateForm);

// public route
router.get('/:id', getFormById);

module.exports = router;