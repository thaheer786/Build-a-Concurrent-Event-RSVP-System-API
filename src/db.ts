import knex from "knex";

// Import CommonJS knexfile using require
// eslint-disable-next-line @typescript-eslint/no-var-requires
const knexConfig = require("../knexfile.cjs");

const env = process.env.NODE_ENV || "development";
const db = knex(knexConfig[env]);

export default db;
