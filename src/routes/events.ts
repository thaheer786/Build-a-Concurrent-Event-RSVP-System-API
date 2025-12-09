import express from "express";
import db from "../db";

const router = express.Router();

// Create an event
router.post("/events", async (req, res) => {
  const { title, description, capacity } = req.body;

  if (!title || capacity === undefined) {
    return res.status(400).json({ error: "title and capacity are required" });
  }

  if (capacity < 0) {
    return res.status(400).json({ error: "capacity must be >= 0" });
  }

  try {
    const result = await db("events")
      .insert({
        title,
        description,
        capacity,
        available_spots: capacity,
      })
      .returning("id");

    const id = result[0].id;
    res.status(201).json({ id });
  } catch (err) {
    console.error("Error creating event:", err);
    res.status(500).json({ error: "internal_error" });
  }
});

// Get all events
router.get("/events", async (_req, res) => {
  const events = await db("events").select("*");
  res.json(events);
});

// Get attendees for an event
router.get("/events/:eventId/attendees", async (req, res) => {
  const eventId = Number(req.params.eventId);

  const confirmed = await db("rsvps")
    .join("users", "rsvps.user_id", "users.id")
    .where({ event_id: eventId, status: "confirmed" })
    .select("users.id", "users.name", "users.email", "rsvps.created_at");

  const waitlisted = await db("rsvps")
    .join("users", "rsvps.user_id", "users.id")
    .where({ event_id: eventId, status: "waitlisted" })
    .select("users.id", "users.name", "users.email", "rsvps.created_at")
    .orderBy("rsvps.created_at", "asc");

  res.json({ confirmed, waitlisted });
});

export default router;
