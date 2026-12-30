import {
  Data3DTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
} from "three";

// Slopes of one continuous periodic height volume. Decode signed values
// symmetrically around 128. Mipmaps filter slopes before shading, allowing
// coarse patches of the stone to survive when the smallest facets disappear.
export function crushed() {
  const n = 64,
    total = n ** 3;
  let height = new Float32Array(total),
    key = 46843;
  for (let i = 0; i < total; i++) {
    key = (Math.imul(key, 1664525) + 1013904223) >>> 0;
    height[i] = key / 4294967296 - 0.5;
  }
  const bytes = new Uint8ClampedArray(total * 4);
  let dst = new Float32Array(total);
  const convolve = (pitch, gradient, channel) => {
    for (let i = 0; i < total; i++) {
      const rank = i & (63 * pitch);
      const left = height[i - pitch + (rank === 0 ? 64 * pitch : 0)];
      const right = height[i + pitch - (rank === 63 * pitch ? 64 * pitch : 0)];
      if (gradient) bytes[4 * i + channel] = 128 + 206 * (right - left);
      else dst[i] = 0.6 * height[i] + 0.2 * (left + right);
    }
    if (!gradient) [dst, height] = [height, dst];
  };
  convolve(1, false);
  convolve(n, false);
  convolve(n * n, false);
  convolve(1, true, 0);
  convolve(n, true, 1);
  convolve(n * n, true, 2);
  for (let i = 0; i < total; i++) bytes[4 * i + 3] = 128 + 334 * height[i];
  const texture = new Data3DTexture(new Uint8Array(bytes.buffer), n, n, n);
  texture.wrapS = texture.wrapT = texture.wrapR = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export const microRelief = `
uniform highp sampler3D slopes;
vec3 mineralNormal(vec3 p,vec3 N,float strength){
  vec3 zero=vec3(128./255.);
  // Orthogonal change of axes between scales. Convert the second gradient
  // back to the same space before adding. Project onto the tangent plane.
  const mat3 turn=mat3(.36,.8,-.48,-.48,.6,.64,.8,.0,.6);
  vec3 low=texture(slopes,p*.237).rgb-zero;
  vec3 high=texture(slopes,(turn*p)*.915).rgb-zero;
  vec3 g=mat3(viewMatrix)*(.67*low+(high*turn));
  g-=N*dot(g,N);
  return normalize(N-g*grainPower*strength);
}
`;
