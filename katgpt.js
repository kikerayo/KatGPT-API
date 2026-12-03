/*!
 * KatGPT API · v2.0.0
 * Todos los modelos de KatGPT con una línea. Gratis: solo necesitas tu API key (kat-...).
 * Funciona en el navegador (<script src>) y en Node 18+ (require).
 *
 *   KatGPT.apiKey = "kat-...";
 *   const r = await KatGPT.chat({ model: "katgpt", prompt: "Hola" });
 *   console.log(r.text);
 *
 * También es compatible con cualquier librería de OpenAI:
 *   base URL  https://ivswjmhzkcmlkhjcvzya.supabase.co/functions/v1/katgpt/v1
 */
(function (root) {
  "use strict";

  const BASE = "https://ivswjmhzkcmlkhjcvzya.supabase.co/functions/v1/katgpt";

  class KatGPTError extends Error {
    constructor(message, code, status) { super(message); this.name = "KatGPTError"; this.code = code; this.status = status; }
  }

  async function call(path, opts, timeoutMs) {
    const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const t = ctl && setTimeout(() => ctl.abort(), timeoutMs || 120000);
    try {
      const r = await fetch(BASE + path, Object.assign({ signal: ctl && ctl.signal }, opts));
      let d = null;
      try { d = await r.json(); } catch (_) { }
      if (!r.ok || !d || d.error) {
        const e = (d && d.error) || {};
        throw new KatGPTError(e.message || `HTTP ${r.status}`, e.type || "api_error", r.status);
      }
      return d;
    } catch (e) {
      if (e.name === "AbortError") throw new KatGPTError("KatGPT tardó demasiado en responder", "timeout");
      throw e;
    } finally { if (t) clearTimeout(t); }
  }

  const KatGPT = {
    version: "2.0.0",
    baseURL: BASE + "/v1",
    /** Tu API key. Sácala gratis en https://kikerayo.github.io/KatGPT-API/#key */
    apiKey: null,
    KatGPTError,

    /** Crea una API key nueva (gratis). Guárdala: no se puede volver a ver. */
    async createKey(name) {
      const d = await call("/keys", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name || "Mi app" }) });
      return d.api_key;
    },

    /**
     * Habla con un modelo.
     * @param {object} o
     * @param {string}  [o.model="katgpt"]  id o alias (ver KatGPT.list())
     * @param {string}  [o.prompt]          atajo: un solo mensaje
     * @param {Array}   [o.messages]        [{role, content}]
     * @param {string}  [o.system]          instrucciones extra
     * @param {string}  [o.image]           imagen (data: o https://) para modelos con visión
     * @param {boolean} [o.identity=true]   que diga que es KatGPT
     * @param {boolean} [o.fallback=true]   si el modelo falla, probar otros
     * @param {string}  [o.apiKey]          otra key solo para esta llamada
     */
    async chat(o) {
      o = o || {};
      const key = o.apiKey || KatGPT.apiKey;
      if (!key) throw new KatGPTError("Falta tu API key: pon KatGPT.apiKey = \"kat-...\"", "invalid_api_key");
      const messages = (o.messages || []).map(m => ({ role: m.role, content: m.content }));
      if (o.prompt) messages.push({ role: "user", content: o.prompt });
      if (!messages.length) throw new KatGPTError("Falta el mensaje: pasa prompt o messages.", "bad_request");
      if (o.system) messages.unshift({ role: "system", content: o.system });
      if (o.image) {
        const last = messages[messages.length - 1];
        last.content = [{ type: "text", text: String(last.content) }, { type: "image_url", image_url: { url: o.image } }];
      }
      const d = await call("/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + key },
        body: JSON.stringify({ model: o.model || "katgpt", messages, katgpt_identity: o.identity !== false, fallback: o.fallback !== false }),
      }, o.timeout);
      return {
        text: d.choices[0].message.content,
        model: d.katgpt_model, requested: d.model,
        sources: d.sources || [], usage: d.usage || null, raw: d,
      };
    },

    /** Atajo: devuelve solo el texto. */
    async ask(prompt, model, extra) {
      return (await KatGPT.chat(Object.assign({ prompt, model }, extra || {}))).text;
    },

    /** Conversación que recuerda lo anterior. */
    conversation(opts) {
      opts = Object.assign({ model: "katgpt" }, opts || {});
      const history = [];
      return {
        history,
        async say(text, image) {
          history.push({ role: "user", content: text });
          try {
            const r = await KatGPT.chat(Object.assign({}, opts, { messages: history.slice(), image }));
            history.push({ role: "assistant", content: r.text });
            return r;
          } catch (e) { history.pop(); throw e; }
        },
        reset() { history.length = 0; },
      };
    },

    /** Lista de alias y modelos (no necesita key). */
    async list() {
      const d = await call("/v1/models", { method: "GET" });
      return {
        aliases: d.data.filter(m => m.alias_of).map(m => ({ id: m.id, to: m.alias_of, description: m.description })),
        models: d.data.filter(m => !m.alias_of).map(m => ({ id: m.id, family: m.family, vision: m.vision, description: m.description })),
      };
    },
  };

  if (typeof module !== "undefined" && module.exports) module.exports = KatGPT;
  root.KatGPT = KatGPT;
})(typeof globalThis !== "undefined" ? globalThis : this);
