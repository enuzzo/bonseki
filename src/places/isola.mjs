// The pirates' island: a bay after Chatham Bay on Isla del Coco, Costa Rica. A small
// ship lies careened on the sand, and behind a curtain of water the sea has dug the
// cave where the crew lives. The study is in the payload, traguardi/isola-dei-pirati.
export const isola = () => ({
  width: 76.8,
  length: 60.8,
  pitch: 0.4,
  type: 0,
  bed: 0,
  stage: 2,
  landform: 8,
  islands: 1,
  seed: 10,
  depth: 7,
  relief: 12,
  caves: [[19, 9.6, 24, 12, 17, 9.5]],
  treeKind: 0,
  cascades: [
    [-4, -16.5, 0, 1.05, 16.3, 0.85, 0.2],
    // Over the brow of the cave: one sees the lanterns through it.
    [17.6, 9.2, -24, 2.6, 11, 0, 0.42],
  ],
  springs: [[-4, -13.4, 160]],
  glades: [
    [-4, -15, 3.2],
    [-2, -6, 7],
    // The ship needs air around her masts.
    [-14, -7, 7.5],
    [18, 13, 4],
  ],
  growth: 90,
  density: 80,
  tide: 2,
  wind: 4,
  boatMode: 0,
  hour: 10.4,
  // After sunset the sky stays blue for hours, and the fires take over.
  twilight: 100,
  other: { cloud: 4, wind: 2, tide: 1, lanterns: 100, litRooms: 100 },
  // [recipe, x, z, height over the floor, size]: the supper, and the pitch for her hull.
  smokes: [
    ["campfire", 7.1, -3.4, 0.3, 0.8],
    ["hearth", -2.6, -2.2, 0.85, 0.7],
  ],
  sunTurn: 130,
  sunLift: 8,
  direct: 64,
  cloud: 11,
  clarity: 82,
  season: 2,
  strand: 60,
  spume: 80,
  rockiness: 60,
  rock: 4,
  // [face, x, z, turn, scale, sunk]
  faces: [
    // The left spur, from the sea to the beach.
    [5, -33.5, 12.6, 0, 0.62, 1.2],
    [0, -29.6, 9.5, 4, 0.85, 0.5],
    [1, -30.8, 2.5, 0, 0.9, 0.5],
    [2, -28.4, -5.5, 2, 0.95, 0.5],
    // The wall behind the ship.
    [0, -22.5, -12.4, -3, 0.95, 0.6],
    [1, -14, -12.9, 2, 0.95, 0.6],
    // The recess of the fall: one dark face from side to side.
    [2, -9.6, -14.2, 0, 0.8, 0.5],
    [1, -4, -16.5, 0, 1.25, 0.5],
    [2, 4.5, -11.3, 0, 0.6, 0.6],
    [0, 2.4, -13.2, 0, 0.9, 0.4],
    [2, 9, -11, 2, 0.9, 0.5],
    // The headland: its side on the beach, then what stands beside the cave.
    [1, 15.4, -3.5, 0, 0.9, 0.5],
    [0, 15, 4, 2, 0.85, 0.5],
    [2, 12.9, 8.6, 0, 0.6, 0.7],
    [1, 29.5, 10.9, 0, 0.85, 0.5],
    [6, 35.5, 10.6, 0, 0.6, 0.8],
  ],
  things: [["ship",-14,-1,182,1.05,1,0,-0.045,-0.72],["prop_a",-18,1.6,20,-0.15,1,0,0,-0.48],["prop_c",-12.6,1.5,140,-0.15,1,0,0.03,-0.42],["prop_b",-9.2,1.7,250,-0.15,1,0,-0.03,-0.5],["prop_b",-16.9,-5.9,80,-0.2,1,0,0.03,0.2],["prop_a",-10.4,-5.3,190,-0.2,1,0,0,0.16],["scaffold",-15.4,1.3,2,-0.1],["log_a",-5.6,-0.9,80,-0.03],["log_b",-4.9,-1.5,62],["tarpot",-2.6,-2.2,30],["faggots",-3.9,-3.1,110],["tackle",-1.2,-3.4,200],["coil_a",-2.3,-4.2,0],["coil_b",0.1,-2.4,50],["anchor",11.4,-1,215,-0.05],["longboat",5.6,-0.95,108,0.03,1,0,-0.02,0.15],["oars",4.9,-2.55,12],["stake",1.2,-4.2,40,-0.1],["awning_a",9.3,-6.6,-28],["hearth",7.1,-3.4,0],["kettle",7.1,-3.4,35],["bench_a",9.1,-3.7,-72],["bench_b",5.4,-4.1,58],["sacks_a",10.4,-6.9,15],["barrel_a",11.9,-5,0],["barrel_b",12,-4.2,70],["crate",11.2,-4.2,20],["bucket_b",6,-2.9,0],["hand_lantern",11.2,-4.2,-20,0.35],["tent_a",3.4,-7.6,10],["line",6.2,-8.2,-8],["bottles",8.4,-5.1,0],["hand_lantern",4.9,-6.4,-20],["sabre",5.1,-4.5,20,0.43],["compass",5.6,-3.8,0,0.43],["conch",8.9,0.6,0],["driftwood",-22.6,1.2,24],["chest",8.6,-7.6,-22,0,0.9],["hand_lantern",-14.3,1.25,30,1.42],["hand_lantern",-20.6,1.6,0],["barrel_wine",21.21,-2.99,356],["barrel_a",21.45,-3.76,56],["barrel_b",22.05,-3.16,116],["hand_lantern",22.05,-3.16,356,0.92],["chest",26.16,-3.52,328],["hand_lantern",26.87,-3.04,16],["sabre",25.96,-2.84,46,0.02],["crate",28.14,-0.12,266],["crate",28.15,-0.01,286,0.35,0.9],["hand_lantern",28.15,-0.01,316,0.67],["crate",27.83,0.83,251],["bucket_a",22.5,-2.2,346],["compass",28.01,-0.18,346,0.67],["barrel_b",18.13,0.24,336],["barrel_a",17.76,0.84,36],["hand_lantern",17.76,0.84,336,0.92],["cannon",17.1,3.06,346],["cannonball",18.2,2.79,336],["cannonball",18.26,2.65,46],["cannonball",18.35,2.78,356],["crate",26.94,3.07,276],["hand_lantern",26.94,3.07,256,0.35],["planks",25.63,3.8,344],["bucket_b",25.85,4.55,336],["hand_lantern",24.43,6.98,306],["table",24.83,-1.27,44],["bench_a",26.17,-1.33,38],["stool",23.59,-0.95,6],["stool",24.14,-2.67,346],["candles",28.43,-2.73,336],["hoard",27.23,-2.5,346],["hammock_a",23.27,-3.93,4],["sacks_b",27.38,0.85,16],["bottles",22.71,-3.41,336],["flag",24.94,8.3,276]],
});
