/* tiles/cubicBores */
var a=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new a({name:"Cubic Bores",func:"cubicBores",namespace:"tiles",description:"Three intersecting bores carve windows in an endless block of speckled granite. Move through a line of green-lit chambers.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"tunnel width",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileCubicBores",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

cubicBores().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var r={tileCubicBores:{glsl:`#version 300 es
precision highp float;
precision highp int;

uniform vec2 fullResolution;
uniform vec2 tileOffset;
uniform float time;
uniform float zoom;
uniform float angle;
uniform float phase;
uniform float shape;
uniform float relief;
uniform float motion;
uniform float hue;
out vec4 fragColor;

const float TAU = 6.28318530718;

float px() {
    return 2.0 / (fullResolution.y * zoom);
}

vec2 rot(vec2 p, float a) {
    return cos(a) * p + sin(a) * vec2(-p.y, p.x);
}

float cell(float x) {
    return fract(x + 0.5) - 0.5;
}

float hash21(ivec2 id) {
    uint x = uint(id.x) * 1597334677u + uint(id.y) * 3812015801u;
    x = (x ^ (x >> 16u)) * 2246822519u;
    x = (x ^ (x >> 13u)) * 3266489917u;
    return float((x ^ (x >> 16u)) & 16777215u) / 16777216.0;
}

float noise2(vec2 p) {
    ivec2 a = ivec2(floor(p));
    vec2 f = fract(p);
    vec2 u = f * f * (vec2(3.0) - 2.0 * f);
    float b = mix(hash21(a), hash21(a + ivec2(1, 0)), u.x);
    float c = mix(hash21(a + ivec2(0, 1)), hash21(a + ivec2(1)), u.x);
    return mix(b, c, u.y);
}

float fbm(vec2 p) {
    vec2 q = p;
    float value = 0.0;
    float scale = 0.5333333;
    for (int i = 0; i < 4; i++) {
        value += scale * noise2(q);
        q = vec2(q.x * 1.72 - q.y * 1.13, q.x * 1.13 + q.y * 1.72) + vec2(8.4, 4.6);
        scale *= 0.5;
    }
    return value;
}

float box2(vec2 p, vec2 b) {
    vec2 q = abs(p) - b;
    return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0);
}

float bell(float x) {
    return 1.0 / (1.0 + x * x);
}

float pulse(float a) {
    return 0.5 + 0.5 * cos(a);
}

float aa(float dist, float width) {
    float w = max(0.000001, width);
    return 1.0 - smoothstep(-w, w, dist);
}

// A zero motion setting holds the default animation at the selected phase.
float travelAmount() {
    if (motion == 0.0) { return 0.72; }
    return motion;
}

vec3 lacquer(float h) {
    vec3 a = vec3(0.5) + 0.5 * cos(TAU * (vec3(h) + vec3(0.0, -0.33333, 0.33333)));
    return a * a + vec3(0.022, 0.012, 0.031);
}

float crest(float x) {
    float a = clamp(x, 0.0, 1.0);
    float b = a * a;
    return b * b * b;
}

float stripe(float x, float softness) {
    return bell(cell(x) / softness);
}

vec3 repeatBox(vec3 p) {
    return fract(p + vec3(0.5)) - vec3(0.5);
}

float middlePlane(vec3 v) {
    return max(min(v.x, v.y), min(max(v.x, v.y), v.z));
}

vec3 deepSea(vec3 d, float t, float h) {
    vec2 uv = vec2(d.x + d.y * 0.49, d.y);
    float ray = fbm(uv * vec2(8.61, 1.06) + vec2(cos(t), sin(t)));
    float fall = smoothstep(-0.63, 0.83, d.y);
    return lacquer(h + 0.1) * (0.043 + 0.13 * ray) + lacquer(h) * (0.11 + 1.81 * ray * ray) * fall;
}

vec3 sparks(vec2 p, float t, float h) {
    vec2 cellP = p + vec2(sin(t) * 0.57, 0.36 * cos(2.0 * t));
    vec2 id = floor(cellP);
    float z = hash21(ivec2(floor(id + vec2(7.1, 31.3))));
    vec2 seed = vec2(hash21(ivec2(floor(id))), hash21(ivec2(floor(id + vec2(6.0, 27.0)))));
    vec2 u = fract(cellP) - vec2(0.21) - 0.58 * seed;
    float d = length(u);
    float pulseLight = 0.18 + 1.43 * crest(cos(seed.x * TAU + t * 3.0));
    float glint = bell(d * 47.0) + 0.47 * bell(d * 21.0);
    float star = bell(u.x * 92.0) + bell(u.y * 92.0);
    return (lacquer(h + 0.18 * seed.y) + vec3(0.43)) * (glint + 0.21 * star) * z * z * pulseLight * aa(d - 0.14, 0.058);
}

vec3 lensRay(vec2 p, float lens, vec3 forward) {
    vec3 w = normalize(forward);
    vec3 u = normalize(cross(w, vec3(0.0, 1.0, 0.0)));
    return normalize(u * p.x + cross(u, w) * p.y + lens * w);
}

float tileField(vec3 point, float t) {
    vec3 q = repeatBox(point / 2.1) * 2.1;
    vec3 a = q * q;
    float radius = 0.479 + 0.387 * shape;
    float d = sqrt(min(a.x + a.y, min(a.x + a.z, a.y + a.z)));
    return radius + 0.061 * cos(TAU * 3.0 * point.z / 2.1 - 2.0 * t) - d;
}

vec3 pattern(vec2 p, float t) {
    float swing = travelAmount() * sin(t);
    float sway = travelAmount() * cos(t);
    vec2 film = rot(p, t + 0.47 * sway);
    vec3 ro = vec3(0.21 * swing, 0.17 * sway, 0.3 - 8.4 * t / TAU);
    vec3 forward = vec3(-0.41 * swing, 0.36 * sway, -1.0);
    vec3 rd = lensRay(film, 1.187, forward);
    vec3 sun = normalize(vec3(-0.67, 0.148, 0.56));
    float tone = 0.27;
    vec3 sky = 0.64 * (deepSea(rd, t, 0.321) + vec3(0.084, 0.31, 0.21) * bell(4.1 * length(rd.xy)));
    float travel = 0.013;
    float epsilon = 0.001;
    float closest = 2.0;
    float volume = 0.0;
    float distanceToTile = 1.0;
    for (int i = 0; i < 55; i++) {
        distanceToTile = tileField(ro + rd * travel, t);
        epsilon = max(0.00074, 0.467 * px() * travel / 1.187);
        closest = min(closest, distanceToTile / epsilon);
        if (i == 54 || distanceToTile <= epsilon || travel > 13.0) { break; }
        float d = distanceToTile * 11.0;
        volume += d * bell(d) / (1.0 + 0.15 * travel * travel);
        travel += distanceToTile * 0.78;
    }
    vec3 col = sky;
    if (distanceToTile < 1.43 * epsilon && travel < 13.0) {
        vec3 pos = ro + rd * travel;
        vec2 e = vec2(1.0, -1.0) * clamp(epsilon * 1.27, 0.0011, 0.014);
        vec3 g = e.xyy * tileField(pos + e.xyy, t) + e.yyx * tileField(pos + e.yyx, t)
            + e.yxy * tileField(pos + e.yxy, t) + e.xxx * tileField(pos + e.xxx, t);
        vec3 n = g / max(length(g), 0.000001);
        vec3 mirror = reflect(rd, n);
        float facing = max(0.0, dot(-rd, n));
        float rim = 1.0 - min(facing, 1.0);
        float footprint = travel * px() / 1.187;
        float detail = 1.0 - smoothstep(0.012, 0.051, footprint);
        // Compensate for conservative field scaling on unobstructed faces.
        float slope = clamp(length(g) / (4.0 * e.x), 0.46, 1.0);
        float contact = clamp((0.62 * tileField(pos + 0.062 * n, t) / 0.062
            + 0.38 * tileField(pos + 0.179 * n, t) / 0.179) / slope, 0.0, 1.0);
        float vis = min(tileField(pos + 0.048 * n + 0.154 * sun, t) * 8.0,
            tileField(pos + 0.074 * n + 0.41 * sun, t) * 4.8);
        // Sample the short occluders nearest a seam before the distant key.
        float k0 = tileField(pos + n * 0.016 + 0.071 * sun, t);
        float k1 = tileField(pos + n * 0.051 + 0.264 * sun, t);
        vis = min(vis, min(21.0 * k0, 7.1 * k1));
        float diffuse = max(0.0, dot(sun, n));
        float key = diffuse * (0.21 + 0.79 * clamp(vis, 0.0, 1.0));
        float fill = max(0.0, dot(n, vec3(-0.47, 0.37, 0.79)));
        float highlight = crest(dot(sun, mirror));
        vec2 panel = rot(mirror.xy, 0.33 * sway + 1.73 * tone);
        float strip = panel.y + 0.127 * panel.x - 0.21 * sin(2.0 * t) - 0.219 * mirror.z;
        float reflection = bell(23.0 * strip) + 0.41 * bell(44.0 * (strip + 0.087)) + 0.37 * bell(16.0 * (mirror.x + 0.36));
        vec2 pane = vec2(panel.x - 0.46 * swing, panel.y - 0.37);
        float trimD = box2(pane, vec2(0.44, 0.132));
        float frameLight = bell(57.0 * trimD) + 0.49 * aa(trimD, 0.018) * stripe(pane.x * 6.0, 0.162);
        float reflectedRoom = tileField(pos + 0.046 * n + 0.186 * mirror, t);
        float openRay = smoothstep(0.0, 0.13, reflectedRoom);
        reflection *= 0.32 + 0.68 * openRay;
        vec3 base = lacquer(tone);
        vec3 lit = vec3(0.0);
        float gloss = 0.69;
        vec3 q = repeatBox(pos / 2.1);
        vec2 veins = vec2(q.x + 0.74 * q.y, q.z + 0.64 * q.x);
        float fine = 1.0 - smoothstep(0.004, 0.024, footprint);
        float grain = mix(0.49, noise2(veins * 87.0), fine);
        float marble = noise2(veins * 8.73);
        float scar = stripe(4.13 * marble + 0.21 * grain, 0.049);
        float portal = bell(147.0 * (abs(q.z) - 0.411)) + 0.49 * bell(137.0 * (abs(q.z) - 0.372));
        // Brass collars run around the full circumference of the bore.
        float turn = atan(q.y, q.x + 0.00001) / TAU;
        float bezel = abs(abs(q.z) - 0.391);
        float brass = aa(bezel - 0.019, 0.29 * footprint);
        float dial = stripe(48.0 * turn, 0.083);
        float bolts = bell(11.0 * length(vec2(cell(16.0 * turn), 29.0 * bezel)));
        float chase = pulse(TAU * pos.z / 4.2 + 3.0 * t);
        base = vec3(0.149, 0.191, 0.147) * (0.37 + 0.73 * grain + 0.41 * scar);
        base = mix(base * vec3(0.39, 0.69, 0.83), vec3(0.83, 0.47, 0.12) * (1.0 - 0.77 * dial * detail), brass);
        gloss = 0.17 + 0.37 * marble + 0.43 * brass;
        lit = vec3(0.35, 0.89, 0.091) * (0.16 + 1.24 * chase) * (portal + 0.074 * scar);
        lit += vec3(1.57, 0.83, 0.34) * detail * (bolts + brass * dial * crest(cos(TAU * turn * 4.0 - 2.0 * t)));
        vec3 dists = abs(q);
        float crossing = bell(112.0 * (middlePlane(dists) - max(dists.x, max(dists.y, dists.z))));
        lit += vec3(0.023, 0.42, 0.51) * crossing * (0.39 + 0.71 * chase);
        lit += vec3(0.026, 0.29, 0.31) * rim * marble;
        float shade = mix(0.49, 0.043 + 1.41 * key + 0.29 * fill, relief);
        float shine = relief * gloss * (1.58 * highlight * highlight + (0.34 + 1.23 * rim) * reflection);
        vec3 surface = base * shade + (vec3(0.53) + 0.62 * base) * shine;
        surface += (vec3(0.41) + lacquer(tone + 0.143)) * frameLight * (0.31 + 0.68 * openRay) * relief * gloss * detail;
        surface += lacquer(tone + 0.22) * gloss * relief * rim * rim * (0.39 + 0.74 * fill);
        // A cool bounce on the reverse faces separates overlapping layers.
        float back = max(0.0, dot(n, -sun));
        surface += relief * (0.026 + 0.26 * back) * lacquer(tone - 0.37) * (base + vec3(0.17));
        surface *= 1.0 - relief * 0.83 * (1.0 - contact);
        surface += lit * (0.61 + 0.58 * relief);
        float grazing = 1.0 - smoothstep(0.0, 0.17, facing);
        float edgeFade = 1.0 - smoothstep(1.0 - 0.48 * grazing, 1.43, distanceToTile / epsilon);
        float veil = exp(-0.46 * 0.084 * travel);
        vec3 haze = mix(sky * 0.28, sky, smoothstep(0.42, 0.86, 1.0 - veil));
        col = mix(sky, mix(haze, surface, veil), edgeFade * (1.0 - smoothstep(0.77 * 13.0, 13.0, travel)));
    }
    col += lacquer(tone + 0.09) * 0.037 * (0.041 * volume + 0.11 * bell(closest));

    col += 0.38 * sparks(film * 6.1, t, tone + 0.178);
    vec3 mapped = clamp(vec3(1.0) - exp(-1.18 * max(col, vec3(0.0))), vec3(0.0), vec3(1.0));
    return sqrt(mapped) * (vec3(0.67) + 0.4 * smoothstep(vec3(0.014), vec3(0.63), mapped));
}

void main() {
    vec2 p = (2.0 * (gl_FragCoord.xy + tileOffset) - fullResolution) / (fullResolution.y * zoom);
    float t = TAU * fract(time + phase);
    if (motion == 0.0) { t = TAU * fract(phase); }
    vec3 color = pattern(rot(p, -angle * TAU), t);
    // Rotate chroma around the neutral axis without changing the grays.
    vec3 axis = vec3(0.57735026919);
    float a = TAU * hue;
    vec3 shifted = color * cos(a) + cross(axis, color) * sin(a) + axis * dot(axis, color) * (1.0 - cos(a));
    fragColor = vec4(clamp(shifted, vec3(0.0), vec3(1.0)), 1.0);
}
`,wgsl:`@group(0) @binding(0) var<uniform> fullResolution: vec2f;
@group(0) @binding(1) var<uniform> time: f32;
@group(0) @binding(2) var<uniform> zoom: f32;
@group(0) @binding(3) var<uniform> angle: f32;
@group(0) @binding(4) var<uniform> phase: f32;
@group(0) @binding(5) var<uniform> shape: f32;
@group(0) @binding(6) var<uniform> relief: f32;
@group(0) @binding(7) var<uniform> motion: f32;
@group(0) @binding(8) var<uniform> hue: f32;
@group(0) @binding(9) var<uniform> tileOffset: vec2f;

const TAU: f32 = 6.28318530718;

fn px() -> f32 {
    return 2.0 / (fullResolution.y * zoom);
}

fn rot(p: vec2f, a: f32) -> vec2f {
    return cos(a) * p + sin(a) * vec2f(-p.y, p.x);
}

fn cell(x: f32) -> f32 {
    return fract(x + 0.5) - 0.5;
}

fn hash21(id: vec2i) -> f32 {
    var x: u32 = u32(id.x) * 1597334677u + u32(id.y) * 3812015801u;
    x = (x ^ (x >> 16u)) * 2246822519u;
    x = (x ^ (x >> 13u)) * 3266489917u;
    return f32((x ^ (x >> 16u)) & 16777215u) / 16777216.0;
}

fn noise2(p: vec2f) -> f32 {
    let a = vec2i(floor(p));
    var f: vec2f = fract(p);
    var u: vec2f = f * f * (vec2f(3.0) - 2.0 * f);
    var b: f32 = mix(hash21(a), hash21(a + vec2i(1, 0)), u.x);
    var c: f32 = mix(hash21(a + vec2i(0, 1)), hash21(a + vec2i(1)), u.x);
    return mix(b, c, u.y);
}

fn fbm(p: vec2f) -> f32 {
    var q: vec2f = p;
    var value: f32 = 0.0;
    var scale: f32 = 0.5333333;
    for (var i: i32 = 0; i < 4; i++) {
        value += scale * noise2(q);
        q = vec2f(q.x * 1.72 - q.y * 1.13, q.x * 1.13 + q.y * 1.72) + vec2f(8.4, 4.6);
        scale *= 0.5;
    }
    return value;
}

fn box2(p: vec2f, b: vec2f) -> f32 {
    var q: vec2f = abs(p) - b;
    return length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0);
}

fn bell(x: f32) -> f32 {
    return 1.0 / (1.0 + x * x);
}

fn pulse(a: f32) -> f32 {
    return 0.5 + 0.5 * cos(a);
}

fn aa(dist: f32, width: f32) -> f32 {
    var w: f32 = max(0.000001, width);
    return 1.0 - smoothstep(-w, w, dist);
}

// A zero motion setting holds the default animation at the selected phase.
fn travelAmount() -> f32 {
    if (motion == 0.0) { return 0.72; }
    return motion;
}

fn lacquer(h: f32) -> vec3f {
    var a: vec3f = vec3f(0.5) + 0.5 * cos(TAU * (vec3f(h) + vec3f(0.0, -0.33333, 0.33333)));
    return a * a + vec3f(0.022, 0.012, 0.031);
}

fn crest(x: f32) -> f32 {
    var a: f32 = clamp(x, 0.0, 1.0);
    var b: f32 = a * a;
    return b * b * b;
}

fn stripe(x: f32, softness: f32) -> f32 {
    return bell(cell(x) / softness);
}

fn repeatBox(p: vec3f) -> vec3f {
    return fract(p + vec3f(0.5)) - vec3f(0.5);
}

fn middlePlane(v: vec3f) -> f32 {
    return max(min(v.x, v.y), min(max(v.x, v.y), v.z));
}

fn deepSea(d: vec3f, t: f32, h: f32) -> vec3f {
    var uv: vec2f = vec2f(d.x + d.y * 0.49, d.y);
    var ray: f32 = fbm(uv * vec2f(8.61, 1.06) + vec2f(cos(t), sin(t)));
    var fall: f32 = smoothstep(-0.63, 0.83, d.y);
    return lacquer(h + 0.1) * (0.043 + 0.13 * ray) + lacquer(h) * (0.11 + 1.81 * ray * ray) * fall;
}

fn sparks(p: vec2f, t: f32, h: f32) -> vec3f {
    var cellP: vec2f = p + vec2f(sin(t) * 0.57, 0.36 * cos(2.0 * t));
    var id: vec2f = floor(cellP);
    var z: f32 = hash21(vec2i(floor(id + vec2f(7.1, 31.3))));
    var seed: vec2f = vec2f(hash21(vec2i(floor(id))), hash21(vec2i(floor(id + vec2f(6.0, 27.0)))));
    var u: vec2f = fract(cellP) - vec2f(0.21) - 0.58 * seed;
    var d: f32 = length(u);
    var pulseLight: f32 = 0.18 + 1.43 * crest(cos(seed.x * TAU + t * 3.0));
    var glint: f32 = bell(d * 47.0) + 0.47 * bell(d * 21.0);
    var star: f32 = bell(u.x * 92.0) + bell(u.y * 92.0);
    return (lacquer(h + 0.18 * seed.y) + vec3f(0.43)) * (glint + 0.21 * star) * z * z * pulseLight * aa(d - 0.14, 0.058);
}

fn lensRay(p: vec2f, lens: f32, forward: vec3f) -> vec3f {
    var w: vec3f = normalize(forward);
    var u: vec3f = normalize(cross(w, vec3f(0.0, 1.0, 0.0)));
    return normalize(u * p.x + cross(u, w) * p.y + lens * w);
}

fn tileField(point: vec3f, t: f32) -> f32 {
    var q: vec3f = repeatBox(point / 2.1) * 2.1;
    var a: vec3f = q * q;
    var radius: f32 = 0.479 + 0.387 * shape;
    var d: f32 = sqrt(min(a.x + a.y, min(a.x + a.z, a.y + a.z)));
    return radius + 0.061 * cos(TAU * 3.0 * point.z / 2.1 - 2.0 * t) - d;
}

fn pattern(p: vec2f, t: f32) -> vec3f {
    var swing: f32 = travelAmount() * sin(t);
    var sway: f32 = travelAmount() * cos(t);
    var film: vec2f = rot(p, t + 0.47 * sway);
    var ro: vec3f = vec3f(0.21 * swing, 0.17 * sway, 0.3 - 8.4 * t / TAU);
    var forward: vec3f = vec3f(-0.41 * swing, 0.36 * sway, -1.0);
    var rd: vec3f = lensRay(film, 1.187, forward);
    var sun: vec3f = normalize(vec3f(-0.67, 0.148, 0.56));
    var tone: f32 = 0.27;
    var sky: vec3f = 0.64 * (deepSea(rd, t, 0.321) + vec3f(0.084, 0.31, 0.21) * bell(4.1 * length(rd.xy)));
    var travel: f32 = 0.013;
    var epsilon: f32 = 0.001;
    var closest: f32 = 2.0;
    var volume: f32 = 0.0;
    var distanceToTile: f32 = 1.0;
    for (var i: i32 = 0; i < 55; i++) {
        distanceToTile = tileField(ro + rd * travel, t);
        epsilon = max(0.00074, 0.467 * px() * travel / 1.187);
        closest = min(closest, distanceToTile / epsilon);
        if (i == 54 || distanceToTile <= epsilon || travel > 13.0) { break; }
        var d: f32 = distanceToTile * 11.0;
        volume += d * bell(d) / (1.0 + 0.15 * travel * travel);
        travel += distanceToTile * 0.78;
    }
    var col: vec3f = sky;
    if (distanceToTile < 1.43 * epsilon && travel < 13.0) {
        var pos: vec3f = ro + rd * travel;
        var e: vec2f = vec2f(1.0, -1.0) * clamp(epsilon * 1.27, 0.0011, 0.014);
        var g: vec3f = e.xyy * tileField(pos + e.xyy, t) + e.yyx * tileField(pos + e.yyx, t)
            + e.yxy * tileField(pos + e.yxy, t) + e.xxx * tileField(pos + e.xxx, t);
        var n: vec3f = g / max(length(g), 0.000001);
        var mirror: vec3f = reflect(rd, n);
        var facing: f32 = max(0.0, dot(-rd, n));
        var rim: f32 = 1.0 - min(facing, 1.0);
        var footprint: f32 = travel * px() / 1.187;
        var detail: f32 = 1.0 - smoothstep(0.012, 0.051, footprint);
        // Compensate for conservative field scaling on unobstructed faces.
        var slope: f32 = clamp(length(g) / (4.0 * e.x), 0.46, 1.0);
        var contact: f32 = clamp((0.62 * tileField(pos + 0.062 * n, t) / 0.062
            + 0.38 * tileField(pos + 0.179 * n, t) / 0.179) / slope, 0.0, 1.0);
        var vis: f32 = min(tileField(pos + 0.048 * n + 0.154 * sun, t) * 8.0,
            tileField(pos + 0.074 * n + 0.41 * sun, t) * 4.8);
        // Sample the short occluders nearest a seam before the distant key.
        var k0: f32 = tileField(pos + n * 0.016 + 0.071 * sun, t);
        var k1: f32 = tileField(pos + n * 0.051 + 0.264 * sun, t);
        vis = min(vis, min(21.0 * k0, 7.1 * k1));
        var diffuse: f32 = max(0.0, dot(sun, n));
        var key: f32 = diffuse * (0.21 + 0.79 * clamp(vis, 0.0, 1.0));
        var fill: f32 = max(0.0, dot(n, vec3f(-0.47, 0.37, 0.79)));
        var highlight: f32 = crest(dot(sun, mirror));
        var panel: vec2f = rot(mirror.xy, 0.33 * sway + 1.73 * tone);
        var strip: f32 = panel.y + 0.127 * panel.x - 0.21 * sin(2.0 * t) - 0.219 * mirror.z;
        var reflection: f32 = bell(23.0 * strip) + 0.41 * bell(44.0 * (strip + 0.087)) + 0.37 * bell(16.0 * (mirror.x + 0.36));
        var pane: vec2f = vec2f(panel.x - 0.46 * swing, panel.y - 0.37);
        var trimD: f32 = box2(pane, vec2f(0.44, 0.132));
        var frameLight: f32 = bell(57.0 * trimD) + 0.49 * aa(trimD, 0.018) * stripe(pane.x * 6.0, 0.162);
        var reflectedRoom: f32 = tileField(pos + 0.046 * n + 0.186 * mirror, t);
        var openRay: f32 = smoothstep(0.0, 0.13, reflectedRoom);
        reflection *= 0.32 + 0.68 * openRay;
        var base: vec3f = lacquer(tone);
        var lit: vec3f = vec3f(0.0);
        var gloss: f32 = 0.69;
        var q: vec3f = repeatBox(pos / 2.1);
        var veins: vec2f = vec2f(q.x + 0.74 * q.y, q.z + 0.64 * q.x);
        var fine: f32 = 1.0 - smoothstep(0.004, 0.024, footprint);
        var grain: f32 = mix(0.49, noise2(veins * 87.0), fine);
        var marble: f32 = noise2(veins * 8.73);
        var scar: f32 = stripe(4.13 * marble + 0.21 * grain, 0.049);
        var portal: f32 = bell(147.0 * (abs(q.z) - 0.411)) + 0.49 * bell(137.0 * (abs(q.z) - 0.372));
        // Brass collars run around the full circumference of the bore.
        var turn: f32 = atan2(q.y, q.x + 0.00001) / TAU;
        var bezel: f32 = abs(abs(q.z) - 0.391);
        var brass: f32 = aa(bezel - 0.019, 0.29 * footprint);
        var dial: f32 = stripe(48.0 * turn, 0.083);
        var bolts: f32 = bell(11.0 * length(vec2f(cell(16.0 * turn), 29.0 * bezel)));
        var chase: f32 = pulse(TAU * pos.z / 4.2 + 3.0 * t);
        base = vec3f(0.149, 0.191, 0.147) * (0.37 + 0.73 * grain + 0.41 * scar);
        base = mix(base * vec3f(0.39, 0.69, 0.83), vec3f(0.83, 0.47, 0.12) * (1.0 - 0.77 * dial * detail), brass);
        gloss = 0.17 + 0.37 * marble + 0.43 * brass;
        lit = vec3f(0.35, 0.89, 0.091) * (0.16 + 1.24 * chase) * (portal + 0.074 * scar);
        lit += vec3f(1.57, 0.83, 0.34) * detail * (bolts + brass * dial * crest(cos(TAU * turn * 4.0 - 2.0 * t)));
        var dists: vec3f = abs(q);
        var crossing: f32 = bell(112.0 * (middlePlane(dists) - max(dists.x, max(dists.y, dists.z))));
        lit += vec3f(0.023, 0.42, 0.51) * crossing * (0.39 + 0.71 * chase);
        lit += vec3f(0.026, 0.29, 0.31) * rim * marble;
        var shade: f32 = mix(0.49, 0.043 + 1.41 * key + 0.29 * fill, relief);
        var shine: f32 = relief * gloss * (1.58 * highlight * highlight + (0.34 + 1.23 * rim) * reflection);
        var surface: vec3f = base * shade + (vec3f(0.53) + 0.62 * base) * shine;
        surface += (vec3f(0.41) + lacquer(tone + 0.143)) * frameLight * (0.31 + 0.68 * openRay) * relief * gloss * detail;
        surface += lacquer(tone + 0.22) * gloss * relief * rim * rim * (0.39 + 0.74 * fill);
        // A cool bounce on the reverse faces separates overlapping layers.
        var back: f32 = max(0.0, dot(n, -sun));
        surface += relief * (0.026 + 0.26 * back) * lacquer(tone - 0.37) * (base + vec3f(0.17));
        surface *= 1.0 - relief * 0.83 * (1.0 - contact);
        surface += lit * (0.61 + 0.58 * relief);
        var grazing: f32 = 1.0 - smoothstep(0.0, 0.17, facing);
        var edgeFade: f32 = 1.0 - smoothstep(1.0 - 0.48 * grazing, 1.43, distanceToTile / epsilon);
        var veil: f32 = exp(-0.46 * 0.084 * travel);
        var haze: vec3f = mix(sky * 0.28, sky, smoothstep(0.42, 0.86, 1.0 - veil));
        col = mix(sky, mix(haze, surface, veil), edgeFade * (1.0 - smoothstep(0.77 * 13.0, 13.0, travel)));
    }
    col += lacquer(tone + 0.09) * 0.037 * (0.041 * volume + 0.11 * bell(closest));

    col += 0.38 * sparks(film * 6.1, t, tone + 0.178);
    var mapped: vec3f = clamp(vec3f(1.0) - exp(-1.18 * max(col, vec3f(0.0))), vec3f(0.0), vec3f(1.0));
    return sqrt(mapped) * (vec3f(0.67) + 0.4 * smoothstep(vec3f(0.014), vec3f(0.63), mapped));
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * (position.xy + tileOffset) - fullResolution) / (fullResolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    if (motion == 0.0) { t = TAU * fract(phase); }
    var color: vec3f = pattern(rot(p, -angle * TAU), t);
    // Rotate chroma around the neutral axis without changing the grays.
    var axis: vec3f = vec3f(0.57735026919);
    var a: f32 = TAU * hue;
    var shifted: vec3f = color * cos(a) + cross(axis, color) * sin(a) + axis * dot(axis, color) * (1.0 - cos(a));
    return vec4f(clamp(shifted, vec3f(0.0), vec3f(1.0)), 1.0);
}
`}},i=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[o,n]of Object.entries(r))t.shaders[o]={...n}}t&&i&&(t.help=i);var v="tiles/cubicBores",u="tiles",p="cubicBores",d=t;export{d as default,v as effectId,p as effectName,i as help,u as namespace};
