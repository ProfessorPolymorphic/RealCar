# First duel balance measurements

## Method

The headless runner places one `Pursuit` driver in each car and runs complete 90-second duels in the open yard. It covers fixed and pivot mounts, puts the Bruiser on each side, and swaps the original starting positions. Each of the eight combinations uses the same 20 deterministic seeds. A seeded integer generator shifts each start by up to 3 m sideways, 2 m along the yard and 0.16 radians in heading. Swapped rows exchange the same two starts. No random or clock input affects a round.

The runner counts wins by preset and starting side, draws, knockout times, and reported hits by armor face. Median knockout time includes knockouts only. Armor-face counts include every hit, whether armor absorbed it or it damaged integrity.

Run from the repository root:

```sh
npm run balance
```

## Measurements

Measured with the duel game code at commit `c9380fbcb0a2dd46adc3c197f6f0f0eaff1fd8bf`; the report harness was added on top of that revision. Two consecutive runs printed identical results.

| Mount | Bruiser side | Starts | Rounds | Bruiser wins | Flanker wins | Draws | Side 0 wins | Side 1 wins | Median KO (s) | Front hits | Rear hits | Left hits | Right hits |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| fixed | 0 | original | 20 | 20 | 0 | 0 | 20 | 0 | 7.33 | 1200 | 0 | 0 | 0 |
| fixed | 0 | swapped | 20 | 20 | 0 | 0 | 20 | 0 | 7.33 | 1235 | 0 | 1 | 0 |
| fixed | 1 | original | 20 | 20 | 0 | 0 | 0 | 20 | 7.33 | 1235 | 0 | 1 | 0 |
| fixed | 1 | swapped | 20 | 20 | 0 | 0 | 0 | 20 | 7.33 | 1199 | 0 | 0 | 0 |
| pivot | 0 | original | 20 | 20 | 0 | 0 | 20 | 0 | 7.18 | 1227 | 0 | 0 | 0 |
| pivot | 0 | swapped | 20 | 20 | 0 | 0 | 20 | 0 | 7.18 | 1231 | 0 | 0 | 0 |
| pivot | 1 | original | 20 | 20 | 0 | 0 | 0 | 20 | 7.18 | 1231 | 0 | 0 | 0 |
| pivot | 1 | swapped | 20 | 20 | 0 | 0 | 0 | 20 | 7.18 | 1225 | 0 | 0 | 0 |

## Observations

- The Bruiser won all 160 rounds. Swapping its side and starting position did not change that outcome. Exchanging both the side and the start puts the cars back in the same places, so the 160 rounds cover 80 distinct layouts. The matching rows show that side order has almost no effect.
- Pivot and fixed mounts had similar results: every round ended in a knockout, with medians of 7.33 seconds for the fixed mount and 7.18 for the pivot.
- Frontal hits dominated every combination. Only two non-frontal hits occurred across all 160 rounds, so these starts did not exercise side or rear armor meaningfully.

These are AI-against-AI results with one simple pursuit policy and do **not** show how people will play. They are not a substitute for the proposed human playtest, and they do not by themselves justify a balance change.
