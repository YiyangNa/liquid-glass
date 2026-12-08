
const WGSL = `
struct U { rect: vec4f, radii: vec4f, capture: vec4f, k: vec4f, refraction: vec4f, aberration: vec4f };
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var image: texture_2d<f32>;
@group(0) @binding(2) var lin: sampler;
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return vec4f(p * vec2f(2, -2) + vec2f(-1, 1), 0, 1);
}
fn halfRound(x: f32) -> f32 { return unpack2x16float(pack2x16float(vec2f(x, 0.0))).x; }
fn field(p: vec2f, hs: vec2f, radius: f32) -> vec3f {
  let point = abs(p);
  let sign = select(vec2f(-1.0), vec2f(1.0), p >= vec2f(0.0));
  if (radius < 0.01) {
    let q = point - hs;
    return vec3f(max(q.x, q.y), select(vec2f(0.0, 1.0), vec2f(1.0, 0.0), q.x > q.y) * sign);
  }
  let expanded = radius * 1.5286649465560913;
  let weight = clamp(hs * 2.0 * -1.4457785175867517 / (radius * 1.528665) + 2.8915570351735034, vec2f(0.0), vec2f(1.0));
  let effective = mix(expanded, radius, max(weight.x, weight.y));
  let q = point - hs + effective;
  let radial = max(vec2f(0.0), (point - hs + expanded) / expanded);
  let radialLength = length(radial);
  let largest = max(radial.x, radial.y);
  let t = select(clamp(min(radial.x, radial.y) / largest, 0.0, 1.0), 0.0, largest == 0.0);
  let polynomial = (((3.1560099124908447 - 0.9260540008544922 * t) * t - 3.6412200927734375) * t + 1.268030047416687) * t + 0.2685309946537018;
  let continuous = radialLength + 1.0 - 1.0 / (1.0 - t * t * clamp(radialLength, 0.0, 1.0) * polynomial);
  let circular = length(max(vec2f(0.0), radial * 1.5286649465560913 - 0.5286650061607361)) * 0.6541655659675598 + 0.3458344340324402;
  let x = mix(continuous, circular, weight.x);
  let y = mix(continuous, circular, weight.y);
  let axis = select(-1.0, 1.0, radial.y > radial.x);
  let selected = mix(x, y, clamp(0.5 - axis + axis * t, 0.0, 1.0));
  let distance = min(max(q.x, q.y), 0.0) + expanded * halfRound(selected - 1.0);
  let positive = max(q, vec2f(0.0));
  let normal = select(select(vec2f(0.0, 1.0), vec2f(1.0, 0.0), q.x > q.y), normalize(positive), dot(positive, positive) > 0.0);
  return vec3f(distance, normal * sign);
}
fn envelope(depth: f32, e: vec4f) -> f32 {
  let z = clamp((depth - e.z) / e.y, 0.0, 1.0);
  return e.x * (1.0 - clamp(sqrt(z * (2.0 - z)), 0.0, 1.0));
}
fn tap(at: vec2f) -> vec4f {
  let p = at - u.capture.xy;
  let inside = all(p >= vec2f(0.0)) && all(p < u.capture.zw);
  return select(vec4f(0.0), textureSampleLevel(image, lin, clamp(p, vec2f(0.5), u.capture.zw - 0.5) / u.k.zw, 0.0), inside);
}
@fragment fn fs(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let scale = u.k.x;
  let hs = u.rect.zw * 0.5;
  let c = pos.xy - u.rect.xy - hs;
  let radius = select(select(u.radii.z, u.radii.w, c.x < 0.0), select(u.radii.y, u.radii.x, c.x < 0.0), c.y < 0.0);
  let f = field(c / scale, hs / scale, min(radius, min(hs.x, hs.y) / scale));
  let depth = -f.x;
  let g = f.yz;
  if (depth >= u.refraction.y + u.refraction.z && depth >= u.aberration.y + u.aberration.z) { return vec4f(0.0); }
  let cover = clamp(0.5 + depth * scale / max(abs(g.x) + abs(g.y), 0.0001), 0.0, 1.0);
  if (cover <= 0.0) { return vec4f(0.0); }
  let centre = pos.xy + envelope(depth, u.refraction) * g * scale;
  let delta = envelope(depth, u.aberration) * scale * vec2f(g.x / u.k.y, -g.y * u.k.y);
  var rgb = vec3f(0.0);
  var alpha = 0.0;
  for (var i = 0; i < 7; i++) {
    let t = 1.0 - f32(i) / 3.0;
    let s = tap(centre + t * delta);
    rgb += s.rgb / max(s.a, 0.000001) * vec3f(max(t, 0.0), 1.0 - abs(t), max(-t, 0.0));
    alpha += s.a;
  }
  let a = alpha / 7.0 * cover;
  return vec4f(rgb / vec3f(2.0, 3.0, 2.0) * a, a);
}`;

const REFRACTION = [-80, 40, -10], ABERRATION = [40, 20 / 3, 0];

const envelopeAt0 = ([amount, height, offset]: number[]) => { const z = Math.min(1, Math.max(0, -offset / height)); return amount * (1 - Math.sqrt(z * (2 - z))); };

export function createEdgeGPU(device: GPUDevice) {
  const module = device.createShaderModule({label: 'glass edge', code: WGSL});
  const premul: GPUBlendState = {color: {srcFactor: 'one', dstFactor: 'one-minus-src-alpha'}, alpha: {srcFactor: 'one', dstFactor: 'one-minus-src-alpha'}};
  const pipeline = device.createRenderPipeline({label: 'glass edge', layout: 'auto', vertex: {module, entryPoint: 'vs'},
    fragment: {module, entryPoint: 'fs', targets: [{format: 'rgba8unorm', blend: premul}]}});
  const sampler = device.createSampler({magFilter: 'linear', minFilter: 'linear', addressModeU: 'clamp-to-edge', addressModeV: 'clamp-to-edge'});
  let copy: GPUTexture | null = null;
  const trash: (GPUBuffer | GPUTexture)[] = [];
  return {
    encode(encoder: GPUCommandEncoder, {target, shape, radii, scale, amount = 1}: {target: GPUTexture; shape: {x: number; y: number; w: number; h: number}; radii: number[]; scale: number; amount?: number}) {
      if (!(amount > 0)) return;
      const x0 = Math.max(0, Math.floor(shape.x)), y0 = Math.max(0, Math.floor(shape.y)), x1 = Math.min(target.width, Math.ceil(shape.x + shape.w)), y1 = Math.min(target.height, Math.ceil(shape.y + shape.h));
      if (x1 <= x0 || y1 <= y0 || !(shape.w > 0 && shape.h > 0)) return;
      const W = x1 - x0, H = y1 - y0, K = shape.h / shape.w;
      if (!copy || copy.width < W || copy.height < H) {
        if (copy) trash.push(copy);
        copy = device.createTexture({size: [Math.max(W, copy?.width ?? 0), Math.max(H, copy?.height ?? 0)], format: 'rgba8unorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST});
      }
      const deep = Math.max(REFRACTION[1] + REFRACTION[2], ABERRATION[1] + ABERRATION[2]) + 1 / scale;
      const reach = -envelopeAt0(REFRACTION) + envelopeAt0(ABERRATION) * Math.max(K, 1 / K) + 2 / scale;
      const l = Math.round(shape.x), t = Math.round(shape.y), r = Math.round(shape.x + shape.w), b0 = Math.round(shape.y + shape.h), cap = Math.min(shape.w, shape.h) / 2 / scale;
      const strips = (pt: number): [number, number, number, number][] => {
        const d = Math.ceil(pt * scale), c = [0, 1, 2, 3].map((i) => { const q = Math.min(radii[i] ?? 0, cap); return q > 0 ? Math.max(d, Math.ceil((q * 1.5286649465560913 + pt) * scale)) : d; });
        const whole = 2 * d >= Math.min(r - l, b0 - t) || c[0] + c[1] >= r - l || c[3] + c[2] >= r - l || c[0] + c[3] >= b0 - t || c[1] + c[2] >= b0 - t;
        const all: [number, number, number, number][] = whole ? [[l, t, r, b0]] : [[l, t, r, t + d], [l, b0 - d, r, b0], [l, t + d, l + d, b0 - d], [r - d, t + d, r, b0 - d],
          [l + d, t + d, l + c[0], t + c[0]], [r - c[1], t + d, r - d, t + c[1]], [r - c[2], b0 - c[2], r - d, b0 - d], [l + d, b0 - c[3], l + c[3], b0 - d]];
        return all.map(([a, c0, e, f]): [number, number, number, number] => [Math.max(x0, a), Math.max(y0, c0), Math.min(x1, e), Math.min(y1, f)]).filter(([a, c0, e, f]) => e > a && f > c0);
      };
      for (const [a, c, e, f] of strips(reach)) encoder.copyTextureToTexture({texture: target, origin: [a, c]}, {texture: copy, origin: [a - x0, c - y0]}, [e - a, f - c]);
      const u = new Float32Array(24);
      u.set([shape.x, shape.y, shape.w, shape.h, radii[0] ?? 0, radii[1] ?? 0, radii[2] ?? 0, radii[3] ?? 0, x0, y0, W, H, scale, K, copy.width, copy.height, REFRACTION[0] * amount, REFRACTION[1], REFRACTION[2], 0, ABERRATION[0] * amount, ABERRATION[1], ABERRATION[2], 0]);
      const buffer = device.createBuffer({size: u.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST});
      device.queue.writeBuffer(buffer, 0, u); trash.push(buffer);
      const pass = encoder.beginRenderPass({colorAttachments: [{view: target.createView(), loadOp: 'load', storeOp: 'store'}]});
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, device.createBindGroup({layout: pipeline.getBindGroupLayout(0), entries: [{binding: 0, resource: {buffer}}, {binding: 1, resource: copy.createView()}, {binding: 2, resource: sampler}]}));
      for (const [a, c, e, f] of strips(deep)) { pass.setScissorRect(a, c, e - a, f - c); pass.draw(3); }
      pass.end();
    },
    flush() { for (const b of trash.splice(0)) b.destroy(); },
  };
}
