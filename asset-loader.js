
(() => {
  const assets = {"index.pck": {"type": "application/octet-stream", "size": 196035236, "parts": ["pck-00-62287c8e617f2d6f.bin", "pck-01-2a6f350a0ea6d5d6.bin", "pck-02-5f18b74183b4720c.bin", "pck-03-0d8074f01e343011.bin", "pck-04-96112f79d6298fd3.bin", "pck-05-2301216680d94b18.bin", "pck-06-601964a283f53d15.bin", "pck-07-9a518f66672654a7.bin", "pck-08-7f351c277a528b4b.bin", "pck-09-ad2e0441fa377c20.bin"]}, "index.wasm": {"type": "application/wasm", "size": 32012415, "parts": ["wasm-00-b94fd2b0c2dbeab0.bin", "wasm-01-6078ca09df4707ee.bin"]}};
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
