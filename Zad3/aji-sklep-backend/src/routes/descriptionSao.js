import { Router } from "express";
import { getProductById } from "../services/productService.js";
import { generateSaoDescription } from "../services/descriptionService.js";
import { isValidUuid } from "../validation/commonValidation.js";

export function createDescriptionRouter({
    getProductById: findProduct = getProductById,
    generateSaoDescription: generateDescription = generateSaoDescription,
} = {}) {
    const router = Router();

    router.post("/:id/description-sao", async (req, res, next) => {
        if (!isValidUuid(req.params.id)) {
            return res.status(400).json({ error: "Invalid product ID" });
        }

        try {
            const product = await findProduct(req.params.id);

            if (!product) {
                return res.status(404).json({
                    type: "about:blank",
                    title: "Not Found",
                    status: 404,
                    detail: "Nie znaleziono produktu",
                });
            }

            const descriptionSao = await generateDescription(product);

            return res.status(200).json({
                productId: product.product_id,
                name: product.name,
                description: descriptionSao,
            });
        } catch (error) {
            return next(error);
        }
    });

    return router;
}

const router = createDescriptionRouter();

export default router;