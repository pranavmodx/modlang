const $ = (id) => document.getElementById(id);
const source = $("source"), highlight = $("highlight"), gutter = $("gutter");
const output = $("output"), status = $("status"), runButton = $("run");
const examples = $("examples"), shareButton = $("share");

const DRAFT_KEY = "mod-playground-draft";

// ---------- Editor ----------

const TOKENS = new RegExp([
	/(?<string>"[^"]*"?)/,
	/(?<number>\d+)/,
	/(?<keyword>\b(?:let|def|return|if|else|while)\b)/,
	/(?<constant>\b(?:true|false)\b)/,
	/(?<type>\b(?:int|str|hashset|stack|queue|deque|max_heap|min_heap)\b)/,
	/(?<builtin>\b(?:print|type|len|size|push|push_front|push_back|pop|pop_front|pop_back|insert|remove|find)\b(?=\s*\())/,
	/[A-Za-z_]+/,
].map((r) => r.source).join("|"), "g");

function escapeHtml(text) {
	return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function render() {
	const code = source.value;
	let html = "", last = 0;
	for (const match of code.matchAll(TOKENS)) {
		const kind = Object.keys(match.groups).find((name) => match.groups[name] !== undefined);
		if (!kind) continue;
		html += escapeHtml(code.slice(last, match.index));
		html += `<span class="tok-${kind}">${escapeHtml(match[0])}</span>`;
		last = match.index + match[0].length;
	}
	// The extra newline keeps the last line's height when it is empty.
	highlight.innerHTML = html + escapeHtml(code.slice(last)) + "\n";
	const lines = code.split("\n").length;
	gutter.textContent = Array.from({ length: lines }, (_, i) => i + 1).join("\n");
	syncScroll();
}

function syncScroll() {
	highlight.style.transform = `translate(${-source.scrollLeft}px, ${-source.scrollTop}px)`;
	gutter.style.transform = `translateY(${-source.scrollTop}px)`;
}

function setCode(code) {
	source.value = code;
	source.scrollTop = source.scrollLeft = 0;
	render();
}

function saveDraft() {
	try { localStorage.setItem(DRAFT_KEY, source.value); } catch { /* storage is blocked */ }
}

function loadDraft() {
	try { return localStorage.getItem(DRAFT_KEY); } catch { return null; }
}

// Escape, then Tab, leaves the editor for people navigating by keyboard.
let tabLeaves = false;

source.addEventListener("input", () => { render(); saveDraft(); });
source.addEventListener("scroll", syncScroll);
source.addEventListener("blur", () => { tabLeaves = false; });
source.addEventListener("keydown", (event) => {
	if (event.key === "Tab" && !event.shiftKey && !tabLeaves) {
		event.preventDefault();
		document.execCommand("insertText", false, "\t"); // keeps undo working
	}
	if (event.key !== "Shift") tabLeaves = event.key === "Escape";
});

// ---------- Running ----------

const NOTES = {
	recursion: "Stopped: the program recursed too deeply.",
	crash: "The interpreter crashed on this program. That is a bug in Mod, or it ran out of memory.",
	limit: "Stopped: the program printed too much output.",
	stopped: "Stopped.",
	loadfailed: "Couldn't load the interpreter. Check your connection and reload the page.",
};

let worker = null;
let running = false;

// A worker is loaded ahead of time so that Run responds at once.
function prepareWorker() {
	worker = new Worker("worker.js");
	worker.onmessage = ({ data }) => {
		if (data.type === "output") append(data.entries);
		else if (data.type === "limit") finish("limit");
		else if (data.type === "loadfailed") finish("loadfailed");
		else if (data.type === "done") finish(data.crash, data.ms);
	};
	worker.onerror = () => finish("loadfailed");
}

function append(entries) {
	const atEnd = output.scrollHeight - output.scrollTop - output.clientHeight < 40;
	const fragment = document.createDocumentFragment();
	for (const { kind, text } of entries) {
		const line = document.createElement("div");
		line.className = `line ${kind}`;
		line.textContent = text;
		fragment.append(line);
	}
	output.append(fragment);
	if (atEnd) output.scrollTop = output.scrollHeight;
}

function run() {
	if (running) return;
	if (!worker) prepareWorker();
	running = true;
	output.replaceChildren();
	status.textContent = "Running…";
	runButton.textContent = "Stop";
	runButton.classList.add("stop");
	worker.postMessage(source.value);
}

function finish(problem, ms) {
	worker.terminate();
	worker = null;
	if (problem) append([{ kind: "note", text: NOTES[problem] }]);
	if (running) {
		if (!output.childElementCount) append([{ kind: "note", text: "The program finished without printing anything." }]);
		status.textContent = ms === undefined || problem ? "" : `Finished in ${ms < 1 ? "under 1" : Math.round(ms)} ms`;
	}
	running = false;
	runButton.textContent = "Run";
	runButton.classList.remove("stop");
	if (problem !== "loadfailed") prepareWorker();
}

runButton.addEventListener("click", () => (running ? finish("stopped") : run()));

document.addEventListener("keydown", (event) => {
	if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
		event.preventDefault();
		run();
	}
});

// ---------- Examples and sharing ----------

for (const name of Object.keys(EXAMPLES)) examples.add(new Option(name, name));

examples.addEventListener("change", () => {
	setCode(EXAMPLES[examples.value]);
	examples.value = "";
	history.replaceState(null, "", location.pathname);
	saveDraft();
	if (running) finish("stopped");
	run();
});

// The program travels in the part of the link after #, which browsers don't send to the server.
function encode(code) {
	const bytes = new TextEncoder().encode(code);
	const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join("");
	return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decode(text) {
	const binary = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
	return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
}

function codeFromLink() {
	const match = location.hash.match(/^#code=(.*)$/);
	if (!match) return null;
	try { return decode(match[1]); } catch { return null; }
}

shareButton.addEventListener("click", async () => {
	history.replaceState(null, "", "#code=" + encode(source.value));
	try {
		await navigator.clipboard.writeText(location.href);
		shareButton.textContent = "Link copied";
	} catch {
		shareButton.textContent = "Link is in the address bar";
	}
	setTimeout(() => { shareButton.textContent = "Share"; }, 2000);
});

window.addEventListener("hashchange", () => {
	const code = codeFromLink();
	if (code !== null) setCode(code);
});

$("shortcut").textContent = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ Enter" : "Ctrl Enter";
setCode(codeFromLink() ?? loadDraft() ?? EXAMPLES["Functions and closures"]);
prepareWorker();
