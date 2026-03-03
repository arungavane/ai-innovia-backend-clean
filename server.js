require("dotenv").config();
const express = require("express");
const cors = require("cors");
const fs = require("fs");
const { google } = require("googleapis");

const app = express();
app.use(cors());
app.use(express.json());

const TOKEN_PATH = "token.json";

// Google OAuth Setup
const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

const classroom = google.classroom({
  version: "v1",
  auth: oauth2Client,
});

// Load token if exists
if (fs.existsSync(TOKEN_PATH)) {
  const token = fs.readFileSync(TOKEN_PATH);
  oauth2Client.setCredentials(JSON.parse(token));
}

// ==============================
// AUTH ROUTE
// ==============================
app.get("/auth", (req, res) => {
  const url = oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: [
      "https://www.googleapis.com/auth/classroom.courses",
      "https://www.googleapis.com/auth/classroom.rosters",
    ],
  });

  res.redirect(url);
});

// ==============================
// GOOGLE CALLBACK
// ==============================
app.get("/oauth2callback", async (req, res) => {
  try {
    const { code } = req.query;
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    // SAVE TOKEN
    fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokens));

    res.send("✅ Authentication successful! Token saved.");
  } catch (err) {
    console.error(err);
    res.status(500).send("Authentication failed.");
  }
});

// ==============================
// CREATE CLASSROOM
// ==============================
app.get("/test-create", async (req, res) => {
  try {
    const course = await classroom.courses.create({
      requestBody: {
        name: "AI Innovia IIT-JEE Foundation",
        section: "Batch 2026",
        descriptionHeading: "AI Innovia Academy",
        description: "Official classroom for students",
        ownerId: "me",
        courseState: "ACTIVE",
      },
    });

    res.json(course.data);
  } catch (err) {
    console.error(err.response?.data || err.message);
    res.status(500).send("❌ Error creating classroom.");
  }
});

// ==============================
app.listen(process.env.PORT || 5000, () => {
  console.log("🚀 Backend running...");
});