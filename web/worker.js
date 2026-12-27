// Runs one program, then gets thrown away. The interpreter never yields, so the
// page stops an endless loop by terminating this worker (see app.js).
importScripts("mod.js");

const FLUSH_MS = 50;
const MAX_CHARS = 200000;

let pending = [];
let lastFlush = 0;
let written = 0;

function flush() {
	if (pending.length) postMessage({ type: "output", entries: pending });
	pending = [];
	lastFlush = performance.now();
}

function write(kind, text) {
	if (written > MAX_CHARS) return; // the page is already terminating us
	written += text.length + 1;
	pending.push({ kind, text });
	if (written > MAX_CHARS) {
		flush();
		postMessage({ type: "limit" });
	} else if (performance.now() - lastFlush > FLUSH_MS) {
		flush();
	}
}

const ready = createMod({
	print: (text) => write("print", text),
	printErr: (text) => write("error", text),
	report: write,
});

ready.then(
	() => postMessage({ type: "ready" }),
	(error) => postMessage({ type: "loadfailed", message: String(error) })
);

onmessage = async ({ data }) => {
	const mod = await ready;
	const start = performance.now();
	let crash = null;
	try {
		mod.ccall("run_source", null, ["string"], [data]);
	} catch (error) {
		// Firefox reports too much recursion as an InternalError.
		const recursion = error instanceof RangeError || /recursion|call stack/i.test(String(error));
		crash = recursion ? "recursion" : "crash";
	}
	flush();
	postMessage({ type: "done", crash, ms: performance.now() - start });
};
