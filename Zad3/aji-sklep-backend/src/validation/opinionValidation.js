import { HttpError } from "../middleware/HttpError.js";

export function validateOpinionCreate(input) {
    if (!input || typeof input !== "object" || Array.isArray(input)) {

        throw new HttpError(400, 
            "Body musi być obiektem JSON");

    }

    if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {

        throw new HttpError(422, 
            "Pole rating musi być liczbą całkowitą od 1 do 5");

    }

    if (typeof input.content !== "string" || input.content.trim() === "") {

        throw new HttpError(422, 
            "Pole content nie może być puste");
            
    }

    return {

        rating: input.rating,
        content: input.content.trim(),
    };
}