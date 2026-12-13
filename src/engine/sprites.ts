export type SpriteKey =
  | 'kitchen-bg'
  | 'dish-pizza'
  | 'dish-burger'
  | 'dish-cake'
  | 'dish-icecream'
  | 'dish-borscht'
  | 'dish-pancakes'
  | 'dish-sandwich'
  | 'dish-salad'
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
  | 'ing-cabbage'
  | 'ing-ketchup'
  | 'ing-dill'
  | 'ing-strawberry'
  | 'ing-cherry'
  | 'ing-sprinkles'
  | 'ing-choco-star'
  | 'ing-candle'
  | 'ing-wafer'
  | 'ing-marshmallow'
  | 'ing-blueberry'
  | 'ing-banana'
  | 'ing-butter'
  | 'ing-syrup';

const SPRITE_PATHS: Record<SpriteKey, string> = {
  'kitchen-bg': './sprites/kitchen-bg.png',
  'dish-pizza': './sprites/dish-pizza.png',
  'dish-burger': './sprites/dish-burger.png',
  'dish-cake': './sprites/dish-cake.png',
  'dish-icecream': './sprites/dish-icecream.png',
  'dish-borscht': './sprites/dish-borscht.png',
  'dish-pancakes': './sprites/dish-pancakes.png',
  'dish-sandwich': './sprites/dish-sandwich.png',
  'dish-salad': './sprites/dish-salad.png',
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
  'ing-cabbage': './sprites/ing-cabbage.png',
  'ing-ketchup': './sprites/ing-ketchup.png',
  'ing-dill': './sprites/ing-dill.png',
  'ing-strawberry': './sprites/ing-strawberry.png',
  'ing-cherry': './sprites/ing-cherry.png',
  'ing-sprinkles': './sprites/ing-sprinkles.png',
  'ing-choco-star': './sprites/ing-choco-star.png',
  'ing-candle': './sprites/ing-candle.png',
  'ing-wafer': './sprites/ing-wafer.png',
  'ing-marshmallow': './sprites/ing-marshmallow.png',
  'ing-blueberry': './sprites/ing-blueberry.png',
  'ing-banana': './sprites/ing-banana.png',
  'ing-butter': './sprites/ing-butter.png',
  'ing-syrup': './sprites/ing-syrup.png'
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
