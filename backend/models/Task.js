const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
    {
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        title: {
            type: String,
            required: [true, "Title is required."],
            trim: true
        },
        description: {
            type: String,
            default: ""
        },
        status: {
            type: String,
            enum: ["Pending", "In Progress", "Completed"],
            default: "Pending"
        },
        priority: {
            type: String,
            enum: ["Low", "Medium", "High"],
            default: "Medium"
        },
        dueDate: {
            type: Date
        }
    },
    { timestamps: true }
);

module.exports = mongoose.models.Task || mongoose.model("Task", taskSchema);