export type SpriteKey =
  | 'kitchen-bg'
  | 'dish-pizza'
  | 'dish-burger'
  | 'dish-cake'
  | 'dish-icecream'
  | 'dish-borscht'
  | 'dish-pancakes'
  | 'teddy-chef';

const SPRITE_PATHS: Record<SpriteKey, string> = {
  'kitchen-bg': './sprites/kitchen-bg.png',
  'dish-pizza': './sprites/dish-pizza.png',
  'dish-burger': './sprites/dish-burger.png',
  'dish-cake': './sprites/dish-cake.png',
  'dish-icecream': './sprites/dish-icecream.png',
  'dish-borscht': './sprites/dish-borscht.png',
  'dish-pancakes': './sprites/dish-pancakes.png',
  'teddy-chef': './sprites/teddy-chef.png'
};

const cache = new Map<SpriteKey, HTMLImageElement>();

export function preloadAllSprites(): void {
  (Object.keys(SPRITE_PATHS) as SpriteKey[]).forEach((key) => {
    void getOrLoad(key);
  });
}

function getOrLoad(key: SpriteKey): HTMLImageElement {
  const existing = cache.get(key);
  if (existing) return existing;
  const img = new Image();
  img.src = SPRITE_PATHS[key];
  cache.set(key, img);
  return img;
}

export function getSprite(key: SpriteKey): HTMLImageElement | null {
  const img = getOrLoad(key);
  if (img.complete && img.naturalWidth > 0) {
    return img;
  }
  return null;
}
