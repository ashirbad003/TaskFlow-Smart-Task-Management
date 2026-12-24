const express = require("express");
const taskController = require("../controllers/taskController");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();

router.use(requireAuth);
router.get("/stats", taskController.getTaskStats);
router.route("/")
    .get(taskController.getTasks)
    .post(taskController.createTask);

router.route("/:id")
    .get(taskController.getTask)
    .put(taskController.updateTask)
    .patch(taskController.updateTask)
    .delete(taskController.deleteTask);

module.exports = router;