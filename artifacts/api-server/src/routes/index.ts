import { Router, type IRouter } from "express";
import healthRouter from "./health";
import leadsRouter from "./leads";
import comerciaisRouter from "./comerciais";
import authRouter from "./auth";
import { requireAuth, requireAdmin } from "../middleware/auth";

const router: IRouter = Router();

router.use(authRouter);

router.use(requireAuth);

router.use(healthRouter);
router.use(leadsRouter);
router.use(comerciaisRouter);

export default router;
