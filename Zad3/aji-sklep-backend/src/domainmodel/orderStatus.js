import { HttpError } from "../middleware/HttpError.js";

export class OrderStatusModel {
    
    constructor(id, name) {
        if (typeof name !== "string" || name.trim() === "") {
            throw new HttpError(422, "Order status name cannot be empty");
        }

        this.id = id;
        this.name = name;
    }
}