// The two things that need the browser's help: saving a file and listening.
const Device = (() => {
  async function save(name, text) {
    const file = new File([text], name, { type: 'application/json' });
    // An installed iPhone app cannot download, so it offers the share sheet instead.
    if (navigator.standalone && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; throw e; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    return true;
  }

  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  let live = null;
  const mic = Speech ? {
    onFinal() {}, onStop() {},
    // Resolves once it is listening.
    start: () => new Promise((ok, no) => {
      live = new Speech(); live.lang = navigator.language; live.interimResults = false;
      live.onstart = ok;
      live.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) mic.onFinal(e.results[i][0].transcript); };
      live.onerror = e => no({ code: /not-allowed/.test(e.error) ? 'not_granted' : e.error });
      live.onend = () => { live = null; mic.onStop(); };
      live.start();
    }),
    stop() { live?.stop(); },
  } : null;
  return { save, mic };
})();
