// Hear It: the topic sounds ("voices"). A Spark's first pad plays its voice, so the
// sounds are about the kid's topic: a dog Spark barks, a storm Spark thunders.
//
// Recorded voices are short CC0 (public domain) clips, trimmed from the ESC-50 dataset
// (github.com/karolpiczak/ESC-50, originally from freesound.org). Files live in
// studio/public/sounds/topic/<id>.mp3. The "synth" voices are made by Tone.js in
// studio/src/journeys/hear-it/sound.js, for topics no recording fits (lions, volcanoes...).
// `call` names the pad. `words` are what the offline matcher looks for in the topic. To add a voice: add a CC0
// clip and a line here (and its credit in CREDITS.md).

export const VOICES = {
  dog: { call: "Bark", says: "a dog barking", words: "dog dogs puppy puppies bark wolf wolves pet pets fox", by: "polipa", from: "https://www.freesound.org/people/polipa/sounds/117271/" },
  cat: { call: "Meow", says: "a cat meowing", words: "cat cats kitten kittens meow pet", by: "Oneirophile", from: "https://www.freesound.org/people/Oneirophile/sounds/120160/" },
  rooster: { call: "Crow", says: "a rooster crowing", words: "rooster farm morning sunrise", by: "ra_gun", from: "https://www.freesound.org/people/ra_gun/sounds/81270/" },
  hen: { call: "Cluck", says: "a hen clucking", words: "hen chicken chickens egg eggs chick", by: "felix.blume", from: "https://www.freesound.org/people/felix.blume/sounds/187549/" },
  pig: { call: "Oink", says: "a pig oinking", words: "pig pigs piglet oink", by: "TheAcidRomance", from: "https://www.freesound.org/people/TheAcidRomance/sounds/260640/" },
  cow: { call: "Moo", says: "a cow mooing", words: "cow cows moo milk cattle bull", by: "felix.blume", from: "https://www.freesound.org/people/felix.blume/sounds/202111/" },
  sheep: { call: "Baa", says: "a sheep baaing", words: "sheep lamb wool goat", by: "felix.blume", from: "https://www.freesound.org/people/felix.blume/sounds/140199/" },
  frog: { call: "Croak", says: "a frog croaking", words: "frog frogs toad pond tadpole", by: "maphill", from: "https://www.freesound.org/people/maphill/sounds/187201/" },
  crow: { call: "Caw", says: "a crow cawing", words: "crow crows raven", by: "stair", from: "https://www.freesound.org/people/stair/sounds/129264/" },
  birds: { call: "Tweet", says: "birds chirping", words: "bird birds tweet parrot robin nest forest jungle spring owl", by: "urupin", from: "https://www.freesound.org/people/urupin/sounds/122616/" },
  bees: { call: "Buzz", says: "buzzing insects", words: "bee bees insect insects bug bugs fly flies mosquito honey wasp", by: "galeku", from: "https://www.freesound.org/people/galeku/sounds/104761/" },
  crickets: { call: "Chirp", says: "crickets at night", words: "cricket crickets night grasshopper camping summer", by: "Zozzy", from: "https://www.freesound.org/people/Zozzy/sounds/59102/" },
  rain: { call: "Rain", says: "rain falling", words: "rain rainy rainforest umbrella", by: "thammo", from: "https://www.freesound.org/people/thammo/sounds/54958/" },
  waves: { call: "Waves", says: "ocean waves", words: "ocean oceans sea beach wave waves surf surfing shark sharks fish coral island", by: "Carlvus", from: "https://www.freesound.org/people/Carlvus/sounds/182613/" },
  fire: { call: "Crackle", says: "a crackling fire", words: "fire campfire flame flames camp", by: "Adam_N", from: "https://www.freesound.org/people/Adam_N/sounds/164661/" },
  drops: { call: "Drip", says: "water dripping", words: "water drip drop drops cave", by: "alienistcog", from: "https://www.freesound.org/people/alienistcog/sounds/124564/" },
  wind: { call: "Wind", says: "wind blowing", words: "wind windy tornado hurricane kite air", by: "toiletrolltube", from: "https://www.freesound.org/people/toiletrolltube/sounds/179496/" },
  thunder: { call: "Thunder", says: "thunder in a storm", words: "storm storms thunder lightning weather cloud clouds", by: "kijjaz", from: "https://www.freesound.org/people/kijjaz/sounds/144891/" },
  clap: { call: "Clap", says: "people clapping", words: "clap clapping applause cheer audience", by: "freesound", from: "https://www.freesound.org/people/freesound/sounds/25292/" },
  footsteps: { call: "Steps", says: "footsteps", words: "walk walking step steps hike hiking dance dancing", by: "RutgerMuller", from: "https://www.freesound.org/people/RutgerMuller/sounds/155858/" },
  laugh: { call: "Laugh", says: "someone laughing", words: "laugh laughing joke jokes funny comedy clown", by: "morningfrost", from: "https://www.freesound.org/people/morningfrost/sounds/118487/" },
  sneeze: { call: "Achoo", says: "a sneeze", words: "sneeze sneezing cold germ germs sick allergy", by: "Electron John", from: "https://www.freesound.org/people/Electron%20John/sounds/82538/" },
  snore: { call: "Snore", says: "someone snoring", words: "sleep sleeping snore snoring dream dreams bed bedtime", by: "Erik Pritzens", from: "https://www.freesound.org/people/Erik%20Pritzens/sounds/151557/" },
  knock: { call: "Knock", says: "a knock on a door", words: "door knock knocking house home", by: "payattention", from: "https://www.freesound.org/people/payattention/sounds/81001/" },
  creak: { call: "Creak", says: "a creaky door", words: "haunted ghost ghosts spooky halloween castle creak", by: "kyles", from: "https://www.freesound.org/people/kyles/sounds/51805/" },
  typing: { call: "Type", says: "typing on a keyboard", words: "computer computers typing code coding keyboard programming", by: "bsumusictech", from: "https://www.freesound.org/people/bsumusictech/sounds/62594/" },
  clock: { call: "Tick", says: "a clock ticking", words: "clock clocks time watch tick", by: "fauxpress", from: "https://www.freesound.org/people/fauxpress/sounds/42139/" },
  alarm: { call: "Ring", says: "an alarm clock ringing", words: "alarm wake", by: "snowflakes", from: "https://www.freesound.org/people/snowflakes/sounds/72195/" },
  glass: { call: "Crash", says: "glass breaking", words: "glass break breaking", by: "gevaroy", from: "https://www.freesound.org/people/gevaroy/sounds/173618/" },
  helicopter: { call: "Chop", says: "a helicopter", words: "helicopter helicopters", by: "senorstudy", from: "https://www.freesound.org/people/senorstudy/sounds/172649/" },
  siren: { call: "Siren", says: "a siren", words: "siren police ambulance firefighter firefighters firetruck emergency", by: "guitarguy1985", from: "https://www.freesound.org/people/guitarguy1985/sounds/70938/" },
  horn: { call: "Honk", says: "a car horn", words: "horn honk car cars traffic city taxi", by: "Unice.ys", from: "https://www.freesound.org/people/Unice.ys/sounds/100648/" },
  engine: { call: "Vroom", says: "an engine revving", words: "engine motor race racing truck trucks tractor motorcycle", by: "lovretta", from: "https://www.freesound.org/people/lovretta/sounds/141240/" },
  train: { call: "Choo", says: "a train", words: "train trains railroad railway subway", by: "felix.blume", from: "https://www.freesound.org/people/felix.blume/sounds/159445/" },
  bells: { call: "Bells", says: "church bells", words: "bell bells church wedding christmas", by: "dADDoiT", from: "https://www.freesound.org/people/dADDoiT/sounds/57191/" },
  airplane: { call: "Zoom", says: "an airplane flying over", words: "airplane airplanes plane planes airport pilot jet jets", by: "blaukreuz", from: "https://www.freesound.org/people/blaukreuz/sounds/160888/" },
  fireworks: { call: "Boom", says: "fireworks popping", words: "fireworks firework celebration celebrate party", by: "soundmary", from: "https://www.freesound.org/people/soundmary/sounds/117615/" },
  saw: { call: "Saw", says: "a hand saw cutting wood", words: "saw wood carpenter woodworking", by: "vibe_crc", from: "https://www.freesound.org/people/vibe_crc/sounds/59321/" },
  fizz: { call: "Fizz", says: "a soda can opening", words: "soda fizz pop", by: "fultron12", from: "https://www.freesound.org/people/fultron12/sounds/130245/" },
  baby: { call: "Waah", says: "a baby crying", words: "baby babies", by: "k3pp", from: "https://www.freesound.org/people/k3pp/sounds/187207/" },
  teeth: { call: "Brush", says: "brushing teeth", words: "teeth tooth dentist toothbrush", by: "stomachache", from: "https://www.freesound.org/people/stomachache/sounds/45641/" },
  vacuum: { call: "Vroom", says: "a vacuum cleaner", words: "vacuum cleaning chores", by: "winsx87", from: "https://www.freesound.org/people/winsx87/sounds/152020/" },
  pour: { call: "Pour", says: "water pouring", words: "pour pouring juice tea", by: "Swoboman87", from: "https://www.freesound.org/people/Swoboman87/sounds/108451/" },
  roar: { call: "Roar", says: "a big roar (made by the synth)", words: "roar lion lions tiger tigers dinosaur dinosaurs dino trex rex dragon dragons bear bears monster monsters jaguar", synth: true },
  rumble: { call: "Rumble", says: "a deep rumble (made by the synth)", words: "volcano volcanoes lava magma earthquake earthquakes avalanche eruption rocks", synth: true },
  robot: { call: "Beep", says: "robot beeps (made by the synth)", words: "robot robots machine machines ai android cyborg", synth: true },
  zap: { call: "Zap", says: "a space zap (made by the synth)", words: "space planet planets star stars rocket rockets alien aliens astronaut astronauts moon mars galaxy laser ufo", synth: true },
  whale: { call: "Whale", says: "a whale song (made by the synth)", words: "whale whales dolphin dolphins underwater submarine", synth: true },
};

export const VOICE_IDS = Object.keys(VOICES);

export const voiceUrl = (id) => (VOICES[id] && !VOICES[id].synth ? `/sounds/topic/${id}.mp3` : null);

const WORDS = Object.entries(VOICES).map(([id, v]) => [id, new Set(v.words.split(" "))]);

// The best voice for some words (the topic, the thing), or null.
export function findVoice(...texts) {
  const words = texts.join(" ").toLowerCase().split(/[^a-z]+/).filter(Boolean);
  for (const w of words) {
    for (const [id, set] of WORDS) if (set.has(w) || set.has(w.replace(/e?s$/, ""))) return id;
  }
  // Then words inside words ("thunderstorm", "seashells").
  for (const w of words) {
    for (const [id, set] of WORDS) for (const k of set) if (k.length >= 4 && w.includes(k)) return id;
  }
  return null;
}
