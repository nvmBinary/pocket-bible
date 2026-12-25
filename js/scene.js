// WebGL2: a flat, bright book seen from straight above. Pages bend softly, shadows are light, nothing glitters.
const Scene = (() => {
  let gl, P = {}, quad, grid, gridN, aniso, W = {}, RT = {}; const NU = 40, NV = 6;
  const VS_FLAT = `#version 300 es
in vec2 a;uniform vec4 uB;uniform vec4 uV;uniform float uZ;out vec2 w;void main(){w=mix(uB.xy,uB.zw,a);gl_Position=vec4(w*uV.xy+uV.zw,uZ,1.);}`;
  const FS_FLAT = `#version 300 es
precision highp float;in vec2 w;out vec4 o;uniform vec4 uR;uniform vec4 uC;uniform float uRad,uSoft;void main(){vec2 c=(uR.xy+uR.zw)*.5,h=(uR.zw-uR.xy)*.5-uRad;vec2 d=abs(w-c)-h;float s=length(max(d,0.))+min(max(d.x,d.y),0.)-uRad;float f=uSoft>0.?1.-smoothstep(-uSoft,uSoft,s):clamp(.5-s/fwidth(s),0.,1.);o=vec4(uC.rgb,uC.a*(uSoft>0.?f*f:f));}`;
  const VS_PAGE = `#version 300 es
in vec2 a;uniform vec4 uV,uP;uniform float uH,uD,uEx,uZo;out vec3 N;out vec2 uv;out vec3 w;
void main(){float t=clamp(uP.x+uP.z*uP.x*(1.-uP.x)*(a.y-.5),0.,1.);float k=uP.y,x=0.,z=0.,f=0.;const int S=24;float d=a.x/float(S);
 for(int i=0;i<S;i++){float u=(float(i)+.5)*d;float q=clamp(t*(1.+k)-k*(1.-u),0.,1.);f=3.14159265*q*q*(3.-2.*q);x+=cos(f)*d;z+=sin(f)*d;}
 float q=clamp(t*(1.+k)-k*(1.-a.x),0.,1.);f=3.14159265*q*q*(3.-2.*q);float e=1.+uEx;w=vec3(x*e,(uH+2.*uEx)*(.5-a.y),z);N=vec3(-sin(f),0.,cos(f));uv=a;float s=uD/(uD-z);gl_Position=vec4((w.xy*uV.xy+uV.zw)*s+(vec2(uV.z,uV.w)-vec2(uV.z,uV.w)*s)*1.,uZo-z*.01,1.);}`;
  const FS_PAGE = `#version 300 es
precision highp float;precision highp sampler2D;in vec3 N,w;in vec2 uv;out vec4 o;uniform sampler2D uF,uB,uSF,uSB;uniform vec4 uP;uniform float uH,uRad,uNight,uShade;uniform vec3 uPaper;uniform vec4 uSh[4];uniform vec2 uRev,uPl;uniform vec3 uInk[2];
void main(){bool fr=gl_FrontFacing;vec2 q=fr?uv:vec2(1.-uv.x,uv.y);vec4 T=fr?texture(uF,q):texture(uB,q);float pl=fr?uPl.x:uPl.y,rv=fr?uRev.x:uRev.y;vec3 c;
 if(pl>.5){vec3 s=fr?texture(uSF,vec2(q.x,1.-q.y)).rgb:texture(uSB,vec2(q.x,1.-q.y)).rgb;c=mix(s,fr?uInk[0]:uInk[1],T.r);}else c=mix(uPaper,T.rgb,rv);
 float mid=4.*uP.x*(1.-uP.x);float up=abs(N.z);float g=exp(-uv.x*26.)*.55+exp(-uv.x*7.)*.45;c*=1.-(pl>.5?.16:.105)*g*uShade;
 c*=1.-mid*(1.-up)*.17;c*=1.-mid*.05*(1.-uv.x);
 float sh=0.;if(mid<.02)for(int i=0;i<4;i++){vec4 s=uSh[i];if(s.z<=0.)continue;float on=smoothstep(0.,.14,s.y);float d=w.x>0.?w.x-s.x:s.x-w.x;float r=.05+.42*s.y;float k=w.x>0.?smoothstep(-.8,.1,s.x+.3):smoothstep(-.8,.1,-s.x+.2);sh=max(sh,on*k*exp(-max(d,0.)/r));}
 c=mix(c,c*vec3(.70,.72,.80),sh*(uNight>.5?.75:.42));
 // softly rounded outer corners
 vec2 z=vec2(uv.x,uv.y*uH),h=vec2(1.,uH);vec2 d=vec2(z.x-(1.-uRad),abs(z.y-uH*.5)-(uH*.5-uRad));float s=length(max(d,0.))+min(max(d.x,d.y),0.)-uRad;o=vec4(c,clamp(.5-s/max(fwidth(s),1e-4),0.,1.));}`;
  const VSU = `#version 300 es
void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`;
  function prog(v, f, attr) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } (attr || []).forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); } return { p, u }; }
  function tex(mip) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (mip && aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; }
  function upload(t, canvas) { t = t || tex(true); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas); gl.generateMipmap(gl.TEXTURE_2D); return t; }
  function init(cv) {
    gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) return false; aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    P = { flat: prog(VS_FLAT, FS_FLAT, ['a']), page: prog(VS_PAGE, FS_PAGE, ['a']) };
    const vao = (d, ix) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); if (ix) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); } return v; };
    quad = vao([0, 0, 1, 0, 0, 1, 1, 1]); const g = [], ix = []; for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) g.push(i / NU, j / NV); for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + NU + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } gridN = ix.length; grid = vao(g, ix); return true;
  }
  const world = id => W[id] ||= prog(VSU, Worlds.src(id));
  function paint(id, st, map, rect, rad, alpha) { const p = world(id); gl.useProgram(p.p); gl.bindVertexArray(quad); gl.uniform3f(p.u.uMap, ...map); gl.uniform1f(p.u.uT, st.t); gl.uniform1f(p.u.uPulse, st.pulse || 0); gl.uniform4fv(p.u.uK, st.k); gl.uniform2f(p.u.uPar, ...(st.par || [0, 0])); gl.uniform1f(p.u.uA, alpha); gl.uniform4f(p.u.uRect, ...(rect || [0, 0, 0, 0])); gl.uniform1f(p.u.uRad, rad || 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  function target(n, w, h) { let t = RT[n]; if (t && t.w === w && t.h === h) return t; if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); } t = RT[n] = { w, h, tex: tex(false), fb: gl.createFramebuffer() }; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0); return t; }
  function toTexture(n, id, w, h, s, st, cx = w / 2, cy = h / 2) { const t = target(n, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); paint(id, st, [cx, cy, s], null, 0, 1); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  function snap(id, w, h, s, cx) { toTexture('snap', id, w, h, s, { t: 22, k: Worlds.by(id).rest }, cx); gl.bindFramebuffer(gl.FRAMEBUFFER, RT.snap.fb); const b = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.bindFramebuffer(gl.FRAMEBUFFER, null); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), d = x.createImageData(w, h); for (let y = 0; y < h; y++) d.data.set(b.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); for (let i = 3; i < d.data.length; i += 4) d.data[i] = 255; x.putImageData(d, 0, 0); return c; }
  /* s: w,h; ground colour; V = [scale x, scale y, offset x, offset y] from page units to the screen; H page height; dist camera distance;
     boards, shadows, pages (bottom to top), plates, dive */
  function render(s) {
    for (const c of s.plates) toTexture(c.slot, c.id, c.w, c.h, c.s, c, c.w / 2, c.cy);
    gl.viewport(0, 0, s.w, s.h); gl.clearColor(...s.ground, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
    if (s.dive.v < .999) {
      let u = P.flat.u; gl.useProgram(P.flat.p); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(quad); gl.uniform4fv(u.uV, s.V); gl.uniform1f(u.uZ, .9);
      for (const f of s.flats) { const e = f.soft || .02; gl.uniform4f(u.uB, f.r[0] - e, f.r[1] - e, f.r[2] + e, f.r[3] + e); gl.uniform4fv(u.uR, f.r); gl.uniform4fv(u.uC, f.c); gl.uniform1f(u.uRad, f.rad || 0); gl.uniform1f(u.uSoft, f.soft || 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      u = P.page.u; gl.useProgram(P.page.p); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.bindVertexArray(grid); gl.uniform4fv(u.uV, s.V); gl.uniform1f(u.uD, s.dist); gl.uniform1f(u.uNight, s.night); gl.uniform3fv(u.uPaper, s.paper); gl.uniform4fv(u.uSh, s.shadows);
      [['uF', 0], ['uB', 1], ['uSF', 2], ['uSB', 3]].forEach(([n, i]) => gl.uniform1i(u[n], i));
      s.pages.forEach((g, i) => { const e = [g.front || g.back, g.back || g.front]; gl.uniform1f(u.uH, s.H); gl.uniform4f(u.uP, g.t, g.k, g.skew || 0, 0); gl.uniform1f(u.uEx, g.ex || 0); gl.uniform1f(u.uZo, .5 - i * .02); gl.uniform1f(u.uRad, g.rad ?? s.rad); gl.uniform1f(u.uShade, g.flat ? 0 : 1); gl.uniform2f(u.uRev, e[0].rev ?? 1, e[1].rev ?? 1); gl.uniform2f(u.uPl, e[0].plate ? 1 : 0, e[1].plate ? 1 : 0); gl.uniform3fv(u.uInk, [...(e[0].ink || [1, 1, 1]), ...(e[1].ink || [1, 1, 1])]);
        e.forEach((z, j) => { gl.activeTexture(gl.TEXTURE0 + j); gl.bindTexture(gl.TEXTURE_2D, z.tex); gl.activeTexture(gl.TEXTURE2 + j); gl.bindTexture(gl.TEXTURE_2D, z.plate && RT[z.slot] ? RT[z.slot].tex : z.tex); }); gl.drawElements(gl.TRIANGLES, gridN, gl.UNSIGNED_SHORT, 0); });
    }
    // zoomed in: keep the strips behind the bars clear of text
    if (s.bars && s.dive.v < .5) { gl.enable(gl.SCISSOR_TEST); for (const [y, h] of [[s.h - s.bars[0], s.bars[0]], [0, s.bars[1]]]) { gl.scissor(0, y, s.w, h); gl.clear(gl.COLOR_BUFFER_BIT); } gl.disable(gl.SCISSOR_TEST); }
    if (s.dive.v > 0) { gl.disable(gl.DEPTH_TEST); const d = s.dive; paint(d.id, d, d.map, d.rect, d.rad, Math.min(1, d.v * 8)); }
  }
  return { init, upload, render, snap, world, free: t => gl.deleteTexture(t) };
})();
