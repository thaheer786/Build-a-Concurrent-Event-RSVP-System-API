import express from "express";
import dotenv from "dotenv";
dotenv.config();

const app = express();
app.use(express.json());

import usersRoutes from "./routes/users";
import eventsRoutes from "./routes/events";
import rsvpRoutes from "./routes/rsvp";
app.use("/api", usersRoutes);
app.use("/api", eventsRoutes);
app.use("/api", rsvpRoutes);

app.get("/", (req, res) => {
  res.send("RSVP System API is running...");
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
