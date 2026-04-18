import { Router, type IRouter } from "express";
import healthRouter from "./health";
import staffRouter from "./staff";
import scheduleRouter from "./schedule";
import attendanceRouter from "./attendance";
import tasksRouter from "./tasks";
import incidentsRouter from "./incidents";
import messagesRouter from "./messages";
import aiRouter from "./ai";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(staffRouter);
router.use(scheduleRouter);
router.use(attendanceRouter);
router.use(tasksRouter);
router.use(incidentsRouter);
router.use(messagesRouter);
router.use(aiRouter);
router.use(dashboardRouter);

export default router;
