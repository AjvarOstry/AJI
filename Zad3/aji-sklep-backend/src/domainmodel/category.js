import { HttpError } from "../middleware/HttpError.js"

export class Category {
    
    constructor(id, name) {
        if (typeof name !== "string" || name.trim() === "") {
            throw new HttpError(422, "Category name cannot be empty");
        }

        this.id = id;
        this.name = name;

    
    }
}