const API = "https://api.millida.net/v2/merchant";
const CATALOG = {
  currency: { title: "Валюта", price: 1, currency: true },
  cubes: { title: "Кубы", price: 1, currency: true },
  dragon: { title: "Dragon", price: 500, privilege: true },
  cube: { title: "Cube", price: 999, privilege: true },
  "case-currency": { title: "Кейс с валютой", price: 99 },
  "case-cubes": { title: "Кейс с кубами", price: 99 },
  "case-donat": { title: "Кейс с донатом", price: 199 },
  prohodka: { title: "Проходка на ивенты", price: 200 },
  unban: { title: "Разбан", price: 500 },
  unmute: { title: "Размут", price: 300 }
};
const DURATIONS = { "30d": 0.35, "90d": 0.7, forever: 1 };
const PROMOS = { CUBE10: 10, VANILLA15: 15, WELCOME20: 20 };

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", ...headers } });
}
function cors(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = (env.SITE_ORIGIN || "").split(",").map(x => x.trim()).filter(Boolean);
  if (origin && !allowed.includes(origin)) return null;
  return {
    "access-control-allow-origin": origin && allowed.includes(origin) ? origin : (allowed[0] || "null"),
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "Content-Type",
    "vary": "Origin"
  };
}
async function millida(path, env, init = {}) {
  if (!env.MILLIDA_API_KEY) throw new Error("На сервере не настроен ключ Millida.");
  const response = await fetch(API + path, {
    ...init,
    headers: { Authorization: `Bearer ${env.MILLIDA_API_KEY}`, "Content-Type": "application/json", ...(init.headers || {}) }
  });
  const raw = await response.text();
  let data;
  try { data = raw ? JSON.parse(raw) : {}; } catch { data = { message: raw }; }
  if (!response.ok) return { error: true, status: response.status, data };
  return { error: false, data: data?.data || data };
}
function validNickname(v) { return typeof v === "string" && /^[A-Za-z0-9_]{3,16}$/.test(v); }
function validEmail(v) { return typeof v === "string" && v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
function calculate(input) {
  if (!input || typeof input !== "object") throw new Error("Некорректный заказ.");
  const item = CATALOG[input.productId];
  if (!item) throw new Error("Такого товара нет в каталоге.");
  const qty = item.currency ? Number(input.qty) : 1;
  if (!Number.isInteger(qty) || qty < 1 || qty > (item.currency ? 1000 : 1)) throw new Error("Некорректное количество товара.");
  let unit = item.price;
  let durationLabel = "";
  if (item.privilege) {
    const multiplier = DURATIONS[input.durationId];
    if (!multiplier) throw new Error("Выбери срок действия привилегии.");
    unit = Math.round(item.price * multiplier);
    durationLabel = input.durationId === "30d" ? "30 дней" : input.durationId === "90d" ? "90 дней" : "Навсегда";
  } else if (input.durationId) {
    throw new Error("Для этого товара срок не предусмотрен.");
  }
  const promo = typeof input.promoCode === "string" ? input.promoCode.trim().toUpperCase() : "";
  const discount = promo ? PROMOS[promo] : 0;
  if (promo && !discount) throw new Error("Промокод недействителен.");
  const subtotal = unit * qty;
  const total = Math.round(subtotal * (1 - discount / 100));
  if (!Number.isSafeInteger(total) || total < 1) throw new Error("Некорректная сумма заказа.");
  return { item, qty, durationLabel, promo, discount, total };
}
async function verifyWebhook(rawBody, signature, secret) {
  if (!signature || !secret || !signature.startsWith("sha256=")) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const digest = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(rawBody)));
  const expected = "sha256=" + [...digest].map(b => b.toString(16).padStart(2, "0")).join("");
  if (signature.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < signature.length; i++) diff |= signature.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/webhook" && request.method === "POST") {
      const raw = await request.text();
      if (!await verifyWebhook(raw, request.headers.get("X-Millida-Signature"), env.MILLIDA_WEBHOOK_SECRET)) return json({ error: "Invalid webhook signature" }, 401);
      let event;
      try { event = JSON.parse(raw); } catch { return json({ error: "Invalid JSON" }, 400); }
      if (!["invoice.paid", "invoice.failed", "invoice.delivered"].includes(event?.event)) return json({ received: true, ignored: true });
      return json({ received: true });
    }

    const headers = cors(request, env);
    if (!headers) return json({ error: "Origin not allowed" }, 403);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });

    try {
      if (request.method === "POST" && url.pathname === "/api/create-invoice") {
        const input = await request.json();
        if (!validNickname(input?.nickname)) return json({ error: "Ник должен содержать 3–16 символов: латиница, цифры и _." }, 400, headers);
        if (!validEmail(input?.email)) return json({ error: "Укажи корректную электронную почту." }, 400, headers);
        const order = calculate(input);
        const externalId = "cv-" + crypto.randomUUID();
        const description = order.item.title + (order.durationLabel ? " · " + order.durationLabel : "") + (order.qty > 1 ? " × " + order.qty : "");
        const result = await millida("/invoices", env, {
          method: "POST",
          body: JSON.stringify({
            externalId,
            amountKopecks: order.total * 100,
            description,
            playerNickname: input.nickname,
            customerEmail: input.email,
            successUrl: "https://mrmatvey987.github.io/CubeVanilla/?payment=return",
            failureUrl: "https://mrmatvey987.github.io/CubeVanilla/?payment=return"
          })
        });
        if (result.error) return json({ error: "Millida не смогла создать счёт.", providerStatus: result.status }, 502, headers);
        if (!result.data?.id || !result.data?.paymentUrl) return json({ error: "Millida вернула неполный ответ." }, 502, headers);
        return json({
          id: String(result.data.id),
          externalId,
          paymentUrl: result.data.paymentUrl,
          status: result.data.status || "pending",
          amount: order.total,
          product: order.item.title,
          duration: order.durationLabel,
          nickname: input.nickname
        }, 200, headers);
      }
      if (request.method === "GET" && url.pathname.startsWith("/api/invoice/")) {
        const id = decodeURIComponent(url.pathname.slice("/api/invoice/".length));
        if (!/^[A-Za-z0-9_-]{1,120}$/.test(id)) return json({ error: "Некорректный ID счёта." }, 400, headers);
        const result = await millida("/invoices/" + encodeURIComponent(id), env);
        if (result.error) return json({ error: "Не удалось проверить счёт.", providerStatus: result.status }, 502, headers);
        return json({ id: String(result.data.id || id), status: result.data.status, amountKopecks: result.data.amountKopecks, paymentUrl: result.data.paymentUrl || null, paidAt: result.data.paidAt || null }, 200, headers);
      }
      return json({ error: "Not found" }, 404, headers);
    } catch (error) {
      return json({ error: error?.message || "Internal error" }, 400, headers);
    }
  }
};
