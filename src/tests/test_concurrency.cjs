const axios = require("axios");

const EVENT_ID = 3; // we'll create a new event
const USER_COUNT = 20;

async function runTest() {
  console.log("Creating test event...");
  await axios.post("http://localhost:3000/api/events", {
    title: "Concurrency Event",
    capacity: 2
  });

  console.log("Creating users...");
  const userIds = [];
  for (let i = 0; i < USER_COUNT; i++) {
    const res = await axios.post("http://localhost:3000/api/users", {
      name: `TestUser${i}`,
      email: `test${i}@mail.com`
    });
    userIds.push(res.data.id);
  }

  console.log("Sending concurrent RSVPs...");
  const promises = userIds.map((uid) =>
    axios
      .post(`http://localhost:3000/api/events/${EVENT_ID}/rsvp`, {
        userId: uid
      })
      .then((res) => ({ userId: uid, status: res.data.status }))
      .catch(() => ({ userId: uid, error: true }))
  );

  const results = await Promise.all(promises);
  console.log("=== CONCURRENCY RESULTS ===");
  console.table(results);
}

runTest();
