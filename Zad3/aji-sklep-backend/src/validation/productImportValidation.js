const productFields = ["name", "description", "unit_price", "unit_weight", "category"];

function invalid(status, detail) {
    const titles = {
        400: "Bad Request",
        422: "Unprocessable Content",
    };

    return {
        valid: false,
        status,
        body: {
            type: "about:blank",
            title: titles[status],
            status,
            detail,
        },
    };
}

function valid(data) {
    return { valid: true, data };
}

export function validateProductImport(input) {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
        return invalid(422, "Treść żądania musi być obiektem JSON z tablicą products");
    }

    const unexpectedFields = Object.keys(input).filter((field) => field !== "products");
    if (unexpectedFields.length > 0) {
        return invalid(422, `Niedozwolone pola importu: ${unexpectedFields.join(", ")}`);
    }
    if (!Array.isArray(input.products) || input.products.length === 0) {
        return invalid(422, "Pole products musi być niepustą tablicą produktów");
    }

    const products = [];
    for (const [index, product] of input.products.entries()) {
        if (!product || typeof product !== "object" || Array.isArray(product)) {
            return invalid(422, `Produkt na pozycji ${index + 1} musi być obiektem`);
        }

        const missingFields = productFields.filter((field) => !Object.hasOwn(product, field));
        if (missingFields.length > 0) {
            return invalid(422, `Produkt na pozycji ${index + 1} nie zawiera pól: ${missingFields.join(", ")}`);
        }

        const unexpectedProductFields = Object.keys(product).filter((field) => !productFields.includes(field));
        if (unexpectedProductFields.length > 0) {
            return invalid(422, `Niedozwolone pola produktu na pozycji ${index + 1}: ${unexpectedProductFields.join(", ")}`);
        }

        if (typeof product.category !== "string" || !product.category.trim()) {
            return invalid(422, `Pole category produktu na pozycji ${index + 1} musi zawierać nazwę kategorii`);
        }

        products.push({
            ...product,
            category: product.category.trim(),
        });
    }

    return valid({ products });
}

