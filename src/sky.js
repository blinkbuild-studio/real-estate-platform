import * as THREE from 'three';
const K = [ // hour, zenith, horizon, sun colour, sun power, sky power, lamps, cloud colour
  [5.6, '#1c2a52', '#c98a78', '#ff9a5c', .3, .32, .8, '#b98a8a'], [6.6, '#5d88bf', '#f5c79a', '#ffb673', 2.6, .62, .25, '#ffd9bd'], [8.5, '#4f8fd6', '#cfe0ee', '#ffe2bd', 5, .95, 0, '#ffffff'], [12, '#3f83d2', '#c4dcf0', '#fff4e2', 5.8, 1.05, 0, '#ffffff'], [15.5, '#4a8ad2', '#d6e2ea', '#ffe9c8', 5.2, 1, 0, '#ffffff'],
  [17.3, '#5b8ac8', '#ffcb8a', '#ffa54e', 5.6, .72, .25, '#ffc78c'], [18.2, '#4b5f98', '#ff9e63', '#ff8a48', 1.9, .5, .7, '#f39a7d'], [18.9, '#27376b', '#c9808a', '#ff7a55', .12, .3, 1, '#8c6a86'], [19.7, '#0e1a3d', '#3d4672', '#8fa8e0', .4, .17, 1.12, '#2c355c'], [24, '#070d22', '#1b2750', '#9db4ea', .55, .14, 1.15, '#1a2344']].map(r => r.map((v, i) => typeof v === 'string' ? new THREE.Color(v) : v));
export function skyAt(h) { let i = 0; while (i < K.length - 2 && h > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], t = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0]))), m = k => a[k].isColor ? a[k].clone().lerp(b[k], t) : a[k] + (b[k] - a[k]) * t;
  const night = h > 19.2, q = (h - 6) / 12.7, az = Math.PI * q, el = Math.max(.035, Math.sin(Math.PI * Math.min(1, Math.max(0, q)))) * .98, dir = night ? new THREE.Vector3(-.45, .75, .5) : new THREE.Vector3(Math.cos(az) * 1.05, el, .34 + .34 * Math.sin(az)); dir.normalize();
  return { zen: m(1), hor: m(2), sunC: m(3), sun: m(4), sky: m(5), lamp: m(6), cloud: m(7), dir, night: h > 19 ? Math.min(1, (h - 19) / .8) : 0 }; }
export function makeSky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sc: { value: new THREE.Color() }, cc: { value: new THREE.Color() }, d: { value: new THREE.Vector3() }, n: { value: 0 }, t: { value: 0 }, gd: { value: new THREE.Color('#8d8674') } },
    vertexShader: 'varying vec3 v;void main(){v=normalize(position);vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 v;uniform vec3 zen,hor,sc,cc,d,gd;uniform float n,t;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float a=0.,w=.5;for(int i=0;i<6;i++){a+=w*ns(p);p=p*2.03+vec2(1.7,9.2);w*=.5;}return a;}
      void main(){vec3 r=normalize(v);float y=max(r.y,0.);vec3 c=mix(hor,zen,pow(smoothstep(0.,.75,y),.55));float s=max(dot(r,d),0.);c+=sc*(pow(s,6.)*.16+pow(s,48.)*.3)*(1.-n);c+=sc*smoothstep(.9993,.9997,s)*mix(6.,.9,n);
      if(r.y>.01){vec2 q=r.xz/(r.y+.16);float k=fb(q*1.15+t),e=smoothstep(.5,.82,k)*smoothstep(.01,.2,r.y),l=fb(q*1.15+t+d.xz*.12);vec3 w=cc*(1.08-.75*clamp((l-.42)*1.5,0.,.6))+sc*pow(s,5.)*.2;c=mix(c,w,e*.82*(1.-.4*n));}
      if(n>0.){vec2 g=floor(r.xz/(r.y+.4)*190.);float a=h(g);c+=vec3(step(.9965,a))*n*.55*smoothstep(.05,.4,r.y);}
      if(r.y<0.)c=mix(hor,gd*dot(hor,vec3(.33)),smoothstep(0.,-.12,r.y));gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), m); o.frustumCulled = false; o.renderOrder = -10; return o;
}
