import { Router } from 'express';
import { changeOrderStatus, createOrder, getOrderById, listOrders } from '../services/orderService.js';
import {
    validateOrderCreate,
    validateOrderFilters,
    validateOrderId,
    validateOrderStatusPayload,
} from '../validation/orderValidation.js';

const router = Router();

router.get('/', async (req, res, next) => {
    try {
        const filters = validateOrderFilters(req.query);
        const orders = await listOrders(filters);
        return res.status(200).json({ data: orders });
    } catch (err) {
        return next(err);
    }
});

router.get('/:id', async (req, res, next) => {
    const { id } = req.params;

    try {
        const validatedId = validateOrderId(id);
        const order = await getOrderById(validatedId);

        if (!order) {
            return res.status(404).json({
                type: "about:blank",
                title: "Not Found",
                status: 404,
                detail: 'Nie znaleziono zamówienia' });
        }

        return res.status(200).json({ data: order });
    } catch (err) {
        return next(err);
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
        const orderData = validateOrderCreate(req.body);
        const order = await createOrder(orderData);
        return res.status(201).json({ data: order });
    } catch (err) {
        return next(err);
    }
});

router.patch('/:id/status', async (req, res, next) => {
    const { id } = req.params;

    try {
        const validatedId = validateOrderId(id);

        if (!req.is('application/json')) {
            return res.status(415).json({
                type: "about:blank",
                title: "Unsupported Media Type",
                status: 415,
                detail: 'Wymagany Content-Type: application/json' });
        }

        const statusId = validateOrderStatusPayload(req.body);
        const order = await changeOrderStatus(validatedId, statusId);
        return res.status(200).json({ data: order });
    } catch (err) {
        return next(err);
    }
});

export default router;
