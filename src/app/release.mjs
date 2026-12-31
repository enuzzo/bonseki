// Written by `npm run rilascio`, never by hand and never while building: two
// builds of the same commit must stay identical byte for byte.
export const release = { number: 14, stamp: "20261231-1324" };
export const releaseLabel = "v" + release.number + " · " + release.stamp;
