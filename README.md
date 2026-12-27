# AI agent tests

Three small tests about working with AI agents, with the code, the prompts and every raw result. You can play with all three on [jdong.dev/engineering](https://jdong.dev/engineering).

| Question | What happened | Read about it |
| --- | --- | --- |
| How many AI agents is too many? | On sixteen separate tasks, 16 agents took 16 seconds and one took 88. On sixteen changes to the same function, 16 agents took 115 seconds and one took 41. | [Post](https://jdong.dev/blogs/how-many-ai-agents-is-too-many) · [`swarm/`](swarm) |
| Can one AI teach another a business's rules? | A front-desk AI went from 169 to 328 right out of 360 on messages the teacher never saw. Only its instructions changed. | [Post](https://jdong.dev/blogs/teaching-an-ai-your-house-rules) · [`desk/`](desk) |
| Can you charge a customer twice? | Four common ways of stopping it broke somewhere in 10,000 random runs. Giving the bank the order number held every time. | [Post](https://jdong.dev/blogs/how-to-stop-charging-customers-twice) · [`twice/`](twice) |

The times are the middle run of five.

## Check my sums

Use Node 22.13 or newer. There's nothing to install, and these two cost nothing.

```sh
node twice/test.mjs
node sums.mjs
```

The first tries to charge a customer twice, 10,000 times for each way of stopping it. The second reads the raw results and rebuilds [`agent-race.csv`](downloads/agent-race.csv) and [`house-rules.json`](downloads/house-rules.json), the two files you can download from the posts.

## Run them again

The other two tests call Claude through the [Claude Code](https://claude.com/claude-code) command line, so they use your plan or your API credit. Mine came to about US$11 at list prices, for everything. Your numbers will differ from mine, because the models don't give the same answer every time and their speed depends on how busy they are.

Run these from the top folder. The race runs in its own work folder, and leaves my results alone.

```sh
# one team, once: the job, how many agents, a run number, a folder to work in, a folder for the result
mkdir -p /tmp/race results/again
node swarm/run.mjs apart 4 1 /tmp/race results/again

# every team, five times, in a shuffled order
bash swarm/all.sh

# one agent against eight, with a bigger model
bash swarm/bigger.sh

# teach the front desk, with a different split of the messages each time
node desk/climb.mjs 1 results/again-climb-1.json
```

`apart` is the sixteen separate tasks and `tangled` is the one shared function. `lead8` in place of a number is eight agents and a planner.

`desk/after.mjs`, `desk/gap.mjs` and `desk/wrong.mjs` start from `results/climb-1.json` to `climb-3.json` and write over their own results. `after.mjs` skips any part it already has an answer for, so delete `results/after.json` first if you want it all again. Git has the originals.

The agents write code and run a check script on it. Claude Code is told to allow file edits and that one script, and the hidden tests run with Node's file permissions on. It's still code an AI wrote, though. Use a machine you're happy to do that on.

## What's here

- `ask.mjs` calls Claude with none of your own settings, tools or memory loaded.
- `swarm/jobs.mjs` has the 32 tasks and their hidden tests. `run.mjs` does one run from start to finish, and `judge.mjs` marks it.
- `desk/cases.mjs` has the 72 messages and the right answers. `rig.mjs` marks an answer, `climb.mjs` does the teaching, `after.mjs` measures again and crosses lines out, `wrong.mjs` chases the wrong number, and `gap.mjs` asks about a situation no message covers.
- `twice/sim.js` is the shop, the phone and the bank.
- `results/` has every run. `results/pilot/` is seven early ones I used to get the race working, and they aren't in any of the numbers.

## Where it falls short

- Each race is five runs on two small jobs. The two jobs differ in more than whether the pieces touch, so this shows what happened on these and doesn't prove why.
- Three of the 64 hidden tests for the shared function repeated an example the agents could read. `sums.mjs` leaves them out. No team had failed one.
- I made up the plumber, the rules and the messages. The hidden messages test the same twelve rules as the practice ones, so they don't show how the AI would cope with a new kind.
- The happiness score in `wrong.mjs` is one AI's guess. I haven't checked it against people.
- The checkout is a small model. Its bank charges and remembers in one step and never forgets a number.

The race used Claude Haiku 5.5 at medium effort, and Sonnet 5.5 for `bigger.sh`. The front desk was Haiku 5.5 at low effort, and its teacher was Opus 5.5 at medium. All of it ran on 28 December 2026.

Made by [Jackson Dong](https://jdong.dev) in Sydney. [MIT licence](LICENSE).
