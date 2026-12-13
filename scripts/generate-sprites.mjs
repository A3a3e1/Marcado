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
    'One 4:3 horizontal 2D game sprite illustration on a solid pure white (#FFFFFF) background: a cute chunky bright yellow construction dump truck facing right in clean side-view profile, with big rounded yellow tipper dump bed, friendly cab window, sturdy black tires with silver hubcaps, warm realistic painted storybook children game art style, centered with generous pure white margin on all sides. IMPORTANT: NO ground shadow, NO dirt, NO text.'
};

async function generateOne(apiKey, name, prompt, outDir) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${encodeURIComponent(apiKey)}`;
  const aspectRatio = name === 'carwash-bg' ? '16:9' : '4:3';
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
