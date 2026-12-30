// Optional Mac QA guard. No shell, external services, sampling daemon or effect
// on the live page. Reads only the accelerator registry during this test.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const read = promisify(execFile);
async function readTemperature() {
  const { stdout } = await read(
    "/usr/sbin/ioreg",
    ["-r", "-d", "1", "-c", "IOAccelerator"],
    { timeout: 1400, maxBuffer: 4 << 20 },
  );
  const found = [...stdout.matchAll(/"Temperature\(C\)"\s*=\s*(\d+)/g)].map(
    (a) => Number(a[1]),
  );
  if (!found.length)
    throw Error("Sensore GPU non disponibile per la prova sorvegliata");
  return Math.max(...found);
}
export async function watchGpu(limit, close) {
  if (process.platform !== "darwin" || !Number.isFinite(limit) || limit <= 0)
    throw Error("La prova sorvegliata richiede macOS e una soglia valida");
  const start = await readTemperature();
  if (start >= limit)
    throw Error(
      `Prova evitata prima dell’apertura di Chrome · GPU ${start} °C, soglia di prova ${limit} °C`,
    );
  let peak = start,
    latest = start,
    stopped = false,
    failure = null,
    wait = null,
    current = Promise.resolve();
  function again() {
    if (!stopped)
      wait = setTimeout(() => {
        current = measure();
      }, 1150);
  }
  async function measure() {
    try {
      latest = await readTemperature();
      peak = Math.max(peak, latest);
      if (!stopped && peak >= limit)
        throw Error(
          `Profilo di collaudo chiuso alla soglia di prova GPU ${limit} °C`,
        );
    } catch (error) {
      if (!stopped) {
        failure = error;
        await close().catch(() => {});
      }
      return;
    }
    again();
  }
  again();
  const stop = async () => {
    stopped = true;
    clearTimeout(wait);
    await current;
    console.log(
      `GPU °C inizio ${start} · massima osservata ${peak} · ultima ${latest}`,
    );
    if (failure) throw failure;
  };
  stop.check = () => {
    if (failure) throw failure;
  };
  return stop;
}
