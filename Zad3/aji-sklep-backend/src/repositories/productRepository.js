import { prisma } from "../lib/prisma.js";

export function findAll() {
    return prisma.product.findMany({
        orderBy: {name: "asc"},
        include: {
            category: {
                select: {
                    category_id: true,
                    name: true,
                }
            }
        }
    });
}

export function findById(productId) {
    return prisma.product.findUnique({
        where: { product_id: productId },
        include: {
            category: {
                select: {
                    category_id: true,
                    name: true,
                }
            }
        }
    });
}

export function add(product) {
    return prisma.product.create({
        data: product,
        include: {
            category: {
                select: {
                    category_id: true,
                    name: true,
                }
            }
        }
    });
}

export function update(productId,product) {
    return prisma.product.update({
        where: { product_id: productId },
        data: product,
        include: {
            category: {
                select: {
                    category_id: true,
                    name: true,
                }
            }
        }
    });
}