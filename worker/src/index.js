const API = "https://api.millida.net/v2/merchant";

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...headers }
  });
}

function cors(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = env.SITE_ORIGIN || "";
  if (origin && allowed && origin !== allowed) return null;
  return {
    "access-control-allow-origin": allowed || origin || "*",
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "Content-Type",
    "vary": "Origin"
  };
}

async function millida(path, env, init = {}) {
  if (!env.MILLIDA_API_KEY) throw new Error("MILLIDA_API_KEY is not configured");
  const response = await fetch(API + path, {
    ...init,
    headers: {
      "Authorization": `Bearer ${env.MILLIDA_API_KEY}`,
      "Content-Type": "application/json",
      ...(init.headers || {})
    }
  });
  const body = await response.text();
  let data;
  try { data = body ? JSON.parse(body) : {}; } catch { data = { message: body }; }
  if (!response.ok) {
    return { error: true, status: response.status, data };
  }
  return { error: false, data };
}

function validNickname(value) {
  return typeof value === "string" &&
    /^[A-Za-z0-9_]{3,16}$/.test(value);
}

async function verifyWebhook(rawBody, signature, secret) {
  if (!signature || !secret || !signature.startsWith("sha256=")) return false;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const digest = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(rawBody)));
  const expected = "sha256=" + [...digest].map(b => b.toString(16).padStart(2, "0")).join("");
  if (signature.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < signature.length; i++) diff |= signature.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

export default {
  async fetch(request, env) {
    const headers = cors(request, env);
    if (!headers) return json({ error: "Origin not allowed" }, 403);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    const url = new URL(request.url);

    try {
      if (request.method === "POST" && url.pathname === "/api/create-invoice") {
        const input = await request.json();
        const nickname = input?.playerNickname;
        const items = input?.items;

        if (!validNickname(nickname)) {
          return json({ error: "Укажи корректный игровой ник (3–16 символов: латиница, цифры, _)." }, 400, headers);
        }
        if (!Array.isArray(items) || items.length < 1 || items.length > 20) {
          return json({ error: "Корзина пуста или содержит слишком много позиций." }, 400, headers);
        }

        const safeItems = [];
        for (const item of items) {
          if (!item || typeof item.productId !== "string" ||
              !/^[A-Za-z0-9_-]{3,100}$/.test(item.productId) ||
              !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) {
            return json({ error: "Некорректный товар в корзине." }, 400, headers);
          }
          safeItems.push({ productId: item.productId, quantity: item.quantity });
        }

        const externalId = "cv-" + crypto.randomUUID();
        const result = await millida("/invoices", env, {
          method: "POST",
          body: JSON.stringify({
            externalId,
            playerNickname: nickname,
            items: safeItems,
            successUrl: env.SUCCESS_URL,
            failureUrl: env.FAILURE_URL
          })
        });

        if (result.error) {
          return json({ error: "Millida не смогла создать счёт.", details: result.data }, result.status, headers);
        }
        if (!result.data?.paymentUrl || !result.data?.id) {
          return json({ error: "Millida вернула неполный ответ при создании счёта." }, 502, headers);
        }
        return json({
          id: result.data.id,
          externalId,
          paymentUrl: result.data.paymentUrl,
          status: result.data.status,
          amountKopecks: result.data.amountKopecks
        }, 200, headers);
      }

      if (request.method === "GET" && url.pathname.startsWith("/api/invoice/")) {
        const id = decodeURIComponent(url.pathname.slice("/api/invoice/".length));
        if (!/^[A-Za-z0-9_-]{3,100}$/.test(id)) return json({ error: "Некорректный ID счёта." }, 400, headers);
        const result = await millida("/invoices/" + encodeURIComponent(id), env);
        if (result.error) return json({ error: "Не удалось проверить счёт.", details: result.data }, result.status, headers);
        return json({
          id: result.data.id,
          status: result.data.status,
          amountKopecks: result.data.amountKopecks,
          paidAt: result.data.paidAt || null
        }, 200, headers);
      }

      if (request.method === "POST" && url.pathname === "/webhook") {
        const rawBody = await request.text();
        const valid = await verifyWebhook(
          rawBody,
          request.headers.get("X-Millida-Signature"),
          env.MILLIDA_WEBHOOK_SECRET
        );
        if (!valid) return json({ error: "Invalid webhook signature" }, 401);

        let event;
        try { event = JSON.parse(rawBody); } catch { return json({ error: "Invalid JSON" }, 400); }

        // Payment events are verified here. Actual Minecraft delivery is deliberately
        // not performed until the server-side order/delivery workflow is configured.
        if (!["invoice.paid", "invoice.failed", "invoice.delivered"].includes(event?.event)) {
          return json({ received: true, ignored: true });
        }
        return json({ received: true });
      }

      return json({ error: "Not found" }, 404, headers);
    } catch (error) {
      return json({ error: error?.message || "Internal error" }, 500, headers);
    }
  }
};
