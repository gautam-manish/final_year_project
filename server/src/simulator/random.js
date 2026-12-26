// A random number generator that starts from a seed. The same seed always gives the same
// numbers, so every algorithm meets the same jobs and every result can be repeated.
// JavaScript's own Math.random() cannot be seeded.
//
// This is the Park-Miller "minimal standard" generator: multiply, then keep the remainder.

const MULTIPLIER = 48271;
const MODULUS = 2147483647;

// Seeds are whole numbers from 1 up. Returns a function that gives numbers between 0 and 1.
export function createRandom(seed) {
  let state = seed;
  const next = () => {
    state = (state * MULTIPLIER) % MODULUS;
    return state / MODULUS;
  };
  // A small seed makes the first number small as well, so the first few are thrown away.
  for (let i = 0; i < 5; i += 1) next();
  return next;
}

// A whole number from min to max, both included.
export function randomInteger(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}
