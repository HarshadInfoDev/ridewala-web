
(() => {
  const assets = {"index.pck": {"type": "application/octet-stream", "size": 196507760, "parts": ["pck-00-c080f5c58bd2b3e5.bin", "pck-01-9c04e15847b93d6d.bin", "pck-02-701d8ff650150d04.bin", "pck-03-9cbb788041f307dd.bin", "pck-04-3af8853af2913ead.bin", "pck-05-f1360bb75d69823a.bin", "pck-06-546892ab5ebca801.bin", "pck-07-e4b60256987aced4.bin", "pck-08-c685ef5b69eace59.bin", "pck-09-f7cc57f1f250fdc3.bin"]}, "index.wasm": {"type": "application/wasm", "size": 32012415, "parts": ["wasm-00-b94fd2b0c2dbeab0.bin", "wasm-01-6078ca09df4707ee.bin"]}};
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
