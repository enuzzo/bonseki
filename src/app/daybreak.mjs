// A place can look different by day and by night: rain and neon after dark, a
// low sun between the houses in the afternoon. `other` holds the values of the
// half of the day that is not showing. When the clock crosses dawn or dusk the
// two change places, so whatever was set by hand in either half is still there
// on the way back.
export const byDay = (hour) => hour >= 5.5 && hour < 18.75;

export function turnClock(state, delta) {
  if (
    !state.other ||
    delta.hour == null ||
    byDay(delta.hour) === byDay(state.hour)
  )
    return delta;
  const other = {};
  for (const k of Object.keys(state.other)) other[k] = state[k];
  return { ...state.other, ...delta, other };
}
