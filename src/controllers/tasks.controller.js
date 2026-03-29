const Task = require('../models/Task');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// GET /api/v1/tasks
exports.getTasks = async (req, res, next) => {
  try {
    // If the user is an admin, they see everything. Otherwise just their own tasks.
    let filter = {};
    if (req.user.role !== 'admin') {
      filter = { owner: req.user._id };
    }
    
    // Fetch tasks and populate the owner details so we can show who made it
    const tasks = await Task.find(filter).populate('owner', 'name email role').sort('-createdAt');
    
    sendSuccess(res, { count: tasks.length, tasks });
  } catch (err) {
    console.error("Error fetching tasks:", err);
    next(err);
  }
};

// GET /api/v1/tasks/:id
exports.getTask = async (req, res, next) => {
  try {
    const taskId = req.params.id;
    const task = await Task.findById(taskId).populate('owner', 'name email role');
    
    // Return 404 if it doesn't exist
    if (!task) {
      return sendError(res, 'Task not found in database', 404);
    }

    // Security check: Make sure users can't peek at other users' tasks unless they are admin
    const isAdmin = req.user.role === 'admin';
    const isOwner = task.owner._id.toString() === req.user._id.toString();
    
    if (!isAdmin && !isOwner) {
      return sendError(res, 'You are not authorized to view this specific task', 403);
    }

    sendSuccess(res, { task });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/tasks
exports.createTask = async (req, res, next) => {
  try {
    const { title, description, status, priority } = req.body;
    const task = await Task.create({ title, description, status, priority, owner: req.user._id });
    sendSuccess(res, { task }, 201, 'Task created');
  } catch (err) {
    next(err);
  }
};

// PUT /api/v1/tasks/:id
exports.updateTask = async (req, res, next) => {
  try {
    let task = await Task.findById(req.params.id);
    if (!task) return sendError(res, 'Task not found', 404);

    if (req.user.role !== 'admin' && task.owner.toString() !== req.user._id.toString()) {
      return sendError(res, 'Not authorized to update this task', 403);
    }

    const { title, description, status, priority } = req.body;
    task = await Task.findByIdAndUpdate(
      req.params.id,
      { title, description, status, priority },
      { new: true, runValidators: true }
    ).populate('owner', 'name email role');

    sendSuccess(res, { task }, 200, 'Task updated');
  } catch (err) {
    next(err);
  }
};

// DELETE /api/v1/tasks/:id
exports.deleteTask = async (req, res, next) => {
  try {
    const taskId = req.params.id;
    const task = await Task.findById(taskId);
    
    if (!task) {
      return sendError(res, 'Task not found', 404);
    }

    // Check permissions before deleting
    const isAdmin = req.user.role === 'admin';
    const isOwner = task.owner.toString() === req.user._id.toString();
    
    if (!isAdmin && !isOwner) {
      return sendError(res, 'You can only delete your own tasks', 403);
    }

    // Actually remove it from the database
    await task.deleteOne();
    
    sendSuccess(res, {}, 200, 'Task deleted successfully');
  } catch (err) {
    next(err);
  }
};
