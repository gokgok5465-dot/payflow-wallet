const PROJECT_ID = "payflow-ded98";
const FIRESTORE_URL = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/transactions`;

// បញ្ចូល URL Cloudflare Worker របស់អ្នកនៅទីនេះ (ឧទាហរណ៍: https://prime-bot.your-name.workers.dev/notify-deposit)
const WORKER_NOTIFY_URL = "https://YOUR_WORKER_URL.workers.dev/notify-deposit";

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

  // POST: ទទួលទិន្នន័យពី Telegram Bot រក្សាទុកចូល Firestore និងផ្ញើសារជោគជ័យ ២៤ ម៉ោង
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
          // បើជា deposit ទុក status ជា "completed" ដើម្បីឲ្យដំណើរការចប់សព្វគ្រប់ទោះបិទ Browser
          status: { stringValue: String(isDeposit ? "completed" : (status || "completed")) },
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

      // ហៅ /notify-deposit ទៅ Cloudflare Worker ដោយផ្ទាល់ (ដំណើរការ ២៤ ម៉ោង ទោះបិទ Browser ក៏ដោយ)
      if (isDeposit && chatId && WORKER_NOTIFY_URL && !WORKER_NOTIFY_URL.includes("YOUR_WORKER_URL")) {
        try {
          await fetch(WORKER_NOTIFY_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chatId: String(chatId),
              id: String(targetId),
              amount: String(amount)
            })
          });
        } catch (notifyErr) {
          console.error("Notify worker error:", notifyErr);
        }
      }

      return new Response(
        JSON.stringify({
          ok: true,
          action,
          targetId,
          amount,
          message: `${action} saved to Firestore and notified!`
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
