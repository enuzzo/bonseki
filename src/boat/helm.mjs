import { follow, traces } from "./movement.mjs";
import { ferry } from "./ferry.mjs";
import { canal } from "../land/canal.mjs";
import { fitsHull, readPassage, sweepFits } from "./pilot.mjs";

export const nauticalMile = 1852;
export const wakeSamples = 15;
const { sin, cos, min, abs, exp } = Math;
export function helm(submit, depths, occupied) {
  const foam = traces(wakeSamples, 1.14);
  let x = 0,
    z = 0,
    a = 0,
    origin,
    odometer = 0,
    mode = 0,
    turn = 0,
    prior,
    barrier,
    houses,
    id = 0,
    waiting = false,
    plan = null,
    failed = false,
    track = null,
    roll = 0,
    brake = false,
    last = null,
    shuttle = null;
  const clear = (u, v, b) => fitsHull(depths(), occupied, u, v, b);
  const underway = (u, v, b, guide, first, end) =>
    sweepFits(depths(), occupied, guide, first, end);
  function invalidate() {
    id++;
    waiting = false;
    failed = false;
  }
  function discard() {
    invalidate();
    plan = track = last = null;
    brake = false;
  }
  function receive(reply) {
    if (reply.id !== id || !waiting) return;
    waiting = false;
    if (reply.retain != null) {
      brake = !reply.retain;
      return;
    }
    if (reply.failed) {
      failed = true;
      return;
    }
    plan = reply.plan;
    track = follow(readPassage(plan));
    last = track.read();
  }
  function tick(dt, state, revision, painting = false) {
    const { mooring, boatMode, knots, voyage = 0 } = state;
    const moved = !origin || origin.some((v, i) => v !== mooring[i]);
    if (moved || mode !== boatMode) {
      if (moved) [x, z, a] = mooring;
      origin = mooring;
      mode = boatMode;
      if (moved || !mode) foam.clear();
      roll = 0;
      shuttle = null;
      discard();
    }
    const change =
      revision !== prior ||
      barrier !== state.paths ||
      houses !== state.houses ||
      turn !== voyage;
    if (change) {
      invalidate();
      if (turn !== voyage && plan) brake = true;
      prior = revision;
      barrier = state.paths;
      houses = state.houses;
      turn = voyage;
    }
    if (!boatMode) return { active: false, status: "off" };
    // On a canal the course is known: nothing to plan, only a timetable.
    if (boatMode === 2 && state.landform === 5) {
      if (!shuttle) {
        const guide = ferry(canal.course);
        discard();
        shuttle = follow(guide, {
          initial: guide.nearest(x, z),
          acceleration: 0.16,
          braking: 0.2,
          reverseWait: 2.4,
        });
      }
      const p = shuttle.advance(dt, (knots * nauticalMile) / 3600);
      ({ x, z, a } = p);
      odometer += p.moved;
      const power = p.limit ? 0.02 : p.speed / ((9 * nauticalMile) / 3600);
      const count = foam.step(x - 3.18 * cos(a), z - 3.18 * sin(a), dt, power);
      return {
        active: true,
        status: "cruise",
        message: "",
        x,
        z,
        a,
        power,
        count,
        roll: 0,
        speed: p.speed,
      };
    }
    shuttle = null;
    if (!clear(x, z, a)) {
      discard();
      foam.clear();
      return {
        active: false,
        status: "stranded",
        message: "Qui lo scafo tocca il fondo o un ostacolo. Sposta la barca.",
      };
    }
    const sailing = boatMode === 2;
    if (
      sailing &&
      !brake &&
      !waiting &&
      !failed &&
      !painting &&
      (!track || change || check)
    ) {
      const water = depths().slice();
      const world = { paths: state.paths, houses: state.houses };
      waiting = true;
      check = false;
      submit({
        id: ++id,
        world,
        water,
        from: { x, z, a },
        choice: turn,
        existing: plan,
        distance: last?.distance ?? 0,
      });
    } else if (change && painting) check = true;
    let speed = 0,
      k = 0,
      gear = 1;
    if (track) {
      last = track.advance(
        dt,
        brake ? 0 : (knots * nauticalMile) / 3600,
        underway,
      );
      ({ x, z, a, speed, k, gear } = last);
      odometer += last.moved;
      if (last.blocked || (brake && abs(speed) < 0.001)) {
        // Wait until the hull comes to rest before replanning from it.
        discard();
      }
    }
    const bank = -Math.atan2(k * speed * speed, 9.81) * 0.62;
    roll += (bank - roll) * (1 - exp(-4.65 * dt));
    const power = Math.max(0.0, speed) / ((9 * nauticalMile) / 3600);
    const count = foam.step(x - 3.18 * cos(a), z - 3.18 * sin(a), dt, power);
    const status = !sailing
      ? "moored"
      : failed
        ? "no-route"
        : brake
          ? "braking"
          : !track
            ? "planning"
            : gear < 0
              ? "reverse"
              : "cruise";
    const message = failed
      ? "Poco spazio per virare. Sposta la barca o scava un passaggio."
      : "";
    return {
      active: true,
      status,
      message,
      x,
      z,
      a,
      power,
      count,
      roll,
      speed,
    };
  }
  let check = false;
  return {
    tick,
    receive,
    clear,
    passage: () =>
      plan && !waiting && !brake && !check && !failed
        ? { plan, distance: last?.distance ?? 0 }
        : null,
    history: foam.points,
    location: () => [x, z, a],
    travel: () => odometer,
  };
}
