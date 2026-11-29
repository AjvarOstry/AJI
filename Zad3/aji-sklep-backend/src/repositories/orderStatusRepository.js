import { OrderStatusModel } from "../domainmodel/orderStatus.js";
import { prisma } from "../lib/prisma.js";

function toOrderStatus(row) {
    return new OrderStatusModel(row.status_id, row.name);
}

export async function getAll() {
    const rows = await prisma.order_status.findMany({ orderBy: { name: "asc" } });

    return rows.map(toOrderStatus);
}