// Poore database ka backup aapke computer par: server/backups/<date-time>/<collection>.json
// Chalane ke liye (server folder mein):  npm run backup
// Ye files mein patient ka data hota hai: inhe GitHub par mat daalna (.gitignore mein "backups" hai)
// aur kisi surakshit jagah (pen drive / Google Drive) par copy rakhna.
const path = require("path");
const fs = require("fs");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const mongoose = require("mongoose");

const { EJSON } = mongoose.mongo.BSON; // ObjectId, Date jaisi cheezein sahi format mein rehti hain

const stamp = () => {
  // IST mein "2026-12-15_15-40"
  const d = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString();
  return `${d.slice(0, 10)}_${d.slice(11, 13)}-${d.slice(14, 16)}`;
};

const writeCollection = async (db, name, file) => {
  const out = fs.createWriteStream(file);
  const write = (s) => (out.write(s) ? null : new Promise((r) => out.once("drain", r)));
  let count = 0;
  await write("[\n");
  for await (const doc of db.collection(name).find({})) {
    await write((count ? ",\n" : "") + EJSON.stringify(doc, { relaxed: false }));
    count += 1;
  }
  await write("\n]\n");
  await new Promise((r, j) => out.end((e) => (e ? j(e) : r())));
  return count;
};

const run = async () => {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI not found in server/.env");
  const dir = path.join(__dirname, "..", "backups", stamp());
  fs.mkdirSync(dir, { recursive: true });

  await mongoose.connect(process.env.MONGO_URI, { family: 4 });
  const db = mongoose.connection.db;
  const names = (await db.listCollections({}, { nameOnly: true }).toArray())
    .map((c) => c.name)
    .filter((n) => !n.startsWith("system."))
    .sort();

  const summary = {};
  for (const name of names) {
    summary[name] = await writeCollection(db, name, path.join(dir, `${name}.json`));
    console.log(`  ${name}: ${summary[name]}`);
  }
  fs.writeFileSync(
    path.join(dir, "_summary.json"),
    JSON.stringify({ database: db.databaseName, takenAt: new Date().toISOString(), collections: summary }, null, 2)
  );
  const total = Object.values(summary).reduce((a, b) => a + b, 0);
  console.log(`\nBackup ready: ${dir}\n${names.length} collections, ${total} records`);
};

run()
  .catch((e) => {
    console.error("Backup failed:", e.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
