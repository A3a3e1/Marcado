import fs from 'node:fs';
import path from 'node:path';

/**
 * Generates raw sprite images via Gemini API (`gemini-2.5-flash-image`).
 * Reads `GEMINI_API_KEY` from `.env` (must be present and non-empty).
 */

function loadApiKey() {
  const envPath = path.resolve('.env');
  if (!fs.existsSync(envPath)) {
    throw new Error('Missing .env file in workspace root.');
  }
  const envText = fs.readFileSync(envPath, 'utf8');
  const match = envText.match(/^GEMINI_API_KEY=(.+)$/m);
  if (!match || !match[1].trim()) {
    throw new Error('Missing GEMINI_API_KEY in .env file.');
  }
  return match[1].trim();
}

const PROMPTS = {
  'carwash-bg':
    'Widescreen 16:9 landscape 2D storybook children game background illustration of a sunny pastel outdoor car wash bay: colorful striped awning arch over an empty wash bay in the center, wet blue-gray asphalt pavement foreground, bright blue sky with fluffy white clouds and warm sun, lush green bushes on the sides. Warm cozy realistic painted storybook style. IMPORTANT: NO car, NO vehicle, NO people, and NO text anywhere in the image.',
  'car-tractor':
    'One 4:3 horizontal 2D game sprite illustration on a solid pure white (#FFFFFF) background: a cute chunky bright green farm tractor facing right in clean side-view profile, with a large rear knobby wheel, smaller front wheel, cozy rounded cab, yellow hubcaps, chrome exhaust pipe, warm realistic painted storybook children game art style, centered with generous pure white margin on all sides. IMPORTANT: NO ground shadow, NO road, NO text.',
  'car-police':
    'One 4:3 horizontal 2D game sprite illustration on a solid pure white (#FFFFFF) background: a cute chunky friendly blue-and-white police car facing right in clean side-view profile, with rounded toddler-friendly proportions, red-and-blue roof siren light bar, cute yellow star emblem on the door, shining big wheels, warm realistic painted storybook children game art style, centered with generous pure white margin on all sides. IMPORTANT: NO ground shadow, NO road, NO text.',
  'car-dumptruck':
    'One 4:3 horizontal 2D game sprite illustration on a solid pure white (#FFFFFF) background: a cute chunky bright yellow construction dump truck facing right in clean side-view profile, with big rounded yellow tipper dump bed, friendly cab window, sturdy black tires with silver hubcaps, warm realistic painted storybook children game art style, centered with generous pure white margin on all sides. IMPORTANT: NO ground shadow, NO dirt, NO text.',
  'dish-salad':
    'One square 1:1 2D game icon illustration on a solid pure white (#FFFFFF) background: a cheerful ceramic bowl filled with fresh garden salad (crisp green lettuce leaves, bright red cherry tomato halves, crunchy green cucumber slices, golden cheese cubes), warm realistic painted storybook children game art style, slightly top-down 3/4 view, centered with generous white margin, NO outer shadow, NO text.',
  'ing-ketchup':
    'One square 1:1 2D game ingredient sprite on a solid pure white (#FFFFFF) background: a cute chunky bright red squeeze ketchup bottle with pointed nozzle cap and playful tomato emblem on label (NO readable letters or words), warm realistic painted storybook children game art style, centered with generous white margin, NO ground shadow, NO text.',
  'ing-dill':
    'One square 1:1 2D game ingredient sprite on a solid pure white (#FFFFFF) background: a fresh vibrant green leafy dill herb sprig with delicate feathery fronds, warm realistic painted storybook children game art style, centered with generous white margin, NO shadow, NO text.',
  'ing-strawberry':
    'One square 1:1 2D game ingredient sprite on a solid pure white (#FFFFFF) background: one plump juicy ripe red strawberry with cute golden seeds and bright green leafy crown on top, warm realistic painted storybook children game art style, centered with generous white margin, NO shadow, NO text.',
  'ing-cherry':
    'One square 1:1 2D game ingredient sprite on a solid pure white (#FFFFFF) background: a glossy sweet red cherry with cute curved green stem and tiny leaf, warm realistic painted storybook children game art style, centered with generous white margin, NO shadow, NO text.',
  'ing-sprinkles':
    'One square 1:1 2D game ingredient sprite on a solid pure white (#FFFFFF) background: a cheerful small colorful cluster of rainbow sugar sprinkles (pink, yellow, sky blue, mint green candy rods and tiny stars) arranged neatly in the center, warm realistic painted storybook children game art style, centered with generous white margin, NO shadow, NO text.',
  'ing-choco-star':
    'One square 1:1 2D game ingredient sprite on a solid pure white (#FFFFFF) background: a cute glossy milk chocolate five-pointed star cookie/candy with soft rounded edges and warm cocoa sheen, warm realistic painted storybook children game art style, centered with generous white margin, NO shadow, NO text.',
  'ing-candle':
    'One square 1:1 2D game ingredient sprite on a solid pure white (#FFFFFF) background: a cute striped pastel birthday cake candle (pink and white spiral stripes) with a small glowing golden flame at the top, upright, warm realistic painted storybook children game art style, centered with generous white margin, NO outer shadow, NO text.',
  'ing-wafer':
    'One square 1:1 2D game ingredient sprite on a solid pure white (#FFFFFF) background: two crispy golden-brown rolled wafer cookie sticks with diagonal caramel-chocolate stripes crossed slightly, warm realistic painted storybook children game art style, centered with generous white margin, NO shadow, NO text.',
  'ing-marshmallow':
    'One square 1:1 2D game ingredient sprite on a solid pure white (#FFFFFF) background: three cute fluffy pastel pink, cream-white, and soft mint mini marshmallows grouped cozily together, warm realistic painted storybook children game art style, centered with generous white margin, NO shadow, NO text.',
  'ing-blueberry':
    'One square 1:1 2D game ingredient sprite on a solid pure white (#FFFFFF) background: a cluster of three plump glossy deep-blue blueberries with tiny green leaf, warm realistic painted storybook children game art style, centered with generous white margin, NO shadow, NO text.',
  'ing-banana':
    'One square 1:1 2D game ingredient sprite on a solid pure white (#FFFFFF) background: three neat golden-cream round banana slices with subtle warm speckled edges stacked slightly, warm realistic painted storybook children game art style, centered with generous white margin, NO shadow, NO text.',
  'ing-butter':
    'One square 1:1 2D game ingredient sprite on a solid pure white (#FFFFFF) background: a cute glossy golden-yellow pat/cube of creamy butter with smooth rounded corners, warm realistic painted storybook children game art style, centered with generous white margin, NO shadow, NO text.',
  'ing-syrup':
    'One square 1:1 2D game ingredient sprite on a solid pure white (#FFFFFF) background: a cute rounded golden honey or maple syrup glass jar/bottle with amber glowing liquid and wooden/cream cap (NO words or letters), warm realistic painted storybook children game art style, centered with generous white margin, NO shadow, NO text.',
  'hide-bg':
    'Widescreen 16:9 landscape 2D storybook children game background illustration of a sunny open green meadow with soft rolling grassy hills, bright warm pastel blue sky, fluffy white clouds, glowing golden sun, and tiny distant wildflowers along the far horizon. Wide open grassy meadow in center and foreground. Warm cozy realistic painted storybook style. IMPORTANT: NO animals, NO large bushes or trees in foreground, NO characters, NO text.',
  'hide-bunny':
    'One square 1:1 2D game character portrait sprite on a solid pure white (#FFFFFF) background: an adorable cute fluffy pastel cream-white baby bunny character sitting happily facing front, rosy cheeks, long soft pink-lined ears, warm realistic painted storybook children game art style, centered with generous white margin, NO ground shadow, NO text.',
  'hide-cat':
    'One square 1:1 2D game character portrait sprite on a solid pure white (#FFFFFF) background: an adorable cute fluffy orange tabby kitten sitting happily facing front, big bright expressive eyes, tiny pink nose, soft stripes, warm realistic painted storybook children game art style, centered with generous white margin, NO ground shadow, NO text.',
  'hide-duck':
    'One square 1:1 2D game character portrait sprite on a solid pure white (#FFFFFF) background: an adorable cute plump sunny-yellow baby duckling sitting happily facing front, big friendly eyes, cute orange beak and tiny tuft, warm realistic painted storybook children game art style, centered with generous white margin, NO ground shadow, NO text.',
  'hide-frog':
    'One square 1:1 2D game character portrait sprite on a solid pure white (#FFFFFF) background: an adorable cute cheerful bright-green friendly frog sitting happily facing front, big smiling eyes, rosy cheeks, warm realistic painted storybook children game art style, centered with generous white margin, NO ground shadow, NO text.',
  'spot-bush':
    'One square 1:1 2D game prop sprite on a solid pure white (#FFFFFF) background: a cute lush rounded bright green leafy meadow bush with tiny pink and yellow blossoms, warm realistic painted storybook children game art style, centered with generous white margin, NO ground shadow, NO animals, NO text.',
  'spot-tree':
    'One square 1:1 2D game prop sprite on a solid pure white (#FFFFFF) background: a cute chunky cozy storybook oak tree stump and leafy green canopy with a dark round hollow opening in the trunk, warm realistic painted storybook children game art style, centered with generous white margin, NO ground shadow, NO animals, NO text.',
  'spot-gift':
    'One square 1:1 2D game prop sprite on a solid pure white (#FFFFFF) background: a cute chunky bright coral-pink wrapped birthday gift box with glossy golden ribbon and big bow on top, warm realistic painted storybook children game art style, centered with generous white margin, NO ground shadow, NO text.',
  'spot-hay':
    'One square 1:1 2D game prop sprite on a solid pure white (#FFFFFF) background: a cute cozy golden-yellow rounded farm haystack mound with warm straw texture, warm realistic painted storybook children game art style, centered with generous white margin, NO ground shadow, NO animals, NO text.',
  'spot-tent':
    'One square 1:1 2D game prop sprite on a solid pure white (#FFFFFF) background: a cute colorful children play teepee/tent in pastel sky-blue and sunny-yellow stripes with an open dark doorway flap, warm realistic painted storybook children game art style, centered with generous white margin, NO ground shadow, NO animals, NO text.',
  'spot-flowers':
    'One square 1:1 2D game prop sprite on a solid pure white (#FFFFFF) background: a cute lush patch of tall colorful garden flowers (pink, purple, orange blossoms on vibrant green leaves), warm realistic painted storybook children game art style, centered with generous white margin, NO ground shadow, NO animals, NO text.',
  'hub-hideandseek':
    'One square 1:1 2D game icon illustration on a solid pure white (#FFFFFF) background: a cute cheerful green leafy bush with adorable white bunny ears peeking playfully over the top and sparkling pastel flowers, warm realistic painted storybook children game art style, centered with generous white margin, NO outer shadow, NO text.',
  'hub-balloons':
    'One square 1:1 2D game icon illustration on a solid pure white (#FFFFFF) background: a cheerful bunch of three glossy bright balloons (coral red, sky blue, sunny yellow with a golden star) tied with curly ribbons, warm realistic painted storybook children game art style, centered with generous white margin, NO outer shadow, NO text.',
  'hub-puzzles':
    'One square 1:1 2D game icon illustration on a solid pure white (#FFFFFF) background: a cute colorful toy wooden puzzle showing interlocking bright chunky red, blue, yellow, and green puzzle pieces, warm realistic painted storybook children game art style, centered with generous white margin, NO outer shadow, NO text.',
  'hub-music':
    'One square 1:1 2D game icon illustration on a solid pure white (#FFFFFF) background: a cute colorful rainbow wooden toy xylophone with two wooden mallets and floating golden music sparkles, warm realistic painted storybook children game art style, centered with generous white margin, NO outer shadow, NO text.',
  'puzzle-rocket':
    'One square 1:1 2D storybook illustration on a solid pure white (#FFFFFF) background: a cute chunky bright red-and-white wooden toy space rocket standing strictly upright and vertically centered with a round blue porthole window and bright red fins, filling most of the square cleanly with even white margin, NO flames underneath, NO ground shadow, NO corner frame, NO text.',
  'puzzle-train':
    'One square 1:1 2D storybook illustration on a solid pure white (#FFFFFF) background: a cute chunky colorful toy steam train locomotive in clean side-view (bright blue boiler with orange smokestack, bright red cab with sunny yellow roof, big dark round wheels), filling most of the square cleanly with even white margin, NO ground shadow, NO tracks, NO corner frame, NO text.',
  'puzzle-house':
    'One square 1:1 2D storybook illustration on a solid pure white (#FFFFFF) background: a cute cozy toy storybook cottage house facing front with bright coral-red pitched roof, little chimney, sunny warm cream-yellow walls, sky-blue window, and arched wooden front door, filling most of the square cleanly with even white margin, NO ground shadow, NO corner frame, NO text.',
  'puzzle-boat':
    'One square 1:1 2D storybook illustration on a solid pure white (#FFFFFF) background: a cute bright storybook wooden sailboat facing slightly right with orange wooden hull, tall crisp white main sail, and sunny yellow triangular front jib sail, filling most of the square cleanly with even white margin, NO water, NO ground shadow, NO corner frame, NO text.',
  'music-bg':
    'Widescreen 16:9 landscape 2D storybook children game background illustration of a cozy pastel wooden music playroom stage: soft warm purple and cream theater curtains framing the left and right edges, festive colorful triangle bunting along the very top, warm golden stage spotlight glow on polished wooden floor planks. Warm cozy painted storybook style. IMPORTANT: NO instruments, NO xylophone, NO drums, NO people, NO text.',
  'drum-bongo':
    'One square 1:1 2D game sprite on a solid pure white (#FFFFFF) background: a cute round turquoise-and-coral toy bongo drum seen straight-on from top-down circular view, with warm cream drumskin head and cheerful pastel star motif, centered with generous pure white margin, NO drumsticks, NO shadow, NO corner frame, NO text.',
  'drum-kick':
    'One square 1:1 2D game sprite on a solid pure white (#FFFFFF) background: a cute round bright red-and-gold toy bass drum seen straight-on from top-down circular view, with warm cream drumskin head and shiny golden star emblem in center, centered with generous pure white margin, NO drumsticks, NO shadow, NO corner frame, NO text.',
  'drum-cymbal':
    'One square 1:1 2D game sprite on a solid pure white (#FFFFFF) background: a cute shiny golden brass kids toy cymbal seen straight-on from top-down circular view, with delicate concentric shimmer rings and warm bronze bell cap in center, centered with generous pure white margin, NO shadow, NO corner frame, NO text.',
  'tool-shower':
    'One square 1:1 2D game tool sprite on a solid pure white (#FFFFFF) background: a cute realistic painted storybook handheld car wash water spray gun / chrome-and-sky-blue shower head nozzle angled diagonally so the spray nozzle head points toward bottom-left and the grip handle points toward bottom-right, crisp friendly chunky toy shape, centered with generous white margin, NO water stream, NO hose tail, NO corner frame, NO text.',
  'tool-sponge':
    'One square 1:1 2D game tool sprite on a solid pure white (#FFFFFF) background: a cute plump realistic painted storybook bright yellow car-wash foam sponge with natural rounded pores, slight curved edges, and a couple of tiny glossy white soap bubbles on top, centered with generous white margin, NO ground shadow, NO corner frame, NO text.',
  'fx-mud':
    'One square 1:1 2D game splatter decal sprite on a solid pure white (#FFFFFF) background: a realistic painted storybook organic brown wet mud splatter splash with messy irregular blotchy edges, subtle glossy wet mud highlights, small streaks and tiny surrounding mud droplets (authentic irregular splatter shape, NOT a circle or ring), centered with white margin, NO corner frame, NO text.',
  'fx-foam':
    'One square 1:1 2D game decal sprite on a solid pure white (#FFFFFF) background: a fluffy realistic painted storybook cluster of glossy pastel sky-blue and creamy-white soap suds and overlapping shimmering bubbles with bright specular shine, organic cloud-like foam blob shape, centered with generous white margin, NO ground shadow, NO corner frame, NO text.',
  'inst-tambourine':
    'One square 1:1 2D game instrument sprite on a solid pure white (#FFFFFF) background: a cute chunky round wooden kids toy tambourine with shiny silver metal jingles around the bright teal-and-coral rim and warm cream drumskin head, top-down circular view, centered with generous white margin, NO ground shadow, NO corner frame, NO text.',
  'inst-triangle':
    'One square 1:1 2D game instrument sprite on a solid pure white (#FFFFFF) background: a cute shiny silver metallic musical steel triangle instrument with a colorful ribbon loop at top and a cheerful wooden/metal striker wand resting neatly beside it, warm painted storybook children game style, centered with generous white margin, NO ground shadow, NO corner frame, NO text.',
  'inst-piano':
    'One square 1:1 2D game instrument sprite on a solid pure white (#FFFFFF) background: a cute chunky colorful wooden kids toy baby grand / mini keyboard piano with smiling pastel pink-red body and crisp black-and-white keys, warm painted storybook children game style, centered with generous white margin, NO ground shadow, NO corner frame, NO text.',
  'inst-guitar':
    'One square 1:1 2D game instrument sprite on a solid pure white (#FFFFFF) background: a cute chunky warm honey-wood kids toy acoustic ukulele/guitar with colorful tuning pegs and star rosette around the soundhole, warm painted storybook children game style, centered with generous white margin, NO ground shadow, NO corner frame, NO text.',
  'inst-trumpet':
    'One square 1:1 2D game instrument sprite on a solid pure white (#FFFFFF) background: a cute chunky shiny golden brass kids toy trumpet horn with three colorful pearl valves, warm painted storybook children game style, centered with generous white margin, NO ground shadow, NO corner frame, NO text.',
  'hide-puppy':
    'One square 1:1 2D game character portrait sprite on a solid pure white (#FFFFFF) background: an adorable cute fluffy golden puppy sitting happily facing front, floppy ears, rosy cheeks, warm friendly eyes, warm realistic painted storybook children game art style, centered with generous white margin, NO ground shadow, NO corner frame, NO text.',
  'hide-fox':
    'One square 1:1 2D game character portrait sprite on a solid pure white (#FFFFFF) background: an adorable cute fluffy orange baby fox sitting happily facing front, big bushy tail with white tip, bright playful eyes, warm realistic painted storybook children game art style, centered with generous white margin, NO ground shadow, NO corner frame, NO text.',
  'hide-owl':
    'One square 1:1 2D game character portrait sprite on a solid pure white (#FFFFFF) background: an adorable plump sleepy-cute storybook baby owl sitting facing front with warm brown-and-cream feathers, big friendly golden eyes, tiny orange beak, warm realistic painted storybook children game art style, centered with generous white margin, NO ground shadow, NO corner frame, NO text.',
  'spot-mushroom':
    'One square 1:1 2D game prop sprite on a solid pure white (#FFFFFF) background: a cute giant whimsical red-and-white spotted storybook toadstool mushroom house with cozy round wooden door, centered with generous white margin, NO ground shadow, NO animals, NO corner frame, NO text.',
  'spot-basket':
    'One square 1:1 2D game prop sprite on a solid pure white (#FFFFFF) background: a cute cozy round woven wicker picnic basket with soft pastel checkered cloth peeking out from the lid, centered with generous white margin, NO ground shadow, NO animals, NO corner frame, NO text.',
  'puzzle-dino':
    'Full-bleed square 1:1 painted storybook children picture filling the entire edge-to-edge canvas with NO white border and NO frame: a friendly cute green baby dinosaur smiling on a sunny prehistoric meadow filled with palm trees, colorful ferns, a smoking cute volcano in the distance, and a bright rainbow across blue sky with fluffy clouds. Rich edge-to-edge scenery, NO text.',
  'puzzle-excavator':
    'Full-bleed square 1:1 painted storybook children picture filling the entire edge-to-edge canvas with NO white border and NO frame: a cute bright yellow toy excavator digger working happily on a sunny sandy construction site with dirt mounds, striped cones, green hills, fluffy clouds, and warm sky. Rich edge-to-edge scenery, NO text.',
  'puzzle-airplane':
    'Full-bleed square 1:1 painted storybook children picture filling the entire edge-to-edge canvas with NO white border and NO frame: a cheerful bright red propeller biplane soaring through a sunny pastel blue sky filled with fluffy white clouds, a glowing rainbow, a colorful hot air balloon in the distance, and golden sunbeams. Rich edge-to-edge scenery, NO text.',
  'puzzle-whale':
    'Full-bleed square 1:1 painted storybook children picture filling the entire edge-to-edge canvas with NO white border and NO frame: a joyful cute blue whale spouting water in a sparkling turquoise ocean above colorful coral reefs, cheerful little orange and yellow fish, rising bubbles, and a bright warm sun over calm waves. Rich edge-to-edge scenery, NO text.',
  'puzzle-lion':
    'Full-bleed square 1:1 painted storybook children picture filling the entire edge-to-edge canvas with NO white border and NO frame: an adorable fluffy golden baby lion cub sitting happily in a sunny colorful African savanna with flat-topped acacia trees, wildflowers, tiny distant giraffes, and warm glowing golden sunset sky. Rich edge-to-edge scenery, NO text.',
  'puzzle-helicopter':
    'Full-bleed square 1:1 painted storybook children picture filling the entire edge-to-edge canvas with NO white border and NO frame: a cheerful red-and-yellow rescue helicopter with spinning rotor flying over rolling green hills, a sparkling blue mountain lake, cozy pine trees, and bright clouds. Rich edge-to-edge scenery, NO text.',
  'puzzle-castle':
    'Full-bleed square 1:1 painted storybook children picture filling the entire edge-to-edge canvas with NO white border and NO frame: a whimsical fairytale pastel stone castle with colorful pointed towers, fluttering flags, stone bridge over a sparkling moat, bright flower meadow, and sunny blue sky. Rich edge-to-edge scenery, NO text.',
  'puzzle-submarine':
    'Full-bleed square 1:1 painted storybook children picture filling the entire edge-to-edge canvas with NO white border and NO frame: a cute chunky bright yellow toy submarine exploring a vibrant colorful underwater coral reef with a friendly green sea turtle, smiling pink starfish, glowing sunbeams, bubbles, and colorful fish. Rich edge-to-edge scenery, NO text.',
  'tool-flashlight':
    'One square 1:1 2D game tool sprite on a solid pure white (#FFFFFF) background: a cute chunky bright sunny-yellow and sky-blue kids toy handheld flashlight angled diagonally so the glowing lens head points toward top-left and the chunky rounded grip handle with red power button points toward bottom-right, warm painted storybook children game style, centered with generous pure white margin, NO light beam, NO ground shadow, NO corner frame, NO text.',
  'hub-sorting':
    'One square 1:1 2D game icon illustration on a solid pure white (#FFFFFF) background: a cute chunky bright blue toy steam locomotive pulling a cheerful sunny-yellow freight wagon carrying colorful red, green, and blue geometric toy blocks and a golden star, warm realistic painted storybook children game art style, centered with generous pure white margin, NO ground shadow, NO corner frame, NO text.',
  'hub-associations':
    'One square 1:1 2D game icon illustration on a solid pure white (#FFFFFF) background: an adorable fluffy white baby bunny happily holding a bright orange carrot sitting beside a cute smiling orange kitten with a little sky-blue fish, warm realistic painted storybook children game art style, centered with generous pure white margin, NO ground shadow, NO corner frame, NO text.',
  'hub-memory':
    'One square 1:1 2D game icon illustration on a solid pure white (#FFFFFF) background: two playful colorful children memory matching cards slightly overlapping at friendly angles, one royal-blue star-patterned card back and one cream-white flipped card showing an adorable smiling teddy bear portrait, warm realistic painted storybook children game art style, centered with generous pure white margin, NO ground shadow, NO corner frame, NO text.',
  'hub-builder':
    'One square 1:1 2D game icon illustration on a solid pure white (#FFFFFF) background: a cute chunky bright red-and-yellow toy construction bulldozer placing a curved wooden toy road track piece with a small golden star flag, warm realistic painted storybook children game art style, centered with generous pure white margin, NO ground shadow, NO corner frame, NO text.',
  'hub-counting':
    'One square 1:1 2D game icon illustration on a solid pure white (#FFFFFF) background: three cheerful chunky pastel wooden toy counting blocks stacked playfully showing bold numbers 1, 2, 3 alongside two glossy ripe red strawberries, warm realistic painted storybook children game art style, centered with generous pure white margin, NO ground shadow, NO corner frame, NO text.',
  'hub-patterns':
    'One square 1:1 2D game icon illustration on a solid pure white (#FFFFFF) background: an adorable smiling cartoon storybook caterpillar made of vibrant alternating round segments (red, sunny-yellow with a star, sky-blue, mint green) crawling happily, warm realistic painted storybook children game art style, centered with generous pure white margin, NO ground shadow, NO corner frame, NO text.',
  'hub-tracing':
    'One square 1:1 2D game icon illustration on a solid pure white (#FFFFFF) background: a cute plump smiling yellow-and-black baby bumblebee flying along a curved sparkling rainbow dotted ribbon trail toward a cheerful blooming pink flower, warm realistic painted storybook children game art style, centered with generous pure white margin, NO ground shadow, NO corner frame, NO text.',
  'assoc-fish':
    'One square 1:1 2D game sprite on a solid pure white (#FFFFFF) background: a cute plump glossy sky-blue storybook fish smiling happily in clean side-view facing left with shimmering pastel turquoise fins, warm realistic painted storybook children game art style, centered with generous pure white margin, NO water, NO shadow, NO corner frame, NO text.',
  'assoc-bone':
    'One square 1:1 2D game sprite on a solid pure white (#FFFFFF) background: a cute chunky glossy cream-white cartoon dog bone toy with soft warm storybook shading, centered horizontally with generous pure white margin, NO ground shadow, NO corner frame, NO text.',
  'assoc-bug':
    'One square 1:1 2D game sprite on a solid pure white (#FFFFFF) background: an adorable tiny cute cartoon meadow firefly/ladybug insect with bright red-and-golden smiling body and delicate shimmering translucent wings, warm realistic painted storybook children game art style, centered with generous pure white margin, NO ground shadow, NO corner frame, NO text.',
  'train-loco':
    'One square 1:1 2D game sprite on a solid pure white (#FFFFFF) background: a cute chunky bright sky-blue and red toy steam train locomotive facing RIGHT in clean side-view profile, with cozy cab window, shiny red smokestack, warm yellow headlight, and sturdy dark wheels with golden hubs, warm realistic painted storybook children game art style, centered with generous pure white margin, NO tracks, NO smoke, NO ground shadow, NO corner frame, NO text.',
  'train-wagon':
    'One square 1:1 2D game sprite on a solid pure white (#FFFFFF) background: a cute chunky clean empty open-top wooden-and-cream toy freight train cargo wagon car in clean side-view profile with low flat open rim and two dark round wheels with yellow hubs, warm realistic painted storybook children game art style, centered with generous pure white margin, NO cargo inside, NO tracks, NO ground shadow, NO corner frame, NO text.',
  'hab-sky':
    'Full-bleed square 1:1 painted storybook children background scenery filling entire edge-to-edge canvas with NO white border and NO frame: bright sunny pastel blue sky filled with soft fluffy white clouds and warm glowing golden sun in the upper corner. IMPORTANT: NO airplanes, NO birds, NO balloons, NO text.',
  'hab-ocean':
    'Full-bleed square 1:1 painted storybook children background scenery filling entire edge-to-edge canvas with NO white border and NO frame: sparkling turquoise tropical ocean waves with gentle white seafoam under a bright sunny sky horizon. IMPORTANT: NO boats, NO whales, NO fish, NO animals, NO text.',
  'hab-tracks':
    'Full-bleed square 1:1 painted storybook children background scenery filling entire edge-to-edge canvas with NO white border and NO frame: cozy storybook wooden railroad train tracks stretching horizontally across a sunny green grass meadow with tiny colorful wildflowers. IMPORTANT: NO train, NO animals, NO text.',
  'hab-road':
    'Full-bleed square 1:1 painted storybook children background scenery filling entire edge-to-edge canvas with NO white border and NO frame: clean curved gray asphalt country road with cheerful yellow dashed center line running through sunny green grassy hills and flowers. IMPORTANT: NO cars, NO trucks, NO people, NO text.',
  'hab-forest':
    'Full-bleed square 1:1 painted storybook children background scenery filling entire edge-to-edge canvas with NO white border and NO frame: cozy magical sunlit storybook green forest clearing with warm pine and oak trees, soft mossy grass, ferns, and warm golden sunbeams. IMPORTANT: NO animals, NO characters, NO text.',
  'hab-pond':
    'Full-bleed square 1:1 painted storybook children background scenery filling entire edge-to-edge canvas with NO white border and NO frame: calm sparkling crystal-blue garden pond with large lush green floating lily pads and a blooming pink water lily flower under soft sunlight. IMPORTANT: NO frogs, NO ducks, NO animals, NO text.',
  'robot-helper':
    'One square 1:1 2D game character sprite on a solid pure white (#FFFFFF) background: an adorable chunky friendly sky-blue and warm silver kids toy robot standing upright facing front, rounded smooth body, big glowing happy cyan eyes and cheerful smile on a dark visor face, cute small golden glowing antenna bulb on top, warm realistic painted storybook children game art style, centered with generous pure white margin, NO ground shadow, NO corner frame, NO text.',
  'hub-robot-commands':
    'One square 1:1 2D game icon illustration on a solid pure white (#FFFFFF) background: an adorable chunky sky-blue toy robot standing on colorful stepping tiles with bright green and orange directional arrow signs leading toward a shiny golden star, warm realistic painted storybook children game art style, centered with generous pure white margin, NO ground shadow, NO corner frame, NO text.',
  'hub-robot-check':
    'One square 1:1 2D game icon illustration on a solid pure white (#FFFFFF) background: an adorable chunky sky-blue toy robot holding a cheerful cartoon magnifying glass beside a bright green checkmark badge and a playful golden star, warm realistic painted storybook children game art style, centered with generous pure white margin, NO ground shadow, NO corner frame, NO text.',
  'prop-puddle':
    'One square 1:1 2D game prop sprite on a solid pure white (#FFFFFF) background: a cute glossy sky-blue cartoon water puddle on a tiny patch of bright green grass blades, top-down 3/4 view, warm realistic painted storybook children game art style, centered with generous pure white margin, NO ground shadow, NO corner frame, NO text.'
};

async function generateOne(apiKey, name, prompt, outDir) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${encodeURIComponent(apiKey)}`;
  const aspectRatio = name.endsWith('-bg')
    ? '16:9'
    : name.startsWith('car-')
      ? '4:3'
      : '1:1';
  const body = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      responseModalities: ['TEXT', 'IMAGE'],
      imageConfig: { aspectRatio }
    }
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`${name}: HTTP ${res.status} - ${errText.slice(0, 300)}`);
  }

  const json = await res.json();
  const part = json?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData);
  const b64 = part?.inlineData?.data;
  if (!b64) {
    throw new Error(`${name}: response contained no image data`);
  }

  const outPath = path.join(outDir, `${name}-raw.png`);
  fs.writeFileSync(outPath, Buffer.from(b64, 'base64'));
  console.log(`Saved ${name} -> ${outPath}`);
}

async function main() {
  const names = process.argv.slice(2);
  if (names.length === 0) {
    console.error('Usage: node scripts/generate-sprites.mjs <name...>');
    process.exit(1);
  }

  const apiKey = loadApiKey();
  const outDir =
    'C:\\Users\\voropaievpv\\.gemini\\antigravity\\brain\\e18d4a73-6b31-4e23-91a2-c8bbb165b0cc\\scratch';
  fs.mkdirSync(outDir, { recursive: true });

  await Promise.all(
    names.map((name) => {
      const prompt = PROMPTS[name];
      if (!prompt) throw new Error(`Unknown sprite name: ${name}`);
      return generateOne(apiKey, name, prompt, outDir);
    })
  );
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
