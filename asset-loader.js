
(() => {
  const assets = {"index.pck": {"type": "application/octet-stream", "size": 196516112, "parts": ["pck-00-91e0ae07586ce3e1.bin", "pck-01-e0bc59a0a954b9d8.bin", "pck-02-0657e442608ca65d.bin", "pck-03-5ce4896a56e9e714.bin", "pck-04-6782bb6070df8122.bin", "pck-05-9f2b46751f571e3e.bin", "pck-06-ae3472e3665ec0b4.bin", "pck-07-b50b2d08df93408c.bin", "pck-08-747ba94f93b528fa.bin", "pck-09-e4bdf3c175a278a9.bin"]}, "index.wasm": {"type": "application/wasm", "size": 32012415, "parts": ["wasm-00-b94fd2b0c2dbeab0.bin", "wasm-01-6078ca09df4707ee.bin"]}};
  const nativeFetch = window.fetch.bind(window);
  window.fetch = async (resource, options) => {
    const href = typeof resource === 'string' ? resource : resource.url || resource.href;
    const url = new URL(href, location.href);
    const name = url.pathname.split('/').pop();
    const asset = url.origin === location.origin ? assets[name] : null;
    if (!asset) return nativeFetch(resource, options);
    let next = 0;
    let reader;
    const body = new ReadableStream({
      async pull(stream) {
        for (;;) {
          if (!reader) {
            if (next === asset.parts.length) {
              stream.close();
              return;
            }
            const part = await nativeFetch(new URL(asset.parts[next++], url), options);
            if (!part.ok || !part.body) throw new Error('Game asset download failed (' + part.status + ')');
            reader = part.body.getReader();
          }
          const result = await reader.read();
          if (!result.done) {
            stream.enqueue(result.value);
            return;
          }
          reader.releaseLock();
          reader = null;
        }
      },
      cancel(reason) {
        return reader?.cancel(reason);
      }
    });
    return new Response(body, {
      headers: { 'Content-Type': asset.type, 'Content-Length': String(asset.size) }
    });
  };
})();
