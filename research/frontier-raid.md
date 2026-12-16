# Is it ever worth letting a raid through?

Replay with `node --test tests/frontier-raid.test.js`. Seed 42, resident AI active, three new colonies earning their sites through the yard. The replay uses server orders and simulated seconds, with no world edits. The players know the controls and act quickly. This does not test human reaction times.

Mill pond teaches Root and raids Rose gate at second 0. Rose counters at 10. At 18, Mill has four guards. Its home view shows a raid in three seconds. If East bank left at 15, it also shows a claim in nine seconds. If East waits until 30, its intent is still hidden. Rose sends another claim at 75 if able.

|Mill's response at 18|East leaves at 15|East leaves at 30|
|---|---|---|
|Stay home|Holds at 27 with two guards, falls at 86|Falls at 86|
|Send a worker for the nearby seed|Falls at 27|Holds at 86 with one guard and 19 stock|
|Raid Rose again|Falls at 27|Falls at 42|
|Lead a Root trip, choose Root home at 19|Falls at 27|Holds at 86 with two guards and 16 stock|

Four defenders repel the raid at 21, lose two guards and trigger a siege. Taught Root spends six stock to bring five guards, leaving seven until East attacks. After the claim only two remain. Relief is unavailable until 96. Sending the seed worker lets Rose steal five stock but avoids the siege. If East waits, the worker returns and recruitment continues. Root then responds to East instead.

Holding buys 59 seconds against the early claim. No tested line keeps Mill through both early and follow-up claims. Counter-raiding denies Rose a follow-up in both runs but still gives East the nest. The absence of an incoming claim never guarantees safety.
