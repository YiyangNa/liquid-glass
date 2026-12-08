
const WGSL = `
struct U {
  src: vec4f,
  dst: vec4f,
  geom: vec4f,
  tex: vec4f,
};
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var img: texture_2d<f32>;
@group(0) @binding(2) var smp: sampler;

@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return vec4f(p * vec2f(2.0, -2.0) + vec2f(-1.0, 1.0), 0.0, 1.0);
}

fn sigmaAt(px: f32) -> f32 {
  let band = max(1.0, 0.1 * u.geom.y);
  let a = clamp((u.geom.x - px) / band, 0.0, 1.0);
  return u.geom.w * u.geom.z * a;
}

fn sampleMirror(x: f32, yLocal: f32) -> vec4f {
  var d = abs(x - u.geom.x);
  let sw = max(1.0, u.geom.y);
  if (d > sw) {
    let period = 2.0 * sw;
    let m = d - floor(d / period) * period;
    d = select(m, period - m, m > sw);
  }
  let sx = clamp(u.geom.x + d - u.src.x, 0.5, u.src.z - 0.5);
  let sy = clamp(yLocal, 0.5, u.src.w - 0.5);
  return textureSampleLevel(img, smp, vec2f(sx, sy) / u.tex.xy, 0.0);
}

@fragment fn horiz(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let px = u.dst.x + pos.x;
  let py = pos.y;
  let sigma = sigmaAt(px);
  if (sigma < 0.05) {
    return sampleMirror(px, py);
  }
  let inv2v = 0.5 / (sigma * sigma);
  var sum = sampleMirror(px, py);
  var wsum = 1.0;
  let maxI = min(40, i32(ceil(2.5 * sigma)));
  var i = 1;
  loop {
    if (i > maxI) { break; }
    let w1 = exp(-f32(i * i) * inv2v);
    if (i + 1 <= maxI) {
      let w2 = exp(-f32((i + 1) * (i + 1)) * inv2v);
      let w = w1 + w2;
      let off = (f32(i) * w1 + f32(i + 1) * w2) / w;
      sum += (sampleMirror(px + off, py) + sampleMirror(px - off, py)) * w;
      wsum += 2.0 * w;
      i += 2;
    } else {
      sum += (sampleMirror(px + f32(i), py) + sampleMirror(px - f32(i), py)) * w1;
      wsum += 2.0 * w1;
      i += 1;
    }
  }
  return sum / wsum;
}

fn sampleMid(xLocal: f32, yLocal: f32) -> vec4f {
  let sx = clamp(xLocal, 0.5, u.dst.z - 0.5);
  let sy = clamp(yLocal, 0.5, u.dst.w - 0.5);
  return textureSampleLevel(img, smp, vec2f(sx, sy) / u.tex.zw, 0.0);
}

@fragment fn vert(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let px = pos.x;
  let lx = pos.x - u.dst.x;
  let ly = pos.y - u.dst.y;
  let sigma = sigmaAt(px);
  if (sigma < 0.05) {
    return sampleMid(lx, ly);
  }
  let inv2v = 0.5 / (sigma * sigma);
  var sum = sampleMid(lx, ly);
  var wsum = 1.0;
  let maxI = min(40, i32(ceil(2.5 * sigma)));
  var i = 1;
  loop {
    if (i > maxI) { break; }
    let w1 = exp(-f32(i * i) * inv2v);
    if (i + 1 <= maxI) {
      let w2 = exp(-f32((i + 1) * (i + 1)) * inv2v);
      let w = w1 + w2;
      let off = (f32(i) * w1 + f32(i + 1) * w2) / w;
      sum += (sampleMid(lx, ly + off) + sampleMid(lx, ly - off)) * w;
      wsum += 2.0 * w;
      i += 2;
    } else {
      sum += (sampleMid(lx, ly + f32(i)) + sampleMid(lx, ly - f32(i))) * w1;
      wsum += 2.0 * w1;
      i += 1;
    }
  }
  return sum / wsum;
}
`;

export interface ExtDraw {
  target: GPUTexture;
  src: [number, number, number, number];
  dst: [number, number, number, number];
  seam: number;
  sourceWidth: number;
  dpr: number;
  radiusPt?: number;
}

export function createExtGPU(device: GPUDevice) {
  const module = device.createShaderModule({label: 'background extension', code: WGSL});
  const horiz = device.createRenderPipeline({
    label: 'bg ext horiz',
    layout: 'auto',
    vertex: {module, entryPoint: 'vs'},
    fragment: {module, entryPoint: 'horiz', targets: [{format: 'rgba8unorm'}]},
  });
  const vert = device.createRenderPipeline({
    label: 'bg ext vert',
    layout: 'auto',
    vertex: {module, entryPoint: 'vs'},
    fragment: {module, entryPoint: 'vert', targets: [{format: 'rgba8unorm'}]},
  });
  const sampler = device.createSampler({magFilter: 'linear', minFilter: 'linear', addressModeU: 'clamp-to-edge', addressModeV: 'clamp-to-edge'});
  let srcTex: GPUTexture | null = null;
  let midTex: GPUTexture | null = null;
  const trash: (GPUBuffer | GPUTexture)[] = [];

  const ensure = (cur: GPUTexture | null, w: number, h: number, usage: GPUTextureUsageFlags): GPUTexture => {
    if (cur && cur.width >= w && cur.height >= h) return cur;
    if (cur) trash.push(cur);
    return device.createTexture({size: [Math.max(w, cur?.width ?? 0), Math.max(h, cur?.height ?? 0)], format: 'rgba8unorm', usage});
  };

  return {
    encode(encoder: GPUCommandEncoder, {target, src, dst, seam, sourceWidth, dpr, radiusPt = 5}: ExtDraw) {
      const [sx0, sy0, sw, sh] = src;
      const [dx0, dy0, dw, dh] = dst;
      if (sw <= 0 || sh <= 0 || dw <= 0 || dh <= 0) return;

      srcTex = ensure(srcTex, sw, sh, GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST);
      midTex = ensure(midTex, dw, dh, GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT);

      encoder.copyTextureToTexture({texture: target, origin: [sx0, sy0]}, {texture: srcTex, origin: [0, 0]}, [sw, sh]);

      const u = new Float32Array([
        sx0, sy0, sw, sh,
        dx0, dy0, dw, dh,
        seam, sourceWidth, dpr, radiusPt,
        srcTex.width, srcTex.height, midTex.width, midTex.height,
      ]);
      const buffer = device.createBuffer({size: u.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST});
      device.queue.writeBuffer(buffer, 0, u);
      trash.push(buffer);

      {
        const pass = encoder.beginRenderPass({colorAttachments: [{view: midTex.createView(), loadOp: 'load', storeOp: 'store'}]});
        pass.setViewport(0, 0, dw, dh, 0, 1);
        pass.setScissorRect(0, 0, dw, dh);
        pass.setPipeline(horiz);
        pass.setBindGroup(0, device.createBindGroup({
          layout: horiz.getBindGroupLayout(0),
          entries: [{binding: 0, resource: {buffer}}, {binding: 1, resource: srcTex.createView()}, {binding: 2, resource: sampler}],
        }));
        pass.draw(3);
        pass.end();
      }

      {
        const pass = encoder.beginRenderPass({colorAttachments: [{view: target.createView(), loadOp: 'load', storeOp: 'store'}]});
        pass.setScissorRect(dx0, dy0, dw, dh);
        pass.setPipeline(vert);
        pass.setBindGroup(0, device.createBindGroup({
          layout: vert.getBindGroupLayout(0),
          entries: [{binding: 0, resource: {buffer}}, {binding: 1, resource: midTex.createView()}, {binding: 2, resource: sampler}],
        }));
        pass.draw(3);
        pass.end();
      }
    },
    flush() {
      for (const b of trash.splice(0)) b.destroy();
    },
    destroy() {
      this.flush();
      srcTex?.destroy(); srcTex = null;
      midTex?.destroy(); midTex = null;
    },
  };
}
