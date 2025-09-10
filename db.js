import pg from "pg";

const db = new pg.Client({
  user: "postgres",
  host: "localhost",
  database: "mybooks",
  password: "Riverdeili1",
  port: 5432,
});
db.connect();

export default db;
