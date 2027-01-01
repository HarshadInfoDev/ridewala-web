
(() => {
  const assets = {"index.pck": {"type": "application/octet-stream", "size": 196518768, "parts": ["pck-00-b03c8549dea2e6d4.bin", "pck-01-b4a56726da1e75c4.bin", "pck-02-49221e7b6e1d0992.bin", "pck-03-994506ffb28c3495.bin", "pck-04-d7187f361beb8c24.bin", "pck-05-207340e65bdeb15c.bin", "pck-06-9e1116c0ce95ca21.bin", "pck-07-859a4311e5124958.bin", "pck-08-a07b05a441d0b96d.bin", "pck-09-2c0b123148f7b0e1.bin"]}, "index.wasm": {"type": "application/wasm", "size": 32012415, "parts": ["wasm-00-b94fd2b0c2dbeab0.bin", "wasm-01-6078ca09df4707ee.bin"]}};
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
