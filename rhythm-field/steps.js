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
     history    paragraphs on the rhythm's name, origin and use;  sources: [title, url] pairs
     examples   recordings to hear it in: {title, artist, rec (release/year), tempo (null = not measured), where (null = whole track), note}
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
  function tango() {
    var h = [];
    for (var b = 1; b <= 2; b++) {
      [1, 3, 5, 7].forEach(function (p) { h.push(['snare', b, p, 2], ['kick', b, p, 2]); });
      h.push(['buzz', b, 8, 3, 1], ['hhsplash', b, 8, 2]);
    }
    h.push(['hhfoot', 1, 1, 1], ['hhfoot', 2, 1, 2]);   // bar 1's foot is in brackets in the score: it closes the splash only on the repeat
    return h;
  }
  function huayno() {
    var h = [];
    for (var b = 1; b <= 4; b++) {
      h.push(['buzz', b, 1, 2, 2], ['kick', b, 1, 2]);        // the long: a buzz roll held for the whole quarter (2 pulses), over the kick
      h.push(['snare', b, 3, 2], ['hhfoot', b, 3, 2], ['snare', b, 4, 2]);   // the two shorts
    }
    h.push(['kick', 4, 3, 2]);                                // bar 4: the kick joins the first short, closing the phrase
    return h;
  }
  function valzer() {
    var h = [];
    for (var b = 1; b <= 3; b++) h.push(['kick', b, 1, 2], ['hh', b, 1, 2], ['snare', b, 2, 2], ['hh', b, 2, 2], ['snare', b, 3, 2], ['hh', b, 3, 2]);
    // bar 4: dotted-eighth + sixteenth on beat 1, then beat 3 a double-dotted eighth with a 64th-note drag into the repeat
    h.push(['kick', 4, 1, 2], ['hh', 4, 1, 2], ['snare', 4, 1.75, 2], ['hh', 4, 1.75, 2], ['snare', 4, 2, 2], ['hh', 4, 2, 2],
           ['snare', 4, 3, 2], ['hh', 4, 3, 2], ['snare', 4, 3.875, 1], ['snare', 4, 3.9375, 1]);
    return h;
  }
  function mazurca() {
    var h = [], plain = function (b) { h.push(['kick', b, 1, 2], ['hh', b, 1, 2], ['snare', b, 2, 2], ['hh', b, 2, 2], ['snare', b, 3, 2], ['hh', b, 3, 2]); };
    var drag = function (b) { h.push(['snare', b, 3.875, 1], ['snare', b, 3.9375, 1]); };   // a double-dotted eighth on 3, then two 64ths into the next bar
    [1, 2, 3, 5, 7].forEach(plain);
    [4, 8].forEach(function (b) {   // the mazurka figure: dotted eighth and sixteenth on 1
      h.push(['kick', b, 1, 2], ['hh', b, 1, 2], ['snare', b, 1.75, 2], ['snare', b, 2, 2], ['hh', b, 2, 2], ['snare', b, 3, 2], ['hh', b, 3, 2]); drag(b); });
    h.push(['kick', 6, 1, 2], ['hh', 6, 1, 2], ['snare', 6, 2, 2], ['hh', 6, 2, 2], ['snare', 6, 3, 2], ['hh', 6, 3, 2]); drag(6);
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
      floor: { name: 'Liscio polka: three walks and a chassé', style: 'polka', cycle: 16,
        // one step a beat, gliding (liscio: the feet slide, nobody hops); every fourth beat a side-close on the "and"
        steps: [[0, 'L', 'fwd', 'R', 'back', 0], [2, 'R', 'fwd', 'L', 'back', 0], [4, 'L', 'fwd', 'R', 'back', 0], [5, 'R', 'side', 'L', 'side', 0], [6, 'L', 'close', 'R', 'close', 0],
                [8, 'R', 'fwd', 'L', 'back', 0], [10, 'L', 'fwd', 'R', 'back', 0], [12, 'R', 'fwd', 'L', 'back', 0], [13, 'L', 'side', 'R', 'side', 0], [14, 'R', 'close', 'L', 'close', 0]],
        say: ['1 · walk', '2 · walk', '3 · walk', '& · side', '4 · close', '5 · walk, now on the other foot', '6 · walk', '7 · walk', '& · side', '8 · close'] },
      kitNote: 'drum kit — the polka\'s dance-band setting is the kit itself, so there is no separate ensemble.',
      step: 'Kick and snare alternate on the eighths: the simplest two-level binary cycle.',
      listen: 'Two levels only: the beat (kick) and its even half (snare between). The hi-hat fills every pulse, so nothing is left to the ear but the alternation. The open hi-hat on bars 1 and 5 marks the 4-bar phrase.',

      history: [
        '<b>Not Polish, not German.</b> The polka took shape among villagers in Bohemia, today\'s Czech Republic, in the early 1830s. Its name is Czech, and two explanations have competed since the start. One is <i>půlka</i>, "half", for the dance\'s half-step and its quick 2/4. The other is <i>polka</i>, the Czech word for a Polish woman: a nod of sympathy to the Poles, whose 1830–31 uprising against Russian rule was fresh news. In the early 1840s the dance and its name swept into every European language and ballroom, then crossed the Atlantic. Polish immigrant communities in North America later took it up so thoroughly that it became a badge of Polish-American identity, which is why so many Americans hear "polka" as Polish.',
        '<b>Why DrumGenius files it under Italy.</b> This is the polka of Italian <i>ballo liscio</i> ("smooth dance": the couples glide rather than hop), the couple-dance music of Romagna on the Adriatic coast. In the 19th century the waltz reached northern Italy with the bands of Napoleon\'s armies, and the polka and mazurka followed from the Austro-Hungarian world, first in middle-class ballrooms. Between about 1870 and 1915 the violinist Carlo Brighi, "Zaclèn" (the duckling), turned waltz, polka and mazurka into popular dance-hall music in Romagna, with clarinet, violins and accordion. From 1928 Secondo Casadei, "the Strauss of Romagna", carried liscio across Italy; his waltz "Romagna mia" has been among the twenty most-played pieces in Italy for more than forty years. Mauro Battisti is Italian, and this loop is the polka as an Italian dance-band drummer plays it: the band\'s oom-pah reduced to two drums, kick on the beat and snare between.'
      ],
      examples: [
        { title: 'Biondina', artist: 'Secondo Casadei e la sua Orchestra', rec: 'Casadei\'s own polka; the Columbia 78 label calls it "Polka"', tempo: null, where: null,
          note: 'The founder of the Romagna orchestra playing his own tune. Find the bass on each beat and the chord between: that pair is the loop\'s kick and snare.' },
        { title: 'La balera (Polka caratteristica)', artist: 'Raoul Casadei', rec: 'Orchestra Casadei, under Raoul (bandleader from 1971)', tempo: null, where: null,
          note: 'The liscio band at its most popular. <i>Balera</i> is the dance hall itself. Check whether the drummer\'s pattern is the loop\'s, beat and half, and nothing more.' },
        { title: 'La polkissima', artist: 'Orchestra Italiana Casadei, Raoul Casadei', rec: 'on the 2010 compilation <i>100 successi di Raoul Casadei</i>', tempo: null, where: null,
          note: 'A third Casadei polka, for comparison: same two levels, a different melody laid over them.' }
      ],
      sources: [['Polka — Wikipedia', 'https://en.wikipedia.org/wiki/Polka'], ['The polka in Polish-American life — Polish Music Center, USC', 'https://polishmusic.usc.edu/?p=3933'],
        ['Liscio — Wikipedia', 'https://en.wikipedia.org/wiki/Liscio'], ['Liscio, the soundtrack of Romagna — Emilia-Romagna Turismo', 'https://emiliaromagnaturismo.it/en/riviera/liscio'],
        ['Il ballo liscio e la Filuzzi — Cultura Bologna', 'https://assets.culturabologna.it/787a070f-12f0-4c94-9227-f163f360876a-disciplinare-la-filuzzi.pdf'],
        ['Il ballo dei romagnoli — il Resto del Carlino', 'https://www.ilrestodelcarlino.it/speciali/140-anni/il-ballo-dei-romagnoli-un-820411f4']],
      hits: polka() },
    { n: 2, stage: 1, id: 'cajun', title: 'Cajun Two Steps', origin: 'Louisiana, U.S.A.', catalog: 'World',
      meter: [4, 4], pulse: 8, group: [2, 2, 2, 2], bars: 4, tempo: 152,
      // Jerry Duke's field notes: three steps to each 2/4 measure (here half a bar), slow-quick-quick; the starting foot alternates each measure
      floor: { name: 'Cajun two-step, basic in place: slow, quick, quick, turning slowly', style: 'cajun', cycle: 8,
        steps: [[0, 'L', 'place', 'R', 'place', 18], [2, 'R', 'rock', 'L', 'rock', 18], [3, 'L', 'rec', 'R', 'rec', 18],
                [4, 'R', 'place', 'L', 'place', 36], [6, 'L', 'rock', 'R', 'rock', 36], [7, 'R', 'rec', 'L', 'rec', 36]],   // the couple turns on the slow steps in place; a rock goes straight back and the recovery returns onto the foot in front
        size: { lead: [1, 0.45, 1, 1, 0.45, 1], follow: [1, 0.45, 1, 1, 0.45, 1] },
        say: ['1 · step in place (slow)', '2 · step back, no turn of the body (quick)', '& · back onto the other foot, in place (quick)',
              '1 · in place on the other foot (slow)', '2 · step back (quick)', '& · back onto the other foot (quick)'] },
      floorTravel: { name: 'Cajun two-step, travelling basic: small forward, large forward, small back', style: 'cajun', cycle: 8,
        steps: [[0, 'L', 'fwd', 'R', 'back', 0], [2, 'R', 'fwd', 'L', 'back', 0], [3, 'L', 'back', 'R', 'fwd', 0],
                [4, 'R', 'fwd', 'L', 'back', 0], [6, 'L', 'fwd', 'R', 'back', 0], [7, 'R', 'back', 'L', 'fwd', 0]],
        size: { lead: [0.5, 1.2, 0.5, 0.5, 1.2, 0.5], follow: [0.5, 1.2, 0.5, 0.5, 1.2, 0.5] },
        say: ['1 · small step forward (slow)', '2 · large step in the same direction (quick)', '& · small step back (quick)',
              '1 · small step forward, other foot (slow)', '2 · large step (quick)', '& · small step back (quick)'] },
      step: 'Same even eighths as the polka; the accent moves to beats 2 and 4 (pulses 3 and 7) without moving any onset.',
      listen: 'The snare fills every pulse, so the only new information is where the weight falls: on the backbeat, against the kick on 1 and 3. Bar 4 turns around with a sixteenth pickup into bar 1.',
      authentic: { name: "'tit fer (Cajun triangle)", note: 'rung open on each beat and muted on each "and" (the two-step\'s open-close pattern), keeping DrumGenius\'s backbeat accents and turnaround.',
        hits: cajunTri() },

      history: [
        '<b>Who the Cajuns are.</b> "Cajun" is a country pronunciation of <i>Acadien</i>. The Acadians were French settlers of Acadia, today\'s Nova Scotia, New Brunswick and Prince Edward Island, about 15,000 people by 1755. That summer the British began deporting them: <i>Le Grand Dérangement</i>, which historians now count as ethnic cleansing. After years of wandering, groups of exiles reached Louisiana, newly under Spanish rule. From 1765 they settled the bayous and prairies of the southwest, the region now called Acadiana, where their French and their music mixed with Creole, Spanish, German, Native and African-American neighbours.',
        '<b>Dance music, waltz and two-step.</b> Cajun music began as unaccompanied ballads and became dance music: house dances (<i>bals de maison</i>, furniture pushed against the walls), then public dance halls, the <i>fais do-do</i>. The German button accordion arrived in the 19th century and won out because it was loud enough for a noisy hall. Around it stood the fiddle, a guitar, and the percussion: triangle, washboard or spoons. Nearly everything played for dancing is either a waltz or a two-step.',
        '<b>The triangle and what it tells you.</b> The <i>\'tit fer</i>, "little iron", was first forged from the tines of rice and hay rakes. Before amplification its ringing chime carried over the voices, stamping feet and clapping, so the dancers could keep the beat. That was its job. The player rings it with an open hand and mutes it by closing the fingers over one side, and the ring-and-mute pattern changes with the dance. A two-step goes open, close / open, close, while a waltz goes close, open, open. So yes, the sound carries an instruction: the triangle by itself tells a dancer which dance is on and where its cycle turns. (That reading is ours; the sources say only that it kept the dancers on the beat.) In the mid-1930s amplification arrived, string bands absorbed Western swing, and drums replaced the triangle. That is why DrumGenius\'s version is a drum kit: it is the post-1930s dance-hall band. The triangle came back with the traditional revival. Triangle players were often women, frequently left off the record credits; Christine Balfa\'s 2008 album is the only all-triangle record in Cajun music.'
      ],
      examples: [
        { title: 'Evangeline Special', artist: 'Iry LeJeune', rec: '1948, his first record (Opera 105-A, B-side of "Love Bridge Waltz")', tempo: null, where: null,
          note: 'The record that started the post-war return of the accordion to Cajun dance halls: accordion, fiddle and voice over a steady two-step.' },
        { title: 'Lacassine Special', artist: 'Iry LeJeune', rec: 'LeJeune\'s best-known two-step, a Cajun accordion standard (A, verse and instrumental strain alternating)', tempo: null, where: null,
          note: 'LeJeune played in a heavily syncopated style: hear the accordion push against a band that keeps the even eighths and the backbeat.' },
        { title: 'Iota Two Step', artist: 'Nathan Abshire', rec: 'early-1950s single for Khoury\'s; reissued on <i>Nathan Abshire and Other Cajun Gems</i>', tempo: null, where: null,
          note: 'Abshire, the other great post-war accordionist. Listen for the triangle and, if you can pick it out, its ring-and-mute on the beat and the "and".' }
      ],
      sources: [['Cajuns — 64 Parishes', 'https://64parishes.org/entry/cajuns'], ['Cajun — Wikipedia', 'https://en.wikipedia.com/wiki/Cajun'],
        ['Bayou Teche and the Acadians — The Historic New Orleans Collection', 'https://www.hnoc.org/node/1753'], ['Cajun music — Wikipedia', 'https://en.wikipedia.org/wiki/Cajun_music'],
        ['Cajun accordion — Wikipedia', 'https://en.wikipedia.org/wiki/Cajun_accordion'], ['Cajun & Creole instruments: the triangle — Lafayette Travel', 'https://www.lafayettetravel.com/blog/stories/post/cajun-creole-instruments-triangle/'],
        ['Smithsonian Folklife Festival 1983: Cajun music', 'https://folklife-media.si.edu/docs/festival/program-book-articles/FESTBK1983_15.pdf']],
      hits: cajun() },
    { n: 3, stage: 1, id: 'tango', title: 'Tango', origin: 'Argentina', catalog: 'World',
      meter: [4, 4], pulse: 8, group: [2, 2, 2, 2], bars: 2, tempo: 120,
      floor: { name: 'Tango walk (caminata), parallel system', style: 'tango', cycle: 16,
        steps: [[0, 'L', 'fwd', 'R', 'back', 0], [4, 'R', 'fwd', 'L', 'back', 0], [8, 'L', 'fwd', 'R', 'back', 0], [12, 'R', 'fwd', 'L', 'back', 0]],
        say: ['beat 1 · step', 'beat 3 · step', 'beat 1 · step: the same foot as last bar', 'beat 3 · step'] },
      step: 'Four even quarters plus a buzzed pickup into 1: the cycle\'s end shapes its start.',
      listen: 'Kick and snare together on all four beats: the eighth level is gone, except once. On the last eighth of each bar an accented buzz roll leans into the next downbeat, and the hi-hat foot splashes open with it and is clamped shut on 1. The beat is even; the bar is not. It has a lean, and it falls forward onto 1.',
      kitNote: 'A tango orchestra has no drummer; this loop translates it for kit. The quarters are the marcato, double bass and piano marking every beat; the buzzed, accented last eighth stands for the arrastre, the drag the bass and bandoneón make into the beat. Bar 1\'s hi-hat foot is in brackets in the score because it only closes a splash on the repeat. Default tempo ♩ 120 is one walking step per half note, 60 a minute.',
      history: [
        '<b>The name nobody can prove.</b> The word <i>tango</i> seems to have entered Argentine use in the 1890s, and its origin is still argued. The leading theories point to Africa: a Niger–Congo word, or Yoruba <i>Shangó</i>, god of thunder, worn down in the Americas. Others say it came from an Andalusian music already called <i>tango</i>, or that porteños mispronounced <i>tambor</i>, "drum". What is not in doubt is where it grew: the working-class port districts on both banks of the Río de la Plata, Buenos Aires and Montevideo, out of the Cuban habanera, the Argentine milonga and the Afro-Uruguayan candombe.',
        '<b>Immigrants, the bandoneón, and Paris.</b> Between 1870 and 1930 Argentina\'s farm boom drew some seven million immigrants, and tango grew in the brothels, bars and tenements where they mixed with Afro-Argentines and creoles. Around 1870 the bandoneón, a German button concertina built for church music, arrived and became tango\'s voice. The Buenos Aires elite despised the dance until Paris adopted it: 1913 was the year of <i>tangomania</i>, with "two hundred thousand Parisians" said to care about nothing else. <i>La Nación</i> declared that year that accepting it as Argentine because Paris said so would be "despicable servility"; four years later upper-class young men in Buenos Aires were taking lessons.',
        '<b>How the band makes the beat.</b> The rhythm section is double bass and piano, the piano\'s left hand doubling the bass. The plainest accompaniment, <i>marcato in 4</i>, puts a quarter note on every beat: exactly the kick and snare here. Its signature colour is the <i>arrastre</i> (drag): the beat is lengthened, starting quietly and accelerating to a crescendo. Tango calls the sound <i>zhum</i>, written <i>yum</i>. A bandoneonist keys the note before opening the bellows, then opens faster and faster to a sudden stop; a string player sets the bow on the string first, then speeds it up. The buzz roll on the last eighth is a drummer\'s way of making that swell land on the downbeat.',
        '<b>Is it an instruction to the dancers?</b> Yes, more directly than the triangle\'s. Tango is a walking dance, about one step a second (half note = 60), and the double bass\'s low notes are the beats the dancers walk on. Tango teachers say the arrastre changes how the weight rolls across the foot: the drag tells you the step is coming and how to arrive. In 1946 Osvaldo Pugliese built his anthem <i>La yumba</i> on it: strong dragged chords on 1 and 3, lighter ones on 2 and 4. He said he took the word from Afro-Argentine musicians, for whom <i>yumba</i> meant "dance!" in Kikongo, and that the relentless rhythm came from the sound of metalworking.'
      ],
      examples: [
        { title: 'Bahía Blanca', artist: 'Carlos Di Sarli y su Orquesta Típica', rec: '1957', tempo: '♩ ≈ 112 (≈ 56 walking steps a minute)', where: null,
          note: 'The smooth end of the Golden Age, slower than the loop\'s default. Find the bass marking every beat under the strings: the marcato in 4.' },
        { title: 'Pensalo bien', artist: 'Juan D\'Arienzo y su Orquesta Típica, Alberto Echagüe', rec: '1938', tempo: '♩ ≈ 136 (≈ 68 walking steps a minute)', where: null,
          note: 'D\'Arienzo, "king of the beat": staccato, driving, faster than the loop. The same number of beats as Bahía Blanca, but about 30 seconds shorter.' },
        { title: 'La yumba', artist: 'Osvaldo Pugliese y su Orquesta Típica', rec: 'recorded 21 August 1946', tempo: null, where: null,
          note: 'The arrastre made into a groove: dragged chords on 1 and 3, lighter on 2 and 4. Compare it with the loop, which drags only into the bar\'s 1.' }
      ],
      sources: [['Tango — Wikipedia', 'https://en.wikipedia.org/wiki/Tango'], ['History of the tango — Wikipedia', 'https://en.wikipedia.com/wiki/History_of_tango'],
        ['Sensual and scandalous: how tango took the world by storm — National Geographic', 'https://www.nationalgeographic.com/premium/article/tango-birth-origins-dance-ballroom-buenos-aires-argentina'],
        ['Tangomania in Paris — Cambridge Core', 'https://www.cambridge.org/core/product/319F143BF6A23EB9EC1EAE9995C969BC/core-reader'],
        ['Accompaniment glossary (marcato, yumba) — Leiden University', 'https://scholarlypublications.universiteitleiden.nl/access/item%3A2930760/view'],
        ['Listening to tango dance music: a beginner\'s guide — Todo Tango', 'https://www.todotango.com/english/history/chronicle/448/listening-to-tango-dance-music-a-beginners-guide/'],
        ['What makes Golden Age tango so great for dancing (tempos) — Paul Lohman', 'https://paullohman.com/what-make-golden-age-tango-music-so-great-for-dancing/'],
        ['Structure of the music — Tangology 101', 'https://www.tangology101.com/main.cfm/tagname/Structure of the Music/id/7'],
        ['La yumba — Wikipedia', 'https://en.wikipedia.org/wiki/La_yumba'], ['Osvaldo Pugliese and La Yumba — Tangology 101', 'https://tangology101.com/main.cfm/id/63'],
        ['Pugliese–Lefcovich discography (La Yumba, 21-08-1946) — Tangoteca', 'https://tangoteca.all2all.org/Pugliese-Lefcovich/index.html']],
      hits: tango() },
    { n: 4, stage: 1, id: 'huayno', title: 'Huayno Puneño', origin: 'Perù', catalog: 'World',
      meter: [2, 4], pulse: 8, group: [2, 2], bars: 4, tempo: 170,
      floorNote: 'Not charted: sources describe quick stamping as couples circle, but no standard step I could chart reliably',
      step: 'One long, two short: the beat is held for its whole length, then split in half.',
      listen: 'Beat 1 is a quarter-note buzz roll over the kick: a drum cannot hold a note, so the roll holds it for the whole beat. Beat 2 is two plain eighths on the snare, the first doubled by the hi-hat foot. Long, short-short, every bar: the same even eighths as the polka, but the first two are fused into one sound. Bar 4 adds the kick under the first short, and the four-bar phrase closes.',
      kitNote: 'In Puno the huayno is played by string bands (estudiantinas: mandolins, guitars, charangos, accordion) and by panpipe and brass bands, with a bass drum (bombo) and snare (redoblante) in the street bands. The loop is that bombo-and-redoblante layer. Tempo ♩ 170 is a guess at the brisk Puno style; tap a recording to set it.',
      history: [
        '<b>The oldest dance on this list.</b> Huayno, <i>wayñu</i> in Quechua, is the dance and song of the Andes: Peru, western Bolivia, northern Argentina and Chile, sung and danced above all by Quechua and Aymara people. Some of it reaches back before the Spanish conquest; Britannica records the view that it was possibly an Inca funeral dance, now purely festive. The written record begins with colonial priests\' Quechua dictionaries, which list the word. Its present form grew in colonial Peru, where village music met Spanish dances such as the seguidilla, pasacalle and zarabanda. Quechua even has a verb, <i>wayñukuy</i>, for a man inviting a woman to dance a wayñu by offering his right arm.',
        '<b>Long, short, short.</b> Every account of the huayno names the same thing first: a stressed beat followed by two short ones, in 2/4, under pentatonic melodies built from short repeated sections. The dance answers it with quick, vigorous stamping as couples circle. Regions sound different: the Ayacucho huayno is slow, lyrical and string-based; the <i>puneño</i>, with harps and mandolins, is faster, close to the takirari. DrumGenius\'s label names that Puno style.',
        '<b>Why Puno.</b> Puno, on the shore of Lake Titicaca, is Peru\'s official folklore capital. Every February the Festivity of the Virgen de la Candelaria fills the city with Quechua and Aymara dance troupes, panpipe ensembles (sikuris) and huge brass bands; UNESCO inscribed it as Intangible Cultural Heritage of Humanity on 27 November 2014. Puno\'s huayno also has named composers: Rosendo Huirse (1880–1976), author of the <i>Himno a Puno</i> and of the huayno <i>El picaflor</i>, and Cástor Vera Solano (1911–1976), whose Conjunto Orquestal Puno recorded the city\'s <i>pandilla</i> huaynos in the 1960s.',
        '<b>What the drum is saying.</b> The loop plays the long note as a roll because a struck drum can\'t sustain: the roll is how the drummer says "this beat is long". It is the same device as the tango\'s buzzed eighth, now on the downbeat: in the tango the roll leans into 1; here it is 1, stretched across the whole beat. The two eighths after it are the stamping feet. If the dancer\'s step falls on the stressed beat and the shorts carry the bounce, the long-short-short is a step pattern you can hear.'
      ],
      examples: [
        { title: 'El picaflor (Quisiera ser picaflor)', artist: 'Rosendo Huirse (composer); many recordings', rec: 'huayno, words by Carlos Emanuel; Huirse himself played it on charango', tempo: null, where: null,
          note: 'Puno\'s best-known huayno, recorded by most of the great Andean folk singers: search the title and pick a version. Count the long-short-short under the melody.' },
        { title: 'Fantasía pandillera', artist: 'Cástor Vera Solano (composer); Estudiantina UNA Puno and others', rec: 'huayño for estudiantina (strings, mandolins, accordion)', tempo: null, where: null,
          note: 'The Puno string band at full strength. Listen for the bass and chords on the long beat and the strum filling the two shorts.' },
        { title: 'El cóndor pasa', artist: 'Daniel Alomía Robles (composer, 1913); many recordings', rec: 'the fast closing section is a huayno', tempo: null, where: 'the closing fast section only; the slow opening is a harawi, a different song form',
          note: 'Not from Puno, but the clearest contrast in one track: the slow harawi melody, then the switch into huayno. Notice where the long-short-short starts.' }
      ],
      sources: [['Huayno — Wikipedia', 'https://en.wikipedia.org/wiki/Huayno'], ['Huayño — Encyclopaedia Britannica', 'https://www.britannica.com/art/huayno'],
        ['Huayno — Encyclopedia of Popular Music of the World (Mendívil), via Scribd', 'https://www.scribd.com/document/610074488/Huayno-2014'],
        ['Huayno y la cacharpaya — Memoria Chilena', 'https://www.memoriachilena.gob.cl/602/w3-article-93995.html'],
        ['Festivity of Virgen de la Candelaria of Puno — UNESCO', 'https://ich.unesco.org/en/RL/festivity-of-la-candelaria-of-puno-00956'],
        ['Candelaria festivity recognized as Intangible Heritage — Andina', 'https://andina.pe/Ingles/noticia-candelaria-festivity-recognized-as-intangible-cultural-heritage-of-humanity-533136.aspx'],
        ['Rosendo Huirse — Wikipedia (es)', 'https://es.wikipedia.org/wiki/Rosendo_Huirse'], ['Música puneña en Fiestas Patrias — Sudaca', 'https://sudaca.pe/noticia/author/jorge-luis-tineo/'],
        ['Cástor Vera Solano and the Conjunto Orquestal Puno — PUCP thesis', 'https://tesis.pucp.edu.pe/bitstreams/c7399d4f-a172-4ab1-b679-211c4ea215f8/download']],
      hits: huayno() },
    { n: 5, stage: 1, id: 'valzer', title: 'Valzer', origin: 'Italy', catalog: 'World',
      meter: [3, 4], pulse: 4, group: [1, 1, 1], bars: 4, tempo: 175,
      floor: { name: 'Natural turn (Viennese waltz)', style: 'vw', cycle: 6,
        // [pulse in the cycle (0 = beat 1 of the first bar), leader foot, leader step, follower foot, follower step, couple's total turn after it (degrees clockwise)]
        // the turn per step is the ISTD natural turn as dancecentral and waltz-dance.com give it: 1/8 into step 1, 1/4 between 1 and 2, 1/8 between 2 and 3, and the same again;
        // the partner going back on 1 and 4 steps "back, slightly to side", and that partner's side step points 1/8 further than the body has turned
        steps: [[0, 'R', 'fwd', 'L', 'back+side', 45], [1, 'L', 'side', 'R', 'side', 135], [2, 'R', 'close', 'L', 'close', 180],
                [3, 'L', 'back+side', 'R', 'fwd', 225], [4, 'R', 'side', 'L', 'side', 315], [5, 'L', 'close', 'R', 'close', 360]],
        fw: { lead: ['HT', 'T', 'TH', 'TH', 'T', 'TH'], follow: ['TH', 'T', 'TH', 'HT', 'T', 'TH'] },
        point: { lead: [0, 0, 0, 0, 45, 0], follow: [0, 45, 0, 0, 0, 0] },
        rf: [[0, 0.012], [0.85, 0.006], [1, 0], [2, 0], [2.75, 0.006], [3, 0.012], [3.85, 0.006], [4, 0], [5, 0], [5.75, 0.006]],
        sway: [[0, 0], [1, 1], [2, 1], [2.9, 0], [3, 0], [4, -1], [5, -1], [5.9, 0]],
        say: ['1 · leader R forward, follower L back · turning right', '2 · both to the side · a quarter more', '3 · close · half a turn done',
              '4 · leader L back, follower R forward', '5 · both to the side · a quarter more', '6 · close · one full turn in two bars'] },
      step: 'Three even beats: the first is low, the other two high. The cycle is now odd.',
      listen: 'Kick on 1, snare on 2 and 3, the hi-hat on every beat: oom-pah-pah. Every rhythm so far divided by two; this one counts in threes, but its beats are still all equal. Bar 4 shows what the next steps will be made of: a dotted-eighth and sixteenth on beat 1, and on beat 3 a long note that ends in a two-stroke drag, a pickup into the repeat.',
      kitNote: 'The liscio band\'s oom-pah-pah in kit form: double bass (kick) on 1, guitar and accordion chords (snare) on 2 and 3. The drag at the end of bar 4 is two 64th notes. Tempo ♩ 175: FIDS sets liscio tradizionale waltzes at 58–59 bars a minute (♩ 174–177).',
      history: [
        '<b>The turning dance.</b> <i>Valzer</i> is the Italian spelling of the German <i>Walzer</i>, from <i>walzen</i>, "to turn" or "to roll". Around 1750 working people in Bavaria, Tyrol and Styria were dancing a couples\' turning dance by that name; it is close kin to the Ländler, a rowdy country dance in 3/4 with stamping and shouting. Some French writers tried to trace it to the 16th-century Italian volta, but there is no firm evidence linking the two. By the late 1700s it had spread through Europe, and Vienna made it its own.',
        '<b>The scandal of the hold.</b> The Viennese waltz was the first ballroom dance danced in the closed hold, the partners facing and embracing, which every later couple dance took as its model. Before it, formal dancers at most held hands. The early waltz was not yet fully closed, but the turning embrace was shocking enough. In England the whiff of scandal only made it more popular.',
        '<b>How it reached Italy.</b> As in the polka step, the waltz came to Italy through the north: with the bands of the French armies, then as part of the Austrian dance-hall repertoire. In Romagna it became one of the three dances of <i>liscio</i>, alongside polka and mazurka. Its best-known song is a waltz: Secondo Casadei composed <i>Romagna mia</i> in 1954, first calling it <i>Casetta mia</i>. It has sold some 8 million records, been played in 135 countries, and SIAE data put it among Italy\'s twenty most-played pieces for over 40 years.',
        '<b>What the drum tells the dancer.</b> The waltz step is one step per beat, three per bar, turning. The kick marks the heavy first step of each bar and the two lighter snares the steps that complete it, so the loop shows where each bar starts. This is the first odd cycle in the sequence. Polka, two-step, tango and huayno all divide into twos; here the three beats are equal and nothing is subdivided. Bar 4\'s fill shows a device that will matter later: a long first note with a short one after it, then a pickup into 1, like the tango\'s buzz.'
      ],
      examples: [
        { title: 'Romagna mia', artist: 'Secondo Casadei e la sua Orchestra; also Raoul Casadei', rec: 'composed and first recorded 1954', tempo: null, where: null,
          note: 'The anthem of liscio and a waltz. Listen for the bass on 1 and the two chords after it: the loop\'s kick and snares.' },
        { title: 'Ciao mare', artist: 'Raoul Casadei', rec: '1974, the Casadei orchestra\'s biggest hit', tempo: null, where: null,
          note: 'A crowd-pleasing waltz from the liscio boom of the 1970s; on live recordings the audience claps along on the beat.' },
        { title: 'Simpatia (Valzer)', artist: 'Raoul Casadei', rec: 'one of Raoul\'s best-known numbers', tempo: null, where: null,
          note: 'A third Casadei waltz. Compare its tempo with Romagna mia: tap both.' }
      ],
      sources: [['Waltz — Wikipedia', 'https://en.wikipedia.com/wiki/Waltz'], ['Waltz (music) — Wikipedia', 'https://www.wikipedia.org/wiki/Waltz_music'],
        ['Viennese waltz — Wikipedia', 'https://en.wikipedia.com/wiki/Viennese_waltz'], ['History of the waltz — National Geographic', 'https://www.nationalgeographic.com/history/history-magazine/article/history-waltz-dance-vienna'],
        ['How the waltz conquered the world — Scottish Chamber Orchestra', 'https://sco.org.uk/news/how-the-waltz-conquered-the-world'],
        ['The Ländler — Smithsonian Magazine', 'https://www.smithsonianmag.com/history/la-raza-a-complicated-history-180958736/'],
        ['Le radici di Romagna mia — il Resto del Carlino', 'https://www.ilrestodelcarlino.it/cesena/cronaca/le-radici-di-romagna-mia-fa2362b7'],
        ['Il ballo dei romagnoli — il Resto del Carlino', 'https://www.ilrestodelcarlino.it/speciali/140-anni/il-ballo-dei-romagnoli-un-820411f4'],
        ['Raoul Casadei and Ciao mare — il Fatto Quotidiano', 'https://www.ilfattoquotidiano.it/2021/03/13/raoul-casadei-licona-del-folk-romagnolo-dal-leggendario-vai-col-liscio-cosi-la-tradizione-antica-e-diventata-pop/6132310/'],
        ['Regolamento danze regionali 2024 (tempos) — FIDS', 'https://www.federdanza.it/images/2024/RASF/aggiornato_Settore_Danze_Regionali_2024.pdf']],
      hits: valzer() },
    { n: 6, stage: 1, id: 'mazurca', title: 'Mazurca', origin: 'Italy', catalog: 'World',
      meter: [3, 4], pulse: 4, group: [1, 1, 1], bars: 8, tempo: 140,
      floor: { name: 'Mazurca, natural turn (giro naturale)', style: 'vw', cycle: 6,
        // FIDS liscio tradizionale lists the giro naturale for the mazurca in every class. Steps 1-3 of the FIDS sheet for the mazurca's walking
        // natural turn (giro naturale in camminata con perno a destra) turn 1/8, 1/4, 1/8, as the Viennese natural turn of step 5 does; 4-6 repeat it
        // from the other foot. The plain giro naturale has no published sheet, so its closes on 3 and 6 are the waltz's.
        // Rise and fall from the FIDS mazurca sheet (fallaway in promenade): begin to rise at the end of 1, slightly up on 2, lower at the end of 3,
        // and the same on 4-6. How much "slightly" is isn't given: the chart rises half as far as the valzer.
        steps: [[0, 'R', 'fwd', 'L', 'back+side', 45], [1, 'L', 'side', 'R', 'side', 135], [2, 'R', 'close', 'L', 'close', 180],
                [3, 'L', 'back+side', 'R', 'fwd', 225], [4, 'R', 'side', 'L', 'side', 315], [5, 'L', 'close', 'R', 'close', 360]],
        fw: { lead: ['HT', 'T', 'TH', 'TH', 'T', 'TH'], follow: ['TH', 'T', 'TH', 'HT', 'T', 'TH'] },
        point: { lead: [0, 0, 0, 0, 45, 0], follow: [0, 45, 0, 0, 0, 0] },
        rf: [[0, 0.012], [0.7, 0.011], [1, 0.006], [2, 0.006], [2.75, 0.009], [3, 0.012], [3.7, 0.011], [4, 0.006], [5, 0.006], [5.75, 0.009]],
        sway: [[0, 0], [1, 1], [2, 1], [2.9, 0], [3, 0], [4, -1], [5, -1], [5.9, 0]],
        say: ['1 · leader R forward, follower L back · turning right, down', '2 · both to the side · only slightly up', '3 · close · half a turn done; lower at the end',
              '4 · leader L back, follower R forward · down', '5 · both to the side · only slightly up', '6 · close · one full turn in two bars'] },
      step: 'Three even beats again, slower than the valzer, in an 8-bar loop. The music leans on 2 or 3 instead of 1; the dancers go down on 1 and only slightly up on 2.',
      listen: 'Kick on 1, snare on 2 and 3, the hi-hat on every beat, as in step 5. The changes are in the second half: the drag (a long note on 3 ending in two 64th-note snares) now comes every two bars, in bars 4, 6 and 8, and in bars 4 and 8 the sixteenth before beat 2 is snare alone, where the valzer also had the hi-hat. Two passes of the loop make 16 bars, the length of one part of a liscio mazurka.',
      kitNote: 'Liscio orchestras have had a drum kit since Secondo Casadei added one, with saxophone and singer, to the old Romagna line-up of violin, C clarinet, double bass and guitar, so the kit is the band\'s own rhythm section. Tempo ♩ 140: FIDS sets liscio tradizionale mazurkas at 46–47 bars a minute (♩ 138–141), against 58–59 for the valzer.',
      history: [
        '<b>From Mazovia.</b> In Polish the mazurka is simply the <i>mazur</i>, and until the mid-20th century a Mazur was an inhabitant of Mazovia, the region around Warsaw. The dance was known in Poland by the 15th century and had become a popular court dance by the 17th; it is one of Poland\'s five national dances, in 3/4 or 3/8 at a lively tempo. The mazurka as a form draws on three folk dances: the mazur, the slow kujawiak and the fast oberek. Its mark is the mazur\'s accent, strong and placed unsystematically on the second or third beat.',
        '<b>Into the ballrooms.</b> In the 19th century the mazurka, alongside the polka, became popular in the ballrooms and salons of Europe. It began as a dance for four or eight couples. The polka-mazurka, which dance manuals from 1857 call a round dance combining the polka and the mazurka, is danced in waltz hold: a slide, a cut and a small hop on 3, turning half a turn every two bars. The best-known mazurkas are Chopin\'s 59 for solo piano, written between 1824 and 1849, and he meant them not to be danced to.',
        '<b>The third dance of the liscio.</b> In Romagna around 1900 the violinist Carlo Brighi, called Zaclèn, who had played in opera orchestras (at times alongside Toscanini), took dance music built on alternating waltzes, polkas and mazurkas to the circles, squares and halls of the region, and brought the guitar into the band. Secondo Casadei began as Brighi\'s violinist, founded his own orchestra in 1928 and added saxophone, drum kit and singer. His nephew Raoul took the orchestra over when Secondo died in 1971 and made liscio a national craze in the 1970s. Italian sources describe the mazurka as a turning folk dance in triple time but at a moderate tempo.',
        '<b>What the dancer hears.</b> Waltz and mazurka both have three equal steps to the bar; they differ in which beat is stressed, the waltz on 1 and the mazurka on 2. Italian mazurka tunes are full of triplets and sharp dotted figures, and their phrases tend to close on two accented quarter notes and a rest, which a waltz does not do. The music comes in parts of 16 bars, 48 beats; the 48th is a pause, and liscio dancers stop on it with a figure called the <i>passo stop</i>. The 19th-century polka-mazurka hopped on 3; liscio as FIDS codifies it keeps the steps smooth, down on 1 and only slightly up on 2.'
      ],
      examples: [
        { title: 'La mazurka di periferia', artist: 'Raoul Casadei (Orchestra Casadei)', rec: 'written by Raoul with his uncle Secondo; the hit that followed Ciao mare in 1974, sung in two voices', tempo: null, where: null,
          note: 'One of Raoul Casadei\'s most famous hits. Tap its tempo and set it against the FIDS competition range, ♩ 138–141.' },
        { title: 'Volata (Mazurka)', artist: 'Raoul Casadei', rec: 'Orchestra Casadei; listed as a mazurka', tempo: null, where: null,
          note: 'Listen for what the loop leaves to the band: the melody\'s dotted figures and triplets, and its stress on 2 or 3.' },
        { title: 'Celebre mazurka variata', artist: 'Liscio Mania', rec: 'listed as "Celebre mazurka variata (Mazurka)"', tempo: null, where: null,
          note: 'The title means "famous mazurka, with variations". Tap its tempo against La mazurka di periferia.' }
      ],
      sources: [['Mazurka — Wikipedia', 'https://en.wikipedia.org/wiki/Mazurka'], ['Mazur (dance) — Wikipedia', 'https://en.wikipedia.org/wiki/Mazur_(dance)'],
        ['Polka mazurka — Library of Dance', 'https://www.libraryofdance.org/dances/polka-mazurka'],
        ['Folk dance fundamentals (waltz and mazurka stress) — University of Arizona', 'https://opentextbooks.library.arizona.edu/folkdance/chapter/chapter-28'],
        ['Come i Casadei hanno trasformato il liscio — Rolling Stone Italia', 'https://www.rollingstone.it/musica/come-i-casadei-hanno-trasformato-il-liscio-in-una-sottocultura/554085/'],
        ['E vai col liscio — Il Foglio', 'https://www.ilfoglio.it/cultura/2019/08/19/news/e-vai-col-liscio-269916/'],
        ['Il lento declino del liscio nelle balere italiane — Internazionale', 'https://www.internazionale.it/magazine/giorgio-ghiglione/2022/06/30/il-lento-declino-del-liscio-nelle-balere-italiane'],
        ['Il liscio, storia del tipico ballo da balera — Milanofree', 'https://www.milanofree.it/milano/tradizioni/il-liscio-storia-del-tipico-ballo-da-balera.html'],
        ['Raoul Casadei — Archivio Storico Barilla', 'https://www.archiviostoricobarilla.com/?p=79074'],
        ['Raoul Casadei\'s songs — il Resto del Carlino', 'https://www.ilrestodelcarlino.it/cesena/raoul-casadei-canzoni-liscio-e206739b'],
        ['Regolamento danze regionali 2024 (tempos) — FIDS', 'https://www.federdanza.it/images/2024/RASF/aggiornato_Settore_Danze_Regionali_2024.pdf'],
        ['Mazurca figures, class A — FIDS liscio tradizionale', 'https://www.federdanza.it/area-sport/danze-regionali/liscio-tradizionale/programmi-lisciotradizionale/1410-elenco-figurazioni-mazurca-classe-a-pd/file'],
        ['Mazurca: giro naturale in camminata con perno a destra — FIDS', 'https://www.federdanza.it/area-sport/danze-regionali/liscio-tradizionale/programmi-lisciotradizionale/scheda-tecnica-figurazioni/1399-mazurca-giro-naturale-in-camminata-con-perno-a-destra/file'],
        ['Mazurca: fallaway in promenade (rise and fall) — FIDS', 'https://www.federdanza.it/documenti-fids/settore-tecnico/danze-regionali/liscio-tradizionale/scheda-tecnica-figurazioni/1398-mazurca-fallaway-in-promenade/file'],
        ['La mazurca (16-bar parts, passo stop) — balloliscio.it', 'http://www.balloliscio.it/balli_principali.htm']],
      hits: mazurca() }
  ];
})();
