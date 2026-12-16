# Whose daughter is Worker 11?

A new queen does not replace the workforce. Open **Lineage** at a nest you control. Look under **Current family** for the size odds of eggs laid now and the workers still here who emerged from this generation's brood. The small and large resident lists include all families. Expand **Family record** to compare the queen and sire codes with each worker's own. In **Workers** you can check her inherited traits and where she came from.

## One immigrant before the first daughter

In the [turnover trial](field-turnover.md), Oak Hollow had changed queens. At campaign second 3843 its queen carried 1111 and 1001. Her only sire carried 1101. That family had a 75% chance of producing a large worker from the simulated size genes and a 25% chance of producing an ordinary one.

The old record showed a single worker with size genes. Worker 11 carried 0011 and 1110. Her paternal set could not have come from the listed sire. She was born at Rose Garden as Worker 03. Her generation number happened to match the new Oak queen's. No worker in the nest had emerged from the new queen's eggs yet.

At 4248, two daughters of the new family had appeared. Workers 17 and 18 each carried 1011 and 1101. Both could lift a beetle alone. By 5508, I counted eight large residents under the next queen. Her 1101 / 1101 and her sire's 1001 produce only ordinary workers through inheritance. The eight large workers all came from the preceding family. Even the most recent adult, Worker 26, came from an earlier egg.

## Follow a worker to decide who takes the next post

Select a number in **Family record** to open that worker’s inspection. A row can list several workers when all the displayed details agree. Each number opens its own history and job controls. Use **Follow** to leave an automatic worker on duty and see what she does in the yard.

At 3910, Oak 01 had just died. Her Carrier post looked vacant until I checked 11. The immigrant was bringing sugar back on Auto, with 15 loads already stored. Following her kept the post covered. Taking control of her would open it up for the next daughter under **Replace specialists**.

The same carrier appeared in the archive at 5508 with 29 deliveries and 2,108 seconds of field work. I backed Oak again from the Willow Creek Atlas, checked 11 under her new queen and reloaded. Rewinding to 3910 restored the earlier count and 1,584 seconds of field work. Her Rose number, Oak number, original identity, inherited traits and simulated lifespan matched throughout.

I opened the earlier record again and chose **#11 → Follow**. Her status read **AUTO · CARRIER**. The yard showed her at Oak’s entrance with sugar. After she unloaded, I clicked her status. Her history now listed 16 deliveries and she was waiting for 04 to finish another trip. She still covered the Carrier post.

## Who counts?

* A newborn after a queen change or a population projection must come from an egg laid after the change. A pupa already developing can emerge later and still belong to an earlier family.
* An arriving worker keeps her source. A returning local uses her original number to identify her cohort. A visiting worker is absent from the resident list. The panel labels missing evidence as unconfirmed.
* A worker present when a branch was founded is a founding adult. When the player follows the queen, the first worker actually emerges in the new nest. In three otherwise identical Rose Garden trials, its first three births were numbered 01, 02 and either 03, 04 or 06 as I invited zero, one or three workers.
* A leafcutter raised on two meals can grow large even with genes for a small build. Feeding her never changes either inherited code. An unscored worker can still have a recorded job, birth generation and feeding history.

The [four-locus size model](first-family.md) and the compressed projection are game rules. The recorded genes and maternal and paternal labels apply to the simulation. Appearance alone does not establish real ant parentage.

## Replay

Run `node --test tests/family-record.test.js` to exercise succession and projection in the four playable species, plus migration, return and two-meal growth. For the historical comparison, use the version 7 archives from [the two-sister experiment](cohort-field.md#replay). The optional last argument uses the guided Rose Garden replay.

```sh
node tests/release-opportunity.js /tmp/rose --ready
node tests/clutch-cost.js /tmp/rose --rose
node tests/native-arrival.js /tmp/rose shade
node tests/family-record.js /tmp/creek /tmp/rose
```

The browser comparison uses the Carrier checkpoint and the later Creek archive. It follows the worker at 1024 × 768 and checks the later family at 1280 × 800.

```sh
node tests/field-turnover.js /tmp/creek early 100 carrier
node build.js
python3 tests/family-record.py /tmp/creek --screenshots /tmp/creek/family
```

These trials check visible records against workers in restored synthetic campaigns. Newer simulation rules can change the result of playing from the beginning. Human understanding of the record remains unmeasured.
