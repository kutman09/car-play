import {
  DataTexture,
  RGBAFormat,
  RepeatWrapping,
  SRGBColorSpace,
  LinearFilter,
  LinearMipmapLinearFilter,
} from "three";
export function asphaltTexture() {
  const n = 128,
    data = new Uint8Array(n * n * 4);
  let seed = 42;
  for (let i = 0; i < n * n; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const gray = 100 + (seed % 18);
    data[i * 4] = gray;
    data[i * 4 + 1] = gray + 3;
    data[i * 4 + 2] = gray + 5;
    data[i * 4 + 3] = 255;
  }
  const texture = new DataTexture(data, n, n, RGBAFormat);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(8, 3);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
