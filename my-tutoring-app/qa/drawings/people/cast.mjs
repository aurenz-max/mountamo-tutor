// The people of the picture library: one small cast that stays the same. Every drawing is a sheet of four, a quarter of a
// sheet each (make.mjs), then cut out and kept (keep.mjs). `cells` names them: top left, top right, bottom left, bottom right.
// Nobody is a likeness of a real person.
const GRID = 'A sheet of exactly four separate drawings, one in the middle of each quarter of a square, all the same size, with wide empty background between them and round them. No lines or boxes between them. Nothing crosses into another quarter.';
const BUST = 'Each is head and shoulders only, facing the viewer straight on, head level and upright. The head with its hair is large, about two thirds of the height of its drawing. The chest ends in a soft even curve. Eyes, brows and mouth are clear and a little strong, so the face still reads when it is as small as a thumbnail. Even, simple skin with few lines, and a thin bright line all round. Nobody real.';
const STYLE = 'Use the given pictures only for their drawing style, line and light. Draw new people, not these.';
const four = (list) => ['Top left', 'Top right', 'Bottom left', 'Bottom right'].map((p, i) => `${p}: ${list[i]}`).join('\n');
const children = (cells, ...list) => ({ from: ['test-child', 'test-builder'], cells, show: `${GRID}\nFour different children about six years old, each with a kind closed-mouth smile, looking at the viewer. ${BUST}\n${four(list)}`, rule: STYLE });
const adults = (cells, ...list) => ({ from: ['test-child', 'test-builder'], cells, show: `${GRID}\nFour different people, each with a kind closed-mouth smile, looking at the viewer. ${BUST}\n${four(list)}`, rule: STYLE });
const workers = (cells, ...list) => ({ ...adults(cells, ...list), show: adults(cells, ...list).show.replace('Four different people', 'Four different grown-ups, each plainly an adult between 35 and 55 with an adult\'s longer face, jaw and neck and a few fine lines at the eyes') });
const faces = (cells, ...list) => ({ from: 'test-child', cells, show: `${GRID}
All four are the very same child as in the given picture: the same face, hair, skin, orange T-shirt, size, head and shoulders, seen straight on, and the same drawing style and light. Only the feeling on the face differs. Each expression is plain and strong, so a three-year-old names it at once, even when the picture is as small as a thumbnail. The tears, sweat and other things named here are all that is added.
${four(list)}` });
// The same feelings on three more children, so that children with different names in one story have different faces. `<child>.jpg`
// is that child's quarter of its sheet, cut out and made 1024 square.
const FELT = [
  [['happy', 'sad', 'angry', 'scared'], [
    'very happy: a big open smile with the upper teeth showing, eyes bright and open',
    'sad: inner ends of the brows raised, corners of the closed mouth turned well down, wet eyes looking down, one big blue tear on a cheek',
    'angry: brows pulled hard down and together into a V, eyes narrowed in a glare, mouth pressed tight and turned down, red cheeks',
    'scared: brows raised high and drawn together, eyes very wide with white all round, mouth stretched open sideways with the teeth together, shoulders pulled up']],
  [['surprised', 'worried', 'laughing', 'disappointed'], [
    'surprised: brows high and arched, eyes wide open, mouth a small round open O',
    'worried: inner ends of the brows raised and drawn together, eyes looking to one side, mouth closed and a little wavy, biting the lower lip slightly. No tears',
    'laughing: eyes squeezed shut into happy curves, mouth wide open in a laugh',
    'disappointed: head hanging a little, eyes looking down at the ground, brows low at the outer ends, a small closed downturned mouth. No tears']],
];
const feelingsOf = (child) => Object.fromEntries(FELT.map(([names, looks], i) => { const f = faces(names.map((n) => `${n}-${child}`), ...looks); return [`${child}-faces-${i + 1}`, { ...f, from: child, show: f.show.replace('orange T-shirt', 'clothes') }]; }));
const things = (cells, ...list) => ({ from: ['test-child', 'test-builder'], cells, show: `${GRID}
Four different subjects. Each is complete, large in its quarter, with a simple outline that reads at once even as small as a thumbnail, and a thin bright line all round. Hands are true to life with five fingers. Nobody real.
${four(list)}`, rule: STYLE });
const single = (who) => `${who} A kind, calm, closed-mouth smile, looking at the viewer. ${BUST}`;

export const CAST = {
  // The first two pictures, which set the style. The child is also the one whose face shows the feelings.
  'test-child': { cells: ['calm-face'], show: single('One child about six years old. Light brown skin, chin-length wavy dark brown hair, brown eyes, a plain orange T-shirt.') },
  'test-builder': { cells: ['builder'], show: single('One grown-up builder. Warm brown skin, short dark hair, brown eyes, a yellow hard hat, an orange safety vest with pale reflective stripes over a blue shirt.') },

  'children-1': children(['child', 'girl', 'boy', 'child-medium'],
    'light tan skin, a short round bowl of straight brown hair, a plain amber yellow T-shirt',
    'a girl, light tan skin, dark brown hair in two bunches with purple bands, a purple T-shirt',
    'a boy, light tan skin, short tidy black hair, a blue T-shirt',
    'medium brown skin, curly black hair to the ears, round blue glasses, an orange hooded top'),
  'children-2': children(['girl-medium-dark', 'boy-light', 'child-dark', 'girl-medium-light'],
    'a girl, medium-dark brown skin, black hair in two neat buns on top of the head, a pink T-shirt',
    'a boy, very light skin, short messy straw-blond hair, freckles, a blue and white striped T-shirt',
    'very dark brown skin, short tight black curls close to the head, a bright yellow T-shirt',
    'a girl, light olive skin, long straight honey-brown hair with a straight fringe, a cyan T-shirt'),
  'children-3': children(['boy-medium', 'child-light', 'girl-medium', 'boy-medium-dark'],
    'a boy, medium brown skin, thick wavy black hair combed to one side, a purple collared shirt',
    'very light skin, chin-length straight black hair with a fringe, a pink hooded top',
    'a girl, medium brown skin, one long thick black plait over her shoulder, an amber T-shirt',
    'a boy, medium-dark brown skin, a high flat top of short black curls, an orange and white striped T-shirt'),
  'children-4': children(['child-medium-light', 'girl-dark', 'boy-dark', 'girl-light'],
    'light olive skin, short spiky dark brown hair, a slate grey T-shirt with one wide yellow band',
    'a girl, very dark brown skin, many thin braids to the shoulders with purple and cyan beads, a purple T-shirt',
    'a boy, very dark brown skin, very short hair, black glasses, a cyan T-shirt',
    'a girl, very light skin, long wavy blond hair with a blue hairband, a blue dress top'),
  'grown-1': adults(['man', 'woman', 'adult', 'adult-medium-dark'],
    'a man about 35, a father, light tan skin, short brown hair, clean shaven, strong jaw, a blue open-necked shirt',
    'a woman about 35, a mother, light tan skin, dark brown hair to the shoulders, a purple blouse',
    'a grown-up about 25, medium tan skin, short wavy black hair, an amber jumper',
    'a grown-up about 30, medium-dark brown skin, short black locs, a cyan jacket over a white T-shirt'),
  'grown-2': adults(['grandpa', 'grandma', 'bearded-man', 'baby'],
    'an old grandfather, light skin with soft wrinkles, bald on top with white hair at the sides, white moustache, round glasses, a brown cardigan',
    'an old grandmother, light tan skin with soft wrinkles, grey hair in a bun, glasses, a pink cardigan with a pearl necklace',
    'a man about 35, medium tan skin, short dark hair and a full dark brown beard, an orange checked shirt',
    'a baby about eight months old, light tan skin, round cheeks, a tiny tuft of brown hair, a pale blue sleepsuit, two arms and hands showing'),
  'helpers-1': workers(['doctor', 'vet', 'firefighter', 'farmer'],
    'a doctor, a man of 50, medium brown skin, short black hair, a white doctor\'s coat over a blue shirt, a stethoscope round the neck',
    'a doctor for animals, a woman of 35, light tan skin, red-brown hair in a ponytail, plain teal scrubs, a stethoscope round the neck',
    'a firefighter, a man of 40, dark brown skin, a red firefighter\'s helmet with a wide brim, a dark coat with bright yellow reflective bands',
    'a farmer, a man of 55, light tan sunburnt skin, grey stubble, a wide straw hat, blue denim dungarees over a checked shirt'),
  'helpers-2': workers(['baker', 'mechanic', '', 'mail-carrier'],
    'a baker, a woman of 45, medium brown skin, a tall white chef\'s hat, a white baker\'s jacket, a wooden rolling pin held up at one shoulder',
    'a mechanic, a man of 40, short dark stubble, light olive skin, short black hair, dark blue overalls with a smudge of oil, a big steel spanner held up at one shoulder',
    'a pilot, a man of 45, dark brown skin, a navy blue peaked cap with a gold band, a navy blue uniform jacket, white shirt and dark tie',
    'a mail carrier, a woman of 50, short grey-blond hair, light skin, a light blue peaked cap and light blue uniform shirt, the strap of a brown mail bag across the chest, one white closed envelope held up at one shoulder'),

  'faces-1': faces(['happy-face', 'sad-face', 'angry-face', 'scared-face'],
    'very happy: a big open smile with the upper teeth showing, eyes bright and open',
    'sad: inner ends of the brows raised, corners of the closed mouth turned well down, wet eyes looking down, one big blue tear on a cheek',
    'angry: brows pulled hard down and together into a V, eyes narrowed in a glare, mouth pressed tight and turned down, red cheeks',
    'scared: brows raised high and drawn together, eyes very wide with white all round, mouth stretched open sideways with the teeth together, face a little pale, shoulders pulled up'),
  'faces-2': faces(['surprised-face', 'worried-face', 'laughing-face', 'pleased-face'],
    'surprised: brows high and arched, eyes wide open, mouth a small round open O',
    'worried: inner ends of the brows raised and drawn together, eyes looking to one side, mouth closed and a little wavy, biting the lower lip slightly. No tears',
    'laughing: eyes squeezed shut into happy curves, mouth wide open in a laugh, head tipped back a little',
    'pleased: a warm closed-mouth smile, eyes gently closed in happy curves, rosy pink cheeks'),
  'faces-3': faces(['disappointed-face', 'sleep', '', 'cold-face'],
    'disappointed: head hanging a little, eyes looking down at the ground, brows low at the outer ends, a small closed downturned mouth. No tears',
    'fast asleep: the head rests sideways on a big white pillow, eyes closed, mouth relaxed, a dark blue blanket pulled up to the chin',
    'much too hot: bright red cheeks and face, big drops of sweat on the forehead, hair wet and sticking to the face, tired half-closed eyes, mouth open, panting with the tongue out',
    'freezing cold: a pale blue tint on the face, teeth chattering, brows drawn up, frost and snowflakes on the hair, both arms wrapped tight round the shoulders, a small cloud of white breath'),
  'faces-4': faces(['thinking-face', 'amazed-face', 'screaming-face', 'party-face'],
    'thinking: eyes looking up to one side, one brow raised, one hand at the chin with the pointing finger along the cheek, mouth pushed to one side',
    'amazed: eyes very wide and sparkling, brows high, mouth wide open in a big round wow, both hands open beside the cheeks',
    'screaming in fright: both hands pressed flat on the cheeks, eyes enormous, mouth a very tall open oval, face pale blue at the forehead',
    'at a party: a cone party hat with blue and yellow stripes, a party blower in the mouth, happy eyes, a few bits of coloured confetti round the head'),
  'faces-5': faces(['', 'quiet', 'raised-hand', 'talking'],
    'tasting something delicious: smiling, the tongue licking the upper lip at one corner, happy eyes, one hand on the chest',
    'asking for quiet: one straight pointing finger held upright in front of closed lips, brows raised, eyes at the viewer',
    'raising a hand to ask: one arm straight up above the head with an open hand, a bright eager closed smile. The whole hand is in the drawing',
    'talking, seen exactly from the side in profile facing right, the mouth open in the middle of a word, three short curved pale blue lines in front of the lips for the sound'),
  'acts-1': things(['run', '', '', 'dance'],
    'a whole child running fast to the left, seen from the side, one knee high, the other leg stretched back off the ground, arms pumping, purple T-shirt, dark blue shorts, orange shoes',
    'a whole grown-up walking calmly to the left, seen from the side, one foot forward with the heel on the ground, arms swinging a little, amber jumper, blue trousers, brown shoes',
    'a whole grown-up standing still and waiting, facing the viewer, feet together, arms down at the sides, cyan jacket, dark blue trousers',
    'a whole child dancing, facing the viewer, one arm up and one out to the side, one foot kicked up, hair and pink skirt swinging'),
  'acts-2': things(['hug', '', 'row', 'haircut'],
    'two children hugging each other tightly, seen from the waist up, arms round each other\'s backs, cheeks together, eyes closed, smiling; one in amber, one in blue',
    'a child swimming front crawl to the left in blue water, in goggles and an orange swimming cap, one arm reaching over, a few splashes; only a short piece of water round the swimmer',
    'a grown-up sitting in a small wooden rowing boat, seen from the side, pulling two wooden oars, a short piece of blue water under the boat',
    'a child with long brown hair having it cut: the child sits facing the viewer in a blue barber\'s cape, and a grown-up\'s two hands beside the head hold a comb in the hair and open steel scissors cutting its end'),
  'hands-1': things(['thumbs-up', 'thumbs-down', 'wave-hello', 'clap'],
    'one hand giving a thumbs up: a closed fist seen from the side with the thumb straight up, a blue sleeve cuff at the wrist',
    'one hand giving a thumbs down: a closed fist seen from the side with the thumb pointing straight down, a blue sleeve cuff at the wrist',
    'one hand waving hello: an open hand with its palm to the viewer, tilted to one side, an amber sleeve cuff, two small curved pale lines on each side of it for the waving',
    'two hands clapping: both hands upright with the palms meeting, purple sleeve cuffs, a few short pale lines above them for the clap'),
  'hands-2': things(['handshake', 'open-hands', 'arm', ''],
    'two hands shaking, one from the left with a blue sleeve and one from the right with an orange sleeve, of different skin tones, clasped in the middle',
    'two open hands held out side by side, palms up like a shallow bowl, offering to share, seen from the front and a little above, cyan sleeve cuffs',
    'one bare bent arm showing its muscle: the upper arm level, the elbow at the bottom, the forearm upright, a closed fist at the top, a round biceps',
    'a pair of wide open brown eyes with brows and lashes, seen straight on, only the two eyes with a little skin round each'),
  'more-1': things(['painter', 'hurt-knee', 'wheelchair', 'queen'],
    'head and shoulders of a house painter, a grown-up woman of 40 with tan skin, a white painter\'s cap, white overalls with a few blue paint spots, holding up a wide flat paintbrush with blue paint; a kind closed-mouth smile',
    'a whole child sitting on the ground holding one bent knee with both hands, a big sticking plaster on the knee, brows drawn up and mouth turned down with the hurt; blue shorts, yellow T-shirt',
    'a whole boy of about ten with brown skin sitting in a modern light wheelchair with orange wheels, turned a little to the left, one hand on the wheel rim, smiling',
    'head and shoulders of a grown-up queen of about 50, dark brown skin, a gold crown with blue and purple jewels, a purple cloak with a white fur collar, a gold necklace; a kind closed-mouth smile'),
  'more-2': things(['ginger-child', 'driver', 'snorkel'],
    'head and shoulders of a boy of about six, very light skin with freckles, short wavy bright ginger hair, a purple and white striped T-shirt, a kind closed-mouth smile',
    'head and shoulders of a driver in uniform, a man of 45, dark brown skin, a navy blue peaked cap with a gold band and a plain round gold badge without wings, a navy blue uniform jacket, white shirt, dark tie; a kind closed-mouth smile',
    'a diving mask with a blue frame and clear glass, with an orange snorkel tube fixed at its side; no person',
    'nothing at all: leave this quarter empty'),

  eyes: { from: ['test-child'], cells: ['eyes'], show: 'Only a pair of wide open brown eyes, seen straight on, side by side with a clear gap of empty background between them. Each eye is drawn on its own: white, brown iris, black pupil with one small light, upper and lower lid with short dark lashes, and a dark brown brow just above. No skin, nose, face or head around them: straight past the lids and brows is empty background. A thin bright line round each eye and brow. Nobody real.', rule: 'Use the given picture only for its drawing style, line and light. Do not draw that child.' },

  // Second tries: the first walker swung the arm and leg of one side together, the first swimmer's arm went backward, the person
  // standing looked like a child, and the tongue was too small to see.
  'acts-3': things(['walk', 'swim', 'stand', 'walk-woman'],
    'a whole grown-up man walking calmly to the left, seen exactly from the side. The leg farther from us is in front with its heel on the ground and the leg nearer to us is behind; the arm nearer to us swings forward, to the left, and the farther arm swings back. Amber jumper, blue trousers, brown shoes',
    'a child swimming front crawl to the left, seen from the side: the body lies flat along the water with the head at the left end and the feet at the right end, the face turned to us, one bent arm reaching forward over the water past the head to the left, small splashes at the feet; orange swimming cap, blue goggles, a short strip of blue water',
    'a whole grown-up man standing still and waiting, facing the viewer, feet a little apart, arms down at the sides, short black hair, short beard, cyan jacket, dark blue trousers, brown shoes',
    'a whole grown-up woman walking calmly to the left, seen exactly from the side, the leg farther from us in front and the arm nearer to us swinging forward. Purple jumper, blue trousers, brown shoes'),
  yummy: { from: 'test-child', cells: ['yummy-face'], edit: 'Edit this drawing. Keep the child, hair, clothes, size, position, lines, colours and background exactly as they are. Change only the face: tasting something delicious. A wide happy smile with a big pink tongue out, licking the upper lip at one corner, plain to see even as a thumbnail; happy eyes, looking to that side; rosy cheeks.' },

  king: { from: ['more-1', 'test-builder'], cells: ['king', 'king-standing'], show: `${GRID}
Two drawings of the very same person, a kind grown-up king of about 50: brown skin, short dark beard with some grey, a gold crown with blue and purple jewels, a royal blue cloak with a white fur collar with black spots, a gold chain, a purple tunic. A thin bright line all round. Nobody real.
Top left: his head and shoulders only, facing the viewer straight on, in the same size and way as the queen in the first picture, a kind closed-mouth smile.
Top right: the whole king standing, facing the viewer, feet flat on the ground a little apart, arms relaxed at his sides, the cloak hanging to his ankles, dark blue trousers and brown boots, the same smile.
Bottom left and bottom right: nothing at all, empty background.`, rule: 'Use the given pictures only for their drawing style, line, light and size. Draw a new person, not these.' },

  ...feelingsOf('boy-light'), ...feelingsOf('girl-medium'), ...feelingsOf('boy-medium-dark'),
  'acts-4': things(['juggle', '', 'life-jacket'],
    'a whole grown-up juggler standing and facing the viewer, a woman of 35 with dark brown skin and short black curls, looking up, both hands raised in front, palms up, keeping exactly three balls in the air in an arc above the hands: one orange, one blue, one yellow. Purple shirt, dark blue trousers. Nothing in the hands',
    'a whole grown-up man of 40, light olive skin, sitting still on the ground facing the viewer with crossed legs, back straight, hands resting open on the knees, eyes gently closed, calm face; cyan T-shirt, grey trousers, bare feet',
    'a child\'s bright orange life jacket, empty, seen from the front: thick padded foam panels, a zip down the middle, two black straps with buckles across it, a padded collar behind the neck; no person',
    'nothing at all: empty background'),

  // On a mat, because reading activities use this emoji for the word "mat".
  'sit-still': { from: 'acts-4', cells: ['sit-still'], edit: 'Draw only the man who sits cross-legged at the top right of this picture, alone, large, in the middle of the picture: the same man, face, clothes, pose, drawing style, line, light and dark navy background. He now sits on a thick bright purple exercise mat that is plain to see: it lies flat on the ground under him, seen a little from above, and reaches well past his knees on both sides and out in front of his feet, with a crisp bright edge. Nothing else is in the picture.' },

  // The first hot face looked like a crying child on a card: its drops ran under the eyes. Four tries; the one kept has no fan or tongue, which a child might say instead.
  hot: faces(['hot-try-1', 'hot-face', 'hot-try-3', 'hot-try-4'],
    'much too hot on a summer day: very red cheeks, three big round pale blue sweat drops high on the forehead only, cheeks puffed and lips round, blowing out air, brows relaxed, eyes open. One hand holds a yellow paper hand fan beside the face. A bright yellow sun with short rays shines at the top right, close to the hair. Not sad, no tears, nothing wet near the eyes',
    'much too hot on a summer day: very red cheeks and nose, the back of one hand wiping the forehead, two big round pale blue sweat drops flying off the forehead to the side, mouth open in a puff of relief, brows relaxed. A big bright yellow sun with short rays shines at the top right, close to the hair. Not sad, no tears, nothing wet near the eyes',
    'much too hot on a summer day: very red cheeks, tongue hanging out, panting, half-closed tired eyes with level brows, three big round pale blue sweat drops high on the forehead only. A big bright yellow sun with short rays shines at the top right, close to the hair. Not sad, no tears, nothing wet near the eyes',
    'much too hot on a summer day: very red cheeks, mouth open, panting, brows level, three big round pale blue sweat drops high on the forehead only. One hand holds a small blue electric hand fan blowing at the face. Not sad, no tears, nothing wet near the eyes'),
};
