// One mixer outside Godot's audio worklet. Safari can unlock it on a trusted tap.
(() => {
    let context;
    let resuming;
    const buffers = new Map();
    const channels = new Map();
    const revisions = new Map();
    const activationEvents = ["pointerup", "touchend", "keydown", "click"];
    const unlock = (event) => {
        if (!event.isTrusted) return;
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!context && Audio) context = new Audio();
        if (context && context.state !== "running") {
            if (!resuming) {
                resuming = context.resume().catch(() => {}).finally(() => { resuming = undefined; });
            }
        }
    };
    for (const event of activationEvents) window.addEventListener(event, unlock, {capture: true, passive: true});

    function stop(channel) {
        revisions.set(channel, (revisions.get(channel) || 0) + 1);
        const source = channels.get(channel);
        channels.delete(channel);
        if (source) source.stop();
    }

    function play(name, channel, level) {
        if (!context || (context.state !== "running" && !resuming) || !/^[a-zA-Z0-9_/-]+$/.test(name) || level <= 0) return;
        stop(channel);
        const revision = revisions.get(channel);
        let loaded = buffers.get(name);
        if (!loaded) {
            loaded = fetch(new URL("meme-audio/" + name + ".mp3", document.baseURI))
                .then(response => {
                    if (!response.ok) throw new Error("Meme audio HTTP " + response.status);
                    return response.arrayBuffer();
                })
                .then(bytes => context.decodeAudioData(bytes))
                .catch(error => {
                    buffers.delete(name);
                    throw error;
                });
            buffers.set(name, loaded);
            if (buffers.size > 24) buffers.delete(buffers.keys().next().value);
        }
        Promise.all([loaded, resuming]).then(([buffer]) => {
            if (revisions.get(channel) !== revision || context.state !== "running") return;
            const source = context.createBufferSource();
            const gain = context.createGain();
            source.buffer = buffer;
            gain.gain.value = Math.min(1, level);
            source.connect(gain).connect(context.destination);
            source.onended = () => {
                if (channels.get(channel) === source) channels.delete(channel);
                source.disconnect();
                gain.disconnect();
            };
            channels.set(channel, source);
            source.start();
        }).catch(error => console.warn("RideWala meme audio:", error));
    }

    window.RideWalaMemeAudio = {play, stop};
})();
