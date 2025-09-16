import express from "express";
import bodyParser from "body-parser";
import db from "./db.js";
import axios from "axios";
import multer from "multer";
import path from "path";
import fs from "fs";

const app = express();
const port = 3000;

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));
app.use("/uploads", express.static(path.join(path.resolve(), "uploads")));
app.set("view engine", "ejs");

// 📌 Multer setup
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const dir = "uploads";
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir); // შექმნის uploads ფოლდერს, თუ არ არსებობს
    }
    cb(null, dir);
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});
const upload = multer({ storage: storage });

// 📌 ფუნქცია სურათის მისაღებად Open Library API-დან
async function getBookCover(isbn) {
  try {
    if (!isbn) return null;
    return `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`;
  } catch (err) {
    console.error("Error getting book cover:", err.message);
    return null;
  }
}

// 📖 მთავარი გვერდი – წიგნების სია
app.get("/books", async (req, res) => {
  try {
    const result = await db.query("SELECT * FROM books ORDER BY id ASC");
    res.render("books.ejs", { books: result.rows, oldData: {} });
  } catch (err) {
    console.error(err);
    res.send("Error loading books");
  }
});

// ➕ Create – ახალი წიგნის დამატება
app.post("/books", upload.single("book_cover"), async (req, res) => {
  try {
    const { title, author, rating, notes, date_read, isbn } = req.body;
    const cover_url = req.file
      ? `/uploads/${req.file.filename}`
      : await getBookCover(isbn);

    if (!title) {
      const result = await db.query("SELECT * FROM books ORDER BY id ASC");
      return res.render("books.ejs", { books: result.rows, oldData: req.body });
    }

    await db.query(
      "INSERT INTO books (title, author, rating, notes, date_read, cover_url) VALUES ($1, $2, $3, $4, $5, $6)",
      [title, author, rating, notes, date_read, cover_url]
    );

    res.redirect("/books");
  } catch (err) {
    console.error("Error adding book:", err.message);
    const result = await db.query("SELECT * FROM books ORDER BY id ASC");
    res.render("books.ejs", { books: result.rows, oldData: req.body });
  }
});

// ✏️ Update – წიგნის რედაქტირება
app.post("/books/:id/edit", upload.single("book_cover"), async (req, res) => {
  try {
    const { id } = req.params;
    const { title, author, rating, notes, date_read, isbn } = req.body;

    const cover_url = req.file
      ? `/uploads/${req.file.filename}`
      : await getBookCover(isbn);

    await db.query(
      "UPDATE books SET title=$1, author=$2, rating=$3, notes=$4, date_read=$5, cover_url=$6 WHERE id=$7",
      [title, author, rating, notes, date_read, cover_url, id]
    );

    res.redirect("/books");
  } catch (err) {
    console.error("Error editing book:", err.message);
    const result = await db.query("SELECT * FROM books ORDER BY id ASC");
    res.render("books.ejs", { books: result.rows, oldData: req.body });
  }
});

// ❌ Delete – წიგნის წაშლა
app.post("/books/:id/delete", async (req, res) => {
  try {
    const { id } = req.params;
    await db.query("DELETE FROM books WHERE id=$1", [id]);
    res.redirect("/books");
  } catch (err) {
    console.error("Error deleting book:", err.message);
    const result = await db.query("SELECT * FROM books ORDER BY id ASC");
    res.render("books.ejs", { books: result.rows, oldData: {} });
  }
});


// 🚀 სერვერის გაშვება
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
