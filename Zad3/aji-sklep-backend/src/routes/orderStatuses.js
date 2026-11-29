import { Router } from "express";
import { listAllOrderStatuses } from "../services/orderStatusSerivce.js";

const router = Router();

router.get("/", async (req, res, next) => {

    try {
        const statuses = await listAllOrderStatuses();
        res.status(200).json({ data: statuses });

    } catch (err) {
        next(err);
    }
});

export default router;