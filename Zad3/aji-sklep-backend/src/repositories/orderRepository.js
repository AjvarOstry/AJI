// import { HttpError } from "../errors.js";
import { ORDER_STATUS } from "../domainmodel/orderStatusesEnum.js";
import { prisma } from "../lib/prisma.js";

const orderInclude = {
    status: true,
    items: {
        include: {
            product: {
                include: { category: true },
            },
        },
    },
};

export function findAll(filters) {
    return prisma.order.findMany({
        where: filters,
        orderBy: { creation_date: "desc" },
        include: orderInclude,
    });
}

export function findById(orderId) {
    return prisma.order.findUnique({
        where: { order_id: orderId },
        include: orderInclude,
    });
}

export function findStatusById(statusId) {
    return prisma.order_status.findUnique({ where: { status_id: statusId } });
}

export async function add(orderData) {
    return prisma.$transaction(async (transaction) => {
        const productIds = orderData.items.map((item) => item.product_id);
        const products = await transaction.product.findMany({
            where: { product_id: { in: productIds } },
            select: { product_id: true, unit_price: true },
        });

        if (products.length !== productIds.length) {
            const foundIds = new Set(products.map((product) => product.product_id));
            const missingId = productIds.find((productId) => !foundIds.has(productId));
            // throw new HttpError(422, `Nie znaleziono produktu ${missingId}`);
        }

        const initialStatus = await transaction.order_status.findUnique({
            where: { name: ORDER_STATUS.UNCONFIRMED },
        });

        if (!initialStatus) {
            throw new Error("Brak wymaganego stanu NIEZATWIERDZONE w bazie danych");
        }

        const productById = new Map(products.map((product) => [product.product_id, product]));
        return transaction.order.create({
            data: {
                user_name: orderData.user_name,
                user_email: orderData.user_email,
                user_phone_nr: orderData.user_phone_nr,
                status: { connect: { status_id: initialStatus.status_id } },
                items: {
                    create: orderData.items.map((item) => ({
                        quantity: item.quantity,
                        unit_price: productById.get(item.product_id).unit_price,
                        product: { connect: { product_id: item.product_id } },
                    })),
                },
            },
            include: orderInclude,
        });
    });
}

export async function updateStatus(orderId, currentStatusId, targetStatusId, confirmationDate) {
    return prisma.$transaction(async (transaction) => {
        const result = await transaction.order.updateMany({
            where: { order_id: orderId, order_status_id: currentStatusId },
            data: {
                order_status_id: targetStatusId,
                ...(confirmationDate ? { confirmation_date: confirmationDate } : {}),
            },
        });

        if (result.count === 0) {
            return null;
        }

        return transaction.order.findUnique({
            where: { order_id: orderId },
            include: orderInclude,
        });
    });
}
