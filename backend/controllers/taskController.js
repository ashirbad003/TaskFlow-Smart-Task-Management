const mongoose = require("mongoose");
const Task = require("../models/Task");

const statusValues = ["Pending", "In Progress", "Completed"];
const priorityValues = ["Low", "Medium", "High"];
const editableFields = ["title", "description", "status", "priority", "dueDate"];
const pageSizeDefault = 100;
const pageSizeMaximum = 100;
const pageMaximum = 10000;
const taskListQueryFields = ["page", "limit", "search", "status", "priority"];

const createHttpError = (statusCode, message) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const isStrictDate = (value) => {
    if (typeof value !== "string") return false;
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-]\d{2}:\d{2}))?$/);
    if (!match) return false;

    const [, yearText, monthText, dayText, hourText, minuteText, secondText, zone] = match;
    const year = Number(yearText);
    const month = Number(monthText);
    const day = Number(dayText);
    const calendarDate = new Date(Date.UTC(year, month - 1, day));
    if (calendarDate.getUTCFullYear() !== year ||
        calendarDate.getUTCMonth() !== month - 1 ||
        calendarDate.getUTCDate() !== day) return false;
    if (hourText !== undefined &&
        (Number(hourText) > 23 || Number(minuteText) > 59 || Number(secondText) > 59 ||
            (zone !== "Z" && Number(zone.slice(1, 3)) > 23) ||
            (zone !== "Z" && Number(zone.slice(4, 6)) > 59))) return false;
    return Number.isFinite(Date.parse(value));
};

const validateTaskInput = (body, { partial = false } = {}) => {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw createHttpError(400, "Request body must be a JSON object.");
    }

    const unsupportedField = Object.keys(body).find((field) => !editableFields.includes(field));
    if (unsupportedField) {
        throw createHttpError(400, `Field '${unsupportedField}' cannot be set.`);
    }

    if (!partial || Object.hasOwn(body, "title")) {
        if (typeof body.title !== "string" || !body.title.trim() || body.title.trim().length > 140) {
            throw createHttpError(400, "Title must be a non-empty string of at most 140 characters.");
        }
        body.title = body.title.trim();
    }

    if (Object.hasOwn(body, "description") &&
        (typeof body.description !== "string" || body.description.length > 1200)) {
        throw createHttpError(400, "Description must be a string of at most 1200 characters.");
    }
    if (Object.hasOwn(body, "status") && !statusValues.includes(body.status)) {
        throw createHttpError(400, `Status must be one of: ${statusValues.join(", ")}.`);
    }
    if (Object.hasOwn(body, "priority") && !priorityValues.includes(body.priority)) {
        throw createHttpError(400, `Priority must be one of: ${priorityValues.join(", ")}.`);
    }
    if (Object.hasOwn(body, "dueDate") && body.dueDate !== null && !isStrictDate(body.dueDate)) {
        throw createHttpError(400, "Due date must be a valid ISO date or null.");
    }
};

const validateId = (id) => {
    if (!mongoose.isObjectIdOrHexString(id)) {
        throw createHttpError(400, "Task ID is invalid.");
    }
};

const parsePagination = (query) => {
    const unsupported = Object.keys(query).find((key) => !taskListQueryFields.includes(key));
    if (unsupported) throw createHttpError(400, `Query parameter '${unsupported}' is not supported.`);

    const parse = (value, fallback, maximum, name) => {
        if (value === undefined) return fallback;
        if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
            throw createHttpError(400, `${name} must be a positive integer.`);
        }
        const number = Number(value);
        if (!Number.isSafeInteger(number) || number > maximum) {
            throw createHttpError(400, `${name} exceeds the allowed maximum.`);
        }
        return number;
    };

    const search = query.search === undefined ? "" : query.search;
    if (typeof search !== "string" || search.length > 120) {
        throw createHttpError(400, "Search must be a string of at most 120 characters.");
    }
    if (query.status !== undefined && !statusValues.includes(query.status)) {
        throw createHttpError(400, `Status must be one of: ${statusValues.join(", ")}.`);
    }
    if (query.priority !== undefined && !priorityValues.includes(query.priority)) {
        throw createHttpError(400, `Priority must be one of: ${priorityValues.join(", ")}.`);
    }

    return {
        page: parse(query.page, 1, pageMaximum, "page"),
        limit: parse(query.limit, pageSizeDefault, pageSizeMaximum, "limit"),
        search: search.trim(),
        status: query.status,
        priority: query.priority
    };
};

const buildTaskFilter = (owner, { search, status, priority }) => {
    const filter = { owner };
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (search) {
        const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const textSearch = new RegExp(escapedSearch, "i");
        filter.$or = [{ title: textSearch }, { description: textSearch }];
    }
    return filter;
};

const getTasks = async (req, res) => {
    const { page, limit, ...filters } = parsePagination(req.query);
    const filter = buildTaskFilter(req.session.userId, filters);
    const [tasks, total] = await Promise.all([
        Task.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit),
        Task.countDocuments(filter)
    ]);
    res.status(200).json({
        success: true,
        data: tasks,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
};

const getTaskStats = async (req, res) => {
    const { today, timezone } = req.query;
    const unsupported = Object.keys(req.query).find((key) => !["today", "timezone"].includes(key));
    if (unsupported) throw createHttpError(400, `Query parameter '${unsupported}' is not supported.`);
    if (typeof today !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(today) || !isStrictDate(today)) {
        throw createHttpError(400, "Today must be a valid YYYY-MM-DD date.");
    }
    if (typeof timezone !== "string" || timezone.length > 64) {
        throw createHttpError(400, "A valid IANA timezone is required.");
    }
    try {
        new Intl.DateTimeFormat("en", { timeZone: timezone });
    } catch {
        throw createHttpError(400, "A valid IANA timezone is required.");
    }

    const [stats = {}] = await Task.aggregate([
        { $match: { owner: new mongoose.Types.ObjectId(req.session.userId) } },
        {
            $group: {
                _id: null,
                total: { $sum: 1 },
                completed: { $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] } },
                inProgress: { $sum: { $cond: [{ $eq: ["$status", "In Progress"] }, 1, 0] } },
                pending: { $sum: { $cond: [{ $eq: ["$status", "Pending"] }, 1, 0] } },
                highPriority: { $sum: { $cond: [{ $eq: ["$priority", "High"] }, 1, 0] } },
                mediumPriority: { $sum: { $cond: [{ $eq: ["$priority", "Medium"] }, 1, 0] } },
                lowPriority: { $sum: { $cond: [{ $eq: ["$priority", "Low"] }, 1, 0] } },
                overdue: {
                    $sum: {
                        $cond: [{
                            $and: [
                                { $ne: ["$status", "Completed"] },
                                { $ne: [{ $ifNull: ["$dueDate", null] }, null] },
                                {
                                    $lt: [
                                        { $dateToString: { date: "$dueDate", format: "%Y-%m-%d", timezone } },
                                        today
                                    ]
                                }
                            ]
                        }, 1, 0]
                    }
                }
            }
        }
    ]);
    const { _id, ...data } = stats;
    res.status(200).json({
        success: true,
        data: {
            total: 0,
            completed: 0,
            inProgress: 0,
            pending: 0,
            highPriority: 0,
            mediumPriority: 0,
            lowPriority: 0,
            overdue: 0,
            ...data
        }
    });
};

const getTask = async (req, res) => {
    validateId(req.params.id);
    const task = await Task.findOne({ _id: req.params.id, owner: req.session.userId });
    if (!task) throw createHttpError(404, "Task not found.");
    res.status(200).json({ success: true, data: task });
};

const createTask = async (req, res) => {
    validateTaskInput(req.body);
    const task = await Task.create({ ...req.body, owner: req.session.userId });
    res.status(201).json({ success: true, data: task });
};

const updateTask = async (req, res) => {
    validateId(req.params.id);
    validateTaskInput(req.body, { partial: true });
    if (Object.keys(req.body).length === 0) {
        throw createHttpError(400, "At least one task field must be provided.");
    }

    const task = await Task.findOneAndUpdate(
        { _id: req.params.id, owner: req.session.userId },
        { $set: req.body },
        { new: true, runValidators: true }
    );
    if (!task) throw createHttpError(404, "Task not found.");
    res.status(200).json({ success: true, data: task });
};

const deleteTask = async (req, res) => {
    validateId(req.params.id);
    const task = await Task.findOneAndDelete({ _id: req.params.id, owner: req.session.userId });
    if (!task) throw createHttpError(404, "Task not found.");
    res.status(200).json({ success: true, data: task });
};

module.exports = { getTasks, getTaskStats, getTask, createTask, updateTask, deleteTask, isStrictDate };
