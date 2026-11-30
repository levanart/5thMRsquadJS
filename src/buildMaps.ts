// Legacy entry point; the canonical build uses native ESM on all Node versions.
void import(new URL('../scripts/build-maps.mjs', import.meta.url).href).catch(
  (error) => {
    console.error(error);
    process.exitCode = 1;
  },
);
