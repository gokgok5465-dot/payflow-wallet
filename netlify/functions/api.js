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

  // ឆែកមើល API ដំណើរការឬអត់ (GET)
  if (req.method === "GET") {
    return new Response(
      JSON.stringify({ ok: true, message: "PayFlow Wallet API is running!" }),
      { status: 200, headers }
    );
  }

  // ទទួលទិន្នន័យពី Telegram Bot (POST)
  if (req.method === "POST") {
    try {
      const data = await req.json();
      const { action, userId, targetId, amount, code } = data;

      if (!action || !targetId || !amount) {
        return new Response(
          JSON.stringify({ ok: false, error: "Missing required fields" }),
          { status: 400, headers }
        );
      }

      if (action === "deposit") {
        console.log(`DEPOSIT -> ID: ${targetId}, Amount: $${amount}, User: ${userId}`);
        return new Response(
          JSON.stringify({
            ok: true,
            action: "deposit",
            targetId,
            amount,
            message: "Deposit received by Netlify API"
          }),
          { status: 200, headers }
        );
      }

      if (action === "withdraw") {
        console.log(`WITHDRAW -> ID: ${targetId}, Amount: $${amount}, Code: ${code}, User: ${userId}`);
        return new Response(
          JSON.stringify({
            ok: true,
            action: "withdraw",
            targetId,
            amount,
            code,
            message: "Withdraw received by Netlify API"
          }),
          { status: 200, headers }
        );
      }

      return new Response(
        JSON.stringify({ ok: false, error: "Unknown action" }),
        { status: 400, headers }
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
