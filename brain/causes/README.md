# Causes: hints for the brain

Common physical root causes and the topics (symptoms) each one can explain. They are hints and examples, not an allow-list: the brain may reason towards a cause that is not here, and the keyword path (no model key) uses only these.

Naming rule: a cause names a physical thing and its state ("Sewer burst"). Never an act, an actor, a reason or a disease, and never a word about vandalism, theft, illegality, corruption, mismanagement, funding, a party or an official. `test/causes.test.ts` checks every file against the banned list in `lib/cause-core.ts`.

Each file also carries chiShona and isiNdebele drafts (`thing_sn`, `state_sn`, `thing_nd`, `state_nd` and the "How to check (sn)" and "(nd)" sections), in the register of the glossary in `docs/i18n/README.md`. They are machine drafts awaiting native review (`docs/i18n/review-sn.md`, `review-nd.md`). `test/i18n.test.ts` fails when a type lacks one.

`health_risk: yes` only on the types a person has reviewed as a direct health risk: sewer blocked, sewer burst, water main burst and a water pump station without power (round 3, L2). `lib/cause-core.ts` HEALTH_REVIEWED holds the same list and the tag shows only for these.
