const PROJECT_ID = "payflow-ded98";
const FIRESTORE_URL = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/transactions`;

export default async (req, context) => {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers });
  }

  // GET: ឆែកមើល API
  if (req.method === "GET") {
    return new Response(
      JSON.stringify({ ok: true, message: "PayFlow Wallet API + Firestore is running!" }),
      { status: 200, headers }
    );
  }

  // POST: ទទួលទិន្នន័យពី Telegram Bot រក្សាទុកចូល Firestore ប៉ុណ្ណោះ (ទុកឲ្យ index.html ជាអ្នកផ្ញើសារជោគជ័យពេលដាក់លុយរួច)
  if (req.method === "POST") {
    try {
      const data = await req.json();
      const { action, userId, chatId, targetId, amount, code, status } = data;

      if (!action || !targetId || !amount) {
        return new Response(
          JSON.stringify({ ok: false, error: "Missing required fields" }),
          { status: 400, headers }
        );
      }

      const isDeposit = String(action).toLowerCase() === "deposit";

      // រៀបចំទិន្នន័យសម្រាប់ Firestore REST API
      const firestoreDoc = {
        fields: {
          action: { stringValue: String(action) },
          targetId: { stringValue: String(targetId) },
          amount: { doubleValue: Number(amount) },
          userId: { stringValue: String(userId || "") },
          chatId: { stringValue: String(chatId || "") },
          code: { stringValue: String(code || "") },
          // ទុក status ជា "pending" សម្រាប់ deposit ដើម្បីឲ្យ index.html លោត Animation ចុចប៊ូតុង/Done/Refresh ដូចដើម!
          status: { stringValue: String(status || (isDeposit ? "pending" : "completed")) },
          createdAt: { timestampValue: new Date().toISOString() },
          source: { stringValue: "telegram_bot" }
        }
      };

      const fbRes = await fetch(FIRESTORE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(firestoreDoc)
      });

      const fbData = await fbRes.json();

      if (!fbRes.ok) {
        console.error("Firestore error:", fbData);
        return new Response(
          JSON.stringify({ ok: false, error: "Failed to save to Firestore", details: fbData }),
          { status: 500, headers }
        );
      }

      return new Response(
        JSON.stringify({
          ok: true,
          action,
          targetId,
          amount,
          message: `${action} saved to Firestore!`
        }),
        { status: 200, headers }
      );
    } catch (err) {
      return new Response(
        JSON.stringify({ ok: false, error: err.message }),
        { status: 500, headers }
      );
    }
  }

  return new Response("Method Not Allowed", { status: 405, headers });
};
