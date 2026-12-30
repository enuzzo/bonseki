import { boardPixels } from "./woodgrain.mjs";
self.onmessage = async ({ data }) => {
  const { width, height } = data;
  const pixels = boardPixels(data);
  if (typeof OffscreenCanvas === "function") {
    try {
      const image = new OffscreenCanvas(width, height);
      image
        .getContext("2d")
        .putImageData(new ImageData(pixels, width, height), 0, 0);
      const blob = await image.convertToBlob({
        type: "image/webp",
        quality: 0.86,
      });
      self.postMessage({ blob });
      return;
    } catch {
      /* Older WebKit can still transfer raw pixels to the client. */
    }
  }
  self.postMessage({ pixels }, [pixels.buffer]);
};
