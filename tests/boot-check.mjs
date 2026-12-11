const base = process.env.MC_BASE || "http://127.0.0.1:3000";
const page = await (await fetch(base + "/")).text();
if (!page.includes("MotionCraft")) throw new Error("title not found");
const idx = await (await fetch(base + "/effect-index.json")).json();
console.log("indexed effects:", Object.keys(idx).length);
console.log("boot-check PASSED");
