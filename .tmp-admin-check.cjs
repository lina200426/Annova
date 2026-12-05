const fs = require("fs");

const text = fs.readFileSync(".env.local", "utf8");

for (const line of text.split(/\r?\n/)) {
  const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (!match) continue;
  let value = match[2].trim();
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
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

async function summarize(name) {
  try {
    const snap = await db.collection(name).limit(10).get();
    console.log(`\n== ${name}: ${snap.size} (limit 10)`);
    snap.docs.forEach((doc) => {
      const d = doc.data();
      console.log(
        doc.id,
        JSON.stringify({
          title: d.title,
          status: d.status,
          eventId: d.eventId,
          authorId: d.authorId,
          createdBy: d.createdBy,
          selectedProfile: d.selectedProfile,
          email: d.email,
          role: d.role,
          assignedEvaluators: d.assignedEvaluators,
          evaluationStatus: d.evaluationStatus,
          file: d.file ? Object.keys(d.file) : null,
          fileUrl: d.file?.url ? "yes" : d.file?.url,
        })
      );
    });
  } catch (error) {
    console.log(name, "ERR", error.code || error.message);
  }
}

(async () => {
  for (const name of ["events", "users", "submissions", "evaluations", "registrations", "notifications"]) {
    await summarize(name);
  }
  process.exit(0);
})();
