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
      h.push(['buzz', b, 8, 3], ['hhsplash', b, 8, 2]);
    }
    h.push(['hhfoot', 1, 1, 1], ['hhfoot', 2, 1, 2]);   // bar 1's foot is in brackets in the score: it closes the splash only on the repeat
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
      hits: tango() }
  ];
})();
