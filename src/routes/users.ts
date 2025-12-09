import express from "express";
import db from "../db";

const router = express.Router();

// Create user
router.post("/users", async (req, res) => {
  const { name, email } = req.body;

  if (!name || !email) {
    return res.status(400).json({ error: "name and email are required" });
  }

  try {
    const result = await db("users")
      .insert({ name, email })
      .returning("id");

    const id = result[0].id;
    res.status(201).json({ id });
  } catch (err: any) {
    if (err.code === "23505") {
      return res.status(409).json({ error: "Email already exists" });
    }
    console.error(err);
    res.status(500).json({ error: "internal_error" });
  }
});

// Get user by ID
router.get("/users/:id", async (req, res) => {
  const id = Number(req.params.id);

  const user = await db("users").where({ id }).first();
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  res.json(user);
});

export default router;
