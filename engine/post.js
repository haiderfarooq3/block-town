// The finishing pass. The scene is drawn into a buffer first, then: soft contact shadows in the corners (ambient
// occlusion from the depth buffer), colours that stay as bright as they were painted (Khronos neutral tone mapping), a
// light grade and a faint vignette. "ao": false in piece.json turns the contact shadows off (faster on a weak GPU).
export function makePost(T, renderer, w, h, o = {}) {
  const depth = new T.DepthTexture(w, h, T.UnsignedIntType); depth.minFilter = depth.magFilter = T.NearestFilter;
  const rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 4, depthTexture: depth, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
  const useAo = o.ao !== false, k = 0.5, aw = Math.round(w * k), ah = Math.round(h * k);
  const small = () => new T.WebGLRenderTarget(aw, ah, { type: T.UnsignedByteType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
  const rA = useAo ? small() : null, rB = useAo ? small() : null;
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new T.Scene(), geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const quad = new T.Mesh(geo); quad.frustumCulled = false; scene.add(quad);
  const vs = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const mat = (fs, uniforms, more = {}) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...more });
  const VIEW = 'uniform sampler2D tDepth; uniform mat4 iProj; vec3 viewPos(vec2 uv) { float d = texture2D(tDepth, uv).x; vec4 v = iProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return v.xyz / v.w; }';
  const mAo = mat(`${VIEW}
    uniform vec2 res; uniform float radius, py, power; varying vec2 vUv;
    void main() {
      if (texture2D(tDepth, vUv).x >= 0.999999) { gl_FragColor = vec4(1.0); return; }
      vec3 p = viewPos(vUv); vec2 e = 1.0 / res;
      vec3 l = p - viewPos(vUv - vec2(e.x, 0.0)), r = viewPos(vUv + vec2(e.x, 0.0)) - p, b = p - viewPos(vUv - vec2(0.0, e.y)), t = viewPos(vUv + vec2(0.0, e.y)) - p;
      vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(b.z) < abs(t.z) ? b : t));
      float rad = min(0.22, radius * py * 0.5 / -p.z), occ = 0.0;
      float a0 = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
      for (int i = 0; i < 18; i++) {
        float f = (float(i) + 0.5) / 18.0, a = a0 + f * 31.4159265;
        vec3 q = viewPos(vUv + vec2(cos(a), sin(a)) * rad * f * vec2(res.y / res.x, 1.0)) - p;
        float d2 = dot(q, q), fall = max(0.0, 1.0 - d2 / (radius * radius));
        occ += max(0.0, dot(n, q) - 0.004 * -p.z - 0.01) / (sqrt(d2) + 0.02) * fall * fall;
      }
      gl_FragColor = vec4(vec3(pow(clamp(1.0 - occ * 3.0 / 18.0, 0.0, 1.0), power)), 1.0);
    }`, { tDepth: { value: depth }, iProj: { value: new T.Matrix4() }, res: { value: new T.Vector2(aw, ah) }, radius: { value: o.aoRadius ?? 0.75 }, py: { value: 1 }, power: { value: o.aoPower ?? 1.35 } });
  const mBlur = mat(`${VIEW}
    uniform sampler2D tAo; uniform vec2 dir; varying vec2 vUv;
    void main() { float z0 = viewPos(vUv).z, s = 0.0, w = 0.0;
      for (int i = -5; i <= 5; i++) { vec2 uv = vUv + dir * float(i); float z = viewPos(uv).z, g = exp(-float(i * i) / 14.0) * max(0.0, 1.0 - abs(z - z0) / (0.06 * -z0 + 0.12)); s += texture2D(tAo, uv).r * g; w += g; }
      gl_FragColor = vec4(vec3(s / max(w, 1e-4)), 1.0); }`, { tDepth: { value: depth }, iProj: { value: new T.Matrix4() }, tAo: { value: null }, dir: { value: new T.Vector2() } });
  const mOut = mat(`uniform sampler2D tColor, tAo; uniform float useAo, sat, contrast, vig; uniform vec3 aoTint; varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tColor, vUv).rgb; float a = useAo > 0.5 ? texture2D(tAo, vUv).r : 1.0;
      gl_FragColor = vec4(c * mix(aoTint, vec3(1.0), a), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 q = gl_FragColor.rgb; float y = dot(q, vec3(0.2126, 0.7152, 0.0722));
      q = mix(vec3(y), q, sat); q = (q - 0.5) * contrast + 0.5;
      vec2 v = (vUv - 0.5) * vec2(0.9, 1.0); q *= 1.0 - vig * smoothstep(0.22, 0.62, dot(v, v) * 1.6);
      gl_FragColor = vec4(clamp(q, 0.0, 1.0), 1.0);
    }`, { tColor: { value: rt.texture }, tAo: { value: rA?.texture ?? null }, useAo: { value: useAo ? 1 : 0 }, sat: { value: o.sat ?? 1.08 }, contrast: { value: o.contrast ?? 1.03 }, vig: { value: o.vignette ?? 0.16 }, aoTint: { value: new T.Color(0.30, 0.27, 0.34) } }, { toneMapped: true });
  const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(scene, cam); };
  return {
    rt, uniforms: mOut.uniforms, ao: mAo.uniforms,
    render(world, camera) {
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(world, camera);
      if (useAo) {
        for (const m of [mAo, mBlur]) m.uniforms.iProj.value.copy(camera.projectionMatrixInverse);
        mAo.uniforms.py.value = camera.projectionMatrix.elements[5];
        pass(mAo, rA);
        mBlur.uniforms.tAo.value = rA.texture; mBlur.uniforms.dir.value.set(1 / aw, 0); pass(mBlur, rB);
        mBlur.uniforms.tAo.value = rB.texture; mBlur.uniforms.dir.value.set(0, 1 / ah); pass(mBlur, rA);
      }
      pass(mOut, null);
    }
  };
}
