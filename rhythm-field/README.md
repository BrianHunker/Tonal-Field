# Rhythm Field

The DrumGenius catalogue (Mauro Battisti, Projazz Lab) as a learning sequence, one step at a time.
Each step shows a loop three ways, all drawn from the same pulse data, with a sampled kit:

- **Standard notation**, rendered live with VexFlow (`vendor/`, MIT).
- **Pulseblock**: Brian's multivoiced pulse-grid notation, pitched voices above atonal ones.
- **Rings**: one concentric ring per voice, one revolution per loop, with a time wipe.

`steps.js` holds the sequence. Steps are added in order as each one is learned; a step is one
entry in `RF.STEPS` (meter, pulse, grouping, bars, tempo, and the hits as
`[voice, bar, pulse, velocity]`, counting from 1). Samples: `samples/CREDITS.md`.
