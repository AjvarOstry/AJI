import { Router } from "express";
import { initializeProducts } from "../services/initializeService.js";

const router = Router();

router.post("/", async (req, res, next) => {
    const isJson = req.is("application/json");

    if (!isJson) {
        return res.status(415).json({
            type: "about:blank",
            title: "Unsupported Media Type",
            status: 415,
            detail: "Wymagany Content-Type: application/json",
        });
    }

    try {
        const added = await initializeProducts(req.body);
        return res.status(200).json({ added });
    } catch (error) {
        return next(error);
    }
});

export default router;