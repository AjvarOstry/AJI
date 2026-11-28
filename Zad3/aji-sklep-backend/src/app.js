
// TODO główny plik apki
import express from "express";
import products from "./routes/products.js";


export const app = express();

app.use(express.json());
app.use("/products", products);

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

