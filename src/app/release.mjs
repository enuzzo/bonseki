// Written by `npm run rilascio`, never by hand and never while building: two
// builds of the same commit must stay identical byte for byte.
export const release = { number: 17, stamp: "20270101-1935" };
export const releaseLabel = "v" + release.number + " · " + release.stamp;
