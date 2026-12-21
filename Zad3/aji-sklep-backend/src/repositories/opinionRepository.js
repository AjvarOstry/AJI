import { prisma } from "../lib/prisma.js";
import { HttpError } from "../middleware/HttpError.js";

export async function add(orderId, opinion) {
    try {

        return await prisma.opinion.create({

            data: {
                order_id: orderId,
                rating: opinion.rating,
                content: opinion.content,
            },
        });

    } catch (err) {

        if (err.code === "P2002") {
            throw new HttpError(409, 
                "Do tego zamówienia dodano już opinię");
        }

        throw err;

    }
}

export function findByOrderId(orderId) {
    
    return prisma.opinion.findUnique({
        where: { order_id: orderId },
    });
}