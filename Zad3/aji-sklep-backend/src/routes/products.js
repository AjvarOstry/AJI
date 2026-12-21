import { Router } from 'express';
import { getProductById, listAllProducts, createProduct, updateProduct } from "../services/productService.js";
import { validateProductCreate, validateProductId, validateProductPatch } from '../validation/productValidation.js';

const router = Router();

router.get('/', async (req, res, next) => {
    try {
        const products = await listAllProducts();
        res.status(200).json({ data: products });
    }catch(err) {
        next(err);
    }
});

router.get('/:id', async (req, res, next) => {
    const { id } = req.params;

    try {
        const validatedId = validateProductId(id);
        const product = await getProductById(validatedId);

        if (!product) {
            return res.status(404).json({
                type: "about:blank",
                title: "Not Found",
                status: 404,
                detail: 'Nie znaleziono produktu' });
        }

        res.status(200).json({ data: product });
    } catch (err) {
        next(err);
    }
});

router.post('/', async (req, res, next) => {
    if (!req.is('application/json')) {
        return res.status(415).json({
            type: "about:blank",
            title: "Unsupported Media Type",
            status: 415,
            detail: 'Wymagany Content-Type: application/json' });
    }

    try {
        const productData = validateProductCreate(req.body);
        const product = await createProduct(productData);

        return res.status(201).json({ data: product });
    } catch (err) {
        next(err);
    }
})

router.patch('/:id', async (req, res, next) => {
    const { id } = req.params;

    try {
        const validatedId = validateProductId(id);

        if (!req.is('application/json')) {
            return res.status(415).json({
                type: "about:blank",
                title: "Unsupported Media Type",
                status: 415,
                detail: 'Wymagany Content-Type: application/json' });
        }

        const changes = validateProductPatch(req.body);
        if (!(await getProductById(validatedId))) {
            return res.status(404).json({
                type: "about:blank",
                title: "Not Found",
                status: 404,
                detail: 'Nie znaleziono produktu' });
        }

        const product = await updateProduct(validatedId, changes);
        return res.status(200).json({ data: product });
    }catch (err) {
        next(err);
    }

})

export default router;