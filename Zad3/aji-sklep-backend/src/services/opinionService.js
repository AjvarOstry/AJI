import { ORDER_STATUS } from "../domainmodel/orderStatusesEnum.js";
import { HttpError } from "../middleware/HttpError.js";
import { findById as findOrderById } from "../repositories/orderRepository.js";
import { add, findByOrderId } from "../repositories/opinionRepository.js";

export async function createOpinion(orderId, opinionData) {

    const order = await findOrderById(orderId);
    if (!order) {
        throw new HttpError(404, 
            "Nie znaleziono zamówienia");
    }

    const statusName = order.status.name;

    if (statusName !== ORDER_STATUS.COMPLETED && statusName !== ORDER_STATUS.CANCELLED) {
        throw new HttpError(409, 
            "Opinię można dodać tylko do zamówienia w stanie ZREALIZOWANE lub ANULOWANE");
    }

    return await add(orderId, opinionData);
}

export async function getOpinionByOrderId(orderId) {

    const order = await findOrderById(orderId);
    if (!order) {

        throw new HttpError(404, 
            "Nie znaleziono zamówienia");
    }

    const opinion = await findByOrderId(orderId);
    
    if (!opinion) {
        throw new HttpError(404, 
            "To zamówienie nie ma jeszcze opinii");
    }

    return opinion;
}