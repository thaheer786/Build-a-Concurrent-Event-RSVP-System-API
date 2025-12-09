import express from "express";
import db from "../db";

const router = express.Router();

/**
 * POST /events/:eventId/rsvp
 * body: { userId }
 */
router.post("/events/:eventId/rsvp", async (req, res) => {
  const eventId = Number(req.params.eventId);
  const { userId } = req.body;

  if (!userId) {
    return res.status(400).json({ error: "userId is required" });
  }

  try {
    await db.transaction(async (trx) => {
      // Check if user exists
      const user = await trx("users").where("id", userId).first();
      if (!user) throw { status: 404, message: "User not found" };

      // Check if user already RSVP'd
      const existing = await trx("rsvps")
        .where({ event_id: eventId, user_id: userId })
        .first();

      if (existing && existing.status !== "cancelled") {
        throw { status: 409, message: "User already RSVP'd" };
      }

      // Lock event row (critical!)
      const eventRow = await trx("events")
        .where("id", eventId)
        .forUpdate()
        .first();

      if (!eventRow) throw { status: 404, message: "Event not found" };

      // Case 1: Available spots exist → confirm RSVP
      if (eventRow.available_spots > 0) {
        if (existing) {
          await trx("rsvps")
            .where({ id: existing.id })
            .update({ status: "confirmed" });
        } else {
          await trx("rsvps").insert({
            event_id: eventId,
            user_id: userId,
            status: "confirmed",
          });
        }

        await trx("events")
          .where({ id: eventId })
          .update({ available_spots: eventRow.available_spots - 1 });

        res.status(201).json({ status: "confirmed" });
      } else {
        // Case 2: Full → waitlist
        if (existing) {
          await trx("rsvps")
            .where({ id: existing.id })
            .update({ status: "waitlisted" });
        } else {
          await trx("rsvps").insert({
            event_id: eventId,
            user_id: userId,
            status: "waitlisted",
          });
        }

        res.status(201).json({ status: "waitlisted" });
      }
    });
  } catch (err: any) {
    if (err?.status) return res.status(err.status).json({ error: err.message });
    console.error(err);
    res.status(500).json({ error: "internal_error" });
  }
});

/**
 * DELETE /events/:eventId/rsvp
 * body: { userId }
 */
router.delete("/events/:eventId/rsvp", async (req, res) => {
  const eventId = Number(req.params.eventId);
  const { userId } = req.body;

  if (!userId) {
    return res.status(400).json({ error: "userId is required" });
  }

  try {
    await db.transaction(async (trx) => {
      const eventRow = await trx("events")
        .where("id", eventId)
        .forUpdate()
        .first();

      if (!eventRow) throw { status: 404, message: "Event not found" };

      const rsvp = await trx("rsvps")
        .where({ event_id: eventId, user_id: userId })
        .first();

      if (!rsvp || rsvp.status === "cancelled") {
        throw { status: 404, message: "RSVP not found" };
      }

      const wasConfirmed = rsvp.status === "confirmed";

      // Cancel the RSVP
      await trx("rsvps")
        .where({ id: rsvp.id })
        .update({ status: "cancelled" });

      if (wasConfirmed) {
        // Free spot
        const newSpots = eventRow.available_spots + 1;
        await trx("events")
          .where({ id: eventId })
          .update({ available_spots: newSpots });

        // Promote from waitlist (FIFO)
        const next = await trx("rsvps")
          .where({ event_id: eventId, status: "waitlisted" })
          .orderBy("created_at", "asc")
          .first();

        if (next) {
          // Promote
          await trx("rsvps")
            .where({ id: next.id })
            .update({ status: "confirmed" });

          // Reduce spots again
          await trx("events")
            .where({ id: eventId })
            .update({ available_spots: newSpots - 1 });
        }
      }

      res.json({ status: "cancelled" });
    });
  } catch (err: any) {
    if (err?.status) return res.status(err.status).json({ error: err.message });
    console.error(err);
    res.status(500).json({ error: "internal_error" });
  }
});

export default router;
