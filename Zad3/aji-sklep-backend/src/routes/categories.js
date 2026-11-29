import { Router } from "express";
import { listAllCategories } from "../services/categoryService.js";

const router = Router();

router.get("/", async (req, res, next) => {
    try {
        const categories = await listAllCategories();
        res.status(200).json({ data: categories });
    } catch (err) {
        next(err);
    }
});

export default router;