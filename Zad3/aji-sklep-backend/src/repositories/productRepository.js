import { prisma } from "../lib/prisma.js";
import { HttpError } from "../middleware/HttpError.js";

export function findAll() {
    return prisma.product.findMany({
        orderBy: {name: "asc"},
        include: {
            category: true
        }
    });
}

export function findById(productId) {
    return prisma.product.findUnique({
        where: { product_id: productId },
        include: {
            category: true
        }
    });
}

export async function add(product) {
    try {
        return await prisma.product.create({
            data: product,
            include: {
                category: true
            }
        });
    } catch (err) {
        if (err.code === "P2003") {
            throw new HttpError(404, "Nie znaleziono kategorii o id "
                 + product.category_id);
        }
        throw err;
    }
}

export async function update(productId, product) {
    try {
        return await prisma.product.update({
            where: { product_id: productId },
            data: product,
            include: {
                category: true
            }
        });
    } catch (err) {
        if (err.code === "P2003") {
            throw new HttpError(404, "Nie znaleziono kategorii o id " + product.category_id);
        }
        throw err;
    }
}