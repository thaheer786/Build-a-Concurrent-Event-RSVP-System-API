exports.up = async function (knex) {
  await knex.schema.createTable("events", (t) => {
    t.increments("id").primary();
    t.text("title").notNullable();
    t.text("description");
    t.integer("capacity").notNullable();
    t.integer("available_spots").notNullable();
    t.timestamp("created_at").defaultTo(knex.fn.now());
    t.timestamp("updated_at").defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("users", (t) => {
    t.increments("id").primary();
    t.text("name").notNullable();
    t.text("email").notNullable().unique();
    t.timestamp("created_at").defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("rsvps", (t) => {
    t.increments("id").primary();
    t.integer("event_id").notNullable().references("id").inTable("events").onDelete("CASCADE");
    t.integer("user_id").notNullable().references("id").inTable("users").onDelete("CASCADE");
    t.enu("status", ["confirmed", "waitlisted", "cancelled"]).notNullable();
    t.timestamp("created_at").defaultTo(knex.fn.now());
    t.timestamp("updated_at").defaultTo(knex.fn.now());
    t.unique(["event_id", "user_id"]);
  });
};

exports.down = async function (knex) {
  await knex.schema.dropTableIfExists("rsvps");
  await knex.schema.dropTableIfExists("users");
  await knex.schema.dropTableIfExists("events");
};
