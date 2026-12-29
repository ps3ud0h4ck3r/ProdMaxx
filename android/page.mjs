const tabs = await (await fetch('http://127.0.0.1:9222/json', { signal: AbortSignal.timeout(20000) })).json();
const t = tabs.find(t => t.type === 'page' && t.url.includes('prodmaxx')); console.log(tabs.map(t => t.type + ' ' + t.url).join('\n'));
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
ws.onmessage = m => { console.log(m.data); process.exit(0); };
ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: process.argv[2], awaitPromise: true, userGesture: true, returnByValue: true } }));
setTimeout(() => process.exit(0), 40000);
