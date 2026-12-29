const tabs = await (await fetch('http://127.0.0.1:9222/json')).json();
const t = tabs.find(t => t.type === 'page' && t.url.includes('prodmaxx')); console.log(JSON.stringify(tabs, null, 1));
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
ws.onmessage = m => { console.log(m.data); if (JSON.parse(m.data).id === 2) process.exit(0); };
const run = (id, expression) => ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, userGesture: true, returnByValue: true } }));
run(1, `[matchMedia('(display-mode: standalone)').matches, matchMedia('(display-mode: fullscreen)').matches, innerWidth, innerHeight, screen.height, document.title].join()`);
run(2, `navigator.mediaDevices.getUserMedia({audio:true}).then(s => 'mic ok ' + s.getTracks()[0].label, e => 'mic ' + e.name)`);
setTimeout(() => process.exit(0), 60000);
