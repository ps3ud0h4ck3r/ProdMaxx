// Turns notifications on and off for this device. What gets sent, and when, is decided in src/nudges.
const Nudge = ({ toast, draw }) => {
  const FLAG = 'prodmaxx-nudges', can = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  let topics = [], key = null, busy = false, on = false;
  try { on = localStorage.getItem(FLAG) === '1'; } catch {}
  const flag = v => { on = v; try { v ? localStorage.setItem(FLAG, '1') : localStorage.removeItem(FLAG); } catch {} };
  async function call(body) {
    const r = await fetch('/api/nudges', { cache: 'no-store', signal: AbortSignal.timeout(20000), ...(body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }) });
    if (!r.ok) throw new Error('nudges ' + r.status);
    return r.json();
  }
  async function subscribe() {
    if (!key) ({ key, topics } = await call());
    const push = (await navigator.serviceWorker.ready).pushManager, options = { userVisibleOnly: true, applicationServerKey: key };
    let sub; try { sub = await push.subscribe(options); } catch (e) {
      // Signed up with an older key: start over.
      if (e.name !== 'InvalidStateError') throw e;
      await (await push.getSubscription())?.unsubscribe(); sub = await push.subscribe(options);
    }
    await call({ do: 'on', sub }); return sub;
  }
  return {
    get topics() { return topics; },
    get state() { return !can ? 'no' : Notification.permission === 'denied' ? 'blocked' : on && Notification.permission === 'granted' ? 'on' : 'off'; },
    get busy() { return busy; },
    // Browsers replace the address they gave out now and then, so it is sent again at every start.
    async start() { try { ({ key, topics } = await call()); draw(); if (this.state === 'on') await subscribe(); } catch {} },
    async on() {
      if (busy) return; busy = true; draw();
      try {
        if (await Notification.requestPermission() !== 'granted') { toast('Notifications are off for ProdMaxx. You can allow them in your phone’s settings.'); return false; }
        const sub = await subscribe(); flag(true);
        const { sent } = await call({ do: 'test', endpoint: sub.endpoint });
        toast(sent ? 'Nudges are on. A first one is on its way.' : 'Nudges are on, but the test did not go through. Try “Send a test”.');
        return true;
      } catch { toast('Could not turn on nudges. Check your connection and try again.'); return false; }
      finally { busy = false; draw(); }
    },
    async off() {
      try {
        const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
        if (sub) { await call({ do: 'off', endpoint: sub.endpoint }); await sub.unsubscribe(); }
        flag(false); toast('Nudges are off on this device');
      } catch { toast('Could not turn off nudges. Check your connection and try again.'); }
      draw();
    },
    async test() {
      try { const sub = await subscribe(), { sent } = await call({ do: 'test', endpoint: sub.endpoint }); toast(sent ? 'Sent. It should show up in a few seconds.' : 'The test did not go through. Try again in a minute.'); }
      catch { toast('Could not send a test. Check your connection and try again.'); }
    },
  };
};
