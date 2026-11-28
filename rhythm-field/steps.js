/* Rhythm Field — the learning sequence, one step at a time.
   © Brian Hunker 2026 · GablesGuitar.com/tonal-field

   Each step is one DrumGenius loop, transcribed pulse by pulse from Mauro Battisti's
   score (Projazz Lab). Steps are added in order as each one is learned.

   A loop:
     meter      [beats, unit]            e.g. [2,4]
     pulse      note value of one grid pulse (8 = eighth, 16 = sixteenth, 12 = triplet eighth)
     group      pulses per beat, in order (the felt grouping of one bar)
     bars       bars in the loop
     tempo      quarter notes per minute
     hits       [voice, bar, pulse, velocity]  — bar and pulse count from 1; a pulse may be
                fractional (4.5 = halfway through pulse 4); velocity 1 soft · 2 normal · 3 accent
     authentic  optional: { name, note, source, hits } — the style on its own instruments
                (congas, timbales, bells, shakers, regional drums). Shown by default; the
                DrumGenius drum-kit transcription (hits) stays one click away.
     kitNote    optional: says why a style has no separate ensemble
*/
(function () {
  var RF = window.RF = window.RF || {};

  RF.STAGES = [
    { n: 1, title: 'One even level',
      text: 'Start where the cycle has only a pulse and one even division, so the body learns the carrier before any timeline is laid on it. Binary first, then the 3-beat cycle, ending where 3/4 begins to hint at 6/8.' }
  ];

  RF.TOTAL = 148;

  /* Step 1 — Polka (Italy). 2/4, eight bars, eighth-note pulse.
     Closed hi-hat on every eighth; kick on the beats, snare between them.
     Open hi-hat marks the downbeat of bars 1 and 5 (the score's circled x on the top line).
     Bar 4 ends with a snare figure: eighth, sixteenth, two thirty-seconds.
     Bar 8 doubles the last snare with the kick. */
  function polka() {
    var h = [];
    for (var b = 1; b <= 8; b++) {
      for (var p = 1; p <= 4; p++) {
        if ((b === 1 || b === 5) && p === 1) h.push(['hhopen', b, p, 2]);
        else h.push(['hh', b, p, 2]);
        if (p === 1 || p === 3) h.push(['kick', b, p, 2]);
        if (p === 2 || p === 4) h.push(['snare', b, p, 2]);
      }
    }
    h.push(['snare', 4, 4.5, 2], ['snare', 4, 4.75, 2]);
    h.push(['kick', 8, 4, 2]);
    return h;
  }

  /* Step 2 — Cajun Two Steps (Louisiana). 4/4, four bars, eighth-note pulse.
     Snare on every eighth with accents on beats 2 and 4 (pulses 3 and 7); kick on beats 1 and 3.
     Bar 4 ends eighth, sixteenth, sixteenth on the snare (pulses 7, 8, 8½).
     Authentic voice: the 'tit fer (triangle), rung open on each beat and muted on each "and". */
  function cajun() {
    var h = [];
    for (var b = 1; b <= 4; b++) {
      for (var p = 1; p <= 8; p++) {
        h.push(['snare', b, p, (p === 3 || p === 7) ? 3 : 2]);
        if (p === 1 || p === 5) h.push(['kick', b, p, 2]);
      }
    }
    h.push(['snare', 4, 8.5, 2]);
    return h;
  }
  function cajunTri() {
    var h = [];
    for (var b = 1; b <= 4; b++)
      for (var p = 1; p <= 8; p++)
        h.push([p % 2 ? 'tri' : 'trimute', b, p, (p === 3 || p === 7) ? 3 : 2]);
    h.push(['trimute', 4, 8.5, 2]);
    return h;
  }

  RF.STEPS = [
    { n: 1, stage: 1, id: 'polka', title: 'Polka', origin: 'Italy', catalog: 'World',
      meter: [2, 4], pulse: 8, group: [2, 2], bars: 8, tempo: 116,
      kitNote: 'drum kit — the polka\'s dance-band setting is the kit itself, so there is no separate ensemble.',
      step: 'Kick and snare alternate on the eighths: the simplest two-level binary cycle.',
      listen: 'Two levels only: the beat (kick) and its even half (snare between). The hi-hat fills every pulse, so nothing is left to the ear but the alternation. The open hi-hat on bars 1 and 5 marks the 4-bar phrase.',
      hits: polka() },
    { n: 2, stage: 1, id: 'cajun', title: 'Cajun Two Steps', origin: 'Louisiana, U.S.A.', catalog: 'World',
      meter: [4, 4], pulse: 8, group: [2, 2, 2, 2], bars: 4, tempo: 152,
      step: 'Same even eighths as the polka; the accent moves to beats 2 and 4 (pulses 3 and 7) without moving any onset.',
      listen: 'The snare fills every pulse, so the only new information is where the weight falls: on the backbeat, against the kick on 1 and 3. Bar 4 turns around with a sixteenth pickup into bar 1.',
      authentic: { name: "'tit fer (Cajun triangle)", note: 'rung open on each beat and muted on each "and" (the two-step\'s open-close pattern), keeping DrumGenius\'s backbeat accents and turnaround.',
        hits: cajunTri() },
      hits: cajun() }
  ];
})();
