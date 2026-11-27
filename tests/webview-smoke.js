// SPDX-License-Identifier: BSD-3-Clause
(async () => {
  const $ = id => document.getElementById(id);
  const invoke = window.__TAURI_INTERNALS__.invoke;
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  async function waitFor(check, message) {
    const deadline = performance.now() + 15000;
    while (!check()) {
      if (performance.now() > deadline) throw Error(message + ' · ' + $('status')?.textContent);
      await sleep(25);
    }
  }
  try {
    await waitFor(() => $('filesToggle')?.disabled === false, 'Files did not initialize');
    if (!$('codeFile').querySelector('option[value="/examples/live-round.js"]')) throw Error('Missing live-round example');
    const read = AnalyserNode.prototype.getFloatTimeDomainData;
    let peak = 0;
    AnalyserNode.prototype.getFloatTimeDomainData = function(samples) {
      read.call(this, samples);
      for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
    };
    // Render PCM first so FM release tails cannot satisfy the PCM check.
    for (const [name, source] of [
      ['MSM6295', 'oki.play(0, 0, 2); await sleep(0.5);'],
      ['YM2151', "opm.noteOn(0, 'C4'); await sleep(0.5); opm.keyOff(0);"],
    ]) {
      peak = 0;
      $('editor').value = source;
      $('run').click();
      await waitFor(() => peak > 0.001, name + ' produced no signal');
      await waitFor(() => $('status').textContent === 'Finished', name + ' worker did not finish');
    }
    await invoke('smoke_result', {error:null});
  } catch (error) {
    await invoke('smoke_result', {error:String(error)});
  }
})();
