import express from "express";
import dotenv from "dotenv";
dotenv.config();
const app = express();

app.get("/health", (req, res) => {
  res.status(200).send("OK");
});

app.get("/", async (req, res) => {
  setTimeout(() => {
    res.json({ server: process.env.PORT1 });
  }, 2000);
});

app.listen(process.env.PORT1, () =>
  console.log(`Server running on ${process.env.PORT1}`)
);
