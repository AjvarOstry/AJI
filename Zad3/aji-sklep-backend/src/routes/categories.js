import { Router } from "express";
import { listAllCategories } from "../services/categoryService.js";

const router = Router();

router.get("/", async (req, res) => {

    const categories = await listAllCategories();

    res.status(200).json({ data: categories });
    
});

export default router;