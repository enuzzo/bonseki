// Camera bookmarks from the working dioramas, in world metres. Looking
// around must not replace the weather, terrain, or a visitor's saved pose.
const closeups = {
  corallo: [
    [
      "La barriera",
      [0.4, 12.35, -32.4],
      [4.1, -0.5, -25.2],
      [4.15, -0.1, -25.2],
    ],
    ["La pilotina", [-4.3, 5.2, -34.5], [0.5, 0.6, -19.2], [0.5, 0.6, -19.7]],
    ["Il pontile", [-6, 3.3, -24], [-4.6, 0.35, -14.1], [-4.6, 0.3, -14]],
    [
      "Sotto le palme",
      [6.8, 6.7, -26.4],
      [10.5, 1.81, -15.3],
      [10.5, 1.6, -15.45],
    ],
    [
      "La risacca",
      [-11.12, 0.57, -13.02],
      [-15.3772, -7.6296, -4.1609],
      [-11.404, 0.023, -12.429],
    ],
    ["L’approdo", [-12, 31, -55], [3, 0, -22]],
  ],
  forra: [
    ["La cascata", [0.81, 7.57, -11.35], [-3.2, 4.93, 1.4]],
    ["Le rapide", [-0.7, 10.6, -6.8], [5.3, 4.8, 1.6]],
    ["Il bacino", [-7.8, 10.4, -20], [-1.4, 1.8, -5.7]],
    ["La confluenza", [-6.4, 9.5, -12.9], [-2.7, 4.9, 1.4], [-3.1, 4.95, 1.5]],
  ],
  lume: [
    [
      "La lanterna",
      [19.2, 16.9, -21.5],
      [13, 13.47, -11],
      [13.2, 13.46, -11.75],
    ],
    ["Il faro", [21, 14, -33], [13, 9, -11]],
  ],
  ciliegi: [
    ["Il ponte", [-7, 4.6, -31], [-6.9, 1.31, -11.8], [-7.6, 1.9, -12.3]],
    [
      "La chioma",
      [-23.9, 11.3, -20.4],
      [-12.7, 3.54, -6.5],
      [-13.2, 3.81, -7.4],
    ],
    [
      "Il portico",
      [2.6, 7.3, -26.44],
      [-0.04, 3.8, -7.91],
      [-0.47, 3.75, -8.25],
    ],
  ],
  borgo: [
    ["Le case sul fiume", [6, 14, -38], [-12, 3, -4]],
    ["L’altra sponda", [2, 13, 35], [16, 3, -3.9]],
  ],
  vetro: [
    ["La casa", [-22, 11, -29], [-15, 3, -3]],
    ["La passerella", [-6, 6, -29], [-14.7, 1, -14]],
  ],
};

export function vedute(luogo, apertura) {
  const pose = luogo?.pose ?? apertura;
  const prime = pose ? [{ ...pose, name: "Vista iniziale" }] : [];
  return prime.concat(
    (closeups[luogo?.id] ?? []).map(([name, eye, target, pin = target]) => ({
      name,
      eye,
      target,
      pin,
      anchor: [0.5, 0.5],
    })),
  );
}
