import {
  PhotonImage,
  SamplingFilter,
  resize,
} from "@cf-wasm/photon";
import encodeWebp, { init as initWebpEncoder } from "@jsquash/webp/encode";
import webpEncoderWasm from "@jsquash/webp/codec/enc/webp_enc_simd.wasm";
import { validateImageBuffer } from "../middlewares/image-validation.middleware";

const MAX_DIMENSION = 1600;
const WEBP_QUALITY = 70;

let webpEncoderReady: ReturnType<typeof initWebpEncoder> | undefined;

export async function compressImageToWebp(
  input: Uint8Array,
  declaredMimeType: string,
) {
  validateImageBuffer(input, declaredMimeType);
  webpEncoderReady ??= initWebpEncoder(
    webpEncoderWasm as Parameters<typeof initWebpEncoder>[0],
  );
  await webpEncoderReady;

  let image: PhotonImage | undefined;
  let resizedImage: PhotonImage | undefined;
  try {
    image = PhotonImage.new_from_byteslice(input);
    const width = image.get_width();
    const height = image.get_height();
    const scale = Math.min(1, MAX_DIMENSION / Math.max(width, height));
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));
    const outputImage = scale < 1
      ? (resizedImage = resize(image, targetWidth, targetHeight, SamplingFilter.Lanczos3))
      : image;
    const pixels = {
      data: new Uint8ClampedArray(outputImage.get_raw_pixels()),
      width: outputImage.get_width(),
      height: outputImage.get_height(),
    } as ImageData;
    return new Uint8Array(await encodeWebp(pixels, { quality: WEBP_QUALITY }));
  } catch {
    throw new Error("Image could not be decoded or compressed");
  } finally {
    resizedImage?.free();
    image?.free();
  }
}
