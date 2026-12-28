// GRV8 moved from esch.nyc/grv8 to music.esch.nyc. A browser keeps songs per web address, so only this
// page can still read what was saved here. It never deletes or changes any of it.
(() => {
  const HOME = 'https://music.esch.nyc';
  const KEYS = ['grv8.project.v1', 'grv8.sets.v1', 'grv8.songs.v1', 'grv8.songkits.v1', 'grv8.versions.v1', 'grv8.presets.v1', 'grv8.kits.v1',
    'grv8.unsaved.v1', 'grv8.place.v1', 'grv8.mode.v1', 'grv8.midiout.v1', 'grv8.strips.v1', 'grv8.live',
    'grv8.deleted.v1', 'grv8.editlock.v1', 'grv8.volume.v1']; // MOVE_KEYS in web/src/model/move.js
  const LINK_MAX = 1e6; // characters; browsers cut off or refuse much longer links

  const there = HOME + location.pathname.replace(/^\/grv8/, '') + location.search + location.hash;
  const get = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const read = (key) => { try { return JSON.parse(get(key)) ?? {}; } catch { return {}; } };
  const size = (x) => (x && typeof x === 'object' ? Object.keys(x).length : 0);

  const sets = read('grv8.sets.v1');
  const songs = size(read('grv8.songs.v1').list) + size(read('grv8.versions.v1')) + (get('grv8.unsaved.v1') ? 1 : 0);
  const count = [
    [songs, 'song'],
    [size(sets.own) + size(sets.edited), 'set'],
    [size(read('grv8.kits.v1')) + size(read('grv8.songkits.v1')), 'kit'],
    [Object.values(read('grv8.presets.v1')).reduce((n, list) => n + size(list), 0), 'preset'],
  ].filter(([n]) => n).map(([n, what]) => `${n} ${what}${n > 1 ? 's' : ''}`);
  const app = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

  if (!count.length && !app) { location.replace(there); return; }

  const move = JSON.stringify({ grv8move: 1, from: location.host, data: Object.fromEntries(KEYS.map((k) => [k, get(k)]).filter(([, v]) => v != null)) });

  async function link() {
    const zipped = new Blob([move]).stream().pipeThrough(new CompressionStream('gzip'));
    const bytes = new Uint8Array(await new Response(zipped).arrayBuffer());
    let text = '';
    for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return `${HOME}/#move=${btoa(text).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')}`;
  }

  async function save() {
    const file = new File([move], 'my-songs.grv8.json', { type: 'application/json' });
    // a Home Screen app has no downloads: the share sheet has Save to Files
    if (app && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }

  addEventListener('DOMContentLoaded', () => {
    const $ = (id) => document.getElementById(id);
    document.documentElement.classList.add(app ? 'app' : 'browser', count.length ? 'songs' : 'none');
    $('what').textContent = count.join(', ').replace(/, ([^,]*)$/, ' and $1');
    for (const a of document.querySelectorAll('a.there')) a.href = there;
    for (const b of document.querySelectorAll('button.save')) b.addEventListener('click', save);
    $('move').addEventListener('click', async () => {
      const url = await link().catch(() => null);
      if (url && url.length <= LINK_MAX) location.href = url;
      else $('big').hidden = false;
    });
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/grv8/sw.js').catch(() => {});
})();
