// One mixer outside Godot's audio worklet. Safari can unlock it on a trusted tap.
(() => {
    let context;
    let resuming;
    const statuses = new Map();
    const buffers = new Map();
    const channels = new Map();
    const revisions = new Map();
    const activationEvents = ["pointerdown", "pointerup", "touchend", "keydown", "click"];
    const unlock = (event) => {
        if (!event.isTrusted) return;
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        try {
            if (!context) context = new Audio();
            // A previous event may have tried to resume without user activation.
            // A new trusted gesture must be allowed to retry that request.
            if (context.state !== "running") resuming = context.resume().catch(() => {});
        } catch (error) {
            console.warn("RideWala audio initialization:", error);
        }
    };
    for (const event of activationEvents) window.addEventListener(event, unlock, {capture: true, passive: true});

    function stop(channel) {
        revisions.set(channel, (revisions.get(channel) || 0) + 1);
        const source = channels.get(channel);
        channels.delete(channel);
        if (source) source.stop();
        statuses.delete(channel);
    }

    function play(name, channel, level) {
        if (!/^[a-zA-Z0-9_/-]+$/.test(name)) return;
        stop(channel);
        if (level <= 0) {
            statuses.set(channel, "muted");
            return;
        }
        if (!context || !resuming && context.state !== "running") {
            statuses.set(channel, "blocked");
            return;
        }
        statuses.set(channel, "loading");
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
            if (revisions.get(channel) !== revision) return;
            if (context.state !== "running") {
                statuses.set(channel, "blocked");
                return;
            }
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
            statuses.set(channel, "playing");
        }).catch(error => {
            if (revisions.get(channel) === revision) statuses.set(channel, "error");
            console.warn("RideWala meme audio:", error);
        });
    }

    window.RideWalaMemeAudio = {play, stop, status: channel => statuses.get(channel) || "blocked"};
})();
