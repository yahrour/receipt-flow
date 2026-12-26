// Runs before every test file, and before any app module is imported.
// Setting NODE_ENV to "test" makes the app load the fixed test values in
// src/config/env.ts instead of your real .env file, so tests give the same
// results regardless of your local settings.
process.env.NODE_ENV = "test";
