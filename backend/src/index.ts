import express from "express";
import cors from "cors";
import productRoutes from "./routes/productRoutes";
import chatRoutes from "./routes/chatRoutes";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/products", productRoutes);
app.use("/chat", chatRoutes);

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`Backend running on port ${port}`));