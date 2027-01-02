// Camera bookmarks from the working dioramas, in world metres. Looking
// around must not replace the weather, terrain, or a visitor's saved pose.
const closeups = {
  isola: [
    ["Nella tana", [21, 3.2, 6], [25, 2.4, -3.5]],
    ["La nave in secca", [-9, 3, 13], [-15, 2.5, 1]],
    ["Il campo", [9, 5, 8], [5, 1.5, -6]],
    ["Tutta l’isola", [-20, 24, 74], [1, 5.5, -2]],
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
