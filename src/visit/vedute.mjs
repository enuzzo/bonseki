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
  sakura: [
    ["A pelo d’acqua", [1.6, 1.5, -13], [-1.2, 2.8, 3]],
    ["La passeggiata", [-7.4, 4.9, -15], [-3.2, 4.3, 4]],
    ["L’altra riva", [8.6, 4.75, -17.5], [3.4, 4.6, -2]],
    ["I palazzi e le chiome", [95, 75, -120], [0, 0, -2]],
  ],
  borgo: [
    ["Le case sul fiume", [6, 14, -38], [-12, 3, -4]],
    ["L’altra sponda", [2, 13, 35], [16, 3, -3.9]],
  ],
  vetro: [
    ["La piscina sul mare", [10, 20.5, 17], [-1, 17, -6]],
    ["La terrazza", [16, 20, 1], [0, 16, -5.5]],
    ["Dal mare", [58, 9, 24], [4, 13, -3]],
    ["Il granito", [24, 13, 16], [8, 9, 3]],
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
