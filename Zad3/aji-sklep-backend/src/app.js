import express from "express";
import products from "./routes/products.js";
import categories from "./routes/categories.js";
import orderStatuses from "./routes/orderStatuses.js";
import orders from "./routes/orders.js";
import opinions from "./routes/opinions.js";
import initialize from "./routes/initialize.js";
import description from "./routes/descriptionSeo.js";
import { errorHandler } from "./middleware/errorHandler.js";

export const app = express();

app.use(express.json());
app.use("/products", products);
app.use("/products",description);
app.use("/categories", categories);
app.use("/order-statuses", orderStatuses);
app.use("/orders", orders);
app.use("/orders", opinions);
app.use("/init" ,initialize);


app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use(errorHandler);
