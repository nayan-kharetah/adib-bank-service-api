import "dotenv/config";
import express from "express";
import { config } from "./config";
import { correlationLogger } from "./middleware/correlation";
import { errorHandler } from "./middleware/errorHandler";
import { decisionRouter } from "./routes/decision";

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(correlationLogger);

app.get("/health", (_req, res) => res.json({ status: "ok", service: "bank-adib-api", bankCode: config.bankCode }));

// Internal API — only main-server should reach this (network-isolated / mTLS in prod).
app.use("/", decisionRouter);

app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`bank-adib-api listening on :${config.port}`);
});
