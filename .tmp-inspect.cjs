const fs = require("fs");

const text = fs.readFileSync(".env.local", "utf8");

for (const line of text.split(/\r?\n/)) {
  const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (!match) continue;
  let value = match[2].trim();
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1);
  }
  process.env[match[1]] = value.replace(/\\n/g, "\n");
}

const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");

const app = initializeApp({
  credential: cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY,
  }),
});

const db = getFirestore(app);

(async () => {
  const ev = await db.collection("events").doc("4z1oSdlNG91oNVAsmfPS").get();
  console.log("EVENT KEYS", Object.keys(ev.data()));
  console.log("EVENT SAMPLE", JSON.stringify(ev.data()).slice(0, 2200));

  const com = await db
    .collection("events")
    .doc("4z1oSdlNG91oNVAsmfPS")
    .collection("committee")
    .get();
  console.log("COMMITTEE", com.size);
  com.docs.forEach((d) => console.log(d.id, JSON.stringify(d.data())));

  const u = await db.collection("users").doc("1AQBRE7iQPX2GM7Tp8q2SSvIvkU2").get();
  console.log("USER ORG", JSON.stringify(u.data()));

  const r = await db.collection("registrations").limit(1).get();
  r.docs.forEach((d) => console.log("REG", d.id, JSON.stringify(d.data())));

  const evs = await db.collection("events").get();
  for (const d of evs.docs) {
    const c = await d.ref.collection("committee").get();
    const data = d.data();
    console.log(
      "EV",
      d.id,
      data.title,
      "| status",
      data.status,
      "| call",
      data.callForPapers ? data.callForPapers.status : "none",
      "| committee",
      c.size,
      "| criteria",
      Array.isArray(data.evaluationCriteria) ? data.evaluationCriteria.length : "none"
    );
  }

  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
