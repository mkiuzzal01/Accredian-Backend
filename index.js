const express = require("express");
const cors = require("cors");
require("dotenv").config();
const { loadEnv } = require("./src/config/env");
const { pool, testDatabaseConnection } = require("./src/config/db");

const env = loadEnv();
const app = express();

app.use(cors());
app.use(express.json());

testDatabaseConnection(pool);

app.post("/refer_info", async (req, res) => {
  const { name, email, refereeName, refereeEmail } = req.body;

  try {
    const [result] = await pool.query(
      "INSERT INTO refer_info (Name, Email, refereeName, refereeEmail) VALUES (?, ?, ?, ?)",
      [name, email, refereeName, refereeEmail]
    );

    res.status(201).json({ message: "Data inserted successfully", id: result.insertId });
  } catch (err) {
    console.error("Error executing query:", err.message);
    res.status(500).json({ error: "Database query failed" });
  }
});

app.get("/refer-info", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM refer_info");
    res.json(rows);
  } catch (err) {
    console.error("Error executing query:", err.message);
    res.status(500).json({ error: "Database query failed" });
  }
});

app.get("/", (req, res) => {
  res.send("Learn and Earn Server is running");
});

app.listen(env.port, () => {
  console.log(`Server is running on port ${env.port}`);
});

module.exports = pool;
