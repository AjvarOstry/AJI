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

    const idValidation = validateProductId(id);
    if (!idValidation.valid) {
        return res.status(idValidation.status).json(idValidation.body);
    }

    try {
        const product = await getProductById(id);

        if (!product) {
            return res.status(404).json({ error: 'Nie znaleziono produktu' });
        }

        res.status(200).json({ data: product });
    } catch (err) {
        next(err);
    }
});

router.post('/', async (req, res, next) => {
    if (!req.is('application/json')) {
        return res.status(415).json({ error: 'Wymagany Content-Type: application/json' });
    }

    const validation = validateProductCreate(req.body);
    if (!validation.valid) {
        return res.status(validation.status).json(validation.body);
    }

    try {
        const product = await createProduct(validation.data);

        return res.status(201).json({ data: product });
    } catch (err) {
        next(err);
    }
})

router.patch('/:id', async (req, res, next) => {
    const { id } = req.params;

    const idValidation = validateProductId(id);
    if (!idValidation.valid) {
        return res.status(idValidation.status).json(idValidation.body);
    }

    if (!req.is('application/json')) {
        return res.status(415).json({ error: 'Wymagany Content-Type: application/json' });
    }

    const validation = validateProductPatch(req.body);
    if (!validation.valid) {
        return res.status(validation.status).json(validation.body);
    }

    try {
        if (!(await getProductById(id))) {
            return res.status(404).json({ error: 'Nie znaleziono produktu' });
        }

        const product = await updateProduct(id, validation.data);
        return res.status(200).json({ data: product });
    }catch (err) {
        next(err);
    }

})

export default router;