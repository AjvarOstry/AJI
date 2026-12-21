import { prisma } from "../lib/prisma.js";
import { HttpError } from "../middleware/HttpError.js";
import { validateProductCreate } from "../validation/productValidation.js";
import { validateProductImport } from "../validation/productImportValidation.js";

export async function initializeProducts(input, database = prisma) {
    const { products } = validateProductImport(input);

    return database.$transaction(async (transaction) => {
        if (await transaction.product.count() > 0) {
            throw new HttpError(409, "W bazie są już produkty");
        }

        const categories = await transaction.category.findMany({
            where: { name: { in: products.map((product) => product.category) } },
        });
        const categoriesByName = new Map(categories.map((category) => [category.name, category]));
        const seenProducts = new Set();

        const productsToCreate = products.map((product, index) => {
            const category = categoriesByName.get(product.category);
            if (!category) {
                throw new HttpError(404, `Nie znaleziono kategorii o nazwie ${product.category}`);
            }

            const validatedProduct = validateProductCreate({
                name: product.name,
                description: product.description,
                unit_price: product.unit_price,
                unit_weight: product.unit_weight,
                category_id: category.category_id,
            });

            const duplicateKey = `${validatedProduct.name}${category.category_id}`;
            if (seenProducts.has(duplicateKey)) {
                throw new HttpError(409, `Duplikat produktu: ${validatedProduct.name} w kategorii ${category.name}`);
            }

            seenProducts.add(duplicateKey);
            return validatedProduct;
        });

        const result = await transaction.product.createMany({ data: productsToCreate });
        return result.count;
    });
}
