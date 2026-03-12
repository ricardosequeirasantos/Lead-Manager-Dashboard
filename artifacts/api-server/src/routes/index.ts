import { Router, type IRouter } from "express";
import healthRouter from "./health";
import leadsRouter from "./leads";
import comerciaisRouter from "./comerciais";

const router: IRouter = Router();

router.use(healthRouter);
router.use(leadsRouter);
router.use(comerciaisRouter);

export default router;
