const admin = require("firebase-admin");

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT))
  });
}

const db = admin.firestore();

exports.handler = async (event) => {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json"
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers, body: JSON.stringify({ error: "Method Not Allowed" }) };
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const { action, userId, chatId, targetId, amount, code, status } = body;

    if (!action || !targetId || !amount) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "Missing required fields" })
      };
    }

    const docRef = await db.collection("transactions").add({
      action: String(action).toLowerCase(),
      userId: userId ? String(userId) : "",
      chatId: chatId ? String(chatId) : "",
      targetId: String(targetId),
      amount: Number(amount),
      code: code ? String(code) : "",
      status: status || (String(action).toLowerCase() === "deposit" ? "pending" : "completed"),
      source: "telegram_bot",
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ ok: true, id: docRef.id })
    };
  } catch (err) {
    console.error("API Error:", err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ ok: false, error: err.message })
    };
  }
};
