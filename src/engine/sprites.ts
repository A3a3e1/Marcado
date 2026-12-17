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
  | 'hide-bg'
  | 'hide-bunny'
  | 'hide-cat'
  | 'hide-duck'
  | 'hide-frog'
  | 'hide-puppy'
  | 'hide-fox'
  | 'hide-owl'
  | 'spot-bush'
  | 'spot-tree'
  | 'spot-gift'
  | 'spot-hay'
  | 'spot-tent'
  | 'spot-flowers'
  | 'spot-mushroom'
  | 'spot-basket'
  | 'hub-hideandseek'
  | 'hub-balloons'
  | 'hub-puzzles'
  | 'hub-music'
  | 'hub-sorting'
  | 'hub-associations'
  | 'hub-memory'
  | 'hub-builder'
  | 'hub-counting'
  | 'hub-patterns'
  | 'hub-tracing'
  | 'hub-robot-commands'
  | 'hub-robot-check'
  | 'robot-helper'
  | 'prop-puddle'
  | 'assoc-fish'
  | 'assoc-bone'
  | 'assoc-bug'
  | 'train-loco'
  | 'train-wagon'
  | 'hab-sky'
  | 'hab-ocean'
  | 'hab-tracks'
  | 'hab-road'
  | 'hab-forest'
  | 'hab-pond'
  | 'puzzle-rocket'
  | 'puzzle-train'
  | 'puzzle-house'
  | 'puzzle-boat'
  | 'puzzle-dino'
  | 'puzzle-excavator'
  | 'puzzle-airplane'
  | 'puzzle-whale'
  | 'puzzle-lion'
  | 'puzzle-helicopter'
  | 'puzzle-castle'
  | 'puzzle-submarine'
  | 'music-bg'
  | 'drum-bongo'
  | 'drum-kick'
  | 'drum-cymbal'
  | 'tool-shower'
  | 'tool-sponge'
  | 'tool-flashlight'
  | 'fx-mud'
  | 'fx-foam'
  | 'inst-tambourine'
  | 'inst-triangle'
  | 'inst-piano'
  | 'inst-guitar'
  | 'inst-trumpet'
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
  'hide-bg': './sprites/hide-bg.png',
  'hide-bunny': './sprites/hide-bunny.png',
  'hide-cat': './sprites/hide-cat.png',
  'hide-duck': './sprites/hide-duck.png',
  'hide-frog': './sprites/hide-frog.png',
  'hide-puppy': './sprites/hide-puppy.png',
  'hide-fox': './sprites/hide-fox.png',
  'hide-owl': './sprites/hide-owl.png',
  'spot-bush': './sprites/spot-bush.png',
  'spot-tree': './sprites/spot-tree.png',
  'spot-gift': './sprites/spot-gift.png',
  'spot-hay': './sprites/spot-hay.png',
  'spot-tent': './sprites/spot-tent.png',
  'spot-flowers': './sprites/spot-flowers.png',
  'spot-mushroom': './sprites/spot-mushroom.png',
  'spot-basket': './sprites/spot-basket.png',
  'hub-hideandseek': './sprites/hub-hideandseek.png',
  'hub-balloons': './sprites/hub-balloons.png',
  'hub-puzzles': './sprites/hub-puzzles.png',
  'hub-music': './sprites/hub-music.png',
  'hub-sorting': './sprites/hub-sorting.png',
  'hub-associations': './sprites/hub-associations.png',
  'hub-memory': './sprites/hub-memory.png',
  'hub-builder': './sprites/hub-builder.png',
  'hub-counting': './sprites/hub-counting.png',
  'hub-patterns': './sprites/hub-patterns.png',
  'hub-tracing': './sprites/hub-tracing.png',
  'hub-robot-commands': './sprites/hub-robot-commands.png',
  'hub-robot-check': './sprites/hub-robot-check.png',
  'robot-helper': './sprites/robot-helper.png',
  'prop-puddle': './sprites/prop-puddle.png',
  'assoc-fish': './sprites/assoc-fish.png',
  'assoc-bone': './sprites/assoc-bone.png',
  'assoc-bug': './sprites/assoc-bug.png',
  'train-loco': './sprites/train-loco.png',
  'train-wagon': './sprites/train-wagon.png',
  'hab-sky': './sprites/hab-sky.png',
  'hab-ocean': './sprites/hab-ocean.png',
  'hab-tracks': './sprites/hab-tracks.png',
  'hab-road': './sprites/hab-road.png',
  'hab-forest': './sprites/hab-forest.png',
  'hab-pond': './sprites/hab-pond.png',
  'puzzle-rocket': './sprites/puzzle-rocket.png',
  'puzzle-train': './sprites/puzzle-train.png',
  'puzzle-house': './sprites/puzzle-house.png',
  'puzzle-boat': './sprites/puzzle-boat.png',
  'puzzle-dino': './sprites/puzzle-dino.png',
  'puzzle-excavator': './sprites/puzzle-excavator.png',
  'puzzle-airplane': './sprites/puzzle-airplane.png',
  'puzzle-whale': './sprites/puzzle-whale.png',
  'puzzle-lion': './sprites/puzzle-lion.png',
  'puzzle-helicopter': './sprites/puzzle-helicopter.png',
  'puzzle-castle': './sprites/puzzle-castle.png',
  'puzzle-submarine': './sprites/puzzle-submarine.png',
  'music-bg': './sprites/music-bg.png',
  'drum-bongo': './sprites/drum-bongo.png',
  'drum-kick': './sprites/drum-kick.png',
  'drum-cymbal': './sprites/drum-cymbal.png',
  'tool-shower': './sprites/tool-shower.png',
  'tool-sponge': './sprites/tool-sponge.png',
  'tool-flashlight': './sprites/tool-flashlight.png',
  'fx-mud': './sprites/fx-mud.png',
  'fx-foam': './sprites/fx-foam.png',
  'inst-tambourine': './sprites/inst-tambourine.png',
  'inst-triangle': './sprites/inst-triangle.png',
  'inst-piano': './sprites/inst-piano.png',
  'inst-guitar': './sprites/inst-guitar.png',
  'inst-trumpet': './sprites/inst-trumpet.png',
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
