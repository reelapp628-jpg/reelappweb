/**
 * Tiny timestamped logger shared by the backend.
 *
 * Every important lifecycle event (server start, database connection,
 * uploads, deletes, unexpected errors) goes through these helpers so the
 * terminal output stays readable and easy to scan while debugging.
 *
 * Example output:
 *   [14:48:02] [OK] Database connected: cluster0.xxxx.mongodb.net/creatorbook
 *   [14:48:03] [OK] Server live at http://localhost:5000
 */
function stamp() {
  return new Date().toLocaleTimeString('en-IN', { hour12: false });
}

const logger = {
  /** Neutral progress information. */
  info(message) {
    console.log(`[${stamp()}] [INFO] ${message}`);
  },

  /** Something succeeded (DB connected, server live, upload saved...). */
  ok(message) {
    console.log(`[${stamp()}] [OK] ${message}`);
  },

  /** Non-fatal problem the developer should notice. */
  warn(message) {
    console.warn(`[${stamp()}] [WARN] ${message}`);
  },

  /** Something failed and needs attention. */
  error(message) {
    console.error(`[${stamp()}] [ERROR] ${message}`);
  },

  /** Horizontal separator used around the startup banner. */
  divider() {
    console.log('------------------------------------------------------------');
  },
};

module.exports = logger;
