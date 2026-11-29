import { HttpError } from "../errors.js";
import { ORDER_STATUS } from "../domainmodel/orderStatusesEnum.js";
import { add, findAll, findById, findStatusById, updateStatus } from "../repositories/orderRepository.js";

const allowedTransitions = new Map([
    [ORDER_STATUS.UNCONFIRMED, [ORDER_STATUS.CONFIRMED, ORDER_STATUS.CANCELLED]],
    [ORDER_STATUS.CONFIRMED, [ORDER_STATUS.COMPLETED, ORDER_STATUS.CANCELLED]],
]);

export function listOrders(filters) {
    return findAll(filters);
}

export function getOrderById(orderId) {
    return findById(orderId);
}

export function createOrder(order) {
    return add(order);
}

export async function changeOrderStatus(orderId, statusId) {
    const [order, targetStatus] = await Promise.all([
        findById(orderId),
        findStatusById(statusId),
    ]);

    if (!order) {
        throw new HttpError(404, "Nie znaleziono zamówienia");
    }
    if (!targetStatus) {
        throw new HttpError(422, "Nie znaleziono wskazanego stanu zamówienia");
    }

    if (!allowedTransitions.get(order.status.name)?.includes(targetStatus.name)) {
        throw new HttpError(409, `Niedozwolona zmiana stanu: ${order.status.name} -> ${targetStatus.name}`);
    }

    const confirmationDate = targetStatus.name === ORDER_STATUS.CONFIRMED ? new Date() : null;
    const updatedOrder = await updateStatus(
        orderId,
        order.order_status_id,
        targetStatus.status_id,
        confirmationDate,
    );

    return updatedOrder;
}
