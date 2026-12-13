import {ORDER_STATUS} from "../domainmodel/orderStatusesEnum.js";
import {add, findAll, findById, findStatusById, updateStatus} from "../repositories/orderRepository.js";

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

    let allowed = allowedTransitions.get(order.status.name);
    if (allowed === undefined) {
        allowed = [];
    }

    if (!allowed.includes(targetStatus.name)) {
        throw new Error(
            "Niedozwolona zmiana stanu z " + order.status.name + " na " + targetStatus.name
        );
    }

    const confirmationDate = targetStatus.name === ORDER_STATUS.CONFIRMED ? new Date() : null;
    return await updateStatus(
        orderId,
        order.order_status_id,
        targetStatus.status_id,
        confirmationDate,
    );
}
