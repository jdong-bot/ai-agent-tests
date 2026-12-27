/* Tries to charge a customer twice: 10,000 random runs against each way of protecting them.
   A run that charged twice for one order and missed another counts as charged twice. node twice/test.mjs */
import { guards, play, luck, shorten } from "./sim.js";
const EVENT = {
  pay: "pay",
  tap: "tap Pay again",
  cut: "lose signal",
  crash: "the shop crashes",
  more: "order another",
  go: "the shop does its next step",
};
for (const g of guards) {
  const kinds = {};
  let bad = 0,
    story = null;
  for (let s = 1; s <= 10000; s++) {
    const r = play(g.id, luck(s));
    if (!r.wrong) continue;
    bad++;
    kinds[r.wrong] = (kinds[r.wrong] || 0) + 1;
    if (bad < 300) {
      const e = shorten(g.id, luck(s));
      if (!story || e.length < story.length) story = e;
    }
  }
  console.log(
    `${g.name}: ${bad.toLocaleString("en-AU")} of 10,000 went wrong${
      bad
        ? ` (${Object.entries(kinds)
            .map(
              ([k, n]) =>
                `${n.toLocaleString("en-AU")} ${k === "twice" ? "charged twice" : "never charged"}`,
            )
            .join(", ")})`
        : ""
    }`,
  );
  if (story)
    console.log(
      `  shortest found: ${story.map((e) => EVENT[e[0]] || e.join("")).join(", then ")}`,
    );
  /* the last one is supposed to hold */
  if (g.id === "both" && bad) process.exitCode = 1;
}
