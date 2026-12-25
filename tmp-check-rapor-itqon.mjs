import fs from "fs";
const BASE = "http://127.0.0.1:3100", chrome = "http://127.0.0.1:9223";
const tokens = JSON.parse(fs.readFileSync("C:/Users/RIEZAE~1/AppData/Local/Temp/opencode/sikap-tokens.json", "utf8"));
const targets = await (await fetch(`${chrome}/json/list`)).json();
const ws = new WebSocket(targets.find((p) => p.type === "page").webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.addEventListener("open", res, { once: true }); ws.addEventListener("error", rej, { once: true }); });
let id = 1; const pending = new Map();
ws.addEventListener("message", (e) => { const m = JSON.parse(typeof e.data === "string" ? e.data : Buffer.from(e.data).toString()); if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); } });
const send = (method, params = {}) => new Promise((res, rej) => { const i = id++; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ev = async (expression) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };
await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable");
await send("Network.setCookie", { name: "siakad_session", value: tokens.kurikulum, url: BASE, path: "/", httpOnly: true });
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
const results = {};
for (const [name, sid, expected] of [["Favian", "b2b01630-219a-4c83-8295-98b6800f0cf3", "Juz 1 – 5"], ["Ken", "8cd2140d-dc37-4cc2-858e-e8644ea46e43", "Juz 6 – 10"]]) {
  await send("Page.navigate", { url: `${BASE}/rapor/print/${sid}?semester=Ganjil&tahun_ajaran=2026/2027&mode=pas` });
  await sleep(5000);
  results[name] = await ev(`(() => {
    const page = document.getElementById('rapor-page-2');
    const text = page?.innerText || '';
    const tbodies = [...(page?.querySelectorAll('tbody') || [])];
    const tahsin = tbodies.find(tb => tb.innerText.includes('UJIAN ITQON'));
    const box = page?.querySelector('.rapor-page');
    return {
      hasItqon: text.includes('UJIAN ITQON'),
      hasRange: text.includes(${JSON.stringify(expected)}),
      tahsinText: tahsin?.innerText || null,
      pageOverflow: page ? page.scrollHeight > page.clientHeight + 2 : null,
    };
  })()`);
  const pdf = await send("Page.printToPDF", { printBackground: true, preferCSSPageSize: true, pageRanges: "3", marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0, timeout: 120000 });
  fs.writeFileSync(`C:/Users/RIEZAE~1/AppData/Local/Temp/opencode/pdfcheck2/${name}-tahfidz-fixed.pdf`, Buffer.from(pdf.data, "base64"));
}
console.log(JSON.stringify(results, null, 2)); ws.close();
