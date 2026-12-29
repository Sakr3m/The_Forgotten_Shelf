/* Nebulosa del Macroverso (solo home, dentro l'esperienza della scaffaliera, js/shelf.js): nube che si avvita
   e ricade nel proprio centro, con il contorno che segue il flusso. Il rumore è preparato una volta in una texture (leggera per la scheda video). WebGL, 30 fotogrammi al secondo; gira solo
   quando è visibile. window.TFS_NEBULA(canvas) restituisce { start, stop, set(hover, open) }. */

window.TFS_NEBULA = function (cv) {
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var gl = cv.getContext("webgl", { premultipliedAlpha: true, antialias: false });
  var U = {}, ok = false;
var vs='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
var fs=[
'#extension GL_OES_standard_derivatives : enable',
'precision highp float;',
'uniform vec2 res;uniform float ph,tm,en,act,burst,age,edge;',
'vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return -1.+2.*fract(sin(mod(p,289.))*43758.5453);}',
'uniform sampler2D nz;',
/* rumore già calcolato (vedi bake): r, a nube; g creste; b onda larga e liscia */
'vec4 nt(vec2 p){return texture2D(nz,p*.125);}',
'float sn(float v){return (v-.5)*1.43;}',
/* coordinate a spirale: col passare della fase ogni ricciolo scivola verso il centro, senza fine */
/* n: quante volte la texture gira attorno al centro (intero, così non si vede la giuntura) */
'vec4 flow(float a,float l,float tw,float n,float m,float v){float th=a+tw*l+tm*.025;return texture2D(nz,vec2(th*.159155*n,(l*m+ph*v)*.125));}',
'float stars(vec2 q,float l,float a){float th=a+1.3*l;vec2 g=vec2(th*48./6.28318,l*9.+ph*1.1);vec2 id=floor(g),f=fract(g)-.5;id.x=mod(id.x,48.);vec3 h=h3(vec3(id,4.))*.5+.5;if(h.x<.86)return 0.;vec2 d=(f-(h.yz-.5)*.6)*vec2(1.,1.7);return exp(-dot(d,d)*70.)*(.4+.6*h.y);}',
'void main(){',
' vec2 uv=(gl_FragCoord.xy*2.-res)/res.y;',
' if(dot(uv,uv)>=1.){gl_FragColor=vec4(0.);return;}',
' vec2 q=uv*mat2(.975,-.22,.22,.975);q.y*=1.14;',
' vec4 wt=nt(q*1.6+vec2(tm*.035,0.));vec2 w=vec2(sn(wt.r),sn(wt.a));',
' if(length(q+w*.55)>1.&&length(q+w*1.1)>1.){gl_FragColor=vec4(0.);return;}',
' vec2 p=q+w*.26;',
' float r=length(p),a=atan(p.y,p.x),l=log(r+.045);',
' float tw=1.55+.5*act+.6*burst;',
' vec4 t2=flow(a,l,tw,2.,1.6,.5);vec2 w2=vec2(sn(t2.b),sn(flow(a+2.1,l+1.3,tw,2.,1.6,.5).b));',
' float aa=a+w2.x*.55,ll=l+w2.y*.4;',
/* forma irregolare della nube */
' float R=length(q+w*.55);',
' float body=1.-smoothstep(.22,.98,R);',
' vec4 tg=flow(aa,ll,tw,1.,1.25,.34);float gas=sn(tg.r);',
' float fil=flow(aa,ll,tw*1.18,2.,1.7,.55).g;',
' vec4 th2=flow(a+2.,l,tw*.7,1.,.8,.17);float hue=sn(th2.r);',
' float dust=flow(aa+1.7,ll,tw*.86,2.,1.35,.42).g;',
' float soft=smoothstep(.03,.2,r);',
' gas=clamp(gas*1.25+.52,0.,1.);fil=mix(.45,fil,soft);',
' vec3 deep=mix(vec3(.10,.07,.34),vec3(.02,.24,.36),smoothstep(-.25,.25,hue));',
' vec3 mid=mix(vec3(.66,.13,.52),vec3(.08,.55,.68),smoothstep(-.1,.3,hue));',
' vec3 hot=vec3(1.,.55,.28);',
' float near=exp(-r*3.4);',
' vec3 c=deep*pow(gas,1.4)*1.5;',
' c+=mid*pow(gas,3.)*2.1;',
' c+=mix(mid*1.4,hot,smoothstep(.0,.55,near))*pow(fil,3.)*(.45+1.9*near)*gas*1.25;',
' c+=hot*near*gas*1.5;',
' float lane=smoothstep(.52,.92,dust)*soft*(1.-near*.6);',
' c*=1.-.72*lane;',
' c+=vec3(.35,.12,.06)*smoothstep(.42,.6,dust)*(1.-lane)*near*soft*1.4;',
' float puff=clamp(sn(nt(q*2.4+w*1.6+vec2(3.1,tm*.05+4.)).a)*1.3+.45,0.,1.); c*=.5+.9*puff; c*=body*(1.+.4*en); float halo=(1.-smoothstep(.15,1.,length(q+w*1.1)))*puff*puff; c+=mix(vec3(.11,.06,.26),vec3(.03,.16,.24),smoothstep(-.2,.25,hue))*halo*.7; float grain=sn(flow(aa,ll,tw,6.,4.,1.2).b)*1.2;c*=1.+.45*grain*soft;',
' c*=vec3(.6,.57,.66);',
/* cuore */
' float rc=length(p*vec2(1.,1.1));',
' c+=vec3(1.,.82,.62)*exp(-rc*rc*260.)*(.6+.35*en+2.5*burst);',
' c+=vec3(1.,.5,.35)*exp(-rc*9.)*(.28+.3*en+1.6*burst);',
' c+=vec3(.55,.45,1.)*exp(-rc*3.2)*.09*(1.+act);',
/* stelle risucchiate */
' float st=stars(q,log(length(q)+.045),atan(q.y,q.x));',
' c+=vec3(.85,.9,1.)*st*smoothstep(.06,.25,r)*(1.-smoothstep(.55,1.,R))*(1.-.6*lane)*(.75+.8*en);',
/* contorno che scorre col gas: code a spirale che si arrotolano verso il cuore */
' if(edge>.001){',
'  float Rc=length(q+w*.22);',
'  float th=a+tw*l+tm*.025;',
'  float n1=sn(flow(a,l,tw,1.,1.,.3).b)+.45*sn(t2.b);',
'  float arm=pow(.5+.5*cos(5.*th+ph*.9+n1*1.6),2.);',
'  float F=Rc-(.6+.17*arm+.13*n1);',
'  float px=max(fwidth(F),.0025);',
'  float inside=1.-smoothstep(-.06,.1,F);',
'  c*=mix(1.,inside,edge);',
'  float run=clamp(.55+1.5*sn(flow(aa,ll,tw,2.,1.6,.65).b),.08,1.2);',
'  float line=1.-smoothstep(0.,px*2.,abs(F));',
'  float glow=exp(-abs(F)*24.);',
'  float F2=Rc-(.54+.2*pow(.5+.5*cos(5.*th+ph*.9+n1*1.6+.9),2.)+.16*n1);',
'  float line2=1.-smoothstep(0.,px*1.8,abs(F2));',
'  float F3=Rc-(.66+.19*pow(.5+.5*cos(5.*th+ph*.9+n1*1.6-.6),3.)+.1*n1);',
'  float line3=1.-smoothstep(0.,px*1.6,abs(F3));',
'  vec3 lc=mix(vec3(.62,.45,.95),vec3(.45,.8,.95),smoothstep(-.1,.3,hue));',
'  lc=mix(lc,vec3(1.,.94,.84),smoothstep(.8,1.2,run));',
'  c+=edge*(1.+.55*en)*lc*(line*run*.75+glow*run*.16+line2*run*run*.22+line3*(1.2-run)*.2);',
' }',
/* onda al clic */
' float wr=age*.85;c+=vec3(.7,.6,1.)*exp(-pow((length(q)-wr)*22.,2.))*exp(-age*2.6)*(.3+gas);',
' c=1.-exp(-c*1.25);c=pow(c,vec3(1.08));',
' c*=1.-smoothstep(.8,1.,length(uv));',
' c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;',
' c=max(c,0.);',
' gl_FragColor=vec4(c,clamp(max(max(c.r,c.g),c.b)*1.15,0.,1.));',
'}'].join('\n');
  // Rumore per la nebulosa: 512x512 che si ripete senza giunture, calcolato una volta sola.
  // r, a: nube; g: filamenti (creste); b: onda larga, un solo strato
  function bake() {
    var N = 512, data = new Uint8Array(N * N * 4), seed = 11;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var gx = new Float32Array(256), gy = new Float32Array(256), perm = new Uint8Array(512), i, j, t;
    for (i = 0; i < 256; i++) { t = rnd() * 6.28318; gx[i] = Math.cos(t) * 1.1; gy[i] = Math.sin(t) * 1.1; perm[i] = i; }
    for (i = 255; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
    for (i = 0; i < 256; i++) perm[256 + i] = perm[i];
    function grad(ix, iy, dx, dy, o) { var h = perm[(perm[ix] + iy + o) & 255]; return gx[h] * dx + gy[h] * dy; }
    function noise(x, y, per, o) {
      var ix = x | 0, iy = y | 0, fx = x - ix, fy = y - iy;
      var u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
      var x0 = ix % per, x1 = (ix + 1) % per, y0 = iy % per, y1 = (iy + 1) % per;
      var a = grad(x0, y0, fx, fy, o), b = grad(x1, y0, fx - 1, fy, o), c = grad(x0, y1, fx, fy - 1, o), d = grad(x1, y1, fx - 1, fy - 1, o);
      return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v;
    }
    for (var py = 0; py < N; py++) {
      for (var px = 0; px < N; px++) {
        var k = (py * N + px) * 4;
        for (var c = 0; c < 4; c++) {
          var ridged = c === 1, octaves = c === 2 ? 1 : c === 1 ? 4 : 5, amp = 0.55, sum = 0, per = 8;
          for (var oct = 0; oct < octaves; oct++, per *= 2) {
            var n = noise(px * per / N, py * per / N, per, (c * 37 + oct * 11) % 256);
            if (ridged) { n = 1 - Math.abs(n * 1.6); n *= n; }
            sum += amp * n;
            amp *= ridged ? 0.45 : 0.46;
          }
          data[k + c] = Math.max(0, Math.min(255, Math.round((ridged ? sum : 0.5 + sum * 0.7) * 255)));
        }
      }
    }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  }

  function shader(type, code) {
    var s = gl.createShader(type);
    gl.shaderSource(s, code);
    gl.compileShader(s);
    return s;
  }

  if (gl) {
    gl.getExtension("OES_standard_derivatives");
    var pr = gl.createProgram();
    gl.attachShader(pr, shader(gl.VERTEX_SHADER, vs));
    gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(pr);
    if (gl.getProgramParameter(pr, gl.LINK_STATUS)) {
      ok = true;
      gl.useProgram(pr);
      bake();
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var p = gl.getAttribLocation(pr, "p");
      gl.enableVertexAttribArray(p);
      gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
      ["res", "ph", "tm", "en", "act", "burst", "age", "edge"].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    }
  }

  var running = false, raf = 0, hover = false, open = false;
  var ph = 6, tm = 0, en = 0, act = 0, burst = 0, age = 20, last = 0, scale = 1, slow = 0;

  function size() {
    var css = cv.clientWidth || 500;
    var px = Math.round(Math.min(css * Math.min(window.devicePixelRatio || 1, 1.5), 640) * scale);
    if (Math.abs(cv.width - px) > 2) cv.width = cv.height = px;
  }

  function frame(now) {
    if (!running) return;
    raf = window.requestAnimationFrame(frame);
    if (last && burst < 0.05 && now - last < 31) return;
    var dt = Math.min(0.05, (now - (last || now)) / 1000);
    if (last && now - last > 55 && ++slow > 15 && scale > 0.45) { scale -= 0.12; slow = 0; }
    last = now;
    en += ((open ? 1 : hover ? 0.55 : 0) - en) * (1 - Math.exp(-dt * 3));
    act += ((open ? 1 : 0) - act) * (1 - Math.exp(-dt * 2));
    burst *= Math.exp(-dt * 1.8);
    if (!still) { ph += dt * (0.55 + 0.7 * en + 3.5 * burst); tm += dt; age += dt; }
    if (!ok) return;
    size();
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(U.res, cv.width, cv.height);
    gl.uniform1f(U.ph, ph); gl.uniform1f(U.tm, tm); gl.uniform1f(U.age, age); gl.uniform1f(U.edge, 1);
    gl.uniform1f(U.en, en); gl.uniform1f(U.act, act); gl.uniform1f(U.burst, burst);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return {
    start: function () {
      if (running) return;
      running = true;
      last = 0;
      raf = window.requestAnimationFrame(frame);
    },
    stop: function () {
      running = false;
      window.cancelAnimationFrame(raf);
    },
    set: function (h, o) {
      if (o && !open) { burst = 1; age = 0; }
      hover = h;
      open = o;
    }
  };
};
