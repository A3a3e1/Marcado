const CACHE_NAME = 'marcade-kitchen-v18';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './icon-180.png',
  './icon-512.png',
  './sprites/kitchen-bg.png',
  './sprites/dish-pizza.png',
  './sprites/dish-burger.png',
  './sprites/dish-cake.png',
  './sprites/dish-icecream.png',
  './sprites/dish-borscht.png',
  './sprites/dish-pancakes.png',
  './sprites/dish-sandwich.png',
  './sprites/dish-salad.png',
  './sprites/carwash-bg.png',
  './sprites/car-firetruck.png',
  './sprites/car-tractor.png',
  './sprites/car-police.png',
  './sprites/car-dumptruck.png',
  './sprites/hide-bg.png',
  './sprites/hide-bunny.png',
  './sprites/hide-cat.png',
  './sprites/hide-duck.png',
  './sprites/hide-frog.png',
  './sprites/hide-puppy.png',
  './sprites/hide-fox.png',
  './sprites/hide-owl.png',
  './sprites/spot-bush.png',
  './sprites/spot-tree.png',
  './sprites/spot-gift.png',
  './sprites/spot-hay.png',
  './sprites/spot-tent.png',
  './sprites/spot-flowers.png',
  './sprites/spot-mushroom.png',
  './sprites/spot-basket.png',
  './sprites/hub-hideandseek.png',
  './sprites/hub-balloons.png',
  './sprites/hub-puzzles.png',
  './sprites/hub-music.png',
  './sprites/hub-sorting.png',
  './sprites/hub-associations.png',
  './sprites/hub-memory.png',
  './sprites/hub-builder.png',
  './sprites/hub-counting.png',
  './sprites/hub-patterns.png',
  './sprites/hub-tracing.png',
  './sprites/hub-robot-commands.png',
  './sprites/hub-robot-check.png',
  './sprites/robot-helper.png',
  './sprites/prop-puddle.png',
  './sprites/assoc-fish.png',
  './sprites/assoc-bone.png',
  './sprites/assoc-bug.png',
  './sprites/train-loco.png',
  './sprites/train-wagon.png',
  './sprites/hab-sky.png',
  './sprites/hab-ocean.png',
  './sprites/hab-tracks.png',
  './sprites/hab-road.png',
  './sprites/hab-forest.png',
  './sprites/hab-pond.png',
  './sprites/puzzle-rocket.png',
  './sprites/puzzle-train.png',
  './sprites/puzzle-house.png',
  './sprites/puzzle-boat.png',
  './sprites/puzzle-dino.png',
  './sprites/puzzle-excavator.png',
  './sprites/puzzle-airplane.png',
  './sprites/puzzle-whale.png',
  './sprites/puzzle-lion.png',
  './sprites/puzzle-helicopter.png',
  './sprites/puzzle-castle.png',
  './sprites/puzzle-submarine.png',
  './sprites/music-bg.png',
  './sprites/drum-bongo.png',
  './sprites/drum-kick.png',
  './sprites/drum-cymbal.png',
  './sprites/tool-shower.png',
  './sprites/tool-sponge.png',
  './sprites/tool-flashlight.png',
  './sprites/fx-mud.png',
  './sprites/fx-foam.png',
  './sprites/inst-tambourine.png',
  './sprites/inst-triangle.png',
  './sprites/inst-piano.png',
  './sprites/inst-guitar.png',
  './sprites/inst-trumpet.png',
  './sprites/teddy-chef.png',
  './sprites/ing-pepperoni.png',
  './sprites/ing-tomato.png',
  './sprites/ing-tomato-slice.png',
  './sprites/ing-cheese.png',
  './sprites/ing-mushroom.png',
  './sprites/ing-olive.png',
  './sprites/ing-patty.png',
  './sprites/ing-lettuce.png',
  './sprites/ing-pickle.png',
  './sprites/ing-beet.png',
  './sprites/ing-carrot.png',
  './sprites/ing-potato.png',
  './sprites/ing-cabbage.png',
  './sprites/ing-ketchup.png',
  './sprites/ing-dill.png',
  './sprites/ing-strawberry.png',
  './sprites/ing-cherry.png',
  './sprites/ing-sprinkles.png',
  './sprites/ing-choco-star.png',
  './sprites/ing-candle.png',
  './sprites/ing-wafer.png',
  './sprites/ing-marshmallow.png',
  './sprites/ing-blueberry.png',
  './sprites/ing-banana.png',
  './sprites/ing-butter.png',
  './sprites/ing-syrup.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  if (event.request.mode === 'navigate' || event.request.destination === 'document') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() =>
          caches
            .match(event.request)
            .then((cached) => cached || caches.match('./index.html'))
        )
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        return response;
      });
    })
  );
});
