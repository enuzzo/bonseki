// Written by `npm run rilascio`, never by hand and never while building: two
// builds of the same commit must stay identical byte for byte.
export const release = { number: 19, stamp: "20270102-0144" };
export const releaseLabel = "v" + release.number + " · " + release.stamp;
