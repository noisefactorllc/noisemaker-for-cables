/* render/renderLandscape3d */
var t=class{constructor(e={}){this.state={},this.uniforms={},e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(e){return this._configOnUpdate?this._configOnUpdate.call(this,e):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(e){return this._configAsyncInit?this._configAsyncInit.call(this,e):Promise.resolve()}};var n=new t({name:"Render Landscape 3D",namespace:"render",func:"renderLandscape3d",tags:["3d"],description:"Isometric and perspective voxel renderer with face lighting",textures:{screenGeoBuffer:{width:"screen",height:"screen",format:"rgba16f"}},globals:{volumeSize:{type:"int",default:64,uniform:"volumeSize",ui:{label:"volume size",control:!1}},threshold:{type:"float",default:.5,min:0,max:1,uniform:"threshold",ui:{label:"density threshold",control:!1}},densitySource:{type:"int",default:0,choices:{geometry:0},ui:{label:"density source",control:!1}},zoom:{type:"float",default:1,min:.25,max:4,uniform:"zoom",ui:{label:"zoom",control:"slider"}},panX:{type:"float",default:0,min:-1,max:1,uniform:"panX",ui:{label:"pan x",control:"slider"}},panY:{type:"float",default:0,min:-1,max:1,uniform:"panY",ui:{label:"pan y",control:"slider"}},lightDirection:{type:"vec3",default:[-.4,.85,.6],uniform:"lightDirection",min:-1,max:1,ui:{label:"light direction",control:"vector3"}},ambient:{type:"float",default:.35,min:0,max:1,uniform:"ambient",ui:{label:"ambient light",control:"slider"}},diffuseIntensity:{type:"float",default:.85,min:0,max:2,uniform:"diffuseIntensity",ui:{label:"diffuse light",control:"slider"}},specularIntensity:{type:"float",default:.12,min:0,max:1,uniform:"specularIntensity",ui:{label:"specular light",control:"slider"}},bgColor:{type:"color",default:[.025,.045,.075],uniform:"bgColor",ui:{label:"background color",control:"color"}},bgAlpha:{type:"float",default:1,min:0,max:1,uniform:"bgAlpha",ui:{label:"background opacity",control:"slider"}},viewMode:{type:"int",default:1,define:"VIEW_MODE",choices:{ortho:1,perspective:2},ui:{label:"view",control:"dropdown",category:"view"}},rotateX:{type:"float",default:.3,min:0,max:6.283185,step:.01,uniform:"rotateX",ui:{label:"rotate x",control:"slider",category:"view",enabledBy:{param:"viewMode",eq:2}}},rotateY:{type:"float",default:0,min:0,max:6.283185,step:.01,uniform:"rotateY",ui:{label:"rotate y",control:"slider",category:"view",enabledBy:{param:"viewMode",eq:2}}},rotateZ:{type:"float",default:0,min:0,max:6.283185,step:.01,uniform:"rotateZ",ui:{label:"rotate z",control:"slider",category:"view",enabledBy:{param:"viewMode",eq:2}}},viewScale:{type:"float",default:.8,min:.1,max:10,step:.01,uniform:"viewScale",ui:{label:"zoom",control:!1}},posX:{type:"float",default:0,min:-50,max:50,step:.1,uniform:"posX",ui:{label:"pos x",control:"slider",category:"view",enabledBy:{param:"viewMode",eq:2}}},posY:{type:"float",default:0,min:-50,max:50,step:.1,uniform:"posY",ui:{label:"pos y",control:"slider",category:"view",enabledBy:{param:"viewMode",eq:2}}},posZ:{type:"float",default:0,min:-200,max:200,step:.1,uniform:"posZ",ui:{label:"pos z",control:"slider",category:"view",enabledBy:{param:"viewMode",eq:2}}},fieldOfView:{type:"float",default:60,min:10,max:150,step:1,uniform:"fieldOfView",ui:{label:"field of view",control:"slider",category:"view",enabledBy:{param:"viewMode",eq:2}}},filtering:{type:"int",default:1,define:"FILTERING",choices:{isosurface:0,voxel:1},ui:{label:"filtering",control:"dropdown"}}},passes:[{name:"render",program:"landscape",type:"compute",drawBuffers:2,inputs:{volumeCache:"inputTex3d",analyticalGeo:"inputGeo"},outputs:{color:"outputTex",geoOut:"screenGeoBuffer"}}],outputTex3d:"inputTex3d",outputGeo:"screenGeoBuffer",defaultProgram:`search synth, synth3d, render

noise(scaleX: 90, scaleY: 90, colorMode: mono, speed: 0).write(o1)
gradient(type: fourCorners, color1: #006e94, color2: #24e4ff, color3: #bcff46, color4: #efffff).write(o2)
heightmap3d(heightTex: read(o1), tex: read(o2)).renderLandscape3d(zoom: 1.4, panY: -0.31, viewMode: perspective, rotateX: 0.77, rotateY: 5.66, rotateZ: 5.77, posZ: -40).write(o0)
render(o0)`});var i={landscape:{glsl:`#version 300 es
precision highp float;
precision highp int;

uniform sampler2D volumeCache;
uniform sampler2D analyticalGeo;
uniform vec2 resolution;
uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform int volumeSize;
uniform float threshold;
uniform float zoom;
uniform float panX;
uniform float panY;
uniform vec3 lightDirection;
uniform float ambient;
uniform float diffuseIntensity;
uniform float specularIntensity;
uniform vec3 bgColor;
uniform float bgAlpha;
#ifndef FILTERING
#define FILTERING 1
#endif
#ifndef VIEW_MODE
#define VIEW_MODE 1
#endif
uniform float rotateX;
uniform float rotateY;
uniform float rotateZ;
uniform float viewScale;
uniform float posX;
uniform float posY;
uniform float posZ;
uniform float fieldOfView;

layout(location = 0) out vec4 fragColor;
layout(location = 1) out vec4 geoOut;

vec3 lighting(vec3 color, vec3 normal, vec3 viewDirection) {
    vec3 light = vec3(0.0, 1.0, 0.0);
    if (dot(lightDirection, lightDirection) > 0.000001) light = normalize(lightDirection);
    vec3 halfVector = light + viewDirection;
    float specular = 0.0;
    if (dot(halfVector, halfVector) > 0.000001) {
        specular = pow(max(dot(normal, normalize(halfVector)), 0.0), 32.0) * specularIntensity;
    }
    return color * (ambient + max(dot(normal, light), 0.0) * diffuseIntensity) + specular;
}

// The landscape lattice stores samples at voxel centers. Filter the 3D
// coordinates explicitly so interpolation never crosses unrelated atlas rows.
vec4 sampleAtlasTexel(sampler2D atlas, ivec3 p, bool material) {
    ivec2 coord = ivec2(p.x, p.y + p.z * volumeSize);
    vec4 value = texelFetch(atlas, coord, 0);
    if (material) {
        // Geometry defines empty samples. Volume alpha can hold unrelated data.
        float present = texelFetch(analyticalGeo, coord, 0).a > 0.0 ? 1.0 : 0.0;
        return vec4(value.rgb * present, present);
    }
    return value;
}

// Preserve constant fields exactly so flat surfaces have zero tangential gradient.
vec4 interpolateAtlas(vec4 a, vec4 b, float weight) {
    return a + (b - a) * weight;
}

struct AtlasCoords {
    ivec3 lo;
    vec3 fraction;
};

AtlasCoords atlasCoords(vec3 p) {
    vec3 texel = clamp(p - 0.5, vec3(0.0), vec3(float(volumeSize - 1)));
    return AtlasCoords(ivec3(floor(texel)), fract(texel));
}

vec4 sampleAtlasCoords(sampler2D atlas, AtlasCoords coords, bool material) {
    ivec3 lo = coords.lo;
    ivec3 hi = min(lo + 1, ivec3(volumeSize - 1));
    vec3 f = coords.fraction;
    vec4 c00 = interpolateAtlas(sampleAtlasTexel(atlas, ivec3(lo.x, lo.y, lo.z), material),
                   sampleAtlasTexel(atlas, ivec3(hi.x, lo.y, lo.z), material), f.x);
    vec4 c10 = interpolateAtlas(sampleAtlasTexel(atlas, ivec3(lo.x, hi.y, lo.z), material),
                   sampleAtlasTexel(atlas, ivec3(hi.x, hi.y, lo.z), material), f.x);
    vec4 c01 = interpolateAtlas(sampleAtlasTexel(atlas, ivec3(lo.x, lo.y, hi.z), material),
                   sampleAtlasTexel(atlas, ivec3(hi.x, lo.y, hi.z), material), f.x);
    vec4 c11 = interpolateAtlas(sampleAtlasTexel(atlas, ivec3(lo.x, hi.y, hi.z), material),
                   sampleAtlasTexel(atlas, ivec3(hi.x, hi.y, hi.z), material), f.x);
    vec4 value = interpolateAtlas(interpolateAtlas(c00, c10, f.y), interpolateAtlas(c01, c11, f.y), f.z);
    if (material && value.a > 0.0) value.rgb /= value.a;
    return value;
}

vec4 sampleAtlas(sampler2D atlas, vec3 p, bool material) {
    return sampleAtlasCoords(atlas, atlasCoords(p), material);
}

bool isSolid(AtlasCoords coords) {
    float density = sampleAtlasCoords(analyticalGeo, coords, false).a;
    return density > 0.0 && density >= threshold;
}

struct IsoHit {
    float distance;
    vec3 position;
    AtlasCoords coords;
};

IsoHit traceIsosurface(vec3 origin, vec3 direction, float start, float leave) {
    vec3 position = origin + direction * start;
    AtlasCoords coords = atlasCoords(position);
    if (isSolid(coords)) return IsoHit(start, position, coords);
    // Half-voxel steps cover the entire box, including long diagonal rays.
    float stepSize = 0.5 / length(direction);
    float previous = start;
    for (int step = 0; step < volumeSize * 4; step++) {
        float distance = min(previous + stepSize, leave);
        position = origin + direction * distance;
        coords = atlasCoords(position);
        if (isSolid(coords)) {
            float lo = previous;
            float hi = distance;
            for (int refine = 0; refine < 8; refine++) {
                float mid = (lo + hi) * 0.5;
                vec3 candidate = origin + direction * mid;
                AtlasCoords candidateCoords = atlasCoords(candidate);
                if (isSolid(candidateCoords)) {
                    hi = mid;
                    position = candidate;
                    coords = candidateCoords;
                } else lo = mid;
            }
            // Reuse the tested interpolation coordinates for material sampling.
            // Recomputing them from position can round onto the empty boundary.
            return IsoHit(hi, position, coords);
        }
        if (distance >= leave) break;
        previous = distance;
    }
    return IsoHit(-1.0, vec3(0.0), AtlasCoords(ivec3(0), vec3(0.0)));
}

vec3 isosurfaceNormal(vec3 p, vec3 fallback) {
    vec3 gradient = vec3(
        sampleAtlas(analyticalGeo, p - vec3(0.5, 0.0, 0.0), false).a - sampleAtlas(analyticalGeo, p + vec3(0.5, 0.0, 0.0), false).a,
        sampleAtlas(analyticalGeo, p - vec3(0.0, 0.5, 0.0), false).a - sampleAtlas(analyticalGeo, p + vec3(0.0, 0.5, 0.0), false).a,
        sampleAtlas(analyticalGeo, p - vec3(0.0, 0.0, 0.5), false).a - sampleAtlas(analyticalGeo, p + vec3(0.0, 0.0, 0.5), false).a);
    if (dot(gradient, gradient) > 1e-12) return normalize(gradient);
    return fallback;
}

// A voxel that stops the voxel ray. Cells outside the volume are empty.
bool voxelOccupied(ivec3 cell) {
    if (any(lessThan(cell, ivec3(0))) || any(greaterThanEqual(cell, ivec3(volumeSize)))) return false;
    float density = texelFetch(analyticalGeo, ivec2(cell.x, cell.y + cell.z * volumeSize), 0).a;
    return density > 0.0 && density >= threshold;
}

// A ray through a voxel edge crosses two boundaries at one distance and enters
// the cell beyond the edge, where two of its faces meet. Rounding decides
// whether the crossings compare equal. Where a neighboring voxel covers one of
// those faces, the rays on either side of the edge show the other one, so the
// cell shows the first face that its neighbors leave exposed. \`toward\` is the
// ray's step along each axis, and \`normal\` the face of the first crossed axis
// in y, x, z order.
vec3 exposedFace(ivec3 cell, bvec3 crossed, ivec3 toward, vec3 normal) {
    if (int(crossed.x) + int(crossed.y) + int(crossed.z) < 2) return normal;
    if (crossed.y && !voxelOccupied(cell - ivec3(0, toward.y, 0))) return vec3(0.0, -float(toward.y), 0.0);
    if (crossed.x && !voxelOccupied(cell - ivec3(toward.x, 0, 0))) return vec3(-float(toward.x), 0.0, 0.0);
    if (crossed.z && !voxelOccupied(cell - ivec3(0, 0, toward.z))) return vec3(0.0, 0.0, -float(toward.z));
    return normal;
}

#if VIEW_MODE == 2
// Inverse of the billboard renderer's X -> Y -> Z rotation.
vec3 inverseRotation(vec3 p) {
    vec3 c = cos(vec3(rotateX, rotateY, rotateZ));
    vec3 s = sin(vec3(rotateX, rotateY, rotateZ));
    p = vec3(p.x * c.z + p.y * s.z, -p.x * s.z + p.y * c.z, p.z);
    p = vec3(p.x * c.y - p.z * s.y, p.y, p.x * s.y + p.z * c.y);
    return vec3(p.x, p.y * c.x + p.z * s.x, -p.y * s.x + p.z * c.x);
}

vec3 forwardRotation(vec3 p) {
    vec3 c = cos(vec3(rotateX, rotateY, rotateZ));
    vec3 s = sin(vec3(rotateX, rotateY, rotateZ));
    p = vec3(p.x, p.y * c.x - p.z * s.x, p.y * s.x + p.z * c.x);
    p = vec3(p.x * c.y + p.z * s.y, p.y, -p.x * s.y + p.z * c.y);
    return vec3(p.x * c.z - p.y * s.z, p.x * s.z + p.y * c.z, p.z);
}

void renderPerspective(vec2 uv) {
    float size = float(volumeSize);
    float focalLength = 1.0 / tan(clamp(fieldOfView, 10.0, 150.0) * 0.00872664626);
    // The native volume spans [-40,40] in billboard world units. Position
    // follows rotation; the camera looks down -Z from (0,0,80).
    vec3 origin = (inverseRotation(vec3(-posX, -posY, 80.0 - posZ)) / 80.0 + 0.5) * size;
    vec2 framedUv = (uv + vec2(panX, panY)) / max(zoom, 0.001);
    vec3 cameraRay = vec3(framedUv * 2.0 / (focalLength * max(viewScale, 0.001)), -1.0);
    vec3 direction = inverseRotation(cameraRay) * (size / 80.0);
    vec3 nearT = vec3(-1e30);
    vec3 farT = vec3(1e30);
    vec3 delta = vec3(1e30);
    ivec3 stepDir = ivec3(0);
    for (int axis = 0; axis < 3; axis++) {
        if (abs(direction[axis]) < 1e-8) {
            if (origin[axis] < 0.0 || origin[axis] >= size) return;
        } else {
            float a = -origin[axis] / direction[axis];
            float b = (size - origin[axis]) / direction[axis];
            nearT[axis] = min(a, b);
            farT[axis] = max(a, b);
            delta[axis] = 1.0 / abs(direction[axis]);
            stepDir[axis] = direction[axis] > 0.0 ? 1 : -1;
        }
    }
    float enter = max(max(nearT.x, nearT.y), nearT.z);
    float leave = min(min(farT.x, farT.y), farT.z);
    // The ray parameter is camera depth in world units, matching billboard clipping.
    float distance = max(enter, 0.1);
    if (distance >= leave) return;
    ivec3 cell = clamp(ivec3(floor(origin + direction * distance + vec3(stepDir) * 0.0001)), ivec3(0), ivec3(volumeSize - 1));
    vec3 nextT = vec3(1e30);
    for (int axis = 0; axis < 3; axis++) {
        if (stepDir[axis] != 0) {
            float boundary = float(cell[axis]) + (stepDir[axis] > 0 ? 1.0 : 0.0);
            nextT[axis] = (boundary - origin[axis]) / direction[axis];
        }
    }
    vec3 viewDirection = normalize(-cameraRay);
    vec3 normal = normalize(-direction);
    if (enter >= 0.1) {
        normal = vec3(0.0);
        if (nearT.y >= nearT.x && nearT.y >= nearT.z) normal.y = -float(stepDir.y);
        else if (nearT.x >= nearT.z) normal.x = -float(stepDir.x);
        else normal.z = -float(stepDir.z);
    }
    // FILTERING is injected as a constant when the runtime compiles a variant.
    if (FILTERING == 0) {
        IsoHit hit = traceIsosurface(origin, direction, distance, leave);
        if (hit.distance < 0.0) return;
        vec3 p = hit.position;
        if (hit.distance > distance) normal = isosurfaceNormal(p, normal);
        vec3 worldNormal = forwardRotation(normal);
        fragColor = vec4(lighting(sampleAtlasCoords(volumeCache, hit.coords, true).rgb, worldNormal, viewDirection), 1.0);
        geoOut = vec4(worldNormal * 0.5 + 0.5, clamp(hit.distance / 320.0, 0.0, 1.0));
        return;
    }
    bvec3 crossed = bvec3(false);
    for (int step = 0; step < volumeSize * 3; step++) {
        if (any(lessThan(cell, ivec3(0))) || any(greaterThanEqual(cell, ivec3(volumeSize))) || distance >= leave) break;
        ivec2 atlas = ivec2(cell.x, cell.y + cell.z * volumeSize);
        float density = texelFetch(analyticalGeo, atlas, 0).a;
        if (density > 0.0 && density >= threshold) {
            vec3 worldNormal = forwardRotation(exposedFace(cell, crossed, stepDir, normal));
            fragColor = vec4(lighting(texelFetch(volumeCache, atlas, 0).rgb, worldNormal, viewDirection), 1.0);
            geoOut = vec4(worldNormal * 0.5 + 0.5, clamp(distance / 320.0, 0.0, 1.0));
            return;
        }
        distance = min(min(nextT.x, nextT.y), nextT.z);
        crossed = lessThanEqual(nextT, vec3(distance));
        normal = vec3(0.0);
        if (crossed.y) normal.y = -float(stepDir.y);
        else if (crossed.x) normal.x = -float(stepDir.x);
        else normal.z = -float(stepDir.z);
        cell += ivec3(crossed) * stepDir;
        nextT += vec3(crossed) * delta;
    }
}

#else
// Prevent FMA contraction and algebraic reassociation across backends.
float pin(float x) {
    float bound = 1e30 * resolution.x;
    return min(max(x, -bound), bound);
}

vec3 pin3(vec3 v) {
    vec3 bound = vec3(1e30 * resolution.x);
    return min(max(v, -bound), bound);
}

// Error of the product a * b against its rounded value p (Dekker).
float productError(float a, float b, float p) {
    float sa = pin(4097.0 * a);
    float ah = pin(sa - pin(sa - a));
    float al = a - ah;
    float sb = pin(4097.0 * b);
    float bh = pin(sb - pin(sb - b));
    float bl = b - bh;
    return pin(pin(pin(pin(ah * bh) - p) + pin(ah * bl)) + pin(al * bh)) + pin(al * bl);
}

// Correctly rounded binary32 division, matching across GLSL and WGSL backends.
float divRound(float a, float b) {
    float q = pin(a / b);
    float p = pin(q * b);
    float r = pin(pin(a - p) - productError(q, b, p));
    return pin(q + pin(r / b));
}
#endif

void main() {
    fragColor = vec4(bgColor * bgAlpha, bgAlpha);
    geoOut = vec4(0.5, 0.5, 1.0, 1.0);
    vec2 fullRes = fullResolution.x > 0.0 ? fullResolution : resolution;
#if VIEW_MODE == 2
    vec2 uv = (gl_FragCoord.xy + tileOffset - fullRes * 0.5) / fullRes.y;
    renderPerspective(uv);
#else
    float size = float(volumeSize);
    if (FILTERING == 0) {
        vec2 uv = (gl_FragCoord.xy + tileOffset - fullRes * 0.5) / fullRes.y;
        float aspect = fullRes.x / fullRes.y;
        // Fit the projected cube in either viewport orientation, with a small margin.
        float span = max(1.6329931619, 1.4142135624 / aspect) * size * 1.08 / max(zoom, 0.001);
        vec3 right = vec3(0.7071067812, 0.0, -0.7071067812);
        vec3 up = vec3(-0.4082482905, 0.8164965809, -0.4082482905);
        vec3 origin = vec3(size * 2.5) + right * (uv.x + panX) * span + up * (uv.y + panY) * span;

        // The fixed isometric ray is (-1,-1,-1). Keeping it unnormalized gives unit DDA steps.
        vec3 nearT = origin - size;
        float enter = max(max(nearT.x, nearT.y), nearT.z);
        float leave = min(min(origin.x, origin.y), origin.z);
        if (enter >= leave) return;
        float distance = max(enter, 0.0);
        vec3 normal = vec3(0.0, 0.0, 1.0);
        if (nearT.y >= nearT.x && nearT.y >= nearT.z) normal = vec3(0.0, 1.0, 0.0);
        else if (nearT.x >= nearT.z) normal = vec3(1.0, 0.0, 0.0);
        IsoHit hit = traceIsosurface(origin, vec3(-1.0), distance, leave);
        if (hit.distance < 0.0) return;
        vec3 p = hit.position;
        if (hit.distance > distance) normal = isosurfaceNormal(p, normal);
        fragColor = vec4(lighting(sampleAtlasCoords(volumeCache, hit.coords, true).rgb, normal, vec3(0.5773502692)), 1.0);
        geoOut = vec4(normal * 0.5 + 0.5, clamp(hit.distance / (size * 4.0), 0.0, 1.0));
        return;
    }

    // Pin isometric voxel ray setup and constants to exact binary32 values so
    // edge-grazing DDA rays evaluate identically across shader compilers and
    // GPU backends.
    float fitHeight = uintBitsToFloat(0x3fd105ecu);
    float fitWidth = uintBitsToFloat(0x3fb504f3u);
    float margin = uintBitsToFloat(0x3f8a3d71u);
    float minZoom = uintBitsToFloat(0x3a83126fu);
    float rightAxis = uintBitsToFloat(0x3f3504f3u);
    float upXZ = uintBitsToFloat(0xbed105ecu);
    float upY = uintBitsToFloat(0x3f5105ecu);
    float eps = uintBitsToFloat(0x38d1b717u);
    vec3 isoRight = vec3(rightAxis, 0.0, -rightAxis);
    vec3 isoUp = vec3(upXZ, upY, upXZ);
    vec2 coord = gl_FragCoord.xy;
    float ux = divRound(pin(pin(coord.x + tileOffset.x) - pin(fullRes.x * 0.5)), fullRes.y);
    float uy = divRound(pin(pin(coord.y + tileOffset.y) - pin(fullRes.y * 0.5)), fullRes.y);
    float aspect = divRound(fullRes.x, fullRes.y);
    // Fit the projected cube in either viewport orientation, with a small margin.
    float baseFit = max(fitHeight, divRound(fitWidth, aspect));
    float span = divRound(pin(pin(baseFit * size) * margin), max(zoom, minZoom));
    float px = pin(ux + panX);
    float py = pin(uy + panY);
    vec3 baseOrigin = vec3(pin(size * 2.5));
    vec3 rightOffset = pin3(pin3(isoRight * px) * span);
    vec3 upOffset = pin3(pin3(isoUp * py) * span);
    vec3 origin = pin3(pin3(baseOrigin + rightOffset) + upOffset);

    // The fixed isometric ray is (-1,-1,-1). Keeping it unnormalized gives unit DDA steps.
    vec3 nearT = pin3(origin - vec3(size));
    float enter = max(max(nearT.x, nearT.y), nearT.z);
    float leave = min(min(origin.x, origin.y), origin.z);
    if (enter >= leave) return;
    float distance = max(enter, 0.0);
    ivec3 cell = clamp(ivec3(floor(pin3(origin - vec3(pin(distance + eps))))), ivec3(0), ivec3(volumeSize - 1));
    vec3 nextT = pin3(origin - vec3(cell));
    vec3 normal = vec3(0.0, 0.0, 1.0);
    if (nearT.y >= nearT.x && nearT.y >= nearT.z) normal = vec3(0.0, 1.0, 0.0);
    else if (nearT.x >= nearT.z) normal = vec3(1.0, 0.0, 0.0);

    // A ray crosses at most 3*N cells, including tied boundaries.
    bvec3 crossed = bvec3(false);
    for (int step = 0; step < volumeSize * 3; step++) {
        if (any(lessThan(cell, ivec3(0))) || distance >= leave) break;
        ivec2 atlas = ivec2(cell.x, cell.y + cell.z * volumeSize);
        float density = texelFetch(analyticalGeo, atlas, 0).a;
        if (density > 0.0 && density >= threshold) {
            normal = exposedFace(cell, crossed, ivec3(-1), normal);
            vec3 color = texelFetch(volumeCache, atlas, 0).rgb;
            fragColor = vec4(lighting(color, normal, vec3(0.5773502692)), 1.0);
            geoOut = vec4(normal * 0.5 + 0.5, clamp(distance / (size * 4.0), 0.0, 1.0));
            return;
        }
        distance = min(min(nextT.x, nextT.y), nextT.z);
        // Advance every tied axis so edge-only contacts cannot create stray voxels.
        crossed = lessThanEqual(nextT, vec3(distance));
        if (crossed.y) normal = vec3(0.0, 1.0, 0.0);
        else if (crossed.x) normal = vec3(1.0, 0.0, 0.0);
        else normal = vec3(0.0, 0.0, 1.0);
        cell -= ivec3(crossed);
        nextT = pin3(nextT + vec3(crossed));
    }
#endif
}
`,wgsl:`struct Uniforms {
    resolution: vec2f,
    tileOffset: vec2f,
    fullResolution: vec2f,
    volumeSize: i32,
    threshold: f32,
    zoom: f32,
    panX: f32,
    panY: f32,
    ambient: f32,
    lightDirection: vec3f,
    diffuseIntensity: f32,
    bgColor: vec3f,
    specularIntensity: f32,
    bgAlpha: f32,
    rotateX: f32,
    rotateY: f32,
    rotateZ: f32,
    viewScale: f32,
    posX: f32,
    posY: f32,
    posZ: f32,
    fieldOfView: f32,
}
@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var volumeCache: texture_2d<f32>;
@group(0) @binding(2) var analyticalGeo: texture_2d<f32>;

struct FragmentOutput {
    @location(0) fragColor: vec4f,
    @location(1) geoOut: vec4f,
}

fn lighting(color: vec3f, normal: vec3f, viewDirection: vec3f) -> vec3f {
    var light = vec3f(0.0, 1.0, 0.0);
    if (dot(u.lightDirection, u.lightDirection) > 0.000001) { light = normalize(u.lightDirection); }
    let halfVector = light + viewDirection;
    var specular = 0.0;
    if (dot(halfVector, halfVector) > 0.000001) {
        specular = pow(max(dot(normal, normalize(halfVector)), 0.0), 32.0) * u.specularIntensity;
    }
    return color * (u.ambient + max(dot(normal, light), 0.0) * u.diffuseIntensity) + specular;
}

// Filter voxel-center coordinates explicitly, avoiding unrelated atlas rows.
fn sampleAtlasTexel(atlas: texture_2d<f32>, p: vec3i, material: bool) -> vec4f {
    let coord = vec2i(p.x, p.y + p.z * u.volumeSize);
    let value = textureLoad(atlas, coord, 0);
    if (material) {
        // Geometry defines empty samples. Volume alpha can hold unrelated data.
        let present = select(0.0, 1.0, textureLoad(analyticalGeo, coord, 0).a > 0.0);
        return vec4f(value.rgb * present, present);
    }
    return value;
}

// Preserve constant fields exactly so flat surfaces have zero tangential gradient.
fn interpolateAtlas(a: vec4f, b: vec4f, weight: f32) -> vec4f {
    return a + (b - a) * weight;
}

struct AtlasCoords {
    lo: vec3i,
    fraction: vec3f,
}

fn atlasCoords(p: vec3f) -> AtlasCoords {
    let texel = clamp(p - 0.5, vec3f(0.0), vec3f(f32(u.volumeSize - 1)));
    return AtlasCoords(vec3i(floor(texel)), fract(texel));
}

fn sampleAtlasCoords(atlas: texture_2d<f32>, coords: AtlasCoords, material: bool) -> vec4f {
    let lo = coords.lo;
    let hi = min(lo + 1, vec3i(u.volumeSize - 1));
    let f = coords.fraction;
    let c00 = interpolateAtlas(sampleAtlasTexel(atlas, vec3i(lo.x, lo.y, lo.z), material),
                  sampleAtlasTexel(atlas, vec3i(hi.x, lo.y, lo.z), material), f.x);
    let c10 = interpolateAtlas(sampleAtlasTexel(atlas, vec3i(lo.x, hi.y, lo.z), material),
                  sampleAtlasTexel(atlas, vec3i(hi.x, hi.y, lo.z), material), f.x);
    let c01 = interpolateAtlas(sampleAtlasTexel(atlas, vec3i(lo.x, lo.y, hi.z), material),
                  sampleAtlasTexel(atlas, vec3i(hi.x, lo.y, hi.z), material), f.x);
    let c11 = interpolateAtlas(sampleAtlasTexel(atlas, vec3i(lo.x, hi.y, hi.z), material),
                  sampleAtlasTexel(atlas, vec3i(hi.x, hi.y, hi.z), material), f.x);
    let value = interpolateAtlas(interpolateAtlas(c00, c10, f.y), interpolateAtlas(c01, c11, f.y), f.z);
    if (material && value.a > 0.0) { return vec4f(value.rgb / value.a, value.a); }
    return value;
}

fn sampleAtlas(atlas: texture_2d<f32>, p: vec3f, material: bool) -> vec4f {
    return sampleAtlasCoords(atlas, atlasCoords(p), material);
}

fn isSolid(coords: AtlasCoords) -> bool {
    let density = sampleAtlasCoords(analyticalGeo, coords, false).a;
    return density > 0.0 && density >= u.threshold;
}

struct IsoHit {
    distance: f32,
    position: vec3f,
    coords: AtlasCoords,
}

fn traceIsosurface(origin: vec3f, direction: vec3f, start: f32, leave: f32) -> IsoHit {
    var position = origin + direction * start;
    var coords = atlasCoords(position);
    if (isSolid(coords)) { return IsoHit(start, position, coords); }
    // Half-voxel steps cover the entire box, including long diagonal rays.
    let stepSize = 0.5 / length(direction);
    var previous = start;
    for (var step = 0; step < u.volumeSize * 4; step++) {
        let distance = min(previous + stepSize, leave);
        position = origin + direction * distance;
        coords = atlasCoords(position);
        if (isSolid(coords)) {
            var lo = previous;
            var hi = distance;
            for (var refine = 0; refine < 8; refine++) {
                let mid = (lo + hi) * 0.5;
                let candidate = origin + direction * mid;
                let candidateCoords = atlasCoords(candidate);
                if (isSolid(candidateCoords)) {
                    hi = mid;
                    position = candidate;
                    coords = candidateCoords;
                } else { lo = mid; }
            }
            // Reuse the tested interpolation coordinates for material sampling.
            // Recomputing them from position can round onto the empty boundary.
            return IsoHit(hi, position, coords);
        }
        if (distance >= leave) { break; }
        previous = distance;
    }
    return IsoHit(-1.0, vec3f(0.0), AtlasCoords(vec3i(0), vec3f(0.0)));
}

fn isosurfaceNormal(p: vec3f, fallback: vec3f) -> vec3f {
    let gradient = vec3f(
        sampleAtlas(analyticalGeo, p - vec3f(0.5, 0.0, 0.0), false).a - sampleAtlas(analyticalGeo, p + vec3f(0.5, 0.0, 0.0), false).a,
        sampleAtlas(analyticalGeo, p - vec3f(0.0, 0.5, 0.0), false).a - sampleAtlas(analyticalGeo, p + vec3f(0.0, 0.5, 0.0), false).a,
        sampleAtlas(analyticalGeo, p - vec3f(0.0, 0.0, 0.5), false).a - sampleAtlas(analyticalGeo, p + vec3f(0.0, 0.0, 0.5), false).a);
    if (dot(gradient, gradient) > 1e-12) { return normalize(gradient); }
    return fallback;
}

// Inverse of the billboard renderer's X -> Y -> Z rotation.
fn inverseRotation(input: vec3f) -> vec3f {
    let c = cos(vec3f(u.rotateX, u.rotateY, u.rotateZ));
    let s = sin(vec3f(u.rotateX, u.rotateY, u.rotateZ));
    var p = vec3f(input.x * c.z + input.y * s.z, -input.x * s.z + input.y * c.z, input.z);
    p = vec3f(p.x * c.y - p.z * s.y, p.y, p.x * s.y + p.z * c.y);
    return vec3f(p.x, p.y * c.x + p.z * s.x, -p.y * s.x + p.z * c.x);
}

fn forwardRotation(input: vec3f) -> vec3f {
    let c = cos(vec3f(u.rotateX, u.rotateY, u.rotateZ));
    let s = sin(vec3f(u.rotateX, u.rotateY, u.rotateZ));
    var p = vec3f(input.x, input.y * c.x - input.z * s.x, input.y * s.x + input.z * c.x);
    p = vec3f(p.x * c.y + p.z * s.y, p.y, -p.x * s.y + p.z * c.y);
    return vec3f(p.x * c.z - p.y * s.z, p.x * s.z + p.y * c.z, p.z);
}

// A voxel that stops the voxel ray. Cells outside the volume are empty.
fn voxelOccupied(cell: vec3i) -> bool {
    if (any(cell < vec3i(0)) || any(cell >= vec3i(u.volumeSize))) { return false; }
    let density = textureLoad(analyticalGeo, vec2i(cell.x, cell.y + cell.z * u.volumeSize), 0).a;
    return density > 0.0 && density >= u.threshold;
}

// A ray through a voxel edge crosses two boundaries at one distance and enters
// the cell beyond the edge, where two of its faces meet. Rounding decides
// whether the crossings compare equal. Where a neighboring voxel covers one of
// those faces, the rays on either side of the edge show the other one, so the
// cell shows the first face that its neighbors leave exposed. \`toward\` is the
// ray's step along each axis, and \`normal\` the face of the first crossed axis
// in y, x, z order.
fn exposedFace(cell: vec3i, crossed: vec3<bool>, toward: vec3i, normal: vec3f) -> vec3f {
    if (i32(crossed.x) + i32(crossed.y) + i32(crossed.z) < 2) { return normal; }
    if (crossed.y && !voxelOccupied(cell - vec3i(0, toward.y, 0))) { return vec3f(0.0, -f32(toward.y), 0.0); }
    if (crossed.x && !voxelOccupied(cell - vec3i(toward.x, 0, 0))) { return vec3f(-f32(toward.x), 0.0, 0.0); }
    if (crossed.z && !voxelOccupied(cell - vec3i(0, 0, toward.z))) { return vec3f(0.0, 0.0, -f32(toward.z)); }
    return normal;
}

fn renderPerspective(uv: vec2f) -> FragmentOutput {
    var out: FragmentOutput;
    out.fragColor = vec4f(u.bgColor * u.bgAlpha, u.bgAlpha);
    out.geoOut = vec4f(0.5, 0.5, 1.0, 1.0);
    let size = f32(u.volumeSize);
    let focalLength = 1.0 / tan(clamp(u.fieldOfView, 10.0, 150.0) * 0.00872664626);
    // The volume spans [-40,40]. Position follows rotation; camera Z is 80.
    let origin = (inverseRotation(vec3f(-u.posX, -u.posY, 80.0 - u.posZ)) / 80.0 + 0.5) * size;
    let framedUv = (uv + vec2f(u.panX, u.panY)) / max(u.zoom, 0.001);
    let cameraRay = vec3f(framedUv * 2.0 / (focalLength * max(u.viewScale, 0.001)), -1.0);
    let direction = inverseRotation(cameraRay) * (size / 80.0);
    var nearT = vec3f(-1e30);
    var farT = vec3f(1e30);
    var delta = vec3f(1e30);
    var stepDir = vec3i(0);
    for (var axis = 0; axis < 3; axis++) {
        if (abs(direction[axis]) < 1e-8) {
            if (origin[axis] < 0.0 || origin[axis] >= size) { return out; }
        } else {
            let a = -origin[axis] / direction[axis];
            let b = (size - origin[axis]) / direction[axis];
            nearT[axis] = min(a, b);
            farT[axis] = max(a, b);
            delta[axis] = 1.0 / abs(direction[axis]);
            stepDir[axis] = select(-1, 1, direction[axis] > 0.0);
        }
    }
    let enter = max(max(nearT.x, nearT.y), nearT.z);
    let leave = min(min(farT.x, farT.y), farT.z);
    var distance = max(enter, 0.1);
    if (distance >= leave) { return out; }
    var cell = clamp(vec3i(floor(origin + direction * distance + vec3f(stepDir) * 0.0001)), vec3i(0), vec3i(u.volumeSize - 1));
    var nextT = vec3f(1e30);
    for (var axis = 0; axis < 3; axis++) {
        if (stepDir[axis] != 0) {
            let boundary = f32(cell[axis]) + select(0.0, 1.0, stepDir[axis] > 0);
            nextT[axis] = (boundary - origin[axis]) / direction[axis];
        }
    }
    let viewDirection = normalize(-cameraRay);
    var normal = normalize(-direction);
    if (enter >= 0.1) {
        normal = vec3f(0.0);
        if (nearT.y >= nearT.x && nearT.y >= nearT.z) { normal.y = -f32(stepDir.y); }
        else if (nearT.x >= nearT.z) { normal.x = -f32(stepDir.x); }
        else { normal.z = -f32(stepDir.z); }
    }
    // FILTERING is a module constant; the compiler removes the inactive path.
    if (FILTERING == 0) {
        let hit = traceIsosurface(origin, direction, distance, leave);
        if (hit.distance < 0.0) { return out; }
        let p = hit.position;
        if (hit.distance > distance) { normal = isosurfaceNormal(p, normal); }
        let worldNormal = forwardRotation(normal);
        out.fragColor = vec4f(lighting(sampleAtlasCoords(volumeCache, hit.coords, true).rgb, worldNormal, viewDirection), 1.0);
        out.geoOut = vec4f(worldNormal * 0.5 + 0.5, clamp(hit.distance / 320.0, 0.0, 1.0));
        return out;
    }
    var crossed = vec3<bool>(false);
    for (var step = 0; step < u.volumeSize * 3; step++) {
        if (any(cell < vec3i(0)) || any(cell >= vec3i(u.volumeSize)) || distance >= leave) { break; }
        let atlas = vec2i(cell.x, cell.y + cell.z * u.volumeSize);
        let density = textureLoad(analyticalGeo, atlas, 0).a;
        if (density > 0.0 && density >= u.threshold) {
            let worldNormal = forwardRotation(exposedFace(cell, crossed, stepDir, normal));
            out.fragColor = vec4f(lighting(textureLoad(volumeCache, atlas, 0).rgb, worldNormal, viewDirection), 1.0);
            out.geoOut = vec4f(worldNormal * 0.5 + 0.5, clamp(distance / 320.0, 0.0, 1.0));
            return out;
        }
        distance = min(min(nextT.x, nextT.y), nextT.z);
        crossed = nextT <= vec3f(distance);
        normal = vec3f(0.0);
        if (crossed.y) { normal.y = -f32(stepDir.y); }
        else if (crossed.x) { normal.x = -f32(stepDir.x); }
        else { normal.z = -f32(stepDir.z); }
        cell += select(vec3i(0), vec3i(1), crossed) * stepDir;
        nextT += select(vec3f(0.0), vec3f(1.0), crossed) * delta;
    }
    return out;
}

// Prevent FMA contraction and algebraic reassociation across backends.
fn pin(x: f32) -> f32 {
    let bound = 1e30 * u.resolution.x;
    return min(max(x, -bound), bound);
}

fn pin3(v: vec3f) -> vec3f {
    let bound = vec3f(1e30 * u.resolution.x);
    return min(max(v, -bound), bound);
}

// Error of the product a * b against its rounded value p (Dekker).
fn productError(a: f32, b: f32, p: f32) -> f32 {
    let sa = pin(4097.0 * a);
    let ah = pin(sa - pin(sa - a));
    let al = a - ah;
    let sb = pin(4097.0 * b);
    let bh = pin(sb - pin(sb - b));
    let bl = b - bh;
    return pin(pin(pin(pin(ah * bh) - p) + pin(ah * bl)) + pin(al * bh)) + pin(al * bl);
}

// Correctly rounded binary32 division, matching across GLSL and WGSL backends.
fn divRound(a: f32, b: f32) -> f32 {
    let q = pin(a / b);
    let p = pin(q * b);
    let r = pin(pin(a - p) - productError(q, b, p));
    return pin(q + pin(r / b));
}

@fragment
fn main(@builtin(position) position: vec4f) -> FragmentOutput {
    var out: FragmentOutput;
    out.fragColor = vec4f(u.bgColor * u.bgAlpha, u.bgAlpha);
    out.geoOut = vec4f(0.5, 0.5, 1.0, 1.0);
    let fullRes = select(u.resolution, u.fullResolution, u.fullResolution.x > 0.0);
    // VIEW_MODE is a module constant; the compiler removes the inactive path.
    if (VIEW_MODE == 2) {
        let uv = (position.xy + u.tileOffset - fullRes * 0.5) / fullRes.y;
        return renderPerspective(uv);
    }
    let size = f32(u.volumeSize);
    if (FILTERING == 0) {
        let uv = (position.xy + u.tileOffset - fullRes * 0.5) / fullRes.y;
        let aspect = fullRes.x / fullRes.y;
        let span = max(1.6329931619, 1.4142135624 / aspect) * size * 1.08 / max(u.zoom, 0.001);
        let right = vec3f(0.7071067812, 0.0, -0.7071067812);
        let up = vec3f(-0.4082482905, 0.8164965809, -0.4082482905);
        let origin = vec3f(size * 2.5) + right * (uv.x + u.panX) * span + up * (uv.y + u.panY) * span;

        let nearT = origin - size;
        let enter = max(max(nearT.x, nearT.y), nearT.z);
        let leave = min(min(origin.x, origin.y), origin.z);
        if (enter >= leave) { return out; }
        let distance = max(enter, 0.0);
        var normal = vec3f(0.0, 0.0, 1.0);
        if (nearT.y >= nearT.x && nearT.y >= nearT.z) { normal = vec3f(0.0, 1.0, 0.0); }
        else if (nearT.x >= nearT.z) { normal = vec3f(1.0, 0.0, 0.0); }
        let hit = traceIsosurface(origin, vec3f(-1.0), distance, leave);
        if (hit.distance < 0.0) { return out; }
        let p = hit.position;
        if (hit.distance > distance) { normal = isosurfaceNormal(p, normal); }
        out.fragColor = vec4f(lighting(sampleAtlasCoords(volumeCache, hit.coords, true).rgb, normal, vec3f(0.5773502692)), 1.0);
        out.geoOut = vec4f(normal * 0.5 + 0.5, clamp(hit.distance / (size * 4.0), 0.0, 1.0));
        return out;
    }

    // Pin isometric voxel ray setup and constants to exact binary32 values so
    // edge-grazing DDA rays evaluate identically across shader compilers and
    // GPU backends.
    let fitHeight = bitcast<f32>(0x3fd105ecu);
    let fitWidth = bitcast<f32>(0x3fb504f3u);
    let margin = bitcast<f32>(0x3f8a3d71u);
    let minZoom = bitcast<f32>(0x3a83126fu);
    let rightAxis = bitcast<f32>(0x3f3504f3u);
    let upXZ = bitcast<f32>(0xbed105ecu);
    let upY = bitcast<f32>(0x3f5105ecu);
    let eps = bitcast<f32>(0x38d1b717u);
    let isoRight = vec3f(rightAxis, 0.0, -rightAxis);
    let isoUp = vec3f(upXZ, upY, upXZ);
    let coord = position.xy;
    let ux = divRound(pin(pin(coord.x + u.tileOffset.x) - pin(fullRes.x * 0.5)), fullRes.y);
    let uy = divRound(pin(pin(coord.y + u.tileOffset.y) - pin(fullRes.y * 0.5)), fullRes.y);
    let aspect = divRound(fullRes.x, fullRes.y);
    let baseFit = max(fitHeight, divRound(fitWidth, aspect));
    let span = divRound(pin(pin(baseFit * size) * margin), max(u.zoom, minZoom));
    let px = pin(ux + u.panX);
    let py = pin(uy + u.panY);
    let baseOrigin = vec3f(pin(size * 2.5));
    let rightOffset = pin3(pin3(isoRight * px) * span);
    let upOffset = pin3(pin3(isoUp * py) * span);
    let origin = pin3(pin3(baseOrigin + rightOffset) + upOffset);

    let nearT = pin3(origin - vec3f(size));
    let enter = max(max(nearT.x, nearT.y), nearT.z);
    let leave = min(min(origin.x, origin.y), origin.z);
    if (enter >= leave) { return out; }
    var distance = max(enter, 0.0);
    var cell = clamp(vec3i(floor(pin3(origin - vec3f(pin(distance + eps))))), vec3i(0), vec3i(u.volumeSize - 1));
    var nextT = pin3(origin - vec3f(cell));
    var normal = vec3f(0.0, 0.0, 1.0);
    if (nearT.y >= nearT.x && nearT.y >= nearT.z) { normal = vec3f(0.0, 1.0, 0.0); }
    else if (nearT.x >= nearT.z) { normal = vec3f(1.0, 0.0, 0.0); }

    var crossed = vec3<bool>(false);
    for (var step = 0; step < u.volumeSize * 3; step++) {
        if (any(cell < vec3i(0)) || distance >= leave) { break; }
        let atlas = vec2i(cell.x, cell.y + cell.z * u.volumeSize);
        let density = textureLoad(analyticalGeo, atlas, 0).a;
        if (density > 0.0 && density >= u.threshold) {
            normal = exposedFace(cell, crossed, vec3i(-1), normal);
            let color = textureLoad(volumeCache, atlas, 0).rgb;
            out.fragColor = vec4f(lighting(color, normal, vec3f(0.5773502692)), 1.0);
            out.geoOut = vec4f(normal * 0.5 + 0.5, clamp(distance / (size * 4.0), 0.0, 1.0));
            return out;
        }
        distance = min(min(nextT.x, nextT.y), nextT.z);
        crossed = nextT <= vec3f(distance);
        if (crossed.y) { normal = vec3f(0.0, 1.0, 0.0); }
        else if (crossed.x) { normal = vec3f(1.0, 0.0, 0.0); }
        else { normal = vec3f(0.0, 0.0, 1.0); }
        cell -= select(vec3i(0), vec3i(1), crossed);
        nextT = pin3(nextT + select(vec3f(0.0), vec3f(1.0), crossed));
    }
    return out;
}
`}},o=`# renderLandscape3d

Raymarch a voxel volume (from \`heightmap3d\`, or any other volume/geometry generator) as a lit landscape, in either a fixed isometric view or a movable perspective camera. Voxel mode shades flat faces; isosurface mode interpolates geometry density and diffuse color, refines threshold crossings, and shades smooth normals. The background shows through where the ray never hits geometry.

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| volumeSize | int | 64 | - | Voxel grid resolution; inherited from the upstream 3D generator |
| threshold | float | 0.5 | 0-1 | Density cutoff below which a voxel is treated as empty |
| densitySource | int | geometry | geometry | Reserved; occupancy always comes from the volume's geometry buffer |
| zoom | float | 1 | 0.25-4 | Camera zoom, shared between isometric and perspective view |
| panX | float | 0 | -1-1 | Horizontal pan |
| panY | float | 0 | -1-1 | Vertical pan |
| lightDirection | vec3 | -0.4, 0.85, 0.6 | -1-1 | Direction toward the light source |
| ambient | float | 0.35 | 0-1 | Ambient light applied to every voxel regardless of orientation |
| diffuseIntensity | float | 0.85 | 0-2 | Lambertian shading strength from the face normal and light direction |
| specularIntensity | float | 0.12 | 0-1 | Specular highlight strength |
| bgColor | color | 0.025, 0.045, 0.075 | - | Color shown where the ray misses all geometry |
| bgAlpha | float | 1 | 0-1 | Background opacity |
| viewMode | int | ortho | ortho/perspective | Isometric orthographic camera, or a movable perspective camera |
| rotateX | float | 0.3 | 0-6.283185 | Perspective camera rotation around X (perspective mode only) |
| rotateY | float | 0 | 0-6.283185 | Perspective camera rotation around Y (perspective mode only) |
| rotateZ | float | 0 | 0-6.283185 | Perspective camera rotation around Z (perspective mode only) |
| viewScale | float | 0.8 | 0.1-10 | Perspective camera scale; the isometric view uses \`zoom\` instead |
| posX | float | 0 | -50-50 | Perspective camera position X (perspective mode only) |
| posY | float | 0 | -50-50 | Perspective camera position Y (perspective mode only) |
| posZ | float | 0 | -200-200 | Perspective camera position Z (perspective mode only) |
| fieldOfView | float | 60 | 10-150 | Perspective camera field of view in degrees (perspective mode only) |
| filtering | int | voxel | isosurface/voxel | Smooth interpolated surface or flat voxel faces; changing modes compiles a shader variant that prunes the inactive path |

The perspective camera shares its projection with \`pointsRender\`/\`pointsBillboardRender\`'s own \`viewMode: perspective\`, so a landscape and a particle system can be composited from the same virtual camera. \`threshold\` and \`volumeSize\` normally come from the upstream generator (e.g. \`heightmap3d\`) and rarely need overriding by hand.

## Usage

\`\`\`
search synth, filter, render

renderLandscape3d()
  .write(o0)

render(o0)
\`\`\`
`;if(n&&Object.keys(i).length>0){n.shaders||(n.shaders={});for(let[a,e]of Object.entries(i))n.shaders[a]={...e}}n&&o&&(n.help=o);var f="render/renderLandscape3d",d="render",p="renderLandscape3d",u=n;export{u as default,f as effectId,p as effectName,o as help,d as namespace};
