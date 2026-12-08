import * as T from 'three';

const vertex = `
varying vec3 vWorld;
void main() {
  vWorld = (modelMatrix * vec4(position, 1.)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
}`;

const fragment = `
varying vec3 vWorld;
uniform float moment;
uniform float theme;
uniform float laserX;
uniform float laserOn;
uniform float panelRun;

const float ground = -1.67;
const float wall = 5.35;
const float roof = 4.65;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}

float band(float d, float w) {
  return 1. - smoothstep(w, w * 1.9, abs(d));
}

vec3 fixture(float d, vec3 color, float power) {
  d = abs(d);
  return color * power * (2.1*band(d,.018) + .32*exp(-15.*d) + .11*exp(-2.9*d));
}

vec3 room(vec3 o, vec3 d, bool reflection) {
  float z = d.z > 0. ? wall : -wall;
  float y = d.y > 0. ? roof : ground;
  float x = d.x > 0. ? 26. : -23.;
  vec3 times = (vec3(x,y,z)-o)/(d + vec3(.00001));
  times = mix(vec3(200.),times,step(vec3(.003),times));
  float t = min(times.x,min(times.y,times.z));
  vec3 p = o + t*d;
  bool side = times.z < min(times.x,times.y);
  bool ceiling = times.y <= min(times.x,times.z);
  vec3 icy = vec3(.105,.34,1.);
  vec3 teal = vec3(.08,.73,1.);
  vec3 amber = vec3(1.,.44,.12);
  float warm = smoothstep(.12,.76,theme);
  vec3 light = mix(icy,amber,warm);
  vec2 uv = side ? p.xy : (ceiling ? p.xz : p.zy);
  float module = abs(mod(uv.x+1.6,3.2)-1.6);
  float seams = max(band(module,.018), band(uv.y-.24,.024));
  float grain = noise(uv*38.)*.48 + noise(uv*8.)*.28 + hash(floor(uv*180.))*.24;
  float bevel = exp(-module*13.)*.12 + exp(-abs(uv.y-.34)*10.)*.06;
  vec3 c = vec3(.012,.019,.029)*(grain*.55+.72)*(1.-seams*.72);
  c += light * (bevel + .018) * exp(-length(p-vec3(2.,.6,0.))*.045);
  if (side) {
    float bayPower = .58 + .42*smoothstep(.12,.82,noise(vec2(floor((p.x+1.6)/3.2),5.)));
    float inBay = smoothstep(.13,.27,module) * (1.-smoothstep(1.19,1.28,module));
    float rail = 1.-smoothstep(1.30,1.44,module);
    c += fixture(p.y-2.82,light,(.29-.19*warm)*inBay*bayPower);
    c += fixture(p.y+1.26,light,.16*rail);
    c += fixture(module-.21,light,(.14-.11*warm)*band(p.y-1.45,1.07));
    float inset = smoothstep(.29,.36,module) * band(p.y-1.42,.91);
    c += mix(teal,amber,warm)*inset*(.027+.031*sin(p.y*2.+module*2.)+.034*grain);
    float grille = band(fract(p.y*19.)-.5,.075)*band(p.y-1.49,.68)*inBay;
    c += light*grille*.038*(1.-warm*.55);
    vec2 plate = vec2(mod(p.x+1.6,3.2)-1.6,(p.y-1.51)*1.02);
    float plateRadius=length(plate);
    float display = band(plateRadius-.68,.012)*.40 + band(plateRadius-.77,.008)*.34;
    float hex = max(abs(plate.x),dot(abs(plate),vec2(.5,.866)));
    display += band(hex-.48,.012)*.52;
    display += band(abs(plate.x)+abs(plate.y)*.54-.48,.008)*.18*band(plateRadius,.51);
    display += (band(plate.x,.006)+band(plate.y,.009))*band(plateRadius,.62)*.12;
    c += teal * display * (1.-warm) + teal*.081*exp(-6.6*plateRadius*plateRadius)*(1.-warm);
  } else if (ceiling) {
    float rail = min(abs(p.z-2.56),abs(p.z+2.56));
    c += fixture(rail,light,.48*(1.-warm*.58));
    c += fixture(module-.09, light, .14*(1.-warm*.65));
    c += light*.05*exp(-abs(p.z)*.6);
  } else {
    c += fixture(p.z,light,.20)*smoothstep(-.4,.5,p.y);
    c += light*.16*exp(-dot(p.yz-vec2(1.05,0.),p.yz-vec2(1.05,0.))*.66);
  }

  float dist = clamp(t/32.,0.,1.);
  vec3 haze = mix(vec3(.025,.065,.13),vec3(.088,.037,.017),warm);
  c = mix(c,haze,dist*.37);
  if (panelRun > .5) {
    vec3 l = vec3(22.,.95,-.03);
    float nearest = max(0.,dot(l-o,d));
    float r = length(l-o-nearest*d);
    c += vec3(1.,.57,.25)*(exp(-r*r*.13)*.28 + exp(-r*r*1.2)*.92 + exp(-r*r*7.)*2.) * smoothstep(1.,12.,nearest);
    vec3 aperture = o + nearest*d-l;
    float star = exp(-abs(aperture.y)*27.-abs(aperture.z)*.68)
              + exp(-abs(aperture.z)*39.-abs(aperture.y)*2.7);
    c += vec3(1.,.63,.31)*star*.55*smoothstep(2.,14.,nearest);
    if (reflection) {
      float hit = max(0.,(l.x-o.x)/(d.x+.00001));
      c += vec3(.76,.36,.09)*exp(-abs((o+hit*d).z)*1.7)*.087;
    }
  }
  return c;
}

void main() {
  vec3 d = normalize(vWorld-cameraPosition);
  float tFloor = (ground-cameraPosition.y)/(d.y-.00001);
  vec3 p = cameraPosition + tFloor*d;
  bool seeFloor = d.y < 0. && tFloor > 0. &&
    abs(p.z) < wall && p.x > -23. && p.x < 26.;
  vec3 c;
  if (seeFloor) {
    float broad = noise(p.xz*2.8)*.45+noise(p.xz*11.)*.35+noise(p.xz*53.)*.2;
    vec2 joint = abs(mod(p.xz+1.2,2.4)-1.2);
    float seam = max(band(joint.x-1.2,.014),band(joint.y-1.2,.014));
    vec3 reflected = reflect(d,vec3(0.,1.,0.));
    vec3 roughRay=normalize(reflected+vec3(.016*(broad-.45),.018,.043*(broad-.5)));
    vec3 mirror = room(p+vec3(0,.017,0),roughRay,true);
    float fresnel = .24+.63*pow(1.-abs(d.y),3.);
    c = vec3(.017,.022,.029)*(.65+.8*broad)*(1.-seam*.65);
    c += mirror*fresnel*(.42+.58*broad);
    vec2 q = p.xz-vec2(2.,0.);
    float hot = smoothstep(.08,.8,theme);
    vec3 light = mix(vec3(.025,.46,.92),vec3(.81,.29,.052),hot);
    c += light*exp(-dot(q*vec2(.45,.76),q*vec2(.45,.76)))*(.13+.16*broad);
    c += light*band(length(q)-1.7,.031)*.27*(1.-hot);
    c += light*band(length(q)-2.02,.011)*.095*(1.-hot);
    if (laserOn > .01) {
      float lane = exp(-abs(p.x-laserX)*3.9)*exp(-pow((p.z+1.5)*.26,2.));
      c += vec3(1.,.36,.045)*lane*(.18+.34*broad)*laserOn;
    }
    if (panelRun>.5) {
      float lane=max(exp(-abs(p.z-2.19)*9.),exp(-abs(p.z+2.19)*9.));
      float repeatEdge=band(fract((p.x+13.5)/1.37+.5)-.5,.021);
      c += vec3(1.,.62,.28)*(.32*lane+.20*repeatEdge*exp(-abs(p.z)*.63));
      float path = exp(-abs(p.z+.12)*.47)*exp(-abs(p.x-20.)*.075);
      c += vec3(1.,.62,.27)*path*.28;
      c += vec3(.07,.14,.41)*exp(-abs(p.z-2.8)*.63)*.27;
    }
  } else {
    c = room(cameraPosition,d,false);
  }
  vec3 shaftCenter = mix(vec3(1.8,2.,-3.9),vec3(5.2,1.45,-4.1),smoothstep(.13,.85,theme));
  float distanceToLight = max(0.,dot(shaftCenter-cameraPosition,d));
  float lightRadius = length(shaftCenter-cameraPosition-d*distanceToLight);
  vec3 fogColor = mix(vec3(.036,.16,.34),vec3(.31,.10,.024),smoothstep(.15,.84,theme));
  c += fogColor * exp(-lightRadius*lightRadius*.18)*smoothstep(.6,5.,distanceToLight)*.22;
  c = 1.-exp(-c*1.75);
  c *= .97 + .03*noise(gl_FragCoord.xy*.13+moment*.03);
  gl_FragColor = vec4(c,1.);
}
`;

export function makeEnvironment(radius) {
  const uniforms = {
    moment: {value:0}, theme:{value:0}, laserX:{value:0}, laserOn:{value:0}, panelRun:{value:0},
  };
  const mesh=new T.Mesh(new T.SphereGeometry(radius,24,16),new T.ShaderMaterial({
    uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.BackSide,depthWrite:false,
  }));
  mesh.renderOrder=-100;
  return {mesh,uniforms};
}
