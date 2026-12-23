const mongoose = require("mongoose");
const Task = require("../models/Task");

const statusValues = ["Pending", "In Progress", "Completed"];
const priorityValues = ["Low", "Medium", "High"];
const editableFields = ["title", "description", "status", "priority", "dueDate"];

const createHttpError = (statusCode, message) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const validateTaskInput = (body, { partial = false } = {}) => {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw createHttpError(400, "Request body must be a JSON object.");
    }

    const fields = Object.keys(body);
    const unsupportedField = fields.find((field) => !editableFields.includes(field));
    if (unsupportedField) {
        throw createHttpError(400, `Field '${unsupportedField}' cannot be set.`);
    }

    if (!partial || Object.hasOwn(body, "title")) {
        if (typeof body.title !== "string" || !body.title.trim()) {
            throw createHttpError(400, "Title is required and must be a non-empty string.");
        }
    }

    if (Object.hasOwn(body, "description") && typeof body.description !== "string") {
        throw createHttpError(400, "Description must be a string.");
    }

    if (Object.hasOwn(body, "status") && !statusValues.includes(body.status)) {
        throw createHttpError(400, `Status must be one of: ${statusValues.join(", ")}.`);
    }

    if (Object.hasOwn(body, "priority") && !priorityValues.includes(body.priority)) {
        throw createHttpError(400, `Priority must be one of: ${priorityValues.join(", ")}.`);
    }

    if (Object.hasOwn(body, "dueDate") && body.dueDate !== null &&
        (typeof body.dueDate !== "string" || Number.isNaN(Date.parse(body.dueDate)))) {
        throw createHttpError(400, "Due date must be a valid date string or null.");
    }
};

const validateId = (id) => {
    if (!mongoose.isValidObjectId(id)) {
        throw createHttpError(400, "Task ID is invalid.");
    }
};

const getTasks = async (req, res) => {
    const tasks = await Task.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: tasks });
};

const getTask = async (req, res) => {
    validateId(req.params.id);
    const task = await Task.findById(req.params.id);
    if (!task) {
        throw createHttpError(404, "Task not found.");
    }
    res.status(200).json({ success: true, data: task });
};

const createTask = async (req, res) => {
    validateTaskInput(req.body);
    const task = await Task.create(req.body);
    res.status(201).json({ success: true, data: task });
};

const updateTask = async (req, res) => {
    validateId(req.params.id);
    validateTaskInput(req.body, { partial: true });
    if (Object.keys(req.body).length === 0) {
        throw createHttpError(400, "At least one task field must be provided.");
    }

    const task = await Task.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    });
    if (!task) {
        throw createHttpError(404, "Task not found.");
    }
    res.status(200).json({ success: true, data: task });
};

const deleteTask = async (req, res) => {
    validateId(req.params.id);
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) {
        throw createHttpError(404, "Task not found.");
    }
    res.status(200).json({ success: true, data: task });
};

module.exports = { getTasks, getTask, createTask, updateTask, deleteTask };