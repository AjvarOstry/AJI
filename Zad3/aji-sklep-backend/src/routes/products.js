import { Router } from 'express';
import { getProductById, listAllProducts, createProduct, updateProduct } from "../services/productService.js";

const router = Router();
const uuidPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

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

    if (!uuidPattern.test(id)) {
        return res.status(400).json({ error: 'Nieprawidłowy format id' });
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

    const body = req.body ?? {};

    if (
        ('name' in body && (typeof body.name !== 'string' || !body.name.trim())) ||
        ('description' in body && (typeof body.description !== 'string' || !body.description.trim())) ||
        ('unit_price' in body && (typeof body.unit_price !== 'number' || !Number.isFinite(body.unit_price) || body.unit_price < 0)) ||
        ('unit_weight' in body && (typeof body.unit_weight !== 'number' || !Number.isFinite(body.unit_weight) || body.unit_weight <= 0)) ||
        ('category_id' in body && (typeof body.category_id !== 'string' || !uuidPattern.test(body.category_id)))
    ) {
        return res.status(400).json({ error: 'Nieprawidłowa wartość pola produktu' });
    }

    try {
        const product = await createProduct({
            name: body.name.trim(),
            description: body.description.trim(),
            unit_price: body.unit_price,
            unit_weight: body.unit_weight,
            category_id: body.category_id
        });

        return res.status(201).json({ data: product });
    } catch (err) {
        next(err);
    }
})

router.patch('/:id', async (req, res, next) => {
    const { id } = req.params;

    if (!uuidPattern.test(id)) {
        return res.status(400).json({ error: 'Nieprawidłowy format id'});
    }

    if (!req.is('application/json')) {
        return res.status(415).json({ error: 'Wymagany Content-Type: application/json' });
    }

    const body = req.body;
    const allowedFields = ['name', 'description', 'unit_price', 'unit_weight', 'category_id'];

    const keys = Object.keys(body);
    if (keys.length === 0 || keys.some((key) => !allowedFields.includes(key))) {
        return res.status(400).json({ error: 'Brak pól do zmiany albo niedozwolone pole' });
    }

    if (
        ('name' in body && (typeof body.name !== 'string' || !body.name.trim())) ||
        ('description' in body && (typeof body.description !== 'string' || !body.description.trim())) ||
        ('unit_price' in body && (typeof body.unit_price !== 'number' || !Number.isFinite(body.unit_price) || body.unit_price < 0)) ||
        ('unit_weight' in body && (typeof body.unit_weight !== 'number' || !Number.isFinite(body.unit_weight) || body.unit_weight <= 0)) ||
        ('category_id' in body && (typeof body.category_id !== 'string' || !uuidPattern.test(body.category_id)))
    ) {
        return res.status(400).json({ error: 'Nieprawidłowa wartość pola produktu' });
    }

    try {
        if (!(await getProductById(id))) {
            return res.status(404).json({ error: 'Nie znaleziono produktu' });
        }

        const product = await updateProduct(id, body);
        return res.status(200).json({ data: product });
    }catch (err) {
        next(err);
    }

})

export default router;