/* Rhythm Field — the learning sequence, one step at a time.
   © Brian Hunker 2026 · GablesGuitar.com/tonal-field

   Each step is one DrumGenius loop, transcribed pulse by pulse from Mauro Battisti's
   score (Projazz Lab). Steps are added in order as each one is learned.

   A loop:
     meter      [beats, unit]            e.g. [2,4]
     pulse      note value of one grid pulse (8 = eighth, 16 = sixteenth, 12 = triplet eighth)
     group      pulses per beat, in order (the felt grouping of one bar)
     bars       bars in the loop
     tempo      quarter notes per minute (compound meters display and tap the dotted quarter, ♩. = ♩ ÷ 1.5)
     hits       [voice, bar, pulse, velocity, hold, ghost]  — bar and pulse count from 1; a pulse may be
                fractional (4.5 = halfway through pulse 4); velocity 1 soft · 2 normal · 3 accent;
                optional hold = a roll's length in pulses; optional 'ghost' brackets the note in the staff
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
      text: 'Start where the cycle has only a pulse and one even division, so the body learns the carrier before any timeline is laid on it. Binary first, then the 3-beat cycle, ending where 3/4 begins to hint at 6/8.' },
    { n: 2, title: 'Six as 3×2 and 2×3',
      text: 'Six pulses can be felt as two groups of 3 or three groups of 2, and both are even. This stage trains holding both at once (sesquialtera, hemiola). It comes before tresillo because tresillo is this stage\'s 3-in-6 carried onto a binary grid.' }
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

  /* Step 7 — Mazurka (Cape Verde Islands). 3/4 in sixteenths (12 pulses, grouped 4+4+4), four identical bars.
     Kick on the three beats; snare 1 (eighth), 3, 4 | ghost 6, 7 (eighth) | 9 (eighth, with the kick);
     hi-hat foot on 11; a sixteenth buzz on 12 into the next bar. */
  function capeMazurka() {
    var h = [];
    for (var b = 1; b <= 4; b++)
      h.push(['kick', b, 1, 2], ['snare', b, 1, 2], ['snare', b, 3, 2], ['snare', b, 4, 2],
             ['kick', b, 5, 2], ['snare', b, 6, 1, null, 'ghost'], ['snare', b, 7, 2],
             ['kick', b, 9, 2], ['snare', b, 9, 2], ['hhfoot', b, 11, 2], ['buzz', b, 12, 2, 1]);
    return h;
  }
  /* Step 8 — Zamba (Argentina). 3/4 in sixteenths, two identical bars, all on the floor tom:
     quarter on 1, dotted eighth on 5, accented sixteenth on 8, eighth on 9; the tom's rim on 11. */
  function zamba() {
    var h = [];
    for (var b = 1; b <= 2; b++)
      h.push(['ftom', b, 1, 2], ['ftom', b, 5, 2], ['ftom', b, 8, 3], ['ftom', b, 9, 2], ['ftomrim', b, 11, 2]);
    return h;
  }
  /* Step 9 — Afro 6/8 8 (brushes). Every eighth on the brushed snare; the accents move bar by bar.
     Hi-hat foot on 4 in every bar, kick on 1 of bars 1 and 3, a soft crash on the first 1. */
  function afro68brush() {
    var h = [], acc = { 1: [3, 6], 2: [2, 4], 3: [3, 6], 4: [2, 5] };
    for (var b = 1; b <= 4; b++) {
      for (var p = 1; p <= 6; p++) h.push(['brush', b, p, acc[b].indexOf(p) >= 0 ? 3 : 2]);
      h.push(['hhfoot', b, 4, 2]);
    }
    h.push(['kick', 1, 1, 2], ['kick', 3, 1, 2], ['crash', 1, 1, 1]);
    return h;
  }
  /* Step 10 — Sega 1 (Mauritius). 12/8, two bars. Kick on the first and last eighth of each beat,
     closed hi-hat on the middle eighth, cross-stick with it on beats 2 and 4; bar 2 adds a hat on 3. */
  function sega1() {
    var h = [];
    for (var b = 1; b <= 2; b++) {
      [1, 3, 4, 6, 7, 9, 10, 12].forEach(function (p) { h.push(['kick', b, p, 2]); });
      [2, 5, 8, 11].forEach(function (p) { h.push(['hh', b, p, 2]); });
      h.push(['xstick', b, 5, 2], ['xstick', b, 11, 2]);
    }
    h.push(['hh', 2, 3, 2]);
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
        { title: 'Polka Face', artist: '"Weird Al" Yankovic', rec: 'on <i>Alpocalypse</i> (2011): a polka medley of the pop hits of the day (Lady Gaga, Britney Spears, Katy Perry, Justin Bieber…)', tempo: null, where: null,
          note: 'The polka as a pop crossover: chart songs re-set over oom-pah. Find the bass on each beat and the chord between: that pair is the loop\'s kick and snare.' },
        { title: 'Ievan polkka', artist: 'Loituma', rec: 'Finnish a cappella quartet, 1995; a viral internet hit in 2006, then a Hatsune Miku (Vocaloid) cover in 2007', tempo: null, where: null,
          note: 'A Finnish polka with no instruments at all: the voices carry the beat and the off-beat themselves. Listen for which voices take which.' },
        { title: 'Biondina', artist: 'Secondo Casadei e la sua Orchestra', rec: 'Casadei\'s own polka; the Columbia 78 label calls it "Polka"', tempo: null, where: null,
          note: 'The historical anchor: the founder of the Romagna orchestra playing his own tune, the liscio polka this loop comes from.' }
      ],
      sources: [['Polka — Wikipedia', 'https://en.wikipedia.org/wiki/Polka'], ['The polka in Polish-American life — Polish Music Center, USC', 'https://polishmusic.usc.edu/?p=3933'],
        ['Alpocalypse ("Polka Face") — Wikipedia', 'https://en.wikipedia.org/wiki/Alpocalypse'], ['Ievan polkka — Wikipedia', 'https://en.wikipedia.org/wiki/Ievan_polkka'],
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
        '<b>The triangle and what it tells you.</b> The <i>\'tit fer</i>, "little iron", was first forged from the tines of rice and hay rakes. Before amplification its ringing chime carried over the voices, stamping feet and clapping, so the dancers could keep the beat. That was its job. The player rings it with an open hand and mutes it by closing the fingers over one side, and the ring-and-mute pattern changes with the dance. A two-step goes open, close / open, close, while a waltz goes close, open, open. So yes, the sound carries an instruction: the triangle by itself tells a dancer which dance is on and where its cycle turns. (That reading is ours; the sources say only that it kept the dancers on the beat.) In the mid-1930s amplification arrived, string bands absorbed Western swing, and drums replaced the triangle. That is why DrumGenius\'s version is a drum kit: it is the post-1930s dance-hall band. Older Cajun musicians even have a name for the two-step\'s pulsing bass drum, the loop\'s kick on 1 and 3: the "rice pump", after the one-cylinder pumps that flood the rice fields (Louis Michot of the Lost Bayou Ramblers). The triangle came back with the traditional revival. Triangle players were often women, frequently left off the record credits; Christine Balfa\'s 2008 album is the only all-triangle record in Cajun music.'
      ],
      examples: [
        { title: 'Down at the Twist and Shout', artist: 'Mary Chapin Carpenter, with BeauSoleil', rec: '1991; No. 2 on the US country chart, Grammy for Best Female Country Vocal Performance (1992), played at Super Bowl XXXI (1997)', tempo: null, where: null,
          note: 'The two-step on country radio: a New Jersey-born singer\'s song about a Cajun dance hall in Bethesda, Maryland, with the Louisiana band BeauSoleil playing. Does the band keep the backbeat on 2 and 4 over the bass on 1 and 3?' },
        { title: 'Rice Pump', artist: 'Lost Bayou Ramblers', rec: 'on <i>Kalenda</i> (2017), Grammy for Best Regional Roots Music Album (2018)', tempo: null, where: null,
          note: 'A Lafayette band that runs Cajun music through punk and electronics, naming a track after the old musicians\' word for the two-step\'s bass drum. Listen for the pump, and whether it falls where the loop\'s kick does, on 1 and 3.' },
        { title: 'Evangeline Special', artist: 'Iry LeJeune', rec: '1948, his first record (Opera 105-A, B-side of "Love Bridge Waltz")', tempo: null, where: null,
          note: 'The historical anchor: the record that started the post-war return of the accordion to Cajun dance halls, accordion, fiddle and voice over a steady two-step.' }
      ],
      sources: [['Cajuns — 64 Parishes', 'https://64parishes.org/entry/cajuns'], ['Cajun — Wikipedia', 'https://en.wikipedia.com/wiki/Cajun'],
        ['Bayou Teche and the Acadians — The Historic New Orleans Collection', 'https://www.hnoc.org/node/1753'], ['Cajun music — Wikipedia', 'https://en.wikipedia.org/wiki/Cajun_music'],
        ['Cajun accordion — Wikipedia', 'https://en.wikipedia.org/wiki/Cajun_accordion'], ['Cajun & Creole instruments: the triangle — Lafayette Travel', 'https://www.lafayettetravel.com/blog/stories/post/cajun-creole-instruments-triangle/'],
        ['Smithsonian Folklife Festival 1983: Cajun music', 'https://folklife-media.si.edu/docs/festival/program-book-articles/FESTBK1983_15.pdf'],
        ['Mary Chapin Carpenter and BeauSoleil at the Super Bowl — Rolling Stone', 'https://www.rollingstone.com/music/music-country/mary-chapin-carpenter-twist-and-shout-beausoleil-1077854/'],
        ['Down at the Twist and Shout — Wikipedia', 'https://en.wikipedia.org/wiki/Down_at_the_Twist_and_Shout'],
        ['The Twist and Shout, Bethesda — DC Theater Arts', 'https://dctheaterarts.org/?p=79307'],
        ['Lost Bayou Ramblers on Kalenda ("rice pump") — Bandcamp Daily', 'https://daily.bandcamp.com/lost-bayou-ramblers-kalenda-interview'],
        ['Best Regional Roots Music Album, 2018 — Grammy', 'https://www.grammy.com/awards/categories/best-regional-roots-music-album/2018/']],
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
        { title: 'Santa María (del Buen Ayre)', artist: 'Gotan Project', rec: 'on <i>La Revancha del Tango</i> (2001); in the film <i>Shall We Dance?</i> (2004)', tempo: null, where: null,
          note: 'Electronic tango from a Paris-based trio: bandoneón and strings over a programmed beat. Does the beat mark all four beats like the loop\'s kick and snare, and where does the bandoneón drag?' },
        { title: 'El Tango de Roxanne', artist: 'Ewan McGregor, José Feliciano, Jacek Koman', rec: 'from <i>Moulin Rouge!</i> (2001): the Police\'s "Roxanne" fused with Mariano Mores\'s tango "Tanguera"', tempo: null, where: null,
          note: 'A rock song turned into a tango for a Hollywood musical. (Sting first conceived "Roxanne" as a bossa nova and credits Stewart Copeland with suggesting a tango rhythm for its final form.) Listen for the marcato under the voices, and the drags into the beat.' },
        { title: 'Pensalo bien', artist: 'Juan D\'Arienzo y su Orquesta Típica, Alberto Echagüe', rec: '1938', tempo: '♩ ≈ 136 (≈ 68 walking steps a minute)', where: null,
          note: 'The historical anchor: D\'Arienzo, "king of the beat", staccato and driving, faster than the loop. For the smooth end of the Golden Age, set it beside Di Sarli\'s "Bahía Blanca" (1957), about ♩ 112.' }
      ],
      sources: [['Tango — Wikipedia', 'https://en.wikipedia.org/wiki/Tango'], ['History of the tango — Wikipedia', 'https://en.wikipedia.com/wiki/History_of_tango'],
        ['Sensual and scandalous: how tango took the world by storm — National Geographic', 'https://www.nationalgeographic.com/premium/article/tango-birth-origins-dance-ballroom-buenos-aires-argentina'],
        ['Tangomania in Paris — Cambridge Core', 'https://www.cambridge.org/core/product/319F143BF6A23EB9EC1EAE9995C969BC/core-reader'],
        ['Accompaniment glossary (marcato, yumba) — Leiden University', 'https://scholarlypublications.universiteitleiden.nl/access/item%3A2930760/view'],
        ['Listening to tango dance music: a beginner\'s guide — Todo Tango', 'https://www.todotango.com/english/history/chronicle/448/listening-to-tango-dance-music-a-beginners-guide/'],
        ['What makes Golden Age tango so great for dancing (tempos) — Paul Lohman', 'https://paullohman.com/what-make-golden-age-tango-music-so-great-for-dancing/'],
        ['Structure of the music — Tangology 101', 'https://www.tangology101.com/main.cfm/tagname/Structure of the Music/id/7'],
        ['La yumba — Wikipedia', 'https://en.wikipedia.org/wiki/La_yumba'], ['Osvaldo Pugliese and La Yumba — Tangology 101', 'https://tangology101.com/main.cfm/id/63'],
        ['Pugliese–Lefcovich discography (La Yumba, 21-08-1946) — Tangoteca', 'https://tangoteca.all2all.org/Pugliese-Lefcovich/index.html'],
        ['Gotan Project ("Santa María" in Shall We Dance?) — Wikipedia', 'https://en.wikipedia.org/wiki/Gotan_Project'],
        ['Roxanne, and El Tango de Roxanne — Wikipedia', 'https://en.wikipedia.org/wiki/Roxanne_(The_Police_song)']],
      hits: tango() },
    { n: 4, stage: 1, id: 'huayno', title: 'Huayno Puneño', origin: 'Perù', catalog: 'World',
      meter: [2, 4], pulse: 8, group: [2, 2], bars: 4, tempo: 170,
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
          note: 'The historical anchor: Puno\'s best-known huayno, recorded by most of the great Andean folk singers. Search the title, pick a version, and count the long-short-short under the melody.' },
        { title: 'Pawachkanñam', artist: 'Atuq Sisa with Renata Flores', rec: '2023: Ayacucho huayno fused with blues', tempo: null, where: null,
          note: 'Renata Flores, the Quechua-language trap singer, with an Ayacucho fusion band that says it kept the huayno\'s essence while adding the blues. Not Puno: listen for whether the long-short-short survives under the band.' },
        { title: 'El cóndor pasa', artist: 'Daniel Alomía Robles (composer, 1913); many recordings', rec: 'the fast closing section is a huayno', tempo: null, where: 'the closing fast section only; the slow opening is a harawi, a different song form',
          note: 'Simon & Garfunkel\'s 1970 "El Cóndor Pasa (If I Could)", sung over Los Incas\' instrumental track, carried the slow melody around the world. For the huayno, choose a version that keeps the fast ending, and notice where the long-short-short starts.' }
      ],
      sources: [['Huayno — Wikipedia', 'https://en.wikipedia.org/wiki/Huayno'], ['Huayño — Encyclopaedia Britannica', 'https://www.britannica.com/art/huayno'],
        ['Huayno — Encyclopedia of Popular Music of the World (Mendívil), via Scribd', 'https://www.scribd.com/document/610074488/Huayno-2014'],
        ['Huayno y la cacharpaya — Memoria Chilena', 'https://www.memoriachilena.gob.cl/602/w3-article-93995.html'],
        ['Festivity of Virgen de la Candelaria of Puno — UNESCO', 'https://ich.unesco.org/en/RL/festivity-of-la-candelaria-of-puno-00956'],
        ['Candelaria festivity recognized as Intangible Heritage — Andina', 'https://andina.pe/Ingles/noticia-candelaria-festivity-recognized-as-intangible-cultural-heritage-of-humanity-533136.aspx'],
        ['Rosendo Huirse — Wikipedia (es)', 'https://es.wikipedia.org/wiki/Rosendo_Huirse'], ['Música puneña en Fiestas Patrias — Sudaca', 'https://sudaca.pe/noticia/author/jorge-luis-tineo/'],
        ['Cástor Vera Solano and the Conjunto Orquestal Puno — PUCP thesis', 'https://tesis.pucp.edu.pe/bitstreams/c7399d4f-a172-4ab1-b679-211c4ea215f8/download'],
        ['Atuq Sisa and Renata Flores: huayno with a blues heartbeat — El Búho', 'https://elbuho.pe/2023/09/desde-ayacucho-atuq-sisa-y-renata-flores-se-unen-para-crear-huayno-con-latidos-bluseros/'],
        ['Renata Flores — Wikipedia', 'https://en.wikipedia.org/wiki/Renata_Flores'],
        ['El Cóndor Pasa (song) — Wikipedia', 'https://en.wikipedia.org/wiki/El_C%C3%B3ndor_Pasa_(song)']],
      hits: huayno() },
    { n: 5, stage: 1, id: 'valzer', title: 'Valzer', origin: 'Italy', catalog: 'World',
      meter: [3, 4], pulse: 4, group: [1, 1, 1], bars: 4, tempo: 175,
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
        { title: 'Piano Man', artist: 'Billy Joel', rec: '1973; a fast waltz in 3/4', tempo: '♩ ≈ 170 (the published Musicnotes edition)', where: null,
          note: 'The best-known pop waltz, at almost exactly the loop\'s tempo. Sheet music writes it in 3/4; listen to the drums and decide whether they play 3/4 or 6/8, the question Stage 2 takes up.' },
        { title: 'La valse d\'Amélie', artist: 'Yann Tiersen', rec: 'from the soundtrack of <i>Amélie</i> (2001); a valse musette', tempo: null, where: null,
          note: 'The French accordion waltz, a cousin of the liscio valzer, written for a film. Bass on 1, chords on 2 and 3.' },
        { title: 'Romagna mia', artist: 'Secondo Casadei e la sua Orchestra; today Mirko Casadei', rec: 'composed and first recorded 1954; played at the 2024 Sanremo Festival for its 70th anniversary', tempo: null, where: null,
          note: 'The historical anchor, still alive: at Sanremo 2024 Mirko Casadei played it with a young liscio band whose bassist was 12, after it had become the song of the volunteers who dug Romagna out of the mud of the 2023 floods. Bass on 1, two chords after.' }
      ],
      sources: [['Waltz — Wikipedia', 'https://en.wikipedia.com/wiki/Waltz'], ['Waltz (music) — Wikipedia', 'https://www.wikipedia.org/wiki/Waltz_music'],
        ['Viennese waltz — Wikipedia', 'https://en.wikipedia.com/wiki/Viennese_waltz'], ['History of the waltz — National Geographic', 'https://www.nationalgeographic.com/history/history-magazine/article/history-waltz-dance-vienna'],
        ['How the waltz conquered the world — Scottish Chamber Orchestra', 'https://sco.org.uk/news/how-the-waltz-conquered-the-world'],
        ['The Ländler — Smithsonian Magazine', 'https://www.smithsonianmag.com/history/la-raza-a-complicated-history-180958736/'],
        ['Le radici di Romagna mia — il Resto del Carlino', 'https://www.ilrestodelcarlino.it/cesena/cronaca/le-radici-di-romagna-mia-fa2362b7'],
        ['Il ballo dei romagnoli — il Resto del Carlino', 'https://www.ilrestodelcarlino.it/speciali/140-anni/il-ballo-dei-romagnoli-un-820411f4'],
        ['Raoul Casadei and Ciao mare — il Fatto Quotidiano', 'https://www.ilfattoquotidiano.it/2021/03/13/raoul-casadei-licona-del-folk-romagnolo-dal-leggendario-vai-col-liscio-cosi-la-tradizione-antica-e-diventata-pop/6132310/'],
        ['Regolamento danze regionali 2024 (tempos) — FIDS', 'https://www.federdanza.it/images/2024/RASF/aggiornato_Settore_Danze_Regionali_2024.pdf'],
        ['Piano Man (song) — Wikipedia', 'https://en.wikipedia.org/wiki/Piano_Man_(song)'],
        ['Piano Man, published edition (3/4, ♩ 170) — Musicnotes', 'https://www.musicnotes.com/sheetmusic/piano-tutorial-easy/piano-man-easy/MN0197889'],
        ['La valse d\'Amélie, a valse musette — Tomplay', 'https://tomplay.com/blog/post/8-great-accordion-sheet-music-titles-for-accordionists-of-all-levels'],
        ['Romagna mia at Sanremo 2024 — il Resto del Carlino', 'https://www.ilrestodelcarlino.it/cultura/sanremo-romagna-mia-tgni6cd5']],
      hits: valzer() },
    { n: 6, stage: 1, id: 'mazurca', title: 'Mazurca', origin: 'Italy', catalog: 'World',
      meter: [3, 4], pulse: 4, group: [1, 1, 1], bars: 8, tempo: 140,
      step: 'Three even beats again, slower than the valzer, in an 8-bar loop. The music leans on 2 or 3 instead of 1; the dancers go down on 1 and only slightly up on 2.',
      listen: 'Kick on 1, snare on 2 and 3, the hi-hat on every beat, as in step 5. The changes are in the second half: the drag (a long note on 3 ending in two 64th-note snares) now comes every two bars, in bars 4, 6 and 8, and in bars 4 and 8 the sixteenth before beat 2 is snare alone, where the valzer also had the hi-hat. Two passes of the loop make 16 bars, the length of one part of a liscio mazurka.',
      kitNote: 'Liscio orchestras have had a drum kit since Secondo Casadei added one, with saxophone and singer, to the old Romagna line-up of violin, C clarinet, double bass and guitar, so the kit is the band\'s own rhythm section. Tempo ♩ 140: FIDS sets liscio tradizionale mazurkas at 46–47 bars a minute (♩ 138–141), against 58–59 for the valzer.',
      history: [
        '<b>From Mazovia.</b> In Polish the mazurka is simply the <i>mazur</i>, and until the mid-20th century a Mazur was an inhabitant of Mazovia, the region around Warsaw. The dance was known in Poland by the 15th century and had become a popular court dance by the 17th; it is one of Poland\'s five national dances, in 3/4 or 3/8 at a lively tempo. The mazurka as a form draws on three folk dances: the mazur, the slow kujawiak and the fast oberek. Its mark is the mazur\'s accent, strong and placed unsystematically on the second or third beat.',
        '<b>Into the ballrooms.</b> In the 19th century the mazurka, alongside the polka, became popular in the ballrooms and salons of Europe. It began as a dance for four or eight couples. The polka-mazurka, which dance manuals from 1857 call a round dance combining the polka and the mazurka, is danced in waltz hold: a slide, a cut and a small hop on 3, turning half a turn every two bars. The best-known mazurkas are Chopin\'s 59 for solo piano, written between 1824 and 1849, and he meant them not to be danced to. The dance is alive today: it is one of the standard partner dances of balfolk, the folk-dance balls of France, Belgium and their neighbours, which have grown since about 2000. And in the French Caribbean a creolised mazurka, the mazouk, turned in Paris from around 1979 into zouk, the dance music the band Kassav\' made popular around the world.',
        '<b>The third dance of the liscio.</b> In Romagna around 1900 the violinist Carlo Brighi, called Zaclèn, who had played in opera orchestras (at times alongside Toscanini), took dance music built on alternating waltzes, polkas and mazurkas to the circles, squares and halls of the region, and brought the guitar into the band. Secondo Casadei began as Brighi\'s violinist, founded his own orchestra in 1928 and added saxophone, drum kit and singer. His nephew Raoul took the orchestra over when Secondo died in 1971 and made liscio a national craze in the 1970s. Italian sources describe the mazurka as a turning folk dance in triple time but at a moderate tempo.',
        '<b>What the dancer hears.</b> Waltz and mazurka both have three equal steps to the bar; they differ in which beat is stressed, the waltz on 1 and the mazurka on 2. Italian mazurka tunes are full of triplets and sharp dotted figures, and their phrases tend to close on two accented quarter notes and a rest, which a waltz does not do. The music comes in parts of 16 bars, 48 beats; the 48th is a pause, and liscio dancers stop on it with a figure called the <i>passo stop</i>. The 19th-century polka-mazurka hopped on 3; liscio as FIDS codifies it keeps the steps smooth, down on 1 and only slightly up on 2.'
      ],
      examples: [
        { title: 'La mazurka di periferia', artist: 'Raoul Casadei (Orchestra Casadei)', rec: 'written by Raoul with his uncle Secondo; the hit that followed Ciao mare in 1974, sung in two voices', tempo: null, where: null,
          note: 'The historical anchor, one of Raoul Casadei\'s most famous hits. Tap its tempo and set it against the FIDS competition range, ♩ 138–141.' },
        { title: 'Di La Xaar (mazurka)', artist: 'Sons Libres', rec: 'on <i>Contes de pluie</i>, an album of balfolk dances (bourrée, scottish, cercle circassien…)', tempo: null, where: null,
          note: 'The mazurka as Europe\'s folk-dance balls play it now. The same album has a Cape Verdean mazurka, Noite de Sol (step 7): play both and compare where the weight falls.' },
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
        ['La mazurca (16-bar parts, passo stop) — balloliscio.it', 'http://www.balloliscio.it/balli_principali.htm'],
        ['Folk dance (balfolk) — Wikipedia', 'https://en.wikipedia.org/wiki/Folk_dance'],
        ['Contes de pluie — Last.fm', 'https://www.last.fm/music/Sons+Libres/Conte+de+Pluie']],
      hits: mazurca() },
    { n: 7, stage: 1, id: 'mazurkacv', title: 'Mazurka', origin: 'Cape Verde Islands', catalog: 'World',
      meter: [3, 4], pulse: 16, group: [4, 4, 4], bars: 4, tempo: 116,
      step: 'The 3/4 bar now moves in sixteenths. Beats 1 and 3 go long-short-short (an eighth, then two sixteenths); beat 2 turns the figure around, short-short-long.',
      listen: 'The kick marks all three beats (pulses 1, 5, 9); in the valzer and the Italian mazurca it sounded only on 1. The snare fills in around it: an eighth on 1, sixteenths on 3 and 4, a ghost note on 6 (bracketed, as in the score), an eighth on 7, an eighth with the kick on 9. The hi-hat foot closes on 11, and a sixteenth-note buzz on 12 leans into the next 1, as the tango\'s buzzed eighth did. All four bars are the same. The huayno (step 4) spread long-short-short across a whole 2/4 bar; here it fits inside one beat.',
      kitNote: 'Cape Verdean mazurkas are string-band music: a violin leads and guitars accompany, and the sources found for this step describe no drum part. So the loop is DrumGenius\'s translation for kit, and there is no separate ensemble. Tempo ♩ 116 is a guess; tap a recording to set it.',
      history: [
        '<b>European dances that stayed.</b> In the 19th century the polka, mazurka, waltz and galop reached Cape Verde, along with the contradança and the quadrille, and until the 1940s they were the islands\' usual dance entertainment. Most faded. A few stayed on as regional practice: the contradança on São Nicolau and Santo Antão, and the mazurka and the waltz. The researcher Gláucia Nogueira, whose 2020 doctoral thesis is on these dances, credits Cape Verde\'s violinists with turning them into a local tradition. Of all of them, she writes, it is the mazurka that is still being composed and recorded today, both instrumental and sung.',
        '<b>Strings, not drums.</b> In Cape Verde the mazurka is played by acoustic bands led by a violinist, with guitarists accompanying. Santo Antão is known for its mazurka and contredanse rhythms, which the label Lusafrica says were probably brought by French sailors. The island\'s best-known group, Cordas do Sol (formed 1994), plays the mazurka alongside the cola-sanjom, coladeira and morna, adapted for contemporary instruments.',
        '<b>Where it lives now.</b> The mazurka is composed far beyond the northern islands. Djinho Barbosa, born in Assomada on Santiago in 1964 and since 2017 director of the Pedro Pires Institute for Cape Verdean Studies at Bridgewater State University in Massachusetts, put an instrumental mazurka on his 2006 album <i>Trás di son</i>; he says its three instrumentals sum up his musical experience. Val Xalino, a Mindelo singer who settled in Gothenburg, Sweden, recorded one for <i>Bem Balançód</i> (2013), an album made with his son Roberto. And Sons Libres put a "mazurka du Cap Vert" on an album of balfolk dances, next to a European mazurka: an easy way to compare this step with step 6.',
        '<b>What the kit is saying.</b> Steps 5 and 6 put the kick on 1 only, a dance band\'s oom-pah-pah. Here the kick takes every beat, so the beats themselves are flat and even and all the motion moves inside them: each beat is cut into sixteenths and filled long-short-short or short-short-long. The buzz on the last sixteenth is the only sustained sound, a pickup into the next bar.'
      ],
      examples: [
        { title: 'Topada na mazurka', artist: 'Djinho Barbosa', rec: 'instrumental, on his 2006 album <i>Trás di son</i>', tempo: null, where: null,
          note: 'A mazurka by a Santiago-born composer who now works in Massachusetts. Find the three beats under the melody, then listen for what fills each one.' },
        { title: 'Mazurka de Raúl de Antão', artist: 'Val Xalino', rec: 'on <i>Bem Balançód</i> (2013), made with his son Roberto Xalino', tempo: null, where: null,
          note: 'A Mindelo singer based in Sweden. Tap its tempo: the loop\'s ♩ 116 is a guess.' },
        { title: 'Noite de Sol (mazurka du Cap Vert)', artist: 'Sons Libres', rec: 'on <i>Contes de pluie</i>, an album of balfolk dances (bourrée, scottish, cercle circassien…)', tempo: null, where: null,
          note: 'The same album has a European mazurka, Di La Xaar (step 6). Play the two back to back: the same three beats, carried differently.' }
      ],
      sources: [['Creolized European music — Cabo Verde & its Music', 'https://eng.caboverdeamusica.online/?p=1877'],
        ['Os violinistas de Cabo Verde (Nogueira, Música Popular em Revista, 2020)', 'https://econtents.bc.unicamp.br/inpec/index.php/muspop/article/download/14675/9827/34190'],
        ['Músicas e danças europeias do século XIX em Cabo Verde (Nogueira, thesis, Coimbra 2020)', 'https://ces.uc.pt/en/doutoramentos/teses/musicas-e-dancas-europeias-do-seculo-xix-em-cabo-verde'],
        ['Mazurka — Wikipedia', 'https://en.wikipedia.org/wiki/Mazurka'], ['Cordas do Sol — Lusafrica', 'https://www.lusafrica.com/en/our-artists/cordas-do-sol'],
        ['Djinho Barbosa — Cabo Verde & its Music', 'https://eng.caboverdeamusica.online/djinho-barbosa/'], ['Trás di son — Cabo Verde & its Music', 'https://eng.caboverdeamusica.online/?p=3966'],
        ['Roberto Xalino — Wikipedia', 'https://en.wikipedia.org/wiki/Roberto_Xalino'], ['Bem Balançód — Last.fm', 'https://www.last.fm/music/Val+Xalino/Bem+Balan%C3%A7%C3%B3d'],
        ['Contes de pluie — Last.fm', 'https://www.last.fm/music/Sons+Libres/Conte+de+Pluie']],
      hits: capeMazurka() },
    { n: 8, stage: 1, id: 'zamba', title: 'Zamba', origin: 'Argentina', catalog: 'World',
      meter: [3, 4], pulse: 16, group: [4, 4, 4], bars: 2, tempo: 75,
      step: 'Quarter, dotted eighth and sixteenth, eighth: a 3/4 bar starting to imply 6/8.',
      listen: 'Everything is on the floor tom, standing in for the bombo legüero: a quarter on 1, a dotted eighth on beat 2, an accented sixteenth just before beat 3 (pulse 8), an eighth on 3, and then the tom\'s rim on the last eighth (pulse 11). The head marks all three beats of the 3/4. But the weight sits in the second half of the bar, pulses 7 to 12, where 6/8 puts its second beat: the accent and three of the five strokes fall there. The dotted eighth and sixteenth is the Italian mazurca\'s figure (step 6), moved from beat 1 to beat 2, played in every bar, and accented on the short note.',
      kitNote: 'The zamba is played on guitar and the bombo legüero, a deep drum hollowed from a tree trunk with skin heads. The player strikes the head (parche) and the wooden rim (aro); one UNLP teaching method gives each hand one of the two sounds, and players differ on which hand takes which. DrumGenius puts the head on the floor tom and the rim on the floor tom\'s rim, so the kit version is already a direct translation and there is no separate ensemble. Tempo ♩ 75 follows the ♩. = 50 written on Lilián Saba\'s piano part of the Ábalos brothers\' zamba Agitando pañuelos.',
      history: [
        '<b>From the zamacueca.</b> The zamba descends from the zamacueca, a couple dance of colonial Peru, and reached Argentina through Upper Peru (today\'s Bolivia) and through Chile between 1825 and 1830. In Argentina it became a folk dance of the northwest, danced by a couple dancing apart, each swinging a handkerchief (pañuelo); Santiago del Estero and Tucumán both claim it. It is slow, and played mainly on guitar and bombo legüero. Unofficially, Argentines celebrate a Day of the Zamba on 7 April, the date a zamba was first registered with SADAIC, the composers\' society.',
        '<b>3/4 or 6/8?</b> Musicians still disagree about the meter. Some write the zamba purely in 6/8; Adolfo Ábalos and Hilda Herrera hold that it is purely 3/4; the musician Juan Falú hears a mix, a 3/4 base under a 6/8 melody. Lilián Saba\'s piano part for the Ábalos brothers\' zamba Agitando pañuelos writes Falú\'s version out: the right hand sings in 6/8 while the left keeps 3/4, its chords falling with the bombo\'s accented head strokes. That two-way bar is where this loop sits, and why it closes Stage 1.',
        '<b>What the drum is saying.</b> In the zamba the bombo\'s head holds the 3/4, and so does the loop: the tom strikes 1, 2 and 3. Everything else leans. The dotted eighth stretches beat 2, the accented sixteenth throws its weight onto beat 3, and the rim answers on the last eighth. Against a melody in 6/8 the same bar holds two meters at once, which is the subject of Stage 2.',
        '<b>Where you hear it now.</b> "Alfonsina y el mar", Ariel Ramírez and Félix Luna\'s zamba for Mercedes Sosa (first released on <i>Mujeres argentinas</i>, 1969), is now an international song: a Spotify search in November 2020 returned 909 recordings of it. The Mexican pop singer Natalia Lafourcade released her version in March 2021, and the Israeli jazz bassist Avishai Cohen recorded it on his 2009 album <i>Aurora</i>. The Spanish pop star Rosalía sang it a cappella at her 2022 Motomami concerts in Buenos Aires, saying it was one of the first songs she learned, and again at a 2026 concert there when a fan quoted it. Its score is marked "tempo de zamba".'
      ],
      examples: [
        { title: 'Alfonsina y el mar', artist: 'Natalia Lafourcade', rec: 'single, March 2021', tempo: null, where: null,
          note: 'A Mexican pop star\'s version of the best-known zamba. Count the three beats, then try two groups of three across the same bar: the zamba holds both.' },
        { title: 'Alfonsina y el mar', artist: 'Avishai Cohen', rec: 'on <i>Aurora</i> (2009)', tempo: null, where: null,
          note: 'An Israeli jazz bassist\'s version. Does his band keep the bombo\'s three beats, or drift toward 6/8?' },
        { title: 'Zamba para olvidarte', artist: 'Mercedes Sosa, Diego Torres, Facundo Ramírez', rec: 'on <i>Cantora</i> (2009), Sosa\'s last album, of duets; written by Julio Fontana and Daniel Toro', tempo: null, where: null,
          note: 'Argentina\'s great folk voice with a pop star. Listen for a bombo under the guitars, and whether it marks all three beats as the loop\'s tom does.' }
      ],
      sources: [['Zamba (artform) — Wikipedia', 'https://en.wikipedia.org/wiki/Zamba_(artform)'],
        ['¿Cuál es el origen de la palabra zamba? — Billiken', 'https://billiken.lat/interesante/cual-es-el-origen-y-el-significado-de-la-palabra-zamba/'],
        ['Zamba — EcuRed', 'https://www.ecured.cu/Zamba'], ['Agitando pañuelos (zamba), piano part by Lilián Saba — educ.ar', 'https://backend.educ.ar/refactor_resource/get-attachment/24596'],
        ['Bombo legüero — Wikipedia', 'https://en.wikipedia.org/wiki/Bombo_leguero'],
        ['A method for the bombo legüero — UNLP (JIDAP 2019)', 'https://jornadassecyt.fba.unlp.edu.ar/JIDAP2019/jidap/eje1/eje1-07.pdf'],
        ['Teaching the bombo legüero — SEDICI, UNLP', 'https://sedici.unlp.edu.ar/handle/10915/80536'],
        ['Alfonsina y el mar — Wikipedia', 'https://en.wikipedia.org/wiki/Alfonsina_y_el_mar'],
        ['Alfonsina y el mar ("tempo de zamba") — El Litoral', 'https://www.ellitoral.com/escenarios-sociedad/alfonsina-mar-sublime-cancion_0_X02wMBHVDc.html'],
        ['Deconstructing Argentine women: Alfonsina y el mar — Twentieth-Century Music', 'https://cambridge.org/core/journals/twentieth-century-music/article/deconstructing-argentine-women-gender-nation-and-identity-in-alfonsina-y-el-mar/800C1C53623E57CF46121138DDA43FD5'],
        ['Natalia Lafourcade — music', 'https://natalialafourcade.com.mx/en/music'], ['Aurora — Avishai Cohen', 'https://avishaicohen.com/?p=371'],
        ['Rosalía in Buenos Aires, 2022 — El Dínamo', 'https://www.eldinamo.cl/entretencion/2022/08/26/rosalia-se-emociono-hasta-las-lagrimas-durante-su-concierto-en-argentina/'],
        ['Rosalía in Buenos Aires, 2026 — La Nación', 'https://www.lanacion.com.ar/espectaculos/musica/rosalia-la-unica-del-madre-mia-que-lio-el-otro-dia-al-concierto-que-nunca-olvidaremos-nid02082026/'],
        ['Cantora, un viaje íntimo — Wikipedia', 'https://en.wikipedia.org/wiki/Cantora,_un_Viaje_%C3%8Dntimo'],
        ['Zamba para olvidarte — The Clinic', 'https://www.theclinic.cl/2009/05/24/mercedes-sosa-vuelve-a-lo-grande/']],
      hits: zamba() },
    { n: 9, stage: 2, id: 'afro68brush', title: 'Afro 6/8 8 (brushes)', origin: 'Cuba', catalog: 'Afro-Cuban',
      meter: [6, 8], pulse: 8, group: [3, 3], bars: 4, tempo: 150,
      step: 'The ternary carrier by itself: every eighth of 6/8 on the brushed snare, with accents.',
      listen: 'Six brush taps a bar, four bars, never a gap: only the accents move. Bars 1 and 3 accent pulses 3 and 6, the last of each group of three. Bar 2 accents 2 and 4, two pulses apart: the grouping by twos. Bar 4 accents 2 and 5, three apart again but one pulse early. Read two bars as one 12-pulse cycle and the accents fall on 3, 6, 8, 10, then on 3, 6, 8, 11. Under them the feet keep the dotted-quarter beat: the hi-hat foot on pulse 4 of every bar, the kick on 1 of bars 1 and 3, with a soft crash on the very first 1.',
      kitNote: 'DrumGenius\'s brush version of the Afro-Cuban 6/8, a drum-kit groove: snare played with wire brushes, feet on the dotted-quarter beat. The 6/8\'s own timeline, the bell, is carried by DrumGenius\'s Afro 6/8 loops 1–7, later in this sequence. The brush sound is synthesized (no free recorded brush samples were found), so treat its timbre as a sketch. Tempo ♩. 100 is a guess at a medium 6/8; on this step the tap counts dotted quarters.',
      history: [
        '<b>A cross-rhythm becomes a jazz standard.</b> Wikipedia calls Mongo Santamaría\'s "Afro Blue" (1959) the first jazz standard built on a typical African 3:2 cross-rhythm, or hemiola. Its bass plays six cross-beats in every bar of 12/8, sounding the six secondary beats, while the flute and marimba solos lean on the four primary beats: four beats of three against six beats of two, inside one twelve-pulse bar. That double reading is what this stage trains.',
        '<b>And turned around.</b> In 1963 John Coltrane recorded the tune with Elvin Jones on drums, and Jones took the opposite approach, two cross-beats over each bar of a 3/4 waltz (2:3). In Wikipedia\'s words they reversed the metric hierarchy of Santamaría\'s composition, playing in swung 3/4 instead of 6/8 or 12/8; it calls that swung 3/4 perhaps the most common example of overt cross-rhythm in jazz.',
        '<b>What the loop is saying.</b> With one sound on every pulse, the only way to group the six is by accent. The loop changes the grouping bar by bar, threes, twos, threes, then threes displaced by one pulse, while the feet stay on the threes. The body keeps the dotted-quarter beat and the hands slip between the two readings of six. Nothing yet tells you which reading is the timeline: the bell, which settles that, comes later.'
      ],
      examples: [
        { title: 'Afro Blue', artist: 'Mongo Santamaría', rec: '1959', tempo: null, where: null,
          note: 'The 3:2 cross-rhythm made into a jazz standard: the bass plays six cross-beats a bar while the solos lean on four. Try hearing both at once.' },
        { title: 'Afro Blue', artist: 'John Coltrane Quartet (Elvin Jones, drums)', rec: '<i>Live at Birdland</i>, 1963', tempo: null, where: null,
          note: 'The same tune turned around: a fast 3/4 with two cross-beats over each bar. Play it after Santamaría\'s and hear the twelve regrouped.' },
        { title: 'Maybe Tomorrow', artist: 'Daymé Arocena', rec: 'on <i>Cubafonía</i> (2017), sung in English', tempo: null, where: null,
          note: 'A Havana singer\'s English-language song that timba.com files as "6/8 Afro". Find the dotted-quarter beat first, then the twos inside it.' }
      ],
      sources: [['Afro Blue — Wikipedia', 'https://en.wikipedia.org/wiki/Afro_Blue'], ['Cubafonía review (6/8 Afro) — timba.com', 'https://www.timba.com/reviews/cubaf-nia'],
        ['Cubafonía review — All About Jazz', 'https://www.allaboutjazz.com/cubafonia-dayme-arocena-brownswood-recordings-review-by-matthew-hooke'],
        ['Daymé Arocena — Wikipedia', 'https://en.wikipedia.org/wiki/Daym%C3%A9_Arocena']],
      hits: afro68brush() },
    { n: 10, stage: 2, id: 'sega1', title: 'Sega 1', origin: 'Mauritius', catalog: 'World',
      meter: [12, 8], pulse: 8, group: [3, 3, 3, 3], bars: 2, tempo: 207,
      step: 'Every eighth of 12/8 is struck: kick on the first and last eighth of each beat, hi-hat on the middle one, cross-stick joining the hat on beats 2 and 4.',
      listen: 'Each dotted-quarter beat goes kick, hat, kick. The last kick of one beat sits right before the first kick of the next, so the kick is heard in pairs that straddle the beats: 3–4, 6–7, 9–10, 12–1. The hat alone marks the four groups of three (pulses 2, 5, 8, 11); the cross-stick takes every second hat (5 and 11), halving the bar into groups of six, a backbeat set on the middle eighth of beats 2 and 4. Bar 2 adds one hat on 3, with the kick. Step 9 put one sound on every pulse and moved the accents; here three sounds share the twelve pulses, and apart from that one hat every layer repeats every three pulses or every six. No layer groups the pulses in twos.',
      kitNote: 'Traditional sega, sega tipik, is played on three instruments under the singers: the ravanne (a goatskin frame drum), the maravanne (a box rattle) and the triangle. No pulse-by-pulse source for their parts was found, so this step has only DrumGenius\'s kit version. Tempo ♩. 138: Wikipedia\'s seggae article gives sega and seggae 138–140 beats a minute, citing a Lonely Planet guide. That is a guidebook figure, not a measurement: tap a recording.',
      history: [
        '<b>From slavery to national music.</b> Sega came out of slavery on Mauritius and Réunion; Wikipedia gives its roots as African music, most notably Malagasy, and notes that it is usually in 6/8. Music in Africa hears a kinship between its rhythm and salegy, the coastal music of Madagascar. For a long time sega was rejected for its sensuality. Today it is one of the major genres of Mauritius and Réunion and has spread to the Seychelles.',
        '<b>Three instruments.</b> Sega tipik, the traditional form, is played on the ravanne, the maravanne and the triangle. UNESCO inscribed Traditional Mauritian Sega on its list of humanity\'s intangible heritage in 2014, and lists the sega tambour of Rodrigues and of the Chagos islands too. The nomination file tells how, when the old sega finally won official recognition, Mauritius discovered Ti Frère, then 64, singing "Fidelia" and "Roseda".',
        '<b>Sega goes pop.</b> In the 1970s sega met the electric guitar. Claudio Veeraragoo, a pioneer of rock sound and distorted guitar in Mauritius, wrote "Ambalaba", which the French singer Maxime Le Forestier turned into a French pop song in 1988. In the 1980s Kaya (Joseph Réginald Topize, 1960–1999) fused sega with reggae as seggae, which keeps sega\'s 6/8 and tempo under reggae\'s offbeat guitar and a faster one-drop. Sega, seggae and reggae remain the music Mauritian artists produce most.'
      ],
      examples: [
        { title: 'Di pain griyé', artist: 'Désiré François & Cassiya', rec: '2015; Cassiya was founded in 1992 in Cassis, Port Louis', tempo: null, where: null,
          note: 'Present-day Mauritian band sega. Find the four beats of the 12/8, then listen for what the drums put between them.' },
        { title: 'Seggaeman', artist: 'Kaya', rec: 'a seggae classic: sega fused with reggae', tempo: null, where: null,
          note: 'Reggae\'s offbeat guitar and one-drop laid over sega\'s 6/8. Listen for what is left of the loop\'s kick pairs.' },
        { title: 'Ambalaba', artist: 'Maxime Le Forestier', rec: '1988, French pop; written by Claudio Veeraragoo', tempo: null, where: null,
          note: 'A Mauritian sega as a French chart song. Does the twelve-pulse lilt survive the pop arrangement?' }
      ],
      sources: [['Sega (genre) — Wikipedia', 'https://en.wikipedia.org/wiki/Sega_(genre)'], ['Traditional Mauritian Sega — UNESCO', 'https://ich.unesco.org/en/RL/le-sega-mauricien-traditionnel-01003'],
        ['Traditional Mauritian Sega, nomination file — UNESCO', 'https://ich.unesco.org/doc/src/26081-EN.pdf'],
        ['Sega tipik: triangle, ravanne, maravanne — Beachcomber Magazine', 'https://cdn.beachcomber-hotels.com/beachcomber-magazine/08/58/'],
        ['Mauritian seggae — Music in Africa', 'https://www.musicinafrica.net/node/15931'], ['Seggae — Wikipedia', 'https://en.wikipedia.org/wiki/Seggae'],
        ['Kaya — Music in Africa', 'https://www.musicinafrica.net/directory/kaya'], ['Seggae explained — Red Bull', 'https://www.redbull.com/au-en/seggae-mauritius-music-explained'],
        ['Music of Mauritius — Wikipedia', 'https://en.wikipedia.org/wiki/Music_of_Mauritius'], ['Cassiya — Qobuz', 'https://www.qobuz.com/us-en/interpreter/cassiya/297035'],
        ['Claudio Veeraragoo — Pan African Music', 'https://pan-african-music.com/en/the-emblematic-mauritian-claudio-veeraragoo-reissued-on-new-compilation/'],
        ['Ambalaba (1988) — Karaoke Version', 'https://www.karaoke-version.com/karaoke/maxime-le-forestier/ambalaba.html']],
      hits: sega1() }
  ];
})();
