export type SpriteKey =
  | 'kitchen-bg'
  | 'dish-pizza'
  | 'dish-burger'
  | 'dish-cake'
  | 'dish-icecream'
  | 'dish-borscht'
  | 'dish-pancakes'
  | 'dish-sandwich'
  | 'carwash-bg'
  | 'car-firetruck'
  | 'car-tractor'
  | 'car-police'
  | 'car-dumptruck'
  | 'teddy-chef'
  | 'ing-pepperoni'
  | 'ing-tomato'
  | 'ing-tomato-slice'
  | 'ing-cheese'
  | 'ing-mushroom'
  | 'ing-olive'
  | 'ing-patty'
  | 'ing-lettuce'
  | 'ing-pickle'
  | 'ing-beet'
  | 'ing-carrot'
  | 'ing-potato'
  | 'ing-cabbage';

const SPRITE_PATHS: Record<SpriteKey, string> = {
  'kitchen-bg': './sprites/kitchen-bg.png',
  'dish-pizza': './sprites/dish-pizza.png',
  'dish-burger': './sprites/dish-burger.png',
  'dish-cake': './sprites/dish-cake.png',
  'dish-icecream': './sprites/dish-icecream.png',
  'dish-borscht': './sprites/dish-borscht.png',
  'dish-pancakes': './sprites/dish-pancakes.png',
  'dish-sandwich': './sprites/dish-sandwich.png',
  'carwash-bg': './sprites/carwash-bg.png',
  'car-firetruck': './sprites/car-firetruck.png',
  'car-tractor': './sprites/car-tractor.png',
  'car-police': './sprites/car-police.png',
  'car-dumptruck': './sprites/car-dumptruck.png',
  'teddy-chef': './sprites/teddy-chef.png',
  'ing-pepperoni': './sprites/ing-pepperoni.png',
  'ing-tomato': './sprites/ing-tomato.png',
  'ing-tomato-slice': './sprites/ing-tomato-slice.png',
  'ing-cheese': './sprites/ing-cheese.png',
  'ing-mushroom': './sprites/ing-mushroom.png',
  'ing-olive': './sprites/ing-olive.png',
  'ing-patty': './sprites/ing-patty.png',
  'ing-lettuce': './sprites/ing-lettuce.png',
  'ing-pickle': './sprites/ing-pickle.png',
  'ing-beet': './sprites/ing-beet.png',
  'ing-carrot': './sprites/ing-carrot.png',
  'ing-potato': './sprites/ing-potato.png',
  'ing-cabbage': './sprites/ing-cabbage.png'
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
