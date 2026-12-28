/* SECTION 6: shaders */

/* outline tunables, templated into POST_FRAG as GLSL literals */
const OUTLINE_DARK = 0.45;      // a depth edge multiplies the pixel by this, so the line keeps the local hue
const OUTLINE_LIGHT = 1.3;      // a convex crease multiplies the pixel by this
const OUTLINE_DEPTH = 3.0;      // a depth jump is an edge past this many pixels' worth of the surface's own slope
const OUTLINE_FACING_MIN = 0.1; // how edge-on a surface may count, so a grazing floor cannot lift the threshold forever
const OUTLINE_CREASE = 0.2;     // 1 - cos of the shallowest crease that draws, about 37 degrees
const OUTLINE_SIDE_EPS = 0.03;  // two faces lit within this of each other both take the highlight
const OUTLINE_RUSH = 8.0;       // the lines are gone once the director's rush passes 1 / this

/* ground fog tunables, templated into GROUND_FOG_PARS: the fog over the
   lowland round the map (sky.js), by distance from the map's edge */
const GROUND_FOG_EDGE = 0.25;   // fog on the lowland right at the map's edge, one deliberate step up from the board
const GROUND_FOG_REACH = 110;   // distance from the map's edge over which the clear share left falls to 1/e; the near ridge's foot sits near 0.46, the far ridge near 0.54
const GROUND_FOG_TOP = 0.05;    // world height over which the map's outline never draws: the lowland, the river run-out and its banks all sit at or under it
const GROUND_FOG_NEAR = 20;     // distance from the map's edge by which anything standing over GROUND_FOG_TOP takes the full fog for its distance; the near range sits inside it and hazes only lightly
const GROUND_FOG_NEAR0 = 1;     // and inside which it takes none: canopies and ash overhang the edge a little. In between, a ramp, so the northern range's slopes haze without a seam

/* wind tunables, templated into the wind GLSL at the end of this file.
   Speeds and reaches are at wind strength 1; direction and strength are
   uWind, set in wind.js. How far each prop sways is baked by meshes.js. */
const SWAY_REST = 0.35;        // share of the reach held as a steady lean downwind
const SWAY_GUST_LEN = 5.0;     // world units between gust crests rolling downwind
const SWAY_GUST_SPEED = 1.4;   // how fast the crests roll, world units per second
const SWAY_FLUTTER = 0.25;     // flutter reach against a full gust's 1, out of step blade to blade
const SWAY_FLUTTER_RATE = 3.3; // flutter speed in radians per second, about half a hertz
const CLOUD_SCALE = 32.0;      // world units one repeat of the noise texture spans
const CLOUD_SPEED = 0.2;       // world units per second: an edge takes five seconds to cross a tile
const CLOUD_CUT = 0.53;        // noise above this is cloud, about 40 percent of the sky
const CLOUD_SUN = 0.35;        // share of the sun a cloud lets through
const ASH_DRIFT = 0.35;        // downwind speed, world units per second, varied 0.7x to 1.3x per flake
const ASH_FALL = 0.12;         // fall speed, world units per second, varied 0.6x to 1.4x per flake
const ASH_WOBBLE = 0.08;       // how far a flake wanders off its line, world units
const ASH_WOBBLE_RATE = 0.9;   // wander speed, radians per second
const ASH_EMBERS = 0.1;        // share of the flakes that are embers
const ASH_EMBER_GAIN = 1.3;    // embers burn this much brighter than their colour
const ASH_NORTH_BIAS = 2.0;     // crowds the flakes north toward the range and the volcano: a flake at depth u of the volume sits at u^this, north first
const PLUME_LIFE = 11;          // seconds a puff takes from the crater to gone
const PLUME_RISE = 8;           // world units a puff climbs over its life
const PLUME_BEND = 7;           // world units downwind a puff has been carried by the end, the most of it late
const PLUME_SPREAD = 1.8;       // world units either side the column has widened to by the end
const PLUME_SIZE = [0.7, 2.6];  // a puff's width in world units at birth and at the end
const PLUME_ALPHA = 0.8;        // a new puff's opacity; it thins to nothing over its life
const glf = (x) => x.toFixed(3);

/* GROUND_FOG_PARS: the fog round the map. d is the distance from the
   board's rectangle, so the fog follows its outline, rounded at the
   corners. It starts at GROUND_FOG_EDGE right at the map's edge, one
   deliberate step, and thickens from there as haze does with distance,
   1 - exp(-d / GROUND_FOG_REACH) of what is left: quicker near, slower
   far, never quite full. Nothing on the board takes it (d is 0 there).

   The ridges take the same fog at their own distance, so the plain and
   the hills recede together and nothing out there goes flat. Two earlier
   versions did. The first reached full fog 18 units out, well short of
   the ridges at 38 to 62, so the plain ended in a uniform strip that read
   as a blue cut across the horizon, with the hills stood on it far
   clearer than the ground in front of them. The second laid a mist up
   the ridges' slopes to hide their feet, and from the low orbit it
   washed them into a blank wall. Anything standing over GROUND_FOG_TOP
   inside GROUND_FOG_NEAR is left out: canopies and ash overhang the
   board's edge a little.

   It is a smooth ramp, which the posteriser would cut into contour
   bands. So with post on, POST_FRAG applies it after the quantiser,
   working back from depth to the world position. The lowland, the river
   and the ridges apply it themselves only with post off, where there is
   no quantiser to band it. */
export const GROUND_FOG_PARS = `
  uniform highp vec2 uGroundHalf;
  float boardDist(highp vec3 w){ return length(max(abs(w.xz) - uGroundHalf, 0.0)); }
  float groundFog(highp vec3 w){
    float d = boardDist(w);
    if (d <= 0.0) return 0.0;
    float f = 1.0 - ${glf(1 - GROUND_FOG_EDGE)} * exp(-d / ${glf(GROUND_FOG_REACH)});
    if (w.y > ${glf(GROUND_FOG_TOP)}) f *= clamp((d - ${glf(GROUND_FOG_NEAR0)}) / ${glf(GROUND_FOG_NEAR - GROUND_FOG_NEAR0)}, 0.0, 1.0);
    return f;
  }`;

export const POST_VERT = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
/* POST_FRAG: encode, posterise, outline, fog, warm, vignette. uRush is the camera director's
   transit speed, 0 at rest and 1 at the peak of a fly-in. While it is up,
   each pixel averages eight taps along the line from itself toward the
   screen centre, a smear that grows with distance from the centre, so
   the middle of the frame stays readable while the edges streak past.
   Taps step inward rather than outward so the streak reads as the
   world rushing at the lens. The blur runs before the posteriser, which
   would otherwise cut the averaged ramps back into bands.

   rt holds linear light, and this pass is what puts the frame on the
   canvas, so it owes the sRGB encode that three adds by itself when a
   scene draws straight to the screen (which is why post off never looked
   dark). It sits after the blur, which should average light rather than
   encoded values, and before the posteriser, so the levels are spread
   evenly over what the eye sees. Without it the canvas showed linear
   values as if they were encoded: the sky came out at (89,135,168)
   instead of its (159,195,216), and the whole lit board sat in the
   bottom six of 32 levels, where one level is a big step.

   The quantiser is undithered on purpose. It only bands where it is fed a
   smooth ramp, and the scene no longer has one: the distance fog that
   used to supply it is gone (see scene.js), terrain faces are flat and
   constant per tile, the sky is one colour, and the water bands by
   design. The vignette below cannot band either, since it is applied
   after the floor. Dithering was tried here and works, but it lays a
   chequer over every flat surface to hide a ramp nothing needs.

   Outlines, after the quantiser so they stay one hard pixel wide. Each
   pixel reads rt's depth and the normal pass (scene.js) at itself and its
   four neighbours. A dark line goes on the near side of a depth jump, a
   light one on a convex crease where there is no jump. Every decision is
   a step, so a pixel is lined or it is not; nothing here is a ramp.

   The depth threshold is in pixels of the surface's own slope: one pixel
   of screen at depth z spans px world units, and a surface seen at facing
   f recedes about px / f per pixel. Scaling by z alone held at grid
   distance, but in the cut-in the ground runs nearly edge-on and every
   pixel of it read as a jump. The facing is the smaller of the two
   pixels', which keeps a step seen from low down from lining the riser.

   A crease is convex when the chord from this pixel to the neighbour, in
   view space, points further along the neighbour's normal than along this
   pixel's own: each face drops away behind the other's plane. Where a unit
   meets the ground it is the other way round. Both pixels astride a convex
   crease pass the test, so the more sun-facing one takes the line. That
   choice belongs to the world, not the camera, so the line does not hop
   sides while the camera orbits.

   rt's alpha is how much outline a pixel accepts: 1 for solid geometry,
   the unit's own opacity on a unit, 0 on water, and scaled down under an
   overlay by its coverage (see noOutline in meshes.js). uRush fades the
   lot out quickly, since lines drawn crisp over the transit blur would
   dirty it. Depth math and the tap coordinates are highp: mediump holds
   neither a linear depth nor a one-texel step at native width.

   The map's outline is found in world space, since the lowland is flush
   with the board and neither depth nor normal changes at its edge.
   worldAt() works a pixel's world position back from depth through
   uCamWorld, the camera's world matrix, and a board pixel at ground
   height with a lowland pixel beside it takes the dark line, so the line
   sits on the board's side, one pixel wide.

   The fog round the map comes after the quantiser, since it is a smooth
   ramp (see GROUND_FOG_PARS). Its colour goes through the same encode and
   quantiser as the dome, so full fog lands on exactly the dome's colour.
   rt's alpha keeps it off the overlays and the ash, as it keeps the lines
   off them. */
export const POST_FRAG = `
  precision mediump float;
  uniform sampler2D tDiffuse; uniform float uLevels; uniform float uVignette; uniform float uRush;
  uniform float uOutline; uniform sampler2D tDepth; uniform sampler2D tNormal;
  uniform highp vec2 uTexel; uniform highp vec2 uTan; uniform highp float uNear; uniform highp float uFar; uniform vec3 uSun;
  uniform highp mat4 uCamWorld; uniform vec3 uFogColor;
  varying highp vec2 vUv;
  ${GROUND_FOG_PARS}
  highp float viewZ(highp vec2 uv){
    highp float d = texture2D(tDepth, uv).r;
    return uNear*uFar / (uFar - d*(uFar - uNear));
  }
  highp vec3 worldAt(highp vec2 uv){
    highp float z = viewZ(uv);
    return (uCamWorld * vec4((uv*2.0 - 1.0)*uTan*z, -z, 1.0)).xyz;
  }
  // 1 where uv is lowland: ground height, off the board, and not sky
  float lowland(highp vec2 uv){
    highp vec3 w = worldAt(uv);
    return float(w.y <= ${glf(GROUND_FOG_TOP)} && boardDist(w) > 0.0 && texture2D(tDepth, uv).r < 1.0);
  }
  // 1 on a board pixel at ground height with lowland beside it
  float mapEdge(){
    highp vec3 w = worldAt(vUv);
    if (w.y > ${glf(GROUND_FOG_TOP)} || boardDist(w) > 0.0) return 0.0;
    return max(max(lowland(vUv + vec2(1.0, 0.0)*uTexel), lowland(vUv - vec2(1.0, 0.0)*uTexel)),
               max(lowland(vUv + vec2(0.0, 1.0)*uTexel), lowland(vUv - vec2(0.0, 1.0)*uTexel)));
  }
  vec3 viewN(highp vec2 uv){ return texture2D(tNormal, uv).rgb*2.0 - 1.0; }
  void edgeTap(vec2 o, highp float z, vec3 n, vec3 v, float fn, highp float px,
               inout float dark, inout float jump, inout float light){
    highp vec2 uv = vUv + o*uTexel;
    highp float dz = viewZ(uv) - z;
    vec3 m = viewN(uv);
    highp float thr = ${glf(OUTLINE_DEPTH)}*px / max(min(fn, dot(m, v)), ${glf(OUTLINE_FACING_MIN)});
    dark = max(dark, step(thr, dz));
    jump = max(jump, step(thr, abs(dz)));
    /* half the squared difference is 1 - cos for unit normals, and 0 for
       two equal texels of anything, so the sky's clear colour, which is
       no unit vector, never reads as a crease against itself */
    vec3 dn = n - m;
    vec3 chord = vec3(o*px, -dz);
    float crease = step(${glf(OUTLINE_CREASE)}, 0.5*dot(dn, dn));
    float convex = step(0.0, -dot(chord, dn));
    float lit = step(-${glf(OUTLINE_SIDE_EPS)}, dot(dn, uSun));
    light = max(light, crease*convex*lit);
  }
  float outline(){
    float accept = texture2D(tDiffuse, vUv).a * clamp(1.0 - uRush*${glf(OUTLINE_RUSH)}, 0.0, 1.0);
    if (accept <= 0.0) return 1.0;
    highp float z = viewZ(vUv);
    vec3 n = viewN(vUv);
    vec3 v = normalize(vec3((1.0 - 2.0*vUv)*uTan, 1.0));
    float fn = dot(n, v);
    highp float px = 2.0*uTan.y*uTexel.y*z;
    float dark = mapEdge(), jump = 0.0, light = 0.0;
    edgeTap(vec2( 1.0, 0.0), z, n, v, fn, px, dark, jump, light);
    edgeTap(vec2(-1.0, 0.0), z, n, v, fn, px, dark, jump, light);
    edgeTap(vec2(0.0,  1.0), z, n, v, fn, px, dark, jump, light);
    edgeTap(vec2(0.0, -1.0), z, n, v, fn, px, dark, jump, light);
    return mix(1.0, ${glf(OUTLINE_DARK)}, dark*accept) * mix(1.0, ${glf(OUTLINE_LIGHT)}, light*(1.0 - jump)*accept);
  }
  void main(){
    vec2 d = vUv-0.5;
    vec3 c;
    if (uRush > 0.002) {
      vec2 stp = d * uRush * 0.4 / 7.0;
      c = vec3(0.0);
      for (int i = 0; i < 8; i++) c += texture2D(tDiffuse, vUv - stp * float(i)).rgb;
      c /= 8.0;
    } else {
      c = texture2D(tDiffuse, vUv).rgb;
    }
    c = linearToOutputTexel(vec4(c, 1.0)).rgb;
    if (uLevels < 63.0) c = floor(c*uLevels + 0.5)/uLevels;
    if (uOutline > 0.5) c *= outline();
    if (texture2D(tDepth, vUv).r < 1.0) {
      highp vec3 w = worldAt(vUv);
      vec3 fc = linearToOutputTexel(vec4(uFogColor, 1.0)).rgb;
      if (uLevels < 63.0) fc = floor(fc*uLevels + 0.5)/uLevels;
      /* rt's alpha keeps the fog off overlays and ash on the ground. The
         ridges write 0 there (noOutline), and over the ground groundFog
         reaches nothing else, so up there it is not asked */
      float a = w.y > ${glf(GROUND_FOG_TOP)} ? 1.0 : texture2D(tDiffuse, vUv).a;
      c = mix(c, fc, groundFog(w) * a);
    }
    c = mix(c, c*vec3(1.06,1.01,0.93), 0.5);
    c *= 1.0 - dot(d,d)*uVignette;
    gl_FragColor = vec4(c,1.0);
  }`;

/* every scene shader below ends in linearToOutputTexel, three's own output
   encode. Drawing into rt it does nothing, since rt holds linear light and
   POST_FRAG encodes. With post off the scene draws straight to the canvas,
   and it is the same sRGB encode three's built-in materials apply there,
   so the two paths show the same colours. */
export const TILE_VERT = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
export const TILE_FRAG = `
  precision mediump float;
  uniform float uTime; uniform vec3 uColor; varying vec2 vUv;
  void main(){
    vec2 p=vUv;
    float b=min(min(p.x,1.-p.x),min(p.y,1.-p.y));
    float edge=smoothstep(0.10,0.05,b);
    float pulse=0.80+sin(uTime*2.6)*0.12;
    gl_FragColor=linearToOutputTexel(vec4(uColor,(edge*0.75+0.26)*pulse));
  }`;

/* uTime is highp: it counts seconds since the page opened, and a phone's
   mediump has only quarter-second steps left after four minutes, so the
   ring would beat in jerks */
export const RING_FRAG = `
  precision mediump float;
  uniform highp float uTime; uniform vec3 uColor; varying vec2 vUv;
  void main(){
    float d=length(vUv-0.5)*2.0;
    float r=0.74+sin(uTime*4.5)*0.06;
    float ring=smoothstep(0.10,0.0,abs(d-r));
    float glow=smoothstep(1.0,0.15,d)*0.16;
    gl_FragColor=linearToOutputTexel(vec4(uColor, ring*0.95+glow));
  }`;

/* the water, in the Wind Waker key: flat bright tones, a lapping white
   collar wherever the surface meets land, and hard little glints riding
   the swell. Nothing here is physically motivated; it is all cel shapes.

   WATER_VERT rolls the surface with three crossing sine swells and
   builds the normal from their analytic slopes rather than from the
   geometry, so a coarse grid still lights smoothly. Everything works in
   world space, which is what keeps the per-tile planes seamless: two
   vertices that share a world position get the same displacement. */
export const WATER_VERT = `
  uniform float uTime;
  /* uTime is declared in both stages, so neither may pin a precision:
     three's default highp then applies to both and they agree */
  varying vec3 vPos; varying vec3 vN;
  void main(){
    vec3 wp = (modelMatrix*vec4(position,1.)).xyz;
    float px = wp.x*1.7 + uTime*1.10;
    float pz = wp.z*2.3 - uTime*0.80;
    float pd = (wp.x+wp.z)*3.1 + uTime*1.70;
    wp.y += sin(px)*0.034 + sin(pz)*0.026 + sin(pd)*0.013;
    float dx = cos(px)*0.034*1.7 + cos(pd)*0.013*3.1;
    float dz = cos(pz)*0.026*2.3 + cos(pd)*0.013*3.1;
    vN = normalize(vec3(-dx, 1.0, -dz));
    vPos = wp;
    gl_Position = projectionMatrix*viewMatrix*vec4(wp,1.);
  }`;
/* WATER_FRAG. uShore is the shore field built by buildShoreField in
   meshes.js: one channel holding the distance from that point to the
   nearest land tile, in tile units, scaled into 0..1 over SHORE_RANGE.
   Reading it back gives a distance the shader can cut foam bands out of,
   so the collar follows the real coastline instead of a hand-placed
   decal. uOrigin/uSize map a world position onto that texture.

   The rest is three flat colour steps for depth, two more for the swell,
   a wobbling white collar at the waterline with a second band trailing
   behind it, and sparse diamond glints. Bands are cut with step, not
   smoothstep, on purpose: the hard edge is the whole look.

   The colours are sRGB values picked by eye against the screen, so the
   result goes through sRGBTransferEOTF into linear light like the rest of
   the frame, and the encode on the way out gives back exactly these.

   The river runs on past the map across the lowland (sky.js), on this
   shader with GROUND_FOG defined, so with post off it fogs itself like
   the lowland; with post on POST_FRAG fogs it. Out there the shore field
   reads its edge column, clamped, which is the same banks the river had
   where it left the map. */
export const WATER_FRAG = `
  uniform float uTime; uniform sampler2D uShore;
  uniform vec2 uOrigin; uniform vec2 uSize; uniform float uRange; uniform vec3 uSun;
  varying vec3 vPos; varying vec3 vN;
  #ifdef GROUND_FOG
  uniform vec3 uHazeColor; uniform float uFogInShader;
  ${GROUND_FOG_PARS}
  #endif
  void main(){
    vec2 uv = (vPos.xz + uOrigin) / uSize;
    float d = texture2D(uShore, uv).r * uRange;

    /* depth ramp: bright turquoise in the shallows, deep teal offshore,
       in three flat steps rather than a smooth gradient */
    float dd = clamp(d/0.50, 0.0, 1.0);
    vec3 c = vec3(0.30,0.76,0.78);
    c = mix(c, vec3(0.11,0.53,0.66), step(0.30, dd));
    c = mix(c, vec3(0.06,0.38,0.60), step(0.72, dd));

    /* swell tones: two crossing waves quantised into a lighter and a
       lightest step, which is what gives the surface its cut-paper feel */
    float w = sin(vPos.x*2.6 + uTime*1.2) + sin(vPos.z*3.4 - uTime*0.9)
            + sin((vPos.x-vPos.z)*4.7 + uTime*1.8)*0.7;
    c = mix(c, c*1.16, step(0.55, w));
    c = mix(c, c*1.30 + vec3(0.03,0.05,0.04), step(1.55, w));

    /* the sun side of each swell lifts slightly, a soft tilt under the
       hard bands so the surface does not read as perfectly flat */
    c *= 0.95 + 0.10*smoothstep(-0.04, 0.04, dot(vN.xz, uSun.xz));

    /* shore collar. The waterline wobbles so the foam laps instead of
       tracing a clean offset, then a second thinner band trails behind
       it the way Wind Waker draws its concentric arcs. */
    float wob = sin(vPos.x*3.1 + uTime*1.7)*0.5 + sin(vPos.z*3.7 - uTime*1.2)*0.5;
    float e = d + wob*0.030;
    float collar = 1.0 - step(0.055, e);
    float arc = step(0.125, e) * (1.0 - step(0.155, e));

    float foam = clamp(collar + arc*0.6, 0.0, 1.0);

    /* glints: a product of two fast sines makes a drifting diamond
       lattice, of which only the crests survive the step */
    float g = sin(vPos.x*7.0 + uTime*2.1) * sin(vPos.z*8.5 - uTime*1.6);
    float glint = step(0.972, g) * (1.0 - foam) * step(0.20, d);

    c = mix(c, vec3(0.93,0.99,1.0), foam);
    c = mix(c, vec3(1.0), glint*0.85);
    vec4 lin = sRGBTransferEOTF(vec4(c,1.0));
    #ifdef GROUND_FOG
    lin.rgb = mix(lin.rgb, uHazeColor, uFogInShader * groundFog(vPos));
    #endif
    gl_FragColor = linearToOutputTexel(lin);
  }`;

/* attack effects, see effects.js. Both use TILE_VERT for the vertex stage
   and additive blending, so alpha here is how much light the effect adds.

   TRAIL_FRAG: the weapon trail ribbon. uv.x runs from the newest sample
   (0) to the oldest; uLen is how much of that range holds real samples,
   so the alpha reaches zero exactly at the tail however few frames the
   swing took. uFade drops the whole ribbon out after the swing and uGain
   lifts it for a crit. */
export const TRAIL_FRAG = `
  precision mediump float;
  uniform vec3 uColor; uniform float uFade; uniform float uLen; uniform float uGain;
  varying vec2 vUv;
  void main(){
    float along = clamp(1.0 - vUv.x / max(uLen, 0.001), 0.0, 1.0);
    float across = 1.0 - abs(vUv.y - 0.5) * 1.2;
    float a = along * along * across * uFade * 0.85 * uGain;
    gl_FragColor = linearToOutputTexel(vec4(uColor, a));
  }`;

/* IMPACT_FRAG: the burst quad at the point of contact. uT runs 0 to 1
   over the burst's life: a six-point core that collapses and whitens at
   the centre, and a ring that expands out of it, both fading with uT. */
export const IMPACT_FRAG = `
  precision mediump float;
  uniform float uT; uniform vec3 uColor; varying vec2 vUv;
  void main(){
    vec2 p = (vUv - 0.5) * 2.0;
    float d = length(p);
    float star = 0.62 + 0.38 * abs(sin(atan(p.y, p.x) * 3.0));
    float core = smoothstep(0.7 * star, 0.0, d / max(1.0 - uT * 0.6, 0.05)) * (1.0 - uT);
    float r = 0.2 + uT * 0.8;
    float ring = smoothstep(0.12, 0.0, abs(d - r)) * (1.0 - uT) * 0.7;
    vec3 c = mix(uColor, vec3(1.0), core * 0.5);
    gl_FragColor = linearToOutputTexel(vec4(c, core + ring));
  }`;

/* the wind, see wind.js. The chunks below are not whole shaders: wind.js
   splices them into three's own Lambert, Standard, depth and normal
   shaders through onBeforeCompile, so the lighting stays three's and only
   the named lines are added.

   SWAY_VERT: windSway() returns the offset for one vertex, in the mesh's
   own space. aSway is baked by meshes.js: the vertex's reach in world
   units at full wind, 0 at the base. The offset is worked out in world
   space, so a gust rolls across the whole field in the wind's direction
   whichever way each prop is turned, and it is phased by world position
   so no two tufts move together. Then it is turned back into the mesh's
   space and added to `transformed`, so every later stage sees the moved
   vertex, the shadow lookup and the cloud shadow included. Anything
   without aSway reads 0 and stays put; wind.js explains why the outline
   normal pass depends on that. */
export const SWAY_VERT = `
  attribute float aSway;
  uniform vec3 uWind;
  uniform float uTime;
  vec3 windSway(vec3 p) {
    if (aSway <= 0.0) return vec3(0.0);
    vec3 w = (modelMatrix * vec4(p, 1.0)).xyz;
    float gust = 0.5 + 0.5 * sin((dot(w.xz, uWind.xy) - uTime * ${glf(SWAY_GUST_SPEED)}) * ${glf(6.2832 / SWAY_GUST_LEN)});
    float flutter = sin(uTime * ${glf(SWAY_FLUTTER_RATE)} + dot(w.xz, vec2(4.3, 3.1)));
    float reach = aSway * uWind.z * (${glf(SWAY_REST)} + ${glf(1 - SWAY_REST)} * gust + ${glf(SWAY_FLUTTER)} * flutter);
    return inverse(mat3(modelMatrix)) * vec3(uWind.x * reach, 0.0, uWind.y * reach);
  }`;

/* CLOUD_VERT and CLOUD_FRAG: cloud shadows. The vertex stage hands on the
   world position. The fragment stage slides it along the sun's rays down
   to the ground plane, so the shadow on a raised tile, a wall or a unit's
   side lines up with the shadow on the ground beside it, and reads the
   noise there, scrolled downwind.

   step(), not smoothstep: a soft edge is a ramp, and the posteriser would
   cut it into bands. Inside a cloud, cloudSun() is one constant, so a
   face under it stays one flat colour. wind.js multiplies it into the
   sun's direct light only, not the whole colour. A face already in shadow
   has no sun to lose, so a tree's shadow merges into the cloud's instead
   of stacking darker under it, which is how it looks outdoors.

   fract() keeps the lookup inside 0..1 however long the app has been
   open, since some phone GPUs lose sub-texel precision on large texture
   coordinates. With no mipmaps, the jump it makes costs nothing. */
export const CLOUD_VERT = `varying vec3 vCloudW;`;
export const CLOUD_FRAG = `
  uniform vec3 uWind;
  uniform float uTime;
  uniform sampler2D uCloud;
  uniform vec3 uSunDir;
  varying vec3 vCloudW;
  float cloudSun() {
    vec2 p = vCloudW.xz - uSunDir.xz * (vCloudW.y / uSunDir.y);
    p = fract((p - uWind.xy * (uWind.z * uTime * ${glf(CLOUD_SPEED)})) / ${glf(CLOUD_SCALE)});
    return 1.0 - step(${glf(CLOUD_CUT)}, texture2D(uCloud, p).r) * ${glf(1 - CLOUD_SUN)};
  }`;

/* ASH_VERT and ASH_FRAG: the ash, one THREE.Points over the board. Each
   flake's path is worked out here from uTime and its own seed, so the CPU
   never touches it after mount. `position` holds where the flake starts
   in the volume, 0..1 on each axis. It drifts downwind, falls, wanders a
   little, and mod() wraps it back in on the far side when it leaves.

   The point size is a fixed 2 pixels whatever the distance, so a flake
   drifting past the lens in a cut-in stays a speck rather than a blob.
   One flat colour per flake, so there is nothing to band. The wrap runs
   first and the depth is bent after it, so the flakes stay crowded toward
   the volcano however far they have drifted. */
export const ASH_VERT = `
  uniform vec3 uWind;
  uniform float uTime;
  uniform vec3 uBoxMin;
  uniform vec3 uBoxSize;
  uniform vec3 uGrey;
  uniform vec3 uEmber;
  attribute float aSeed;
  varying vec3 vColor;
  void main() {
    float drift = ${glf(ASH_DRIFT)} * (0.7 + 0.6 * fract(aSeed * 17.31));
    float fall = ${glf(ASH_FALL)} * (0.6 + 0.8 * fract(aSeed * 43.97));
    float ph = aSeed * 43.98;
    vec3 p = position * uBoxSize;
    p.xz += uWind.xy * (uWind.z * drift * uTime);
    p.y -= fall * uTime;
    p.x += sin(uTime * ${glf(ASH_WOBBLE_RATE)} + ph) * ${glf(ASH_WOBBLE)};
    p.z += sin(uTime * ${glf(ASH_WOBBLE_RATE * 1.3)} + ph * 1.7) * ${glf(ASH_WOBBLE)};
    p = mod(p, uBoxSize);
    p.z = pow(p.z / uBoxSize.z, ${glf(ASH_NORTH_BIAS)}) * uBoxSize.z;
    gl_Position = projectionMatrix * viewMatrix * vec4(uBoxMin + p, 1.0);
    gl_PointSize = 2.0;
    vColor = aSeed < ${glf(ASH_EMBERS)} ? uEmber * ${glf(ASH_EMBER_GAIN)} : uGrey;
  }`;
export const ASH_FRAG = `
  varying vec3 vColor;
  void main() { gl_FragColor = linearToOutputTexel(vec4(vColor, 1.0)); }`;

/* PLUME_VERT and PLUME_FRAG: the smoke over the volcano, one THREE.Points
   (see wind.js). Every puff runs the same life on its own phase: it
   leaves the vent, climbs, widens, is bent downwind by the same uWind as
   the ash, most of it late, and thins out. `position` holds its offset
   from the column's centre line, -1..1 on x and z. Its width is in world
   units, turned into pixels with the target's height (uViewH), so a puff
   keeps its size at every resolution. Each puff is a hard-edged disc of
   one colour at one opacity, dark new and paler as it goes, so there is
   no ramp inside it for the posteriser to band. */
export const PLUME_VERT = `
  uniform vec3 uWind;
  uniform float uTime;
  uniform vec3 uVent;
  uniform float uViewH;
  uniform vec3 uDark;
  uniform vec3 uPale;
  attribute float aSeed;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float age = fract(aSeed + uTime / ${glf(PLUME_LIFE)});
    vec3 p = uVent;
    p.y += age * ${glf(PLUME_RISE)};
    p.xz += uWind.xy * (uWind.z * age * age * ${glf(PLUME_BEND)});
    p.xz += position.xz * (0.2 + age * ${glf(PLUME_SPREAD)});
    vec4 mv = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float width = mix(${glf(PLUME_SIZE[0])}, ${glf(PLUME_SIZE[1])}, age);
    gl_PointSize = clamp(width * projectionMatrix[1][1] * uViewH * 0.5 / -mv.z, 1.0, 64.0);
    vColor = mix(uDark, uPale, age);
    vAlpha = ${glf(PLUME_ALPHA)} * (1.0 - age) * step(0.02, age);
  }`;
export const PLUME_FRAG = `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    if (dot(c, c) > 0.25) discard;
    gl_FragColor = linearToOutputTexel(vec4(vColor, vAlpha));
  }`;

/* SKY_VERT and SKY_FRAG: the sky dome, see sky.js. The dome is centred on
   the camera and never rotated, so a vertex's own position is the view
   direction to it, and its y over its length is the sine of how far above
   the horizon that is. The comparison is per fragment, so the band edges
   are exact however coarse the sphere.

   Each band is one flat colour, cut with a comparison rather than a ramp.
   The posteriser eases off during a cut-in, which is when the sky is on
   screen, so the sky has to carry its own banding. `bands` are linear rgb
   triples, lowest first, and edges[i] is the sine where bands[i + 1]
   starts. Under the horizon it is bands[0], which the lowland and the
   ridges cover.

   The colours and edges are written into the source as literals, one
   comparison per edge. They used to be uniform arrays read in a loop, and
   an Adreno 750 (a OnePlus 13R) read every band as its red channel alone,
   so the cut-in sky came out in bands of red, while a Mali (Pixel 8 Pro)
   and an M2 iPad read them right. None of them change after mount. Nine
   significant digits name a 32 bit float exactly, so the literals are the
   same floats the uniforms were, and the dome draws the same pixels. */
export const SKY_VERT = `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const glx = (x) => Math.fround(x).toPrecision(9);
export function skyFrag(bands, edges) {
  const col = (c) => `vec3(${c.map(glx).join(", ")})`;
  return `
  varying vec3 vDir;
  void main() {
    float e = normalize(vDir).y;
    vec3 c = ${col(bands[0])};
${edges.map((x, i) => `    if (e >= ${glx(x)}) c = ${col(bands[i + 1])};`).join("\n")}
    gl_FragColor = linearToOutputTexel(vec4(c, 1.0));
  }`;
}
