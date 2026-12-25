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
/** Whole children, head to shoes. `from` are their own portraits. */
const whole = (from, cells, note, ...list) => ({ from, cells, show: `${GRID}
Each is one whole child about six years old unless said, drawn from the top of the hair to the soles of the shoes, with nothing cut off, filling most of the height of its quarter. A real child's build, with a large head about a quarter of the whole height. The same faces, hair, skin and drawing style, line and light as in the given pictures. A thin bright line all round. Hands are true to life with five fingers. No floor, no shadow, no other things. Nobody real.
${note}
${four(list)}` });
const BLANK = 'All four faces are left completely blank, like a paper doll before the face is drawn on: smooth even skin with no eyes, no brows, no nose, no mouth and no freckles. The hair and both ears are drawn as usual. Each head is level and turned straight to the viewer.';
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

  // Whole children, so that nobody stands on a stand-in body. Each is a child the cast already has, drawn from their own portrait.
  // A blank face waits for a feeling: Feeling Faces lays the same child's face over it, so the head looks straight out and level.
  'blank-1': whole(['boy-light', 'girl-medium', 'boy-medium-dark'], ['blank-blue', 'blank-red', 'blank-purple', 'blank-yellow-reach'], `${BLANK}`,
    'the girl of the second picture, in a plain bright blue T-shirt, dark jeans and white shoes, standing, shoulders dropped, both arms hanging straight down',
    'the boy of the third picture, in a plain bright red T-shirt, dark jeans and white shoes, standing straight, arms a little away from the sides, open hands',
    'the boy of the first picture, in a plain bright purple T-shirt, dark jeans and white shoes, standing, shoulders dropped, arms hanging, both hands empty and a little open',
    'the girl of the second picture, in a plain bright yellow T-shirt, dark jeans and white shoes, standing, both arms stretched out low toward the right side of the picture, palms down, as if to pet a dog there'),
  'blank-2': whole(['boy-light', 'girl-medium', 'boy-medium-dark'], ['blank-green-back', 'blank-yellow', 'blank-dark-blue', 'mia-turned'], `${BLANK.replace('All four', 'The first three')} The fourth child is seen from behind.`,
    'the boy of the third picture, in a plain bright green T-shirt, dark jeans and white shoes, stepping back to the right, both hands held up in front of the chest with the palms toward the left side of the picture',
    'the boy of the first picture, in a plain bright yellow T-shirt, dark jeans and white shoes, standing straight, arms a little away from the sides, open hands',
    'the boy of the third picture, in a plain bright blue T-shirt, dark jeans and white shoes, standing straight, arms a little away from the sides, open hands',
    'the girl of the second picture seen fully from behind, in a plain pink T-shirt, dark jeans and white shoes, head hanging down, shoulders dropped, arms hanging. Only the back of the head with the long black plait shows, no part of the face'),
  'clues': whole(['boy-light', 'girl-medium', 'boy-medium-dark', 'test-child'], ['mia-sad', 'sam-playing', 'ben-sad', 'ana-laughing'], '',
    'the girl of the second picture, in a plain pink T-shirt, dark jeans and white shoes, standing, arms hanging, plainly sad: inner ends of the brows raised, mouth turned well down, one big blue tear on a cheek',
    'the boy of the first picture, in a plain indigo T-shirt, grey trousers and socks, sitting on the floor with crossed legs, facing the viewer, calm closed-mouth smile, hands on the knees, no toys',
    'the boy of the third picture, in a plain mint green T-shirt, dark jeans and white shoes, standing, shoulders dropped, arms hanging, head a little down, plainly sad and disappointed: brows raised at the inner ends, eyes down, mouth turned well down',
    'the child of the fourth picture, in a plain pink T-shirt, dark jeans and white shoes, standing, laughing with an open mouth, the arm on the left side of the picture raised straight up with the fist closed as if holding a balloon string (no string, no balloon), the other arm hanging'),
  // The feeling is the question here, so no part of a face may show.
  'turned-away': whole(['boy-light', 'boy-medium-dark', 'children-1', 'test-child'], ['boy-stamping-off', 'boy-with-book', 'boy-with-trophy', 'child-on-track'], 'All four are seen from behind, and not one bit of any face shows: no eye, nose, mouth or cheek outline.',
    'the boy with short tidy black hair at the bottom left of the third picture, seen from behind, in a plain green T-shirt, dark jeans and white shoes, walking off with a hard stamping step, one knee lifted, both arms stiff and straight down, fists closed',
    'the boy of the first picture, seen from behind, in a plain red T-shirt, dark jeans and white shoes, standing still, holding one open book out to the left with one hand so that the book shows beside him, the other arm hanging',
    'the boy of the second picture, seen from behind, in a plain blue T-shirt, white shorts and trainers, standing with both arms straight up, holding one gold trophy cup high over the head with both hands',
    'the child of the fourth picture, seen from behind, in a plain orange T-shirt, dark shorts and trainers, sitting on the ground, one knee drawn up and held with both hands, the other leg out to the right, head bent over the knee so only hair shows'),
  'sam-grows': whole(['boy-light'], ['sam-baby', 'sam-toddler', 'sam-school', 'sam-big'], 'All four are the same boy as in the given picture at four ages, with the same straw-blond hair, light skin and freckles, always in plain sky blue, always a calm closed-mouth smile, facing the viewer. No toys and nothing held.',
    'as a baby of eight months, very little hair, chubby, in a plain sky blue sleepsuit, sitting on the floor with the legs out in front',
    'as a toddler of two and a half, short, round tummy, big head for the body, short legs, sky blue T-shirt, dark trousers, small white shoes, standing',
    'as a child of five, sky blue T-shirt, dark jeans, white shoes, standing',
    'as a child of nine, tall and slim with long legs, a smaller head for the body, sky blue T-shirt, dark jeans, white shoes, standing'),
  'busy-1': whole(['children-1', 'boy-light'], ['child-sitting', 'child-pushing', 'child-reaching', 'sam-helmet'], 'The first three are the child with the bowl of straight brown hair and the amber yellow T-shirt at the top left of the first picture, with dark jeans and white shoes.',
    'seen from the side, facing left, sitting upright on an edge that is not drawn, thighs level, both lower legs hanging down, both hands beside the hips, a happy smile. Nothing under the child',
    'seen from the side, facing left, leaning hard into a push: both arms straight out to the left at chest height with flat upright palms, one leg bent in front, the other stretched out behind, mouth closed tight with effort. Nothing is pushed',
    'standing, facing the viewer and turned a little to the right, one arm straight out to the right at chest height with the hand closed as if round a rope, the other arm hanging, a calm smile. Nothing is held',
    'the boy of the second picture as a child of nine, tall and slim with long legs, plain sky blue T-shirt, dark jeans, white shoes, standing, facing the viewer, wearing a red bicycle helmet with the strap done up, a calm closed-mouth smile'),
  'busy-2': whole(['children-1'], ['child-standing', 'child-throwing', 'child-calling', 'child-tapping'], 'All four are the child with the bowl of straight brown hair and the amber yellow T-shirt at the top left of the given picture, with dark jeans and white shoes.',
    'standing, facing the viewer, arms hanging, a calm closed-mouth smile',
    'seen from the side, facing right, about to throw a paper plane: one arm raised and bent beside the head with thumb and finger pinched together, the other arm out in front, one foot forward. The hand is empty, no plane',
    'seen from the side, facing right, calling out: mouth open wide, both hands cupped round the mouth',
    'seen from the side, facing right, one arm raised in front at head height with a fist-sized grey stone in the hand, knocking to the right, the other arm hanging. Nothing else is drawn'),
  'busy-3': whole(['children-1', 'helpers-2'], ['girl-listening', 'child-cup', 'worker-pulling', 'child-kite'], 'The first is the girl with two bunches at the top right of the first picture, the second and fourth are the child with the bowl of straight brown hair at the top left of it, the third is the man in dark blue overalls at the top right of the second picture. All with dark jeans or overalls and shoes.',
    'the girl in her purple T-shirt, seen from the side, facing left, holding one plain yellow paper cup flat over her ear with one hand, the open end at the ear and the bottom of the cup pointing left, listening, a calm smile. No string',
    'the child in the amber yellow T-shirt, seen from the side, facing right, holding one plain yellow paper cup to the mouth with one hand, the bottom of the cup pointing right, talking into it. No string',
    'the man, a grown-up of 40 with an adult\'s height, seen from the side, facing left, leaning back to the right with both arms stretched out to the left at chest height, both fists closed one behind the other as if round a rope, feet apart. No rope, no spanner',
    'the child in the amber yellow T-shirt, standing, looking up to the right, one arm raised up to the right with the fist closed as if holding a kite line, happy open smile. No line, no kite'),
  'seated': whole(['children-1', 'girl-medium', 'boy-light'], ['girl-sitting', 'boy-sitting', 'mia-sitting', 'sam-sitting'], 'All four sit on the floor with crossed legs, facing the viewer, hands on the knees, with the same plain calm face, mouth closed, neither happy nor sad. Dark jeans and white socks. Nothing under them.',
    'the girl with two bunches at the top right of the first picture, purple T-shirt',
    'the boy with short tidy black hair at the bottom left of the first picture, blue T-shirt',
    'the girl of the second picture, amber T-shirt',
    'the boy of the third picture, blue and white striped T-shirt'),
  'cheering': whole(['children-1', 'girl-medium'], ['girl-cheering', 'boy-cheering', 'child-cheering', 'girl-standing'], 'The first three stand facing the viewer with both arms up high and open hands, cheering with a big open smile.',
    'the girl with two bunches at the top right of the first picture, purple T-shirt, dark jeans, white shoes',
    'the boy with short tidy black hair at the bottom left of the first picture, blue T-shirt, dark jeans, white shoes',
    'the child with the bowl of straight brown hair at the top left of the first picture, amber yellow T-shirt, dark jeans, white shoes',
    'the girl with two bunches at the top right of the first picture, purple T-shirt, dark jeans, white shoes, standing with the arms hanging and a calm closed-mouth smile'),
  // Hard Hats: the hat is its own drawing, so that a child can put it on each head.
  'site-1': whole(['test-builder', 'boy-light', 'girl-medium-dark-tile', 'boy-medium-dark'], ['builder-bare-1', 'builder-bare-2', 'builder-bare-3', 'yellow-hard-hat'], 'Three children with a head a third of the whole height, facing the viewer, dressed as builders: an orange safety vest with pale reflective stripes over a T-shirt, dark work trousers, brown boots. Bare heads, no hat. Each lays the palm of one hand, the one on the left side of the picture, flat on top of the bare hair, with brows raised and a small round open mouth, as if to say "oh, no hat!" The other arm hangs. The fourth drawing is a thing, not a child.',
    'the boy of the second picture, blue T-shirt under the vest',
    'the girl of the third picture, green T-shirt under the vest',
    'the boy of the fourth picture, purple T-shirt under the vest',
    'one yellow builder\'s hard hat like the one in the first picture, empty, seen straight from the front, a round dome with a raised rib down the middle and a short brim, as wide as the other drawings are'),
  'site-2': whole(['site-1', 'girl-medium'], ['builder-happy-1', 'builder-happy-2', 'builder-happy-3', 'girl-peeking'], 'The first three are the same three children as in the first picture, in the same clothes, at the same size and with the same bare heads, facing the viewer straight on, heads level. Now both arms hang down and each has a big happy open smile. No hats.',
    'the boy at the top left of the first picture',
    'the girl at the top right of the first picture',
    'the boy at the bottom left of the first picture',
    'not a whole child: only the top of the head of the girl of the second picture, from the crown down to just above the brows, all dark hair with the parting and no face at all, with the fingers of both hands beside it, bent down over an edge that is not drawn. Everything ends below in one straight level line, with nothing under it'),
  'story': whole(['test-child', 'grown-1'], ['curly-kite', 'curly-worried', 'curly-sad', 'curly-ice-cream'], 'All four are the very same child as in the first picture: the same face, chin-length wavy dark brown hair, plain orange T-shirt, with dark jeans and white shoes.',
    'standing, looking up to the right with a happy open smile, the arm on the right side of the picture raised up to the right with the fist closed as if holding a kite line. No line, no kite',
    'standing, both hands on the cheeks, looking up to the right, plainly worried: inner ends of the brows raised, small wavy mouth. No tears',
    'standing, shoulders dropped, arms hanging, plainly sad: inner ends of the brows raised, mouth turned well down, one big blue tear on a cheek',
    'standing, very happy with a big open smile, facing the viewer, the arm on the right side of the picture bent and held out to that side at chest height with the fist closed, as if holding an ice cream cone. Nothing is held'),
  'chairs': whole(['children-1'], ['girl-on-chair', 'boy-on-chair', 'child-on-chair', 'boy-standing'], 'The first three each sit on a plain wooden chair, seen from the front, feet on the ground, hands on the knees. All four have the same plain calm face, mouth closed. Dark jeans, white shoes.',
    'the girl with two bunches at the top right of the picture, purple T-shirt, on a wooden chair',
    'the boy with short tidy black hair at the bottom left of the picture, blue T-shirt, on a wooden chair',
    'the child with the bowl of straight brown hair at the top left of the picture, amber yellow T-shirt, on a wooden chair',
    'the boy with short tidy black hair at the bottom left of the picture, blue T-shirt, standing, arms hanging, no chair'),
  'busy-4': whole(['children-1', 'grown-1', 'more-1'], ['woman-giving', 'girl-walking', 'child-underwater', 'child-swinging'], '',
    'the grown-up woman of about 35 at the top right of the second picture, purple blouse, blue jeans, brown shoes, a grown-up\'s height and build, standing, turned a little to the right, kind smile, one arm held out to the right with the fist closed as if giving somebody an ice cream cone. Nothing is held',
    'the girl with two bunches at the top right of the first picture, purple T-shirt, dark jeans, white shoes, a blue school bag on her back, walking to the right, seen from the side, a calm smile',
    'the child with the bowl of straight brown hair at the top left of the first picture, in an amber yellow swimming shirt and blue swimming shorts, bare feet, wearing a clear diving mask over the eyes and nose, floating upright under water, seen from the side, facing right, both hands out in front knocking two grey stones together. No water, no bubbles',
    'the child with the bowl of straight brown hair at the top left of the first picture, amber yellow T-shirt, dark jeans, white shoes, facing the viewer, sitting on a swing: thighs toward the viewer, lower legs hanging, both hands raised beside the head with the fists closed as if round the ropes, a happy smile. No ropes and no seat are drawn'),
  // Five Senses fills the screen with this one: eyes, ears, nose, mouth and both hands all have to be plain to tap.
  'five-senses': { from: ['boy-medium-dark'], cells: ['child-with-hands'], wide: true, show: `One child, alone, wide in the picture: the very same boy as in the given picture, same face, high flat top of short black curls, skin and orange and white striped T-shirt. Head and shoulders, facing the viewer straight on, head level, in the middle. His head is large, about three quarters of the height of the picture. Both ears show whole and plain. Both forearms come up from the bottom edge, one on each side, well away from the head, and both open hands are raised level with the chin, palms flat toward the viewer, five spread fingers each, with a clear gap between each hand and the head. A happy open smile with the upper teeth showing. Nothing else in the picture. Nobody real.` },
};
