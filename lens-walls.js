(() => {
  const $ = (s, e = document) => e.querySelector(s),
    $$ = (s, e = document) => [...e.querySelectorAll(s)],
    root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
    mix = (a, b, t) => a + (b - a) * t,
    step = (a, b, v) => {
      v = clamp((v - a) / (b - a));
      return v * v * (3 - 2 * v);
    };

  /* Draw the two pen marks as the reader reaches them. Keep the text readable at every scroll position. */
  const pens = $$(".read mark[data-pen]").map((m) => {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"),
      d = document.createElementNS("http://www.w3.org/2000/svg", "path");
    d.setAttribute("pathLength", "1");
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("width", "0");
    s.setAttribute("height", "0");
    s.append(d);
    m.append(s);
    return {
      m,
      s,
      d,
      lay() {
        const w = m.offsetWidth,
          h = m.offsetHeight,
          ring = m.dataset.pen === "ring";
        s.setAttribute("width", w);
        s.setAttribute("height", h);
        s.style.left = 0;
        s.style.top = 0;
        d.setAttribute(
          "d",
          ring
            ? `M${w * 0.62} ${h * 0.02}C${w * 0.2} ${-h * 0.1} ${-w * 0.09} ${h * 0.16} ${-w * 0.05} ${h * 0.55}S${w * 0.36} ${h * 1.12} ${w * 0.68} ${h * 1.03}S${w * 1.13} ${h * 0.66} ${w * 1.04} ${h * 0.36}S${w * 0.7} ${-h * 0.08} ${w * 0.38} ${h * 0.05}`
            : `M${-w * 0.01} ${h * 1.02}C${w * 0.3} ${h * 0.93} ${w * 0.68} ${h * 0.93} ${w * 1.01} ${h * 0.99}`,
        );
      },
    };
  });

  /* ---------- the walls ---------- */
  const cv = $("#gl"),
    gl =
      location.protocol !== "file:" &&
      cv.getContext("webgl2", {
        antialias: true,
        alpha: true,
        premultipliedAlpha: true,
        powerPreference: "high-performance",
      });
  const H = "#version 300 es\nprecision highp float;\n",
    T = Math.tan(0.35);
  let P,
    U = {},
    W = 0,
    HH = 0,
    as = 1,
    ready = false,
    fresh = false,
    q = 1;
  const phoneHero = matchMedia("(max-width:680px) and (orientation:portrait)");
  const VS = `in vec2 q;uniform float arch,as,T,bend,len,yaw,roll,bow,grow;uniform vec2 tile;uniform vec3 pos;uniform bool hz;out vec2 uv;out float dep;
void main(){float l=(q.y-.5)*len,w=(q.x-.5)*tile.x*grow,f=l/bend;uv=vec2((q.x-.5)*grow+.5,l);
 vec3 p=vec3(w,bend*sin(f),bend*(1.-cos(f))+bow*(w*w)/(tile.x*tile.x)*4.);if(hz)p=vec3(p.y,-w,p.z);else p.y+=sign(pos.x)*w*l*.16*smoothstep(.65,1.45,as);
 float c=cos(roll),s=sin(roll);p.xy=mat2(c,s,-s,c)*p.xy;c=cos(yaw);s=sin(yaw);p.xz=mat2(c,-s,s,c)*p.xz;p+=pos;dep=-p.z;
 if(arch>=0.){
   float h=clamp(.5-.5*p.y/(T*dep)+arch,0.,1.2);
   float curve=max(0.,(h-.47)/.53);
   p.y-=sign(pos.x)*w*curve*.59;
   p.x+=sign(pos.x)*T*dep*as*(.28-.70*curve*curve);
 }
 float n=.1,fr=60.;gl_Position=vec4(p.x/(T*as),p.y/T,-(fr+n)/(fr-n)*p.z-2.*fr*n/(fr-n),-p.z);}`;
  const FS = `in vec2 uv;in float dep;uniform sampler2D wall;uniform vec2 tile;uniform float run,gap,shade,ends,op,len;uniform vec3 ids;uniform float arch;uniform vec2 fade;uniform float lift;uniform bool hz;out vec4 o;
void main(){float a=(uv.y+run)/(tile.y+gap),i=floor(a);vec2 p=vec2(uv.x,fract(a)*(tile.y+gap)/tile.y);
 vec2 d=abs(vec2(p.x-.5,p.y-.5))*tile-tile*.5+.085;float s=length(max(d,0.))+min(max(d.x,d.y),0.)-.085;
 float yy=gl_FragCoord.y;float e=op*(1.-smoothstep(ends*.55,ends,abs(uv.y)))*smoothstep(lift-.08,lift+.13,yy/fade.x)*smoothstep(-.09,.025,(fade.x-yy)/fade.x);
 if(arch>=0.){
   e=op*smoothstep(.40,.9,1.-yy/fade.x+arch)*(1.-smoothstep(.95,1.07,1.-yy/fade.x+arch));
 }else{
   float edge=abs(gl_FragCoord.x/fade.y-.5)*2.;
   e*=smoothstep(.60,.88,edge);
 }
 if(shade>0.){float m=1.-smoothstep(-.12,.46,abs(uv.x-.5)*tile.x-tile.x*.5);o=vec4(vec3(.05,.04,.09)*shade*e*m*m,shade*e*m*m);return;}
 float aa=fwidth(uv.x*tile.x)*.75+.0005,k=1.-smoothstep(-aa,aa,s);if(k*e<.003)discard;
 float j=mod(i,3.),id=j<.5?ids.x:j<1.5?ids.y:ids.z;vec2 cell=vec2(mod(id,4.),floor(id/4.));
 vec2 t=hz?vec2(p.y,p.x):vec2(p.x,1.-p.y);t=clamp(t,.012,.988);vec2 g=vec2(uv.x,uv.y/tile.y);if(hz)g=g.yx;
 vec3 c=textureGrad(wall,(cell+t)/vec2(4,3),dFdx(g)/vec2(4,3),dFdy(g)/vec2(4,3)).rgb;
 float fog=smoothstep(5.4,12.,dep)*.23;c=mix(c,vec3(1),fog);o=vec4(c*k*e,k*e);}`;
  if (gl) {
    const p = gl.createProgram();
    [
      [gl.VERTEX_SHADER, VS],
      [gl.FRAGMENT_SHADER, FS],
    ].forEach(([t, s]) => {
      const o = gl.createShader(t);
      gl.shaderSource(o, H + s);
      gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    });
    gl.bindAttribLocation(p, 0, "q");
    gl.linkProgram(p);
    gl.useProgram(p);
    P = p;
    for (
      let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      i < n;
      i++
    ) {
      const a = gl.getActiveUniform(p, i).name;
      U[a] = gl.getUniformLocation(p, a);
    }
    const X = 8,
      Y = 72,
      v = [],
      ix = [];
    for (let y = 0; y <= Y; y++)
      for (let x = 0; x <= X; x++) v.push(x / X, y / Y);
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) {
        const a = y * (X + 1) + x;
        ix.push(a, a + 1, a + X + 1, a + 1, a + X + 2, a + X + 1);
      }
    U.count = ix.length;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR,
    );
    gl.texParameterf(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, 3);
    const an = gl.getExtension("EXT_texture_filter_anisotropic");
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  /* the dark room at the end: the same shots hung on the inside of a drum */
  let G = null,
    V = {},
    quad;
  if (gl) {
    const vs = `in vec2 q;uniform float th,y,rad,as,T,cam,pit;uniform vec2 ts;out vec2 p;out float dep;
 void main(){p=q;float c=cos(th),s=sin(th);vec3 a=vec3((q.x-.5)*ts.x,(q.y-.5)*ts.y+y,-rad);a.xz=vec2(a.x*c-a.z*s,a.x*s+a.z*c);a.z-=cam;c=cos(pit);s=sin(pit);a.yz=vec2(a.y*c-a.z*s,a.y*s+a.z*c);dep=-a.z;
  float n=.1,f=40.;gl_Position=vec4(a.x/(T*as),a.y/T,-(f+n)/(f-n)*a.z-2.*f*n/(f-n),-a.z);}`,
      fs = `in vec2 p;in float dep;uniform sampler2D wall;uniform vec2 ts,res;uniform float id,lit;out vec4 o;
 void main(){vec2 d=abs(p-.5)*ts-ts*.5+.07;float s=length(max(d,0.))+min(max(d.x,d.y),0.)-.07,aa=fwidth(p.x*ts.x)*.75+.0005,k=1.-smoothstep(-aa,aa,s);
  vec2 t=vec2(p.x,.5-(p.y-.5)*.75);t=clamp(t,.012,.988);vec2 g=vec2(p.x,-p.y*.75);vec3 c=textureGrad(wall,(vec2(mod(id,4.),floor(id/4.))+t)/vec2(4,3),dFdx(g)/vec2(4,3),dFdy(g)/vec2(4,3)).rgb;
  vec2 m=(gl_FragCoord.xy/res-.5)*vec2(min(res.x/res.y,1.7),1.);float r=smoothstep(.17,.52,length(m*vec2(.86,1.35)));o=vec4(c*mix(.10,1.,r)*lit*k,k);}`;
    G = gl.createProgram();
    [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ].forEach(([t, s]) => {
      const o = gl.createShader(t);
      gl.shaderSource(o, H + s);
      gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(o));
      gl.attachShader(G, o);
    });
    gl.bindAttribLocation(G, 0, "q");
    gl.linkProgram(G);
    for (
      let i = 0, n = gl.getProgramParameter(G, gl.ACTIVE_UNIFORMS);
      i < n;
      i++
    ) {
      const a = gl.getActiveUniform(G, i).name;
      V[a] = gl.getUniformLocation(G, a);
    }
    quad = gl.createVertexArray();
    gl.bindVertexArray(quad);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
  }
  const drum = (b) => {
    // b: 0 = page still covering it, 1 = fully uncovered
    gl.clearColor(0.055, 0.05, 0.07, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(G);
    gl.bindVertexArray(quad);
    const N = 18,
      rad = 4,
      tall = as < 0.8;
    gl.uniform1i(V.wall, 0);
    gl.uniform1f(V.as, as);
    gl.uniform1f(V.T, tall ? 0.78 : 0.56);
    gl.uniform1f(V.rad, rad);
    gl.uniform1f(V.cam, mix(3.5, 2.1, b));
    gl.uniform1f(V.pit, -my * 0.1);
    gl.uniform2f(V.ts, 0.99, 1.32);
    gl.uniform2f(V.res, W, HH);
    gl.uniform1f(V.lit, mix(0.45, 1, b));
    for (let r = -3; r <= 3; r++)
      for (let c = 0; c < N; c++) {
        let th =
          ((c + (r & 1) * 0.5) / N) * Math.PI * 2 + run * 0.05 + mx * 0.12;
        th = Math.atan2(Math.sin(th), Math.cos(th));
        if (Math.abs(th) > 1.75) continue;
        gl.uniform1f(V.th, th);
        gl.uniform1f(V.y, r * 1.7 + (1 - b) * -0.8);
        gl.uniform1f(V.id, (c * 5 + (r + 3) * 3) % 12);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    gl.bindVertexArray(null);
    gl.useProgram(P);
  };
  if (!gl) root.classList.add("flat");
  const up = (s) => {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s);
    gl.generateMipmap(gl.TEXTURE_2D);
    ready = true;
  };
  const vid = document.createElement("video");
  Object.assign(vid, { muted: true, loop: true, playsInline: true });
  // Stream the sheet immediately. Both sizes have the same four columns and three rows.
  const mobile = matchMedia("(max-width: 820px)").matches;
  const media = new URL("media/", document.currentScript.src).href;
  const sheet = media + root.dataset.sheet + (mobile ? "-mobile" : "");
  // Paint a small first frame while the full wall buffers on mobile.
  let videoReady = false;
  if (gl && mobile) {
    const preview = new Image();
    preview.fetchPriority = "high";
    preview.onload = () => {
      if (!ready) up(preview);
    };
    preview.src = media + root.dataset.sheet + "-preview.jpg";
  }
  const still = new Image();
  still.fetchPriority = "auto";
  still.onload = () => {
    if (gl && !videoReady) up(still);
  };
  still.src = sheet + (mobile ? ".webp" : ".jpg");
  const canPlay = !calm && location.protocol !== "file:";
  let playing = false,
    paused =
      ["slow-2g", "2g"].includes(navigator.connection?.effectiveType) ||
      !!navigator.connection?.saveData ||
      new URLSearchParams(location.search).get("lite") === "1";
  try {
    paused ||= localStorage.getItem("walls-paused") === "1";
  } catch {}
  const motion = $(".motion");
  motion.hidden = !canPlay;
  const endMotion = motion.cloneNode(true);
  $(".close").append(endMotion);
  function syncMotion() {
    root.classList.toggle("paused", paused || calm);
    const label = paused ? "Resume animated walls" : "Pause animated walls";
    for (const button of [motion, endMotion]) {
      button.title = label;
      button.setAttribute("aria-label", label);
      button
        .querySelector("path")
        .setAttribute(
          "d",
          paused ? "M4 2L16 9L4 16Z" : "M4 3h3v12H4zM11 3h3v12h-3z",
        );
    }
  }
  syncMotion();
  for (const control of [motion, endMotion])
    control.addEventListener("click", () => {
      paused = !paused;
      try {
        localStorage.setItem("walls-paused", paused ? "1" : "0");
      } catch {}
      syncMotion();
      for (const [canvas, clip] of clips) {
        if (paused) clip.pause();
        reels.unobserve(canvas);
        reels.observe(canvas);
      }
    });
  if (canPlay && gl) {
    vid.preload = "none";
    if (vid.requestVideoFrameCallback) {
      const next = () => {
        fresh = true;
        vid.requestVideoFrameCallback(next);
      };
      vid.requestVideoFrameCallback(next);
    }
  }
  let posterPainted = !mobile;
  if (mobile) {
    const ready = () =>
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          posterPainted = true;
        }),
      );
    still
      .decode()
      .catch(() => {})
      .then(ready);
  }
  const setPlayback = (visible) => {
    const wanted =
      posterPainted && gl && canPlay && !paused && visible && !document.hidden;
    if (playing === wanted) return;
    playing = wanted;
    if (wanted && !vid.src) vid.src = sheet + ".mp4";
    if (wanted) vid.play().catch(() => {});
    else vid.pause();
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) setPlayback(false);
  });
  // Defer sample artwork until the visitor approaches the player.
  const posters = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          for (const v of entry.target.querySelectorAll("video[data-poster]"))
            v.poster = v.dataset.poster;
          entry.target.classList.add("near");
          posters.unobserve(entry.target);
        }
    },
    { rootMargin: "220px" },
  );
  $$(".shot,.spots").forEach((el) => posters.observe(el));

  const size = () => {
    const r = Math.min(devicePixelRatio || 1, 1.75) * q;
    as = cv.clientWidth / cv.clientHeight;
    if (gl) {
      W = cv.width = Math.round(cv.clientWidth * r);
      HH = cv.height = Math.round(cv.clientHeight * r);
      gl.viewport(0, 0, W, HH);
      gl.uniform1i(U.wall, 0);
      gl.uniform1f(U.as, as);
      gl.uniform1f(U.T, T);
      gl.uniform2f(U.fade, HH, W);
    }
    pens.forEach((p) => p.lay());
    lastReadY = -1;
  };
  addEventListener("resize", size);
  document.fonts.ready.then(size);
  document.fonts.addEventListener("loadingdone", size);

  /* two walls a side; far one first. x is a share of the half screen at that depth */
  const R = [
    {
      z: -7.2,
      v: 0.2,
      ids: [
        [1, 3, 7],
        [8, 0, 4],
      ],
    },
    {
      z: -5.1,
      v: -0.25,
      ids: [
        [5, 11, 9],
        [6, 2, 10],
      ],
    },
  ];
  // Keep a product demo in each foreground strip on the creative entry page.
  if (root.dataset.focus === "creative")
    R[1].ids = [
      [6, 5, 2],
      [8, 0, 4],
    ];
  let mx = 0,
    my = 0,
    tx = 0,
    ty = 0,
    run = 0,
    sy = scrollY,
    vel = 0,
    start = 0,
    last = 0,
    slow = 0;
  addEventListener(
    "pointermove",
    (e) => {
      if (!paused && !calm && e.pointerType === "mouse") {
        tx = e.clientX / innerWidth - 0.5;
        ty = e.clientY / innerHeight - 0.5;
      }
    },
    { passive: true },
  );

  // Keep two curved strips on each side. The lower edge travels up
  // with the page while the camera approaches the tiles.
  const walls = (progress, intro) => {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const portrait = as < 0.8,
      expand = step(portrait ? 0.55 : 0.34, 1.15, progress);
    const lift = clamp(
      progress * (portrait ? 1.1 : 0.98) - (portrait ? 0.024 : 0.11),
      -0.11,
      1.15,
    );
    const u = U,
      phone = phoneHero.matches;
    gl.uniform1f(u.arch, phone ? progress * 0.78 : -1);
    gl.uniform1f(u.lift, lift);
    gl.uniform1i(u.hz, 0);
    gl.uniform1f(u.len, 11);
    for (const r of R)
      for (const sd of [-1, 1]) {
        const near = r.z > -6;
        const z = phone ? r.z : r.z * (1 - 0.28 * expand),
          half = -z * T * as;
        const narrow = clamp((1.42 - as) / 0.68);
        const center = (near ? 0.804 : 1.01) + narrow * (near ? 0.127 : 0.035);
        const x =
          sd *
            half *
            (phone
              ? (near ? 0.94 : 1.14) + intro * 0.95 + progress * 0.3
              : center + intro * 0.48 - expand * (near ? 0.22 : 0.27)) +
          mx * (near ? -0.075 : 0.04) * Math.min(1, as);
        const y = my * (near ? 0.15 : 0.08) + Math.min(progress, 1.24) * 0.65;
        const w = phone
          ? half * (near ? 0.48 : 0.55)
          : (near ? 0.78 : 1.15) * (1 - 0.46 * narrow) * (1 + expand * 0.5);
        gl.uniform2f(u.tile, w, (w * 16) / 9);
        gl.uniform1f(u.bend, -((near ? 6.4 : 7.8) + narrow * 18));
        gl.uniform1f(u.bow, 0.034);
        gl.uniform1f(u.gap, 0.028);
        gl.uniform3fv(u.ids, r.ids[sd > 0 ? 1 : 0]);
        gl.uniform1f(
          u.run,
          run * r.v * sd * 4 + (sd > 0 ? 0.9 : 0) + (near ? 0.5 : 0) + 40,
        );
        gl.uniform1f(u.ends, 5.5);
        gl.uniform1f(
          u.yaw,
          phone
            ? sd * 0.28
            : sd * ((near ? 0.35 : 0.05) + narrow * 0.55 - expand * 0.38) +
                mx * 0.04,
        );
        gl.uniform1f(
          u.roll,
          phone ? 0 : sd * ((near ? 0.02 : -0.02) + expand * 0.17),
        );
        gl.uniform1f(
          u.op,
          phone
            ? (near ? 0.27 : 0.15) * (1 - step(0.02, 0.53, progress))
            : 1 - step(1, 1.27, progress),
        );
        gl.uniform1f(u.grow, 1.65);
        gl.uniform1f(u.shade, near ? 0.115 : 0.055);
        gl.uniform3f(u.pos, x, y - 0.06, z - 0.06);
        gl.drawElements(gl.TRIANGLES, u.count, gl.UNSIGNED_SHORT, 0);
        gl.uniform1f(u.grow, 1);
        gl.uniform1f(u.shade, 0);
        gl.uniform3f(u.pos, x, y, z);
        gl.drawElements(gl.TRIANGLES, u.count, gl.UNSIGNED_SHORT, 0);
      }
  };

  const hero = $(".hero"),
    heroIn = $(".hero .in"),
    close = $(".close"),
    closeIn = $(".close .in");
  /* page clips are painted from hidden videos: a <video> on the page makes Chrome drop the whole page to 30 fps */
  // Reel thumbnails use their own clips, independent of the audience wall.
  const clips = new Map();
  const reels = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const canvas = entry.target;
      const clip = clips.get(canvas);
      if (entry.isIntersecting && !calm && !paused) clip.play().catch(() => {});
      else clip.pause();
    }
  });
  for (const canvas of $$("canvas[data-cell]")) {
    const clip = document.createElement("video");
    const name = {
      5: "snow",
      2: "morning",
      4: "rome",
      6: "present",
      9: "trip",
    }[canvas.dataset.cell];
    Object.assign(clip, {
      muted: true,
      loop: true,
      playsInline: true,
      preload: "none",
      src: media + name + ".mp4",
    });
    const context = canvas.getContext("2d");
    const draw = () => {
      if (clip.paused) return;
      if (clip.readyState > 1)
        context.drawImage(clip, 0, 0, canvas.width, canvas.height);
      if (clip.requestVideoFrameCallback) clip.requestVideoFrameCallback(draw);
      else requestAnimationFrame(draw);
    };
    clip.onplaying = draw;
    clips.set(canvas, clip);
    reels.observe(canvas);
  }
  let lastReadY = -1;
  const frame = (now) => {
    requestAnimationFrame(frame);
    if (!start) {
      start = now;
      last = now;
    }
    const dt = Math.min(0.05, (now - last) / 1000);
    if (
      now - last > 40 &&
      now - start > 4000 &&
      !document.hidden &&
      cv.style.visibility !== "hidden" &&
      ++slow > 50 &&
      q > 0.6
    ) {
      q *= 0.8;
      slow = 0;
      size();
    } else if (now - last < 36) slow = Math.max(0, slow - 1);
    last = now;
    const vh = innerHeight,
      y = scrollY,
      ds = (y - sy) / vh;
    sy = y;
    vel += (ds * 9 - vel) * (1 - Math.exp(-dt * 6));
    run += calm || paused ? 0 : dt * (0.28 + vel * 0.43);
    if (!paused) mx += (tx - mx) * (1 - Math.exp(-dt * 3));
    if (!paused) my += (ty - my) * (1 - Math.exp(-dt * 3));
    const t = (now - start) / 1000,
      a = Math.max(0, y / vh),
      c = close.getBoundingClientRect().top / vh,
      dark = c < 1,
      b = step(0, 1, 1 - c);
    const intro =
      calm || paused ? 0 : Math.pow(1 - clamp((t - 0.15) / 2.3), 3) * 0.9;
    const o = a / 1.28;
    const visible = gl && (dark || o <= 0.995);
    setPlayback(visible);
    if (playing && !vid.requestVideoFrameCallback) fresh = true;
    if (visible && fresh && vid.readyState > 1) {
      up(vid);
      videoReady = true;
      fresh = false;
    }
    if (visible && ready) {
      dark ? drum(b) : walls(a, intro);
    }
    cv.style.visibility = o > 0.995 && !dark ? "hidden" : "visible";
    if (!calm) {
      heroIn.style.transform = phoneHero.matches
        ? "none"
        : `translateY(${Math.min(a, 1) * vh * (as < 0.8 ? -0.08 : 0.14)}px) scale(${1})`;
      heroIn.style.opacity = phoneHero.matches
        ? 1 - step(0.44, 0.7, a)
        : 1 - step(0.74, 1.04, a);
      closeIn.style.opacity = step(0.35, 0.85, b);
    }

    // reading
    if (y !== lastReadY) {
      lastReadY = y;
      for (const pen of pens) {
        const progress =
          calm || paused
            ? 1
            : step(vh * 0.87, vh * 0.62, pen.m.getBoundingClientRect().top);
        pen.s.style.setProperty("--d", progress);
      }
    }
  };
  size();
  requestAnimationFrame(frame);
})();
