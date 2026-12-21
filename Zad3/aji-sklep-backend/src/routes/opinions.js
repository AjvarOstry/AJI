import { Router } from "express";
import { HttpError } from "../middleware/HttpError.js";
import { createOpinion, getOpinionByOrderId } from "../services/opinionService.js";
import { isValidUuid } from "../validation/commonValidation.js";
import { validateOpinionCreate } from "../validation/opinionValidation.js";

const router = Router();

router.post("/:id/opinions", async (req, res, next) => {

    try {

        if (!isValidUuid(req.params.id)) {
            throw new HttpError(400, 
                "Nieprawidłowy format id zamówienia");
        }

        if (!req.is("application/json")) {
            throw new HttpError(415, 
                "Wymagany Content-Type: application/json");
        }

        const opinionData = validateOpinionCreate(req.body);

        const opinion = await createOpinion(req.params.id.toLowerCase(), opinionData);

        return res.status(201).json({ data: opinion });


    } catch (err) {
        return next(err);
    }
});

router.get("/:id/opinions", async (req, res, next) => {
    try {

        if (!isValidUuid(req.params.id)) {
            throw new HttpError(400, 
                "Nieprawidłowy format id zamówienia");
        }

        const opinion = await getOpinionByOrderId(req.params.id.toLowerCase());

        return res.status(200).json({ data: opinion });
        
    } catch (err) {
        return next(err);
    }
});

export default router;