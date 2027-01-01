// Written by `npm run rilascio`, never by hand and never while building: two
// builds of the same commit must stay identical byte for byte.
export const release = { number: 18, stamp: "20270101-2318" };
export const releaseLabel = "v" + release.number + " · " + release.stamp;
