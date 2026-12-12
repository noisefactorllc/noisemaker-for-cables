/* render/pointsBillboardRender */
var S=class{constructor(e={}){this.state={},this.uniforms={};let n=e&&typeof e=="object"?e:{};n.name&&(this.name=n.name),n.namespace&&(this.namespace=n.namespace),n.func&&(this.func=n.func),n.description&&(this.description=n.description),n.tags&&(this.tags=n.tags),n.globals&&(this.globals=n.globals),n.passes&&(this.passes=n.passes),n.textures&&(this.textures=n.textures),n.textures3d&&(this.textures3d=n.textures3d),n.shaders&&(this.shaders=n.shaders),n.externalTexture&&(this.externalTexture=n.externalTexture),n.externalMesh&&(this.externalMesh=n.externalMesh),n.builtinMeshes&&(this.builtinMeshes=n.builtinMeshes),n.outputTex&&(this.outputTex=n.outputTex),n.outputTex3d&&(this.outputTex3d=n.outputTex3d),n.outputGeo&&(this.outputGeo=n.outputGeo),n.outputXyz&&(this.outputXyz=n.outputXyz),n.outputVel&&(this.outputVel=n.outputVel),n.outputRgba&&(this.outputRgba=n.outputRgba),n.cooperatingGroups&&(this.cooperatingGroups=n.cooperatingGroups),n.uniformLayout&&(this.uniformLayout=n.uniformLayout),n.uniformLayouts&&(this.uniformLayouts=n.uniformLayouts),n.paramAliases&&(this.paramAliases=n.paramAliases),n.openCategories&&(this.openCategories=n.openCategories),n.defaultProgram&&(this.defaultProgram=n.defaultProgram),n.hidden&&(this.hidden=!0),n.deprecatedBy&&(this.deprecatedBy=n.deprecatedBy),n.tiling!==void 0&&(this.tiling=n.tiling),n.tilingReason!==void 0&&(this.tilingReason=n.tilingReason),n.samplingRadius!==void 0&&(this.samplingRadius=n.samplingRadius),n.loopLevel!==void 0&&(this.loopLevel=n.loopLevel),typeof n.starter=="boolean"&&Object.defineProperty(this,"starter",{value:n.starter,writable:!0,configurable:!0,enumerable:!1}),n.onInit&&(this._configOnInit=n.onInit),n.onUpdate&&(this._configOnUpdate=n.onUpdate),n.onDestroy&&(this._configOnDestroy=n.onDestroy),n.asyncInit&&(this._configAsyncInit=n.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(e){return this._configOnUpdate?this._configOnUpdate.call(this,e):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(e){return this._configAsyncInit?this._configAsyncInit.call(this,e):Promise.resolve()}};var k=Object.freeze(["float","int","boolean","vec2","vec3","vec4","mat3","color","surface","volume","geometry","member","palette","button","string"]);var W=Object.freeze(["name","namespace","func","description","feature","tags","loopLevel","globals","passes","textures","textures3d","shaders","uniformLayout","uniformLayouts","paramAliases","openCategories","defaultProgram","hidden","deprecatedBy","externalTexture","externalMesh","builtinMeshes","outputTex","outputTex3d","outputGeo","outputXyz","outputVel","outputRgba","cooperatingGroups","tiling","tilingReason","samplingRadius","state","uniforms","onInit","onUpdate","onDestroy","asyncInit"]),X=Object.freeze(["onInit","onUpdate","onDestroy","asyncInit"]);var H=Object.freeze(["capabilities","includes"]);var Z="^[A-Za-z_][A-Za-z0-9_]*$",Q="^[a-z][a-z0-9-]*/[a-z][a-z0-9-]*$";var I=Object.freeze(["parameters","textures"]),J=Object.freeze(["id","version","description","options","bindings","dependencies","uploadOrientation","methods"]),ee=Object.freeze(["type","description","enum","minimum","maximum","required","properties","items"]),L=Object.freeze(["number","integer","string","boolean","object","array"]),te=Object.freeze(["description","types","required"]),U=Object.freeze(["parameters","resources"]),V=Object.freeze(["flipY","none"]),N=Object.freeze([...Object.getOwnPropertyNames(Object.prototype),"prototype"]);var xe=new RegExp(Q),C=new RegExp(Z),ye=new Set([...X,...W,...H,...N,"starter"]),we=/^\s*(async\s+)?function\b|^\s*(async\s*)?\([^)]*\)\s*=>|^\s*(async\s+)?[A-Za-z_$][\w$]*\s*=>/,ze=new Set(["number","integer"]);function v(t){return t!==null&&typeof t=="object"&&!Array.isArray(t)}function a(t,e,n){return{code:t,path:e,message:n}}function ie(t){try{let e=t!==null&&(typeof t=="object"||typeof t=="function")?t.message:void 0;if(typeof e=="string"&&e.length>0)return e;if(e!=null)return String(e)}catch{}try{return String(t)}catch{try{return Object.prototype.toString.call(t)}catch{return"unformattable error"}}}function $(t,e){return t?`${t}.${e}`:String(e)}var ne=64;function re(t,e,n,o={copies:new Map,heights:new Map,open:new Set},i=0){if(t===null||typeof t=="boolean")return t;if(typeof t=="string"){if(we.test(t)){n.push(a("function-string",e,`${e||"the descriptor"} holds function source; a descriptor holds data only`));return}return t}if(typeof t=="number"){if(Number.isFinite(t))return t;n.push(a("invalid-value",e,`${e||"the descriptor"} is not a finite number`));return}if(typeof t=="function"){n.push(a("function-value",e,`${e||"the descriptor"} is a function; a descriptor holds data only`));return}if(typeof t!="object"){n.push(a("invalid-value",e,`${e||"the descriptor"} is a ${typeof t}, which is not JSON data`));return}try{return Te(t,e,n,o,i)}catch(r){o.open.delete(t),n.push(a("invalid-value",e,`${e||"the descriptor"} could not be read: ${ie(r)}`));return}}function Oe(t,e){return t!==null&&typeof t=="object"?e.heights.get(t)??0:0}function Te(t,e,n,o,i){let r=Object.getPrototypeOf(t),s=Array.isArray(t);if(!s&&r!==Object.prototype&&r!==null){n.push(a("invalid-value",e,`${e||"the descriptor"} is not a plain object`));return}if(o.open.has(t)){n.push(a("invalid-value",e,`${e||"the descriptor"} refers to itself`));return}let l=o.copies.has(t)?o.heights.get(t):0;if(i+l>=ne){n.push(a("too-deep",e,`${e||"the descriptor"} nests deeper than ${ne} levels`));return}if(o.copies.has(t))return o.copies.get(t);o.open.add(t);let u=s?[]:{},c=Reflect.ownKeys(t);if(s){let d=c.filter(h=>h!=="length");if(d.length!==t.length||d.some((h,w)=>h!==String(w))){n.push(a("invalid-value",e,`${e||"the descriptor"} is an array with a hole or a key that is not an index`)),o.open.delete(t);return}}for(let d of c){if(typeof d=="symbol"){n.push(a("invalid-value",e,`${e||"the descriptor"} has a symbol key, which is not JSON data`));continue}if(s&&d==="length")continue;let h=$(e,d);if(N.includes(d)){n.push(a("reserved-key",h,`${h} uses the reserved key ${d}`));continue}let w=Object.getOwnPropertyDescriptor(t,d);if(!("value"in w)){n.push(a("accessor-value",h,`${h} is an accessor; a descriptor holds data only`));continue}let O=re(w.value,h,n,o,i+1);O!==void 0&&(u[d]=O)}o.open.delete(t);let p=0;for(let d of Object.values(u))d!==null&&typeof d=="object"&&(p=Math.max(p,1+Oe(d,o)));return o.copies.set(t,u),o.heights.set(t,p),o.heights.set(u,p),u}function M(t,e=new Map){if(Array.isArray(t)){if(e.has(t))return`<Circular:${e.get(t)}>`;e.set(t,e.size);try{return`[${t.map(n=>M(n,e)).join(",")}]`}finally{e.delete(t)}}if(v(t)){if(e.has(t))return`<Circular:${e.get(t)}>`;e.set(t,e.size);try{return`{${Object.keys(t).sort().map(n=>`${JSON.stringify(n)}:${M(t[n],e)}`).join(",")}}`}finally{e.delete(t)}}return typeof t=="bigint"?`<BigInt:${t.toString()}>`:JSON.stringify(t)}function _(t,e,n,o,i){for(let r of Object.keys(t))e.includes(r)||o.push(a("unknown-field",$(n,r),`${$(n,r)} is not a field of ${i}`))}function oe(t,e){switch(e){case"integer":return Number.isInteger(t);case"number":return typeof t=="number"&&Number.isFinite(t);case"string":return typeof t=="string";case"boolean":return typeof t=="boolean";case"object":return v(t);case"array":return Array.isArray(t);default:return!1}}function B(t,e,n){if(!v(t)){n.push(a("invalid-value",e,`${e} must be an option schema object`));return}_(t,ee,e,n,"an option schema");let o=L.includes(t.type);o||n.push(a("invalid-value",`${e}.type`,`${e}.type must be one of ${L.join(", ")}`));for(let i of["minimum","maximum"])t[i]!==void 0&&(ze.has(t.type)?typeof t[i]!="number"&&n.push(a("invalid-value",`${e}.${i}`,`${e}.${i} must be a number`)):n.push(a("invalid-value",`${e}.${i}`,`${e}.${i} belongs to a number or integer option`)));if(typeof t.minimum=="number"&&typeof t.maximum=="number"&&t.minimum>t.maximum&&n.push(a("invalid-value",`${e}.minimum`,`${e}.minimum is greater than its maximum`)),t.required!==void 0&&typeof t.required!="boolean"&&n.push(a("invalid-value",`${e}.required`,`${e}.required must be true or false`)),t.description!==void 0&&typeof t.description!="string"&&n.push(a("invalid-value",`${e}.description`,`${e}.description must be a string`)),t.enum!==void 0&&(!Array.isArray(t.enum)||t.enum.length===0?n.push(a("invalid-value",`${e}.enum`,`${e}.enum must be a non-empty list of values`)):o&&t.enum.forEach((i,r)=>{oe(i,t.type)||n.push(a("invalid-value",`${e}.enum.${r}`,`${e}.enum.${r} is not a ${t.type}`))})),t.properties!==void 0)if(t.type!=="object"||!v(t.properties))n.push(a("invalid-value",`${e}.properties`,`${e}.properties belongs to an object option, as an object of option schemas`));else for(let[i,r]of Object.entries(t.properties))C.test(i)||n.push(a("invalid-name",`${e}.properties.${i}`,`${e}.properties.${i}: an option name is an identifier`)),B(r,`${e}.properties.${i}`,n);t.items!==void 0&&(t.type!=="array"?n.push(a("invalid-value",`${e}.items`,`${e}.items belongs to an array option`)):B(t.items,`${e}.items`,n))}function De(t,e){(typeof t.id!="string"||!xe.test(t.id))&&e.push(a("invalid-value","id","id must be <owner>/<name>, in lower case letters, digits and hyphens")),(!Number.isInteger(t.version)||t.version<1)&&e.push(a("invalid-value","version","version must be a positive integer, the contract version"))}function Se(t,e){if(t!==void 0){if(!v(t)){e.push(a("invalid-value","bindings","bindings must be an object of binding kinds"));return}_(t,I,"bindings",e,"descriptor bindings");for(let n of I){let o=t[n];if(o!==void 0){if(!v(o)){e.push(a("invalid-value",`bindings.${n}`,`bindings.${n} must map role names to slots`));continue}for(let[i,r]of Object.entries(o)){let s=`bindings.${n}.${i}`;if(C.test(i)||e.push(a("invalid-name",s,`${s}: a role name is an identifier`)),!v(r)){e.push(a("invalid-value",s,`${s} must be a slot object`));continue}_(r,te,s,e,"a binding slot"),r.types!==void 0&&(n!=="parameters"||!Array.isArray(r.types)||r.types.length===0||r.types.some(l=>!k.includes(l)))&&e.push(a("invalid-value",`${s}.types`,`${s}.types is a non-empty list of global types (${k.join(", ")}), for a parameter role`)),r.required!==void 0&&typeof r.required!="boolean"&&e.push(a("invalid-value",`${s}.required`,`${s}.required must be true or false`)),r.description!==void 0&&typeof r.description!="string"&&e.push(a("invalid-value",`${s}.description`,`${s}.description must be a string`))}}}}}function se(t,e,n,o){if(!Array.isArray(t)){n.push(a("invalid-value",e,`${e} must be a list of names`));return}let i=new Set;t.forEach((r,s)=>{if(i.has(r)){n.push(a("duplicate-name",`${e}.${s}`,`${e}.${s}: ${JSON.stringify(r)} is listed twice`));return}i.add(r),o(r,`${e}.${s}`)})}function Me(t,e){let n=t.dependencies;if(n===void 0)return;if(!v(n)){e.push(a("invalid-value","dependencies","dependencies must be an object of dependency kinds"));return}_(n,U,"dependencies",e,"descriptor dependencies");let o={parameters:v(t.bindings?.parameters)?Object.keys(t.bindings.parameters):[],resources:v(t.bindings?.textures)?Object.keys(t.bindings.textures):[]};for(let i of U)n[i]!==void 0&&se(n[i],`dependencies.${i}`,e,(r,s)=>{o[i].includes(r)||e.push(a("unknown-binding",s,`${s}: ${JSON.stringify(r)} is not a ${i==="parameters"?"parameter":"texture"} role of bindings`))})}function Y(t){let e=[],n;try{n=re(t,"",e)}catch(i){return{descriptor:null,diagnostics:[a("invalid-value","",`the descriptor could not be read: ${ie(i)}`)]}}if(e.length>0)return{descriptor:null,diagnostics:e};if(!v(n))return{descriptor:null,diagnostics:[a("invalid-value","","a capability descriptor is an object")]};if(_(n,J,"",e,"a capability descriptor"),De(n,e),n.description!==void 0&&typeof n.description!="string"&&e.push(a("invalid-value","description","description must be a string")),n.options!==void 0)if(!v(n.options))e.push(a("invalid-value","options","options must be an object of option schemas"));else for(let[i,r]of Object.entries(n.options))C.test(i)||e.push(a("invalid-name",`options.${i}`,`options.${i}: an option name is an identifier`)),B(r,`options.${i}`,e);Se(n.bindings,e),Me(n,e);let o=v(n.bindings?.textures)&&Object.keys(n.bindings.textures).length>0;return(n.uploadOrientation!==void 0||o)&&(V.includes(n.uploadOrientation)||e.push(a("invalid-value","uploadOrientation",`uploadOrientation must be ${V.join(" or ")}; a descriptor that binds a texture states it`))),n.methods!==void 0&&se(n.methods,"methods",e,(i,r)=>{(typeof i!="string"||!C.test(i)||ye.has(i)||i.startsWith("_"))&&e.push(a("invalid-name",r,`${r}: a method name is an identifier that is not private (no leading underscore), a lifecycle hook or a field of an effect`))}),e.length>0?{descriptor:null,diagnostics:e}:{descriptor:n,diagnostics:e}}function Ee(t,e){return M(t)===M(e)}function _e(t,e="capabilityDescriptors"){let n=[],o=[],i=typeof e=="function"?e:s=>`${e}.${s}`;if(t==null)return{descriptors:n,diagnostics:o};if(!Array.isArray(t))return{descriptors:n,diagnostics:[a("invalid-value",typeof e=="string"?e:"","capability descriptors are a list")]};let r=[];return t.forEach((s,l)=>{let u=i(l),c=Y(s);for(let d of c.diagnostics)o.push({...d,path:d.path?$(u,d.path):u});if(!c.descriptor)return;let p=n.findIndex(d=>d.id===c.descriptor.id&&d.version===c.descriptor.version);if(p>=0){Ee(n[p],c.descriptor)||o.push(a("conflicting-descriptor",u,`${u}: ${c.descriptor.id} version ${c.descriptor.version} differs from its descriptor at ${r[p]}`));return}n.push(c.descriptor),r.push(u)}),{descriptors:n,diagnostics:o}}function ae(t,e,n,o,i=new Set){if(!oe(t,e.type)){o.push(a("invalid-option",n,`${n} must be ${e.type==="integer"||e.type==="object"||e.type==="array"?"an":"a"} ${e.type}`));return}if(e.enum&&!e.enum.some(r=>M(r)===M(t))&&o.push(a("invalid-option",n,`${n} must be one of ${e.enum.map(r=>JSON.stringify(r)).join(", ")}`)),e.minimum!==void 0&&t<e.minimum&&o.push(a("invalid-option",n,`${n} must be at least ${e.minimum}`)),e.maximum!==void 0&&t>e.maximum&&o.push(a("invalid-option",n,`${n} must be at most ${e.maximum}`)),e.type==="object"&&le(t,e.properties??{},n,o,i),e.type==="array"&&e.items){if(i.has(t)){o.push(a("circular-value",n,`${n} references itself`));return}i.add(t);try{t.forEach((r,s)=>ae(r,e.items,`${n}.${s}`,o,i))}finally{i.delete(t)}}}function le(t,e,n,o,i=new Set){if(i.has(t)){o.push(a("circular-value",n,`${n} references itself`));return}i.add(t);try{for(let r of Object.keys(t))Object.hasOwn(e,r)||o.push(a("unknown-option",`${n}.${r}`,`${n}.${r} is not an option of this capability`));for(let[r,s]of Object.entries(e))Object.hasOwn(t,r)?ae(t[r],s,`${n}.${r}`,o,i):s.required&&o.push(a("missing-option",`${n}.${r}`,`${n}.${r} is required by this capability`))}finally{i.delete(t)}}function Re(t,e,n,o,i){for(let r of I){let s=e.bindings?.[r]??{},l=v(t.bindings?.[r])?t.bindings[r]:{};for(let[u,c]of Object.entries(l)){let p=`${o}.bindings.${r}.${u}`;if(!Object.hasOwn(s,u)){i.push(a("unknown-binding",p,`${p}: ${e.id} version ${e.version} has no ${r} role ${u}`));continue}let d=s[u].types,w=(v(n)&&Object.hasOwn(n,c)?n[c]:void 0)?.type;r==="parameters"&&d&&!d.includes(w)&&i.push(a("invalid-binding",p,`${p}: the role takes a ${d.join(" or ")} global, and ${c} is ${w}`))}for(let[u,c]of Object.entries(s))c.required&&!Object.hasOwn(l,u)&&i.push(a("missing-binding",`${o}.bindings.${r}.${u}`,`${o}.bindings.${r}.${u}: ${e.id} version ${e.version} needs this role bound`))}}function ce(t,e=[],n="capabilityDescriptors"){let o=_e(e,n),i=[...o.diagnostics],r=[];return(Array.isArray(t?.capabilities)?t.capabilities:[]).forEach((l,u)=>{let c=`capabilities.${u}`;if(!v(l)){i.push(a("invalid-value",c,`${c} must be a capability declaration object`));return}let p=o.descriptors.filter(h=>h.id===l.id),d=p.find(h=>h.version===l.version);if(!d){p.length>0?i.push(a("unsupported-capability-version",`${c}.version`,`${c}.version: ${l.id} is described for version ${p.map(h=>h.version).join(", ")}, not ${l.version}`)):r.push({id:l.id,version:l.version});return}le(v(l.options)?l.options:{},d.options??{},`${c}.options`,i),Re(l,d,t.globals,c,i)}),{diagnostics:i,complete:i.length===0&&r.length===0,unresolved:r,descriptors:o.descriptors}}function E(t,e,n){return{code:t,path:e,message:n}}function ue(t){let e=new Error(`Portable capability: ${t.map(n=>n.path?`${n.message} (${n.path})`:n.message).join("; ")}`);return e.diagnostics=t,e}var F=(t,e)=>`${t}@${e}`;function Ie(){let t=new Map;return Object.freeze({register(e={}){let{id:n,version:o,descriptor:i,create:r}=e&&typeof e=="object"?e:{},s=Y(i);if(!s.descriptor)throw ue(s.diagnostics.map(c=>({...c,path:c.path?`descriptor.${c.path}`:"descriptor"})));let l=[];if((s.descriptor.id!==n||s.descriptor.version!==o)&&l.push(E("invalid-descriptor","descriptor",`the descriptor describes ${s.descriptor.id} version ${s.descriptor.version}, not ${n} version ${o}`)),typeof r!="function"&&l.push(E("invalid-provider","create","create must be a function")),t.has(F(n,o))&&l.push(E("duplicate-provider","id",`a provider of ${n} version ${o} is already registered`)),l.length>0)throw ue(l);let u=Object.freeze({id:n,version:o,descriptor:Object.freeze(s.descriptor),create:r});return t.set(F(n,o),u),u},get(e,n){return t.get(F(e,n))??null},versions(e){return[...t.values()].filter(n=>n.id===e).map(n=>n.version)},list(){return[...t.values()].map(({id:e,version:n,descriptor:o})=>({id:e,version:n,descriptor:o}))}})}var T=Ie();function pe(t,e=T){let n=e??T;if(typeof n!="object"||typeof n.get!="function")throw new TypeError("resolvePortableCapabilities requires a capability registry");let o=Array.isArray(t?.capabilities)?t.capabilities:[],i=[],r=[];return o.forEach((s,l)=>{if(!s||typeof s!="object"){r.push(E("invalid-capability",`capabilities.${l}`,"capability declaration must be an object"));return}let u=n.get(s.id,s.version);if(u){i.push({declaration:s,provider:u});return}let c=typeof n.versions=="function"?n.versions(s.id):[];r.push(c.length>0?E("incompatible-provider",`capabilities.${l}.version`,`${s.id} is provided for version ${c.join(", ")}, not ${s.version}`):E("missing-provider",`capabilities.${l}`,`no provider is registered for capability ${s.id} version ${s.version}`))}),r.length===0&&r.push(...ce(t,i.map(s=>s.provider.descriptor)).diagnostics),{resolved:r.length===0?i:[],diagnostics:r}}var Ce=new WeakMap;function de(t,{dependencies:e,resources:n=[]}){Ce.set(t,Object.freeze({dependencies:Object.freeze([...e]),resources:Object.freeze([...n])}))}function fe(t,e){if(!t||typeof t!="object")throw new TypeError("providerContext requires an asyncInit context object");let n=e&&typeof e=="object"?e.uploadOrientation??"flipY":"flipY";return{...t,updateTexture:(o,i)=>t.updateTexture(o,i,{orientation:n})}}function me(t,e){let n=Array.isArray(e?.dependencies?.parameters)?e.dependencies.parameters:[],o=t?.bindings?.parameters&&typeof t.bindings.parameters=="object"?t.bindings.parameters:{};return n.filter(i=>Object.hasOwn(o,i)).map(i=>o[i])}function he(t,e){let n=Array.isArray(e?.dependencies?.resources)?e.dependencies.resources:[],o=t?.bindings?.textures&&typeof t.bindings.textures=="object"?t.bindings.textures:{};return n.filter(i=>Object.hasOwn(o,i)).map(i=>o[i])}var $e=new WeakMap;var Ze=Object.freeze({catalog:!0}),Ae=["onInit","onUpdate","asyncInit","onDestroy"];function je(t){if(typeof t=="string")return t;if(typeof t=="symbol")return t.toString();try{return String(t)}catch{try{let e=JSON.stringify(t);if(typeof e=="string")return e}catch{}try{return Object.prototype.toString.call(t)}catch{return"[unformattable]"}}}function Pe(t){let e=t;try{t!=null&&t.message!==void 0&&(e=t.message)}catch{e=t}return je(e)}function A(t){let e=new Error(`Portable effect: ${t.map(n=>n.path?`${n.message} (${n.path})`:n.message).join("; ")}`);return e.diagnostics=t,e}function ke(t,e,n){let o=`capabilities.${n}`,i=`${e.id} version ${e.version}`;if(t===null||typeof t!="object"||Array.isArray(t))return[{code:"invalid-provider",path:o,message:`the provider of ${i} returned no lifecycle object`}];let r=[];for(let p of Ae)t[p]!==void 0&&typeof t[p]!="function"&&r.push({code:"invalid-provider",path:o,message:`the provider of ${i} gave a ${p} that is not a function`});let s=Array.isArray(e.descriptor?.methods)?e.descriptor.methods:[],l=t.methods!==void 0,u=l&&t.methods!==null&&typeof t.methods=="object"&&!Array.isArray(t.methods)?t.methods:null;l&&!u&&r.push({code:"invalid-provider",path:o,message:`the provider of ${i} gave methods that is not an object`});let c=u?Object.keys(u):[];for(let p of s)typeof u?.[p]!="function"&&r.push({code:"invalid-provider",path:o,message:`the provider of ${i} does not give the method ${p} that its descriptor names`});for(let p of c)s.includes(p)||r.push({code:"invalid-provider",path:o,message:`the provider of ${i} gives a method ${p} that its descriptor does not name`});return r}function ve(t){let{fields:e,hooks:n,methods:o,attach:i}=Le(t,{capabilities:T,host:{},recordEmptyUse:!1});return{fields:e,hooks:n,methods:o,attach:i}}function Le(t,{capabilities:e,host:n,recordEmptyUse:o}){let{resolved:i,diagnostics:r}=pe(t,e);if(r.length>0)throw A(r);let s=[],l=[];try{i.forEach(({declaration:m,provider:f},b)=>{let g=new AbortController;s.push(g);let y=Object.fromEntries(Object.entries(m.bindings?.parameters??{}).map(([P,K])=>[P,t.globals?.[K]?.uniform??K])),x=f.create({options:structuredClone(m.options??{}),bindings:structuredClone(m.bindings??{}),uniforms:y,host:n,signal:g.signal}),D=ke(x,f,b);if(D.length>0)throw A(D);l.push(x)})}catch(m){for(let g of s)g.abort();let f=!1;try{f=!!m?.diagnostics}catch{f=!1}if(f)throw m;let b=Pe(m);throw A([{code:"failed-provider",path:`capabilities.${l.length}`,message:`a provider failed to create its lifecycle: ${b}`}])}let u=m=>l.some(f=>typeof f[m]=="function"),c={...t};delete c.capabilities,delete c.includes,delete c.starter;let p={};u("onInit")&&(p.onInit=function(){for(let f of l)f.onInit?.call(this)}),u("onUpdate")&&(p.onUpdate=function(f){let b={};for(let g of l){let y=g.onUpdate?.call(this,f);if(y&&typeof y=="object")for(let[x,D]of Object.entries(y))Object.defineProperty(b,x,{value:D,writable:!0,enumerable:!0,configurable:!0})}return b}),u("asyncInit")&&(p.asyncInit=async function(f){for(let[b,g]of l.entries()){if(b>0&&f.isCancelled())return;g.asyncInit&&await g.asyncInit.call(this,fe(f,i[b].provider.descriptor))}}),u("onDestroy")&&(p.onDestroy=function(){for(let f of[...l].reverse())f.onDestroy?.call(this)});let d={},h=new Map,w=[],O;try{let m=new S({...c,...p});if(l.forEach((g,y)=>{for(let x of Object.keys(g.methods??{}))if(x.startsWith("_")||x in m)w.push({code:"invalid-provider",path:`capabilities.${y}`,message:`the method ${x} would replace a member of the effect`});else if(h.has(x))w.push({code:"duplicate-method",path:`capabilities.${y}`,message:`the method ${x} is also added by capabilities.${h.get(x)}`});else{h.set(x,y);let D=g.methods[x];d[x]=function(...P){return D.apply(this,P)}}}),w.length>0)throw A(w);let f=[...new Set(i.flatMap(({declaration:g,provider:y})=>me(g,y.descriptor)))],b=[...new Set(i.flatMap(({declaration:g,provider:y})=>he(g,y.descriptor)))];O=i.length>0&&(o||f.length||b.length)?{dependencies:f,resources:b}:null}catch(m){for(let f of s)f.abort();throw m}return{fields:c,hooks:p,methods:d,controllers:s,attach(m){for(let[f,b]of Object.entries(d))f in m||(m[f]=b);O&&de(m,{dependencies:[...O.dependencies],resources:[...O.resources]}),$e.set(m,s)}}}var R=Object.freeze({id:"noisemaker/program-camera",version:1,description:"Renderer-owned program camera matrices and view scalars in backend clip space",dependencies:{parameters:[],resources:[]},methods:[]}),Ue=[["viewMatrix",16],["projectionMatrix",16],["inverseViewProjection",16],["viewPosition",3]],Ve=["viewNear","viewFar","viewTanHalfFov","viewOrthoHeight"];function q(t){let e=new Error(`ERR_PORTABLE_EXECUTION_CAPABILITY: noisemaker/program-camera@1 requires renderer global ${t}`);throw e.code="ERR_PORTABLE_EXECUTION_CAPABILITY",e.capability=R.id,e.version=R.version,e.uniform=t,e}var j=Object.freeze({id:R.id,version:R.version,descriptor:R,create(){return{onUpdate(t){let e=t?.uniforms;for(let[n,o]of Ue){let i=e?.[n];(!Array.isArray(i)&&!ArrayBuffer.isView(i)||i.length!==o)&&q(n);for(let r=0;r<o;r++)Number.isFinite(i[r])||q(n)}for(let n of Ve)Number.isFinite(e?.[n])||q(n)}}}});T.get(j.id,j.version)||T.register(j);var G=ve({name:"Points Billboard Render",namespace:"render",func:"pointsBillboardRender",description:"Render particles as billboard sprites",tags:["agents"],globals:{shapeMode:{type:"int",default:1,min:0,max:7,uniform:"shapeMode",choices:{texture:0,circle:1,ring:2,square:3,diamond:4,triangle:5,star:6,soft:7},randMin:1,ui:{label:"shape",control:"dropdown",category:"source"}},spriteTex:{type:"surface",default:"none",unset:"black",ui:{label:"sprite",category:"input",enabledBy:{param:"shapeMode",eq:0},control:"surface"}},blendMode:{type:"int",default:0,uniform:"blendMode",choices:{additive:0,alpha:1},ui:{label:"blend",control:"dropdown",category:"visual"}},depositOpacity:{type:"float",default:20,min:1,max:100,uniform:"depositOpacity",ui:{label:"opacity",control:"slider",category:"visual"}},pointSize:{type:"float",default:8,min:1,max:64,uniform:"pointSize",ui:{label:"point size",control:"slider",category:"visual"}},sizeVariation:{type:"float",default:0,min:0,max:100,uniform:"sizeVariation",ui:{label:"size variation",control:"slider",category:"visual"}},rotationVar:{type:"float",default:0,min:0,max:100,uniform:"rotationVar",ui:{label:"rot variation",control:"slider",category:"visual"}},seed:{type:"int",default:42,min:0,max:1e3,uniform:"seed",ui:{label:"seed",control:"slider",category:"visual"}},density:{type:"float",default:50,min:0,max:100,uniform:"density",ui:{label:"density",control:"slider",category:"visual"}},intensity:{type:"float",default:75,min:0,max:100,uniform:"intensity",ui:{label:"trail intensity",control:"slider",category:"visual"}},inputIntensity:{type:"float",default:10.15,min:0,max:100,randMin:50,uniform:"inputIntensity",ui:{label:"input mix",control:"slider",category:"visual"}},viewMode:{type:"int",default:0,min:0,max:2,uniform:"viewMode",choices:{flat:0,ortho:1,perspective:2},ui:{label:"view",control:"dropdown",category:"view"}},rotation:{type:"vec3",default:[17.1887,0,0],uniform:"rotation",min:0,max:360,ui:{label:"rotation",control:"vector3",category:"view",enabledBy:"viewMode"}},translation:{type:"vec3",default:[0,0,0],uniform:"translation",min:-100,max:100,ui:{label:"translation",control:"vector3",category:"view",enabledBy:"viewMode"}},zoom:{type:"float",default:.8,uniform:"zoom",min:.01,max:100,step:.01,ui:{label:"zoom",control:"slider",category:"view",enabledBy:"viewMode"}},sizeDistance:{type:"float",default:0,uniform:"sizeDistance",min:0,max:12.5,step:.025,ui:{label:"size fade distance",control:"slider",category:"distance",enabledBy:"viewMode"}},brightnessDistance:{type:"float",default:0,uniform:"brightnessDistance",min:0,max:12.5,step:.025,ui:{label:"brightness fade distance",control:"slider",category:"distance",enabledBy:"viewMode"}},aperture:{type:"float",default:0,uniform:"aperture",min:0,max:20,step:.1,ui:{label:"aperture",control:"slider",category:"focus",enabledBy:"viewMode"}},focalDistance:{type:"float",default:2,uniform:"focalDistance",min:0,max:12.5,step:.025,ui:{label:"focal dist",control:"slider",category:"focus",enabledBy:{and:["viewMode",{param:"aperture",gt:0}]}}},stateSize:{type:"int",default:256,uniform:"stateSize",ui:{control:!1}}},passes:(()=>{let t=[];for(let e=0;e<2;e++)t.push({name:`depthKeys_${1+e}`,type:"compute",program:"depthKeys",conditions:{runIf:[{uniform:"blendMode",equals:1},{uniform:"viewMode",equals:1+e}],skipIf:[{uniform:"viewMode",equals:0}]},inputs:{xyzTex:"global_xyz"},uniforms:{viewMode:"viewMode",rotation:"rotation",translation:"translation"},outputs:{fragColor:"depthOrderA"},defines:{VIEW_MODE:1+e}});for(let e=0;e<22;e++)t.push({name:`depthMerge${e}`,type:"compute",program:"depthMerge",conditions:{runIf:[{uniform:"blendMode",equals:1}],skipIf:[{uniform:"viewMode",equals:0}]},inputs:{orderTex:e%2?"depthOrderB":"depthOrderA"},uniforms:{runLength:2**e},outputs:{fragColor:e%2?"depthOrderA":"depthOrderB"}});t.push({name:"spriteMeanTiles",type:"compute",program:"spriteMeanTiles",conditions:{runIf:[{uniform:"shapeMode",equals:0}],skipIf:[{uniform:"aperture",equals:0},{uniform:"viewMode",equals:0}]},inputs:{spriteTex:"spriteTex"},uniforms:{shapeMode:"shapeMode",aperture:"aperture",viewMode:"viewMode"},outputs:{fragColor:"spriteMeanTiles"}}),t.push({name:"spriteMean",type:"compute",program:"spriteMean",conditions:{skipIf:[{uniform:"aperture",equals:0},{uniform:"viewMode",equals:0}]},inputs:{tilesTex:"spriteMeanTiles"},uniforms:{shapeMode:"shapeMode",aperture:"aperture",viewMode:"viewMode"},outputs:{fragColor:"spriteMean"}}),t.push({name:"clearDefocus",program:"clearDefocus",conditions:{runIf:[{uniform:"blendMode",equals:0}],skipIf:[{uniform:"aperture",equals:0},{uniform:"viewMode",equals:0}]},uniforms:{clearValue:0},outputs:{fragColor:"defocus"}});for(let e=0;e<2;e++)t.push({name:`depositDefocus_${1+e}`,program:"deposit",conditions:{runIf:[{uniform:"blendMode",equals:0},{uniform:"viewMode",equals:1+e}],skipIf:[{uniform:"aperture",equals:0},{uniform:"viewMode",equals:0}]},drawMode:"billboards",count:"input",blend:!0,inputs:{xyzTex:"global_xyz",rgbaTex:"global_rgba",orderTex:"depthOrderA",spriteTex:"spriteTex",spriteMeanTex:"spriteMean"},uniforms:{shapeMode:"shapeMode",blendMode:"blendMode",blurLayer:1,depositOpacity:"depositOpacity",density:"density",pointSize:"pointSize",sizeVariation:"sizeVariation",rotationVar:"rotationVar",seed:"seed",viewMode:"viewMode",rotation:"rotation",translation:"translation",zoom:"zoom",sizeDistance:"sizeDistance",brightnessDistance:"brightnessDistance",aperture:"aperture",focalDistance:"focalDistance"},outputs:{fragColor:"defocus"},defines:{VIEW_MODE:1+e,BLEND_MODE:0,BLUR_LAYER:1}});t.push({name:"diffuse",program:"diffuse",inputs:{trailTex:"global_billboard_trail",defocusTex:"defocus"},uniforms:{intensity:"intensity",aperture:"aperture",viewMode:"viewMode",blendMode:"blendMode"},outputs:{fragColor:"global_billboard_trail"}}),t.push({name:"copy",program:"copy",inputs:{sourceTex:"global_billboard_trail"},outputs:{fragColor:"global_billboard_trail"}});for(let e=0;e<3;e++)t.push({name:`deposit_${e}`,program:"deposit",drawMode:"billboards",count:"input",blend:!0,conditions:{runIf:[{uniform:"blendMode",equals:0},{uniform:"viewMode",equals:e}]},inputs:{xyzTex:"global_xyz",rgbaTex:"global_rgba",orderTex:"depthOrderA",spriteTex:"spriteTex",spriteMeanTex:"spriteMean"},uniforms:{shapeMode:"shapeMode",blendMode:"blendMode",blurLayer:0,depositOpacity:"depositOpacity",density:"density",pointSize:"pointSize",sizeVariation:"sizeVariation",rotationVar:"rotationVar",seed:"seed",viewMode:"viewMode",rotation:"rotation",translation:"translation",zoom:"zoom",sizeDistance:"sizeDistance",brightnessDistance:"brightnessDistance",aperture:"aperture",focalDistance:"focalDistance"},outputs:{fragColor:"global_billboard_trail"},defines:{VIEW_MODE:e,BLEND_MODE:0,BLUR_LAYER:0}});for(let e=0;e<3;e++)t.push({name:`deposit_alpha_${e}`,program:"deposit",drawMode:"billboards",count:"input",blend:["ONE","ONE_MINUS_SRC_ALPHA"],conditions:{runIf:[{uniform:"blendMode",equals:1},{uniform:"viewMode",equals:e}]},inputs:{xyzTex:"global_xyz",rgbaTex:"global_rgba",orderTex:"depthOrderA",spriteTex:"spriteTex",spriteMeanTex:"spriteMean"},uniforms:{shapeMode:"shapeMode",blendMode:"blendMode",blurLayer:0,depositOpacity:"depositOpacity",density:"density",pointSize:"pointSize",sizeVariation:"sizeVariation",rotationVar:"rotationVar",seed:"seed",viewMode:"viewMode",rotation:"rotation",translation:"translation",zoom:"zoom",sizeDistance:"sizeDistance",brightnessDistance:"brightnessDistance",aperture:"aperture",focalDistance:"focalDistance"},outputs:{fragColor:"global_billboard_trail"},defines:{VIEW_MODE:e,BLEND_MODE:1,BLUR_LAYER:0}});return t.push({name:"blend",program:"blend",inputs:{inputTex:"inputTex",trailTex:"global_billboard_trail"},uniforms:{inputIntensity:"inputIntensity",blendMode:"blendMode"},outputs:{fragColor:"outputTex"}}),t})(),textures:{depthOrderA:{width:{param:"stateSize",default:256},height:{param:"stateSize",default:256},format:"rgba32f"},depthOrderB:{width:{param:"stateSize",default:256},height:{param:"stateSize",default:256},format:"rgba32f"},spriteMeanTiles:{width:160,height:160,format:"rgba32f"},spriteMean:{width:5,height:5,format:"rgba32f"},defocus:{width:"25%",height:"25%",format:"rgba16f"},global_billboard_trail:{width:"100%",height:"100%",format:"rgba16f"}},openCategories:["source","visual"],capabilities:[{id:"noisemaker/program-camera",version:1}],tiling:"none",tilingReason:"reads shared particle state buffers and scatters billboard geometry across the full frame",cooperatingGroups:[{group:"particles",role:"reader",resources:{global_xyz:"read",global_rgba:"read"}}],paramAliases:{tex:"spriteTex"}}),Ne=new class extends S{constructor(){super(),Object.assign(this,structuredClone(G.fields)),G.attach(this)}onUpdate(...t){return G.hooks.onUpdate.apply(this,t)}},z=Ne;var ge={blend:{glsl:`#version 300 es
precision highp float;

uniform sampler2D inputTex;
uniform sampler2D trailTex;
uniform vec2 resolution;
uniform float inputIntensity;
uniform int blendMode;

out vec4 fragColor;

void main() {
    vec2 uv = gl_FragCoord.xy / resolution;

    vec4 inputColor = texture(inputTex, uv);
    vec4 trailColor = texture(trailTex, uv);

    float t = inputIntensity / 100.0;
    vec4 scaledInput = inputColor * t;

    vec3 outRGB;
    float outAlpha;

    if (blendMode == 1) {
        // Alpha mode: trail stores premultiplied values (rgb = actual_color * alpha).
        // Use premultiplied OVER operator then convert to straight for output.
        outAlpha = trailColor.a + scaledInput.a * (1.0 - trailColor.a);
        vec3 outRGB_pre = trailColor.rgb + scaledInput.rgb * scaledInput.a * (1.0 - trailColor.a);
        outRGB = outAlpha > 0.0 ? outRGB_pre / outAlpha : vec3(0.0);
    } else {
        // Additive mode: clamp trail to [0,1] then screen-blend with input (avoids overflow).
        vec3 trail = clamp(trailColor.rgb, 0.0, 1.0);
        float trailPresence = max(max(trail.r, trail.g), trail.b);
        outRGB = trail + scaledInput.rgb * (1.0 - trail);
        outAlpha = max(trailPresence, scaledInput.a);
    }

    fragColor = clamp(vec4(outRGB, outAlpha), 0.0, 1.0);
}
`,wgsl:`// Blend pass - combines input with accumulated trails

@group(0) @binding(0) var u_sampler: sampler;
@group(0) @binding(1) var inputTex: texture_2d<f32>;
@group(0) @binding(2) var trailTex: texture_2d<f32>;
@group(0) @binding(3) var<uniform> resolution: vec2<f32>;
@group(0) @binding(4) var<uniform> inputIntensity: f32;
@group(0) @binding(5) var<uniform> blendMode: i32;

@fragment
fn main(@builtin(position) position: vec4<f32>) -> @location(0) vec4<f32> {
    let size = max(resolution, vec2<f32>(1.0));
    var uv = position.xy / size;

    let inputColor = textureSample(inputTex, u_sampler, uv);
    let trailColor = textureSample(trailTex, u_sampler, uv);

    let t = inputIntensity / 100.0;
    let scaledInput = inputColor * t;

    var outRGB: vec3<f32>;
    var outAlpha: f32;

    if (blendMode == 1) {
        // Alpha mode: trail stores premultiplied values (rgb = actual_color * alpha).
        // Use premultiplied OVER operator then convert to straight for output.
        outAlpha = trailColor.a + scaledInput.a * (1.0 - trailColor.a);
        let outRGB_pre = trailColor.rgb + scaledInput.rgb * scaledInput.a * (1.0 - trailColor.a);
        outRGB = select(vec3<f32>(0.0), outRGB_pre / outAlpha, outAlpha > 0.0);
    } else {
        // Additive mode: clamp trail to [0,1] then screen-blend with input (avoids overflow).
        let trail = clamp(trailColor.rgb, vec3<f32>(0.0), vec3<f32>(1.0));
        let trailPresence = max(max(trail.r, trail.g), trail.b);
        outRGB = trail + scaledInput.rgb * (1.0 - trail);
        outAlpha = max(trailPresence, scaledInput.a);
    }

    return clamp(vec4<f32>(outRGB, outAlpha), vec4<f32>(0.0), vec4<f32>(1.0));
}
`},clearDefocus:{glsl:`#version 300 es
precision highp float;
uniform float clearValue;
out vec4 fragColor;
void main() {
    fragColor = vec4(clearValue);
}
`,wgsl:`@group(0) @binding(0) var<uniform> clearValue: f32;
@fragment
fn main() -> @location(0) vec4f {
    return vec4f(clearValue);
}
`},copy:{glsl:`#version 300 es
precision highp float;

// Copy Pass - Blit source to destination (for ping-pong correction)

uniform sampler2D sourceTex;
uniform vec2 resolution;

out vec4 fragColor;

void main() {
    vec2 uv = gl_FragCoord.xy / resolution;
    fragColor = texture(sourceTex, uv);
}
`,wgsl:`// Copy Pass - Blit source to destination (for ping-pong correction)

@group(0) @binding(0) var u_sampler: sampler;
@group(0) @binding(1) var sourceTex: texture_2d<f32>;
@group(0) @binding(2) var<uniform> resolution: vec2<f32>;

@fragment
fn main(@builtin(position) position: vec4<f32>) -> @location(0) vec4<f32> {
    let uv = position.xy / resolution;
    return textureSample(sourceTex, u_sampler, uv);
}
`},deposit:{vertex:`#version 300 es
precision highp float;
precision highp sampler2D;

// Billboard Deposit Vertex Shader - Scatter agents as billboard quads

uniform sampler2D xyzTex;
uniform sampler2D rgbaTex;
uniform sampler2D orderTex;
uniform vec2 fullResolution;
uniform vec2 resolution;
uniform vec2 tileOffset;
uniform float density;
uniform float pointSize;
uniform float sizeVariation;
uniform float rotationVar;
uniform float seed;
uniform int shapeMode;
const int blendMode = BLEND_MODE;
const int blurLayer = BLUR_LAYER;

// 3D view: the content's own transform, read through the program camera
const int viewMode = VIEW_MODE;
uniform vec3 rotation;              // radians (the host converts the parameter's degrees), about the content's centre, X then Y then Z
uniform vec3 translation;           // world units
uniform float zoom;                 // image scale about its centre
// Distances, in world units
uniform float sizeDistance;
uniform float brightnessDistance;
uniform float aperture;
uniform float focalDistance;

// The program camera's view globals
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform float viewTanHalfFov;
uniform float viewOrthoHeight;
uniform float aspect;

out vec4 vColor;
out vec2 vSpriteUV;
out float vBlurRadius;

// Rotate about X, then Y, then Z (R = Rz * Ry * Rx), angles in radians.
vec3 rotateXYZ(vec3 p, vec3 a) {
    p = vec3(p.x, p.y * cos(a.x) - p.z * sin(a.x), p.y * sin(a.x) + p.z * cos(a.x));
    p = vec3(p.x * cos(a.y) + p.z * sin(a.y), p.y, -p.x * sin(a.y) + p.z * cos(a.y));
    return vec3(p.x * cos(a.z) - p.y * sin(a.z), p.x * sin(a.z) + p.y * cos(a.z), p.z);
}

// A point of the full image, in normalized device coordinates, as this
// target's clip position. The program camera's projection maps the plane at
// view depth 1 onto the full image, so the result carries a tile's
// sub-frustum and the backend's clip conversion. Depth is 0: particles write
// none, and clip by their own distances.
vec4 imageToClip(vec2 ndc) {
    vec4 clip = projectionMatrix * vec4(ndc.x * aspect * viewTanHalfFov, ndc.y * viewTanHalfFov, -1.0, 1.0);
    return vec4(clip.xy, 0.0, clip.w);
}

uint hash_uint(uint s) {
    uint state = s * 747796405u + 2891336453u;
    uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    return (word >> 22u) ^ word;
}

float hash(float n) {
    return float(hash_uint(floatBitsToUint(n + seed))) / 4294967295.0;
}

void main() {
    vBlurRadius = 0.0;
#if BLUR_LAYER == 1
    if (aperture <= 0.0) {
        gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
        vColor = vec4(0.0);
        vSpriteUV = vec2(0.0);
        return;
    }
#endif
    // Each quad uses 6 vertices (2 triangles)
    int particleID = gl_VertexID / 6;
    int vertexInQuad = gl_VertexID % 6;
    
    // Get state size from xyz texture dimensions
    ivec2 texSize = textureSize(xyzTex, 0);
    int stateSize = texSize.x;
    int totalAgents = stateSize * stateSize;
    
    // Cull particles beyond texture size
    if (particleID >= totalAgents) {
        gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
        vColor = vec4(0.0);
        vSpriteUV = vec2(0.0);
        return;
    }
    
    if (blendMode == 1 && viewMode != 0) {
        particleID = int(texelFetch(orderTex, ivec2(particleID % stateSize, particleID / stateSize), 0).g);
    }

    // Density-based culling
    float cullThreshold = density / 100.0;
    float particleRandom = fract(float(particleID) * 0.618033988749895);
    if (particleRandom > cullThreshold) {
        gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
        vColor = vec4(0.0);
        vSpriteUV = vec2(0.0);
        return;
    }
    
    // Calculate UV for this particle
    int x = particleID % stateSize;
    int y = particleID / stateSize;
    
    // Read particle position and color
    vec4 pos = texelFetch(xyzTex, ivec2(x, y), 0);
    vec4 col = texelFetch(rgbaTex, ivec2(x, y), 0);
    
    // Check if particle is alive (pos.w >= 0.5 means alive)
    if (pos.w < 0.5) {
        gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
        vColor = vec4(0.0);
        vSpriteUV = vec2(0.0);
        return;
    }
    
    // The center in the full image's normalized device coordinates (same as pointsRender)
    vec2 ndc;
    float cameraDepth = 0.0;
    float cameraDistance = 0.0;
    float projectedScale = 1.0;

    if (viewMode == 0) {
        // 2D mode: positions are normalized 0..1 across the full image
        ndc = pos.xy * 2.0 - 1.0;
    } else {
        vec3 p = pos.xyz;

        // Detect if this is a 2D system (coords in 0-1) or 3D attractor (coords \xB140)
        bool is2DSystem = viewMode == 1 && abs(p.z) < 1.0 && p.x >= 0.0 && p.x <= 1.0 && p.y >= 0.0 && p.y <= 1.0;

        if (is2DSystem) {
            p.xy = p.xy - 0.5;
            p.z = 0.0;
        }

        // Content to world: agent units over 40, rotated about the content's
        // centre, then moved. Then into the program camera's view. The depth
        // terms read the view depth and distance, in world units, in every 3D mode.
        vec3 world = rotateXYZ(p / 40.0, rotation) + translation;
        vec3 v = (viewMatrix * vec4(world, 1.0)).xyz;
        cameraDepth = -v.z;
        cameraDistance = length(v);

        if (viewMode == 2) {
            // Perspective: cull at a view depth of 0.0025 world units, before division.
            if (cameraDepth <= 0.0025) {
                gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
                vColor = vec4(0.0);
                vSpriteUV = vec2(0.0);
                return;
            }
            ndc = v.xy / (cameraDepth * viewTanHalfFov * vec2(aspect, 1.0));
            // Point size is normalized to the size at 2 world units under a 60 degree view.
            projectedScale = 2.0 * zoom / (viewTanHalfFov * 1.732050808 * cameraDepth);
        } else {
            // Orthographic: aspect-correct, with the camera's height. A 2D
            // system projects at 140 times its view position.
            vec2 viewXY = is2DSystem ? v.xy * 140.0 : v.xy;
            ndc = 2.0 * viewXY / (viewOrthoHeight * vec2(aspect, 1.0));
        }
        ndc *= zoom;
    }

    // Per-particle size variation (seeded deterministic)
    float sizeNoise = hash(float(particleID));
    float sizeMultiplier = 1.0 - (sizeVariation / 100.0) * (sizeNoise - 0.5);
    float sizeFade = 1.0;
    float brightnessFade = 1.0;
    float blurPixels = 0.0;
    if (viewMode != 0) {
        if (sizeDistance > 0.0) sizeFade = 1.0 - smoothstep(0.0, sizeDistance, cameraDistance);
        if (brightnessDistance > 0.0) brightnessFade = 1.0 - smoothstep(0.0, brightnessDistance, cameraDistance);
        blurPixels = min(32.0, aperture * abs(cameraDepth - focalDistance) / max(abs(cameraDepth), 0.0025));
    }
    float baseSize = pointSize * sizeMultiplier * projectedScale;
    // Textured blur integrates nodes across the whole source square. A
    // procedural footprint needs only its center's displacement as padding.
    float blurRadius = blurPixels / max(baseSize, 0.001);
    // Match the normalized fragment kernel's minimum support. Keep the
    // requested radius for interpolation and resolution-layer selection.
    float supportRadius = blurPixels > 0.0 ? max(blurRadius, 0.62582015) : 0.0;
    float supportPixels = blurPixels > 0.0 ? max(blurPixels, baseSize * 0.62582015) : 0.0;
    // Only broad, fully softened additive footprints can use the smaller
    // target. Complementary weights prevent a focus transition from popping.
    float lowWeight = blendMode == 0 ? smoothstep(4.0, 8.0, blurPixels * sizeFade) * smoothstep(0.5, 1.0, blurRadius) : 0.0;
    float layerWeight = blurLayer == 1 ? lowWeight : 1.0 - lowWeight;
    float blurPadding = blurPixels > 0.0 ? (shapeMode == 0 ? 0.5 : (shapeMode == 5 ? 0.04 : 0.0)) : 0.0;
    float finalSize = (baseSize * (1.0 + 2.0 * blurPadding) + 2.0 * supportPixels) * sizeFade;
    if (finalSize <= 0.0 || brightnessFade <= 0.0 || layerWeight <= 0.0) {
        gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
        vColor = vec4(0.0);
        vSpriteUV = vec2(0.0);
        return;
    }
    vBlurRadius = blurRadius;
    
    // Per-particle rotation (seeded deterministic)
    float rotationNoise = hash(float(particleID) + 1234.5);
    float spriteAngle = (rotationVar / 100.0) * rotationNoise * 6.283185; // 0 to 2\u03C0

    // Convert pixel size to the full image's normalized device units
    vec2 pixelToNdc = 2.0 / fullResolution;
    float halfSize = finalSize * 0.5;
    vec2 sizeNdc = halfSize * pixelToNdc;
    
    // Quad vertex offsets (two triangles: 0-1-2, 2-1-3)
    // Winding order for proper face culling
    vec2 offsets[6];
    offsets[0] = vec2(-1.0, -1.0); // bottom-left
    offsets[1] = vec2( 1.0, -1.0); // bottom-right
    offsets[2] = vec2(-1.0,  1.0); // top-left
    offsets[3] = vec2(-1.0,  1.0); // top-left
    offsets[4] = vec2( 1.0, -1.0); // bottom-right
    offsets[5] = vec2( 1.0,  1.0); // top-right
    
    vec2 offset = offsets[vertexInQuad];
    
    // Apply rotation to offset
    float cosR = cos(spriteAngle);
    float sinR = sin(spriteAngle);
    vec2 rotatedOffset = vec2(
        offset.x * cosR - offset.y * sinR,
        offset.x * sinR + offset.y * cosR
    );

    // Scale offset, add to center position, and place the corner on the target
    vec2 corner = ndc + rotatedOffset * sizeNdc;
    if (viewMode == 0) {
        // Flat mode takes a tiled export's tile as an image offset. Untiled,
        // the scale is exactly 1 and the shift exactly 0, so the corner is
        // written directly, with no projection round trip.
        vec2 tileScale = fullResolution / resolution;
        vec2 tileShift = (fullResolution - 2.0 * tileOffset - resolution) / resolution;
        gl_Position = vec4(corner * tileScale + tileShift, 0.0, 1.0);
    } else {
        gl_Position = imageToClip(corner);
    }
    vColor = col * brightnessFade * layerWeight;
    
    // Sprite UV coordinates (0-1 range)
    vSpriteUV = offset * (0.5 + blurPadding + supportRadius) + 0.5;
}
`,fragment:`#version 300 es
precision highp float;

// Billboard Deposit Fragment Shader - SDF shapes or sprite texture

uniform sampler2D spriteTex;
uniform sampler2D spriteMeanTex;
uniform int shapeMode;
uniform float depositOpacity;

in vec4 vColor;
in vec2 vSpriteUV;
in float vBlurRadius;

out vec4 fragColor;

vec4 shadeSprite(vec2 uv) {
    float opacity = depositOpacity / 100.0;

    if (shapeMode == 0) {
        // Texture mode: sample sprite texture
        vec4 spriteColor = texture(spriteTex, uv);
        return vec4(spriteColor.rgb * vColor.rgb, spriteColor.a * vColor.a) * opacity;
    } else {
        // Procedural SDF shapes
        vec2 p = uv - 0.5;
        float sdf;
        float alpha;

        if (shapeMode == 1) {
            // Circle
            sdf = length(p) - 0.45;
        } else if (shapeMode == 2) {
            // Ring
            sdf = abs(length(p) - 0.35) - 0.08;
        } else if (shapeMode == 3) {
            // Square
            sdf = max(abs(p.x), abs(p.y)) - 0.4;
        } else if (shapeMode == 4) {
            // Diamond
            sdf = abs(p.x) + abs(p.y) - 0.45;
        } else if (shapeMode == 5) {
            // Equilateral triangle (Inigo Quilez SDF)
            float r = 0.25;
            float k = 1.732050808; // sqrt(3)
            vec2 t = vec2(abs(p.x) - r, p.y - 0.04 + r / k);
            if (t.x + k * t.y > 0.0) t = vec2(t.x - k * t.y, -k * t.x - t.y) / 2.0;
            t.x -= clamp(t.x, -2.0 * r, 0.0);
            sdf = -length(t) * sign(t.y);
        } else if (shapeMode == 6) {
            // 5-point star (Inigo Quilez SDF \u2014 straight edges)
            float r = 0.35;
            float rf = 0.4;
            vec2 k1 = vec2(0.809016994375, -0.587785252292);
            vec2 k2 = vec2(-k1.x, k1.y);
            vec2 s = vec2(abs(p.x), p.y);
            s -= 2.0 * max(dot(k1, s), 0.0) * k1;
            s -= 2.0 * max(dot(k2, s), 0.0) * k2;
            s.x = abs(s.x);
            s.y -= r;
            vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0.0, 1.0);
            float h = clamp(dot(s, ba) / dot(ba, ba), 0.0, r);
            sdf = length(s - ba * h) * sign(s.y * ba.x - s.x * ba.y);
        } else {
            // Soft (7) \u2014 gaussian falloff
            alpha = exp(-dot(p, p) * 8.0);
            return vec4(vColor.rgb * alpha, alpha * vColor.a) * opacity;
        }

        alpha = 1.0 - smoothstep(-0.02, 0.02, sdf);
        return vec4(vColor.rgb * alpha, alpha * vColor.a) * opacity;
    }
}

vec4 blurSample(vec2 uv) {
    if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return vec4(0.0);
    return shadeSprite(uv);
}

// Each source-grid contribution has continuous, symmetric support. Keeping
// their locations preserves both color and coverage centers during defocus.
float blurWeight(vec2 uv, vec2 center, float expansion) {
    vec2 p = (uv - center) / expansion;
    float gaussian = exp(-dot(p, p) / 0.0648) * (1.0 - smoothstep(0.45, 0.5, length(p)));
    // Integral of the tapered radial kernel is 0.19724318. Its minimum
    // expansion keeps the normalized peak <= 1 without discarding mass.
    float normalization = 1.0 / (0.19724318 * expansion * expansion);
    return gaussian * normalization;
}

vec4 shadeParticle() {
#if VIEW_MODE == 0
    return shadeSprite(vSpriteUV);
#else
    if (vBlurRadius <= 0.0) return shadeSprite(vSpriteUV);
    float expansion = max(1.0 + 2.0 * vBlurRadius, 2.2516403);
    vec4 blurred = vec4(0.0);
    if (shapeMode == 0) {
        for (int y = 0; y < 5; y++) {
            for (int x = 0; x < 5; x++) {
                vec4 source = texelFetch(spriteMeanTex, ivec2(x, y), 0);
                blurred += source * blurWeight(vSpriteUV, vec2(x, y) / 4.0, expansion);
            }
        }
        blurred *= vColor * (depositOpacity / 100.0);
    } else {
        vec4 meanColor = texelFetch(spriteMeanTex, ivec2(0), 0) * vColor * (depositOpacity / 100.0);
        vec2 center = shapeMode == 5 ? vec2(0.5, 0.54) : vec2(0.5);
        blurred = meanColor * blurWeight(vSpriteUV, center, expansion);
    }
    if (vBlurRadius >= 0.5) return blurred;
    return mix(blurSample(vSpriteUV), blurred, smoothstep(0.0, 0.5, vBlurRadius));
#endif
}

void main() {
    vec4 color = shadeParticle();
    fragColor = color;
}
`,wgsl:`// Billboard Deposit Shader - Scatter agents as billboard quads

struct Uniforms {
    fullResolution: vec2<f32>,
    resolution: vec2<f32>,
    tileOffset: vec2<f32>,
    shapeMode: i32,
    depositOpacity: f32,
    density: f32,
    pointSize: f32,
    sizeVariation: f32,
    rotationVar: f32,
    seed: i32,
    // 3D view: the content's own transform, read through the program camera
    rotation: vec3<f32>,     // radians (the host converts the parameter's degrees), about the content's centre, X then Y then Z
    translation: vec3<f32>,  // world units
    zoom: f32,               // image scale about its centre
    // Distances, in world units
    sizeDistance: f32,
    brightnessDistance: f32,
    aperture: f32,
    focalDistance: f32,
    // The program camera's view globals
    viewMatrix: mat4x4<f32>,
    projectionMatrix: mat4x4<f32>,
    viewTanHalfFov: f32,
    viewOrthoHeight: f32,
    aspect: f32,
};

struct VertexOutput {
    @builtin(position) position: vec4<f32>,
    @location(0) color: vec4<f32>,
    @location(1) spriteUV: vec2<f32>,
    @location(2) blurRadius: f32,
};

@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var xyzTex: texture_2d<f32>;
@group(0) @binding(2) var rgbaTex: texture_2d<f32>;
@group(0) @binding(6) var orderTex: texture_2d<f32>;

fn hash_uint_bb(seed: u32) -> u32 {
    var state = seed * 747796405u + 2891336453u;
    let word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    return (word >> 22u) ^ word;
}

fn hash(n: f32) -> f32 {
    return f32(hash_uint_bb(bitcast<u32>(n + f32(u.seed)))) / 4294967295.0;
}

// Rotate about X, then Y, then Z (R = Rz * Ry * Rx), angles in radians.
fn rotateXYZ(q: vec3<f32>, a: vec3<f32>) -> vec3<f32> {
    var p = vec3<f32>(q.x, q.y * cos(a.x) - q.z * sin(a.x), q.y * sin(a.x) + q.z * cos(a.x));
    p = vec3<f32>(p.x * cos(a.y) + p.z * sin(a.y), p.y, -p.x * sin(a.y) + p.z * cos(a.y));
    return vec3<f32>(p.x * cos(a.z) - p.y * sin(a.z), p.x * sin(a.z) + p.y * cos(a.z), p.z);
}

// A point of the full image, in normalized device coordinates, as this
// target's clip position. The program camera's projection maps the plane at
// view depth 1 onto the full image, so the result carries a tile's
// sub-frustum and the backend's clip conversion. Depth is 0: particles write
// none, and clip by their own distances.
fn imageToClip(ndc: vec2<f32>) -> vec4<f32> {
    let clip = u.projectionMatrix * vec4<f32>(ndc.x * u.aspect * u.viewTanHalfFov, ndc.y * u.viewTanHalfFov, -1.0, 1.0);
    return vec4<f32>(clip.xy, 0.0, clip.w);
}

@vertex
fn vertexMain(@builtin(vertex_index) vertexIndex: u32) -> VertexOutput {
    var out: VertexOutput;

    if (BLUR_LAYER == 1 && (VIEW_MODE == 0 || u.aperture <= 0.0 || BLEND_MODE != 0)) {
        out.position = vec4f(2.0, 2.0, 0.0, 1.0);
        return out;
    }
    // Each quad uses 6 vertices (2 triangles)
    var particleID = i32(vertexIndex) / 6;
    let vertexInQuad = i32(vertexIndex) % 6;
    
    // Get state size from xyz texture dimensions
    let texSize = textureDimensions(xyzTex, 0);
    let stateSize = i32(texSize.x);
    let totalAgents = stateSize * stateSize;
    
    // Cull particles beyond texture size
    if (particleID >= totalAgents) {
        out.position = vec4<f32>(2.0, 2.0, 0.0, 1.0);
        out.color = vec4<f32>(0.0);
        out.spriteUV = vec2<f32>(0.0);
        return out;
    }
    
    if (BLEND_MODE == 1 && VIEW_MODE != 0) {
        particleID = i32(textureLoad(orderTex, vec2i(particleID % stateSize, particleID / stateSize), 0).g);
    }

    // Density-based culling
    let cullThreshold = u.density / 100.0;
    let particleRandom = fract(f32(particleID) * 0.618033988749895);
    if (particleRandom > cullThreshold) {
        out.position = vec4<f32>(2.0, 2.0, 0.0, 1.0);
        out.color = vec4<f32>(0.0);
        out.spriteUV = vec2<f32>(0.0);
        return out;
    }
    
    // Calculate UV for this particle
    let x = particleID % stateSize;
    let y = particleID / stateSize;
    
    // Read particle position and color
    let pos = textureLoad(xyzTex, vec2<i32>(x, y), 0);
    let col = textureLoad(rgbaTex, vec2<i32>(x, y), 0);
    
    // Check if particle is alive (pos.w >= 0.5 means alive)
    if (pos.w < 0.5) {
        out.position = vec4<f32>(2.0, 2.0, 0.0, 1.0);
        out.color = vec4<f32>(0.0);
        out.spriteUV = vec2<f32>(0.0);
        return out;
    }
    
    // The center in the full image's normalized device coordinates
    var ndc: vec2<f32>;
    var cameraDepth = 0.0;
    var cameraDistance = 0.0;
    var projectedScale = 1.0;

    if (VIEW_MODE == 0) {
        // 2D mode: positions are normalized 0..1 across the full image
        ndc = pos.xy * 2.0 - 1.0;
    } else {
        var p = pos.xyz;

        // Detect if this is a 2D system or 3D attractor
        let is2DSystem = VIEW_MODE == 1 && abs(p.z) < 1.0 && p.x >= 0.0 && p.x <= 1.0 && p.y >= 0.0 && p.y <= 1.0;

        if (is2DSystem) {
            p = vec3<f32>(p.x - 0.5, p.y - 0.5, 0.0);
        }

        // Content to world: agent units over 40, rotated about the content's
        // centre, then moved. Then into the program camera's view. The depth
        // terms read the view depth and distance, in world units, in every 3D mode.
        let world = rotateXYZ(p / 40.0, u.rotation) + u.translation;
        let v = (u.viewMatrix * vec4<f32>(world, 1.0)).xyz;
        cameraDepth = -v.z;
        cameraDistance = length(v);

        if (VIEW_MODE == 2) {
            // Perspective: cull at a view depth of 0.0025 world units, before division.
            if (cameraDepth <= 0.0025) {
                out.position = vec4f(2.0, 2.0, 0.0, 1.0);
                out.color = vec4f(0.0);
                out.spriteUV = vec2f(0.0);
                return out;
            }
            ndc = v.xy / (cameraDepth * u.viewTanHalfFov * vec2<f32>(u.aspect, 1.0));
            // Point size is normalized to the size at 2 world units under a 60 degree view.
            projectedScale = 2.0 * u.zoom / (u.viewTanHalfFov * 1.732050808 * cameraDepth);
        } else {
            // Orthographic: aspect-correct, with the camera's height. A 2D
            // system projects at 140 times its view position.
            let viewXY = select(v.xy, v.xy * 140.0, is2DSystem);
            ndc = 2.0 * viewXY / (u.viewOrthoHeight * vec2<f32>(u.aspect, 1.0));
        }
        ndc = ndc * u.zoom;
    }
    
    // Per-particle size variation (seeded deterministic)
    let sizeNoise = hash(f32(particleID));
    let sizeMultiplier = 1.0 - (u.sizeVariation / 100.0) * (sizeNoise - 0.5);
    var sizeFade = 1.0;
    var brightnessFade = 1.0;
    var blurPixels = 0.0;
    if (VIEW_MODE != 0) {
        if (u.sizeDistance > 0.0) { sizeFade = 1.0 - smoothstep(0.0, u.sizeDistance, cameraDistance); }
        if (u.brightnessDistance > 0.0) { brightnessFade = 1.0 - smoothstep(0.0, u.brightnessDistance, cameraDistance); }
        blurPixels = min(32.0, u.aperture * abs(cameraDepth - u.focalDistance) / max(abs(cameraDepth), 0.0025));
    }
    let baseSize = u.pointSize * sizeMultiplier * projectedScale;
    // Keep the source square padding only for textured spatial nodes.
    let blurRadius = blurPixels / max(baseSize, 0.001);
    // Match the normalized kernel's minimum support without changing the
    // requested radius used by interpolation and resolution-layer selection.
    let supportRadius = select(0.0, max(blurRadius, 0.62582015), blurPixels > 0.0);
    let supportPixels = select(0.0, max(blurPixels, baseSize * 0.62582015), blurPixels > 0.0);
    let lowWeight = select(0.0, smoothstep(4.0, 8.0, blurPixels * sizeFade) * smoothstep(0.5, 1.0, blurRadius), BLEND_MODE == 0);
    let layerWeight = select(1.0 - lowWeight, lowWeight, BLUR_LAYER == 1);
    let proceduralPadding = select(0.0, 0.04, u.shapeMode == 5);
    let blurPadding = select(0.0, select(proceduralPadding, 0.5, u.shapeMode == 0), blurPixels > 0.0);
    let finalSize = (baseSize * (1.0 + 2.0 * blurPadding) + 2.0 * supportPixels) * sizeFade;
    if (finalSize <= 0.0 || brightnessFade <= 0.0 || layerWeight <= 0.0) {
        out.position = vec4f(2.0, 2.0, 0.0, 1.0);
        out.color = vec4f(0.0);
        out.spriteUV = vec2f(0.0);
        return out;
    }
    out.blurRadius = blurRadius;
    
    // Per-particle rotation (seeded deterministic)
    let rotationNoise = hash(f32(particleID) + 1234.5);
    let spriteAngle = (u.rotationVar / 100.0) * rotationNoise * 6.283185; // 0 to 2\u03C0

    // Convert pixel size to the full image's normalized device units
    let pixelToNdc = 2.0 / u.fullResolution;
    let halfSize = finalSize * 0.5;
    let sizeNdc = halfSize * pixelToNdc;
    
    // Quad vertex offsets (two triangles: 0-1-2, 2-1-3)
    var offsets: array<vec2<f32>, 6>;
    offsets[0] = vec2<f32>(-1.0, -1.0); // bottom-left
    offsets[1] = vec2<f32>( 1.0, -1.0); // bottom-right
    offsets[2] = vec2<f32>(-1.0,  1.0); // top-left
    offsets[3] = vec2<f32>(-1.0,  1.0); // top-left
    offsets[4] = vec2<f32>( 1.0, -1.0); // bottom-right
    offsets[5] = vec2<f32>( 1.0,  1.0); // top-right
    
    let offset = offsets[vertexInQuad];
    
    // Apply rotation to offset
    let cosR = cos(spriteAngle);
    let sinR = sin(spriteAngle);
    let rotatedOffset = vec2<f32>(
        offset.x * cosR - offset.y * sinR,
        offset.x * sinR + offset.y * cosR
    );

    // Scale offset, add to center position, and place the corner on the target
    if (VIEW_MODE == 0) {
        // Flat mode takes a tiled export's tile as an image offset. Untiled,
        // the scale is exactly 1 and the shift exactly 0, so the corner is
        // written directly, with no projection round trip. WebGPU clip y
        // runs opposite to GL's, so the corner and its shift change sign in y.
        let corner = vec2<f32>(ndc.x, -ndc.y) + vec2<f32>(rotatedOffset.x, -rotatedOffset.y) * sizeNdc;
        let tileScale = u.fullResolution / u.resolution;
        let tileShift = (u.fullResolution - 2.0 * u.tileOffset - u.resolution) / u.resolution;
        out.position = vec4<f32>(corner.x * tileScale.x + tileShift.x, corner.y * tileScale.y - tileShift.y, 0.0, 1.0);
    } else {
        out.position = imageToClip(ndc + rotatedOffset * sizeNdc);
    }
    out.color = col * brightnessFade * layerWeight;
    
    // Sprite UV coordinates (0-1 range)
    out.spriteUV = offset * (0.5 + blurPadding + supportRadius) + 0.5;

    return out;
}

@group(0) @binding(3) var spriteTex: texture_2d<f32>;
@group(0) @binding(4) var spriteSampler: sampler;
@group(0) @binding(5) var spriteMeanTex: texture_2d<f32>;

fn shadeSprite(uv: vec2f, color: vec4f) -> vec4f {
    let opacity = u.depositOpacity / 100.0;

    if (u.shapeMode == 0) {
        // Texture mode: sample sprite texture
        let spriteColor = textureSampleLevel(spriteTex, spriteSampler, uv, 0.0);
        return vec4<f32>(spriteColor.rgb * color.rgb, spriteColor.a * color.a) * opacity;
    }

    // Procedural SDF shapes
    let p = uv - 0.5;
    var sdf: f32;
    var alpha: f32;

    if (u.shapeMode == 1) {
        // Circle
        sdf = length(p) - 0.45;
    } else if (u.shapeMode == 2) {
        // Ring
        sdf = abs(length(p) - 0.35) - 0.08;
    } else if (u.shapeMode == 3) {
        // Square
        sdf = max(abs(p.x), abs(p.y)) - 0.4;
    } else if (u.shapeMode == 4) {
        // Diamond
        sdf = abs(p.x) + abs(p.y) - 0.45;
    } else if (u.shapeMode == 5) {
        // Equilateral triangle (Inigo Quilez SDF)
        let r = 0.25;
        let k = 1.732050808; // sqrt(3)
        var t = vec2<f32>(abs(p.x) - r, p.y - 0.04 + r / k);
        if (t.x + k * t.y > 0.0) { t = vec2<f32>(t.x - k * t.y, -k * t.x - t.y) / 2.0; }
        t.x -= clamp(t.x, -2.0 * r, 0.0);
        sdf = -length(t) * sign(t.y);
    } else if (u.shapeMode == 6) {
        // 5-point star (Inigo Quilez SDF \u2014 straight edges)
        let r = 0.35;
        let rf = 0.4;
        let k1 = vec2<f32>(0.809016994375, -0.587785252292);
        let k2 = vec2<f32>(-k1.x, k1.y);
        var s = vec2<f32>(abs(p.x), p.y);
        s -= 2.0 * max(dot(k1, s), 0.0) * k1;
        s -= 2.0 * max(dot(k2, s), 0.0) * k2;
        s.x = abs(s.x);
        s.y -= r;
        let ba = rf * vec2<f32>(-k1.y, k1.x) - vec2<f32>(0.0, 1.0);
        let h = clamp(dot(s, ba) / dot(ba, ba), 0.0, r);
        sdf = length(s - ba * h) * sign(s.y * ba.x - s.x * ba.y);
    } else {
        // Soft (7) \u2014 gaussian falloff
        alpha = exp(-dot(p, p) * 8.0);
        return vec4<f32>(color.rgb * alpha, alpha * color.a) * opacity;
    }

    alpha = 1.0 - smoothstep(-0.02, 0.02, sdf);
    return vec4<f32>(color.rgb * alpha, alpha * color.a) * opacity;
}

fn blurSample(uv: vec2f, color: vec4f) -> vec4f {
    if (any(uv < vec2f(0.0)) || any(uv > vec2f(1.0))) { return vec4f(0.0); }
    return shadeSprite(uv, color);
}

// Continuous source-grid footprints retain RGBA mass and spatial centers.
fn blurWeight(uv: vec2f, center: vec2f, expansion: f32) -> f32 {
    let p = (uv - center) / expansion;
    let gaussian = exp(-dot(p, p) / 0.0648) * (1.0 - smoothstep(0.45, 0.5, length(p)));
    // The tapered radial kernel has integral 0.19724318. Minimum expansion
    // bounds its normalized peak without discarding source contribution.
    let normalization = 1.0 / (0.19724318 * expansion * expansion);
    return gaussian * normalization;
}

fn shadeParticle(in: VertexOutput) -> vec4f {
    if (VIEW_MODE == 0) { return shadeSprite(in.spriteUV, in.color); }
    if (in.blurRadius <= 0.0) { return shadeSprite(in.spriteUV, in.color); }
    let expansion = max(1.0 + 2.0 * in.blurRadius, 2.2516403);
    var blurred = vec4f(0.0);
    if (u.shapeMode == 0) {
        for (var y = 0; y < 5; y++) {
            for (var x = 0; x < 5; x++) {
                let source = textureLoad(spriteMeanTex, vec2i(x, y), 0);
                blurred += source * blurWeight(in.spriteUV, vec2f(f32(x), f32(y)) / 4.0, expansion);
            }
        }
        blurred *= in.color * (u.depositOpacity / 100.0);
    } else {
        let meanColor = textureLoad(spriteMeanTex, vec2i(0), 0) * in.color * (u.depositOpacity / 100.0);
        let center = select(vec2f(0.5), vec2f(0.5, 0.54), u.shapeMode == 5);
        blurred = meanColor * blurWeight(in.spriteUV, center, expansion);
    }
    if (in.blurRadius >= 0.5) { return blurred; }
    return mix(blurSample(in.spriteUV, in.color), blurred, smoothstep(0.0, 0.5, in.blurRadius));
}

@fragment
fn fragmentMain(in: VertexOutput) -> @location(0) vec4f {
    let color = shadeParticle(in);
    return color;
}
`},depthKeys:{glsl:`#version 300 es
precision highp float;
precision highp sampler2D;
precision highp int;

uniform sampler2D xyzTex;
const int viewMode = VIEW_MODE;
uniform vec3 rotation;      // radians (the host converts the parameter's degrees), about the content's centre, X then Y then Z
uniform vec3 translation;   // world units
uniform mat4 viewMatrix;    // the program camera's view
out vec4 fragColor;

// Rotate about X, then Y, then Z (R = Rz * Ry * Rx), angles in radians.
vec3 rotateXYZ(vec3 p, vec3 a) {
    p = vec3(p.x, p.y * cos(a.x) - p.z * sin(a.x), p.y * sin(a.x) + p.z * cos(a.x));
    p = vec3(p.x * cos(a.y) + p.z * sin(a.y), p.y, -p.x * sin(a.y) + p.z * cos(a.y));
    return vec3(p.x * cos(a.z) - p.y * sin(a.z), p.x * sin(a.z) + p.y * cos(a.z), p.z);
}

void main() {
    ivec2 coord = ivec2(gl_FragCoord.xy);
    ivec2 dims = textureSize(xyzTex, 0);
    vec4 pos = texelFetch(xyzTex, coord, 0);
    vec3 p = pos.xyz;
    if (viewMode == 1 && abs(p.z) < 1.0 && p.x >= 0.0 && p.x <= 1.0 && p.y >= 0.0 && p.y <= 1.0) {
        p.xy -= 0.5;
        p.z = 0.0;
    }
    // The deposit's own transform: content to world, then into the view.
    vec3 world = rotateXYZ(p / 40.0, rotation) + translation;
    // The camera looks down its view -Z, so ascending view z gives
    // back-to-front draw order. Original slot breaks ties and retains
    // per-particle identity.
    float depth = (viewMatrix * vec4(world, 1.0)).z;
    // A non-finite key breaks the merge ordering and can duplicate valid IDs.
    float key = pos.w >= 0.5 && abs(depth) <= 3.402823466e38 ? depth : 3.402823466e38;
    fragColor = vec4(key, float(coord.y * dims.x + coord.x), 0.0, 1.0);
}
`,wgsl:`struct Uniforms {
    rotation: vec3<f32>,      // radians (the host converts the parameter's degrees), about the content's centre, X then Y then Z
    translation: vec3<f32>,   // world units
    viewMatrix: mat4x4<f32>,  // the program camera's view
}
@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var xyzTex: texture_2d<f32>;

// Rotate about X, then Y, then Z (R = Rz * Ry * Rx), angles in radians.
fn rotateXYZ(q: vec3f, a: vec3f) -> vec3f {
    var p = vec3f(q.x, q.y * cos(a.x) - q.z * sin(a.x), q.y * sin(a.x) + q.z * cos(a.x));
    p = vec3f(p.x * cos(a.y) + p.z * sin(a.y), p.y, -p.x * sin(a.y) + p.z * cos(a.y));
    return vec3f(p.x * cos(a.z) - p.y * sin(a.z), p.x * sin(a.z) + p.y * cos(a.z), p.z);
}

@fragment
fn main(@builtin(position) fragCoord: vec4f) -> @location(0) vec4f {
    let coord = vec2i(fragCoord.xy);
    let dims = vec2i(textureDimensions(xyzTex, 0));
    let pos = textureLoad(xyzTex, coord, 0);
    var p = pos.xyz;
    if (VIEW_MODE == 1 && abs(p.z) < 1.0 && p.x >= 0.0 && p.x <= 1.0 && p.y >= 0.0 && p.y <= 1.0) {
        p = vec3f(p.xy - 0.5, 0.0);
    }
    // The deposit's own transform: content to world, then into the view. The
    // camera looks down its view -Z, so ascending view z is back to front.
    let world = rotateXYZ(p / 40.0, u.rotation) + u.translation;
    let depth = (u.viewMatrix * vec4f(world, 1.0)).z;
    let key = select(3.402823466e38, depth, pos.w >= 0.5 && abs(depth) <= 3.402823466e38);
    return vec4f(key, f32(coord.y * dims.x + coord.x), 0.0, 1.0);
}
`},depthMerge:{glsl:`#version 300 es
precision highp float;
precision highp sampler2D;
precision highp int;

uniform sampler2D orderTex;
uniform int runLength;
out vec4 fragColor;

vec2 keyAt(int index, int width) {
    return texelFetch(orderTex, ivec2(index % width, index / width), 0).rg;
}
bool before(vec2 a, vec2 b) {
    return a.x < b.x || (a.x == b.x && a.y <= b.y);
}

void main() {
    ivec2 dims = textureSize(orderTex, 0);
    ivec2 coord = ivec2(gl_FragCoord.xy);
    int index = coord.y * dims.x + coord.x;
    int count = dims.x * dims.y;
    if (runLength >= count) {
        fragColor = texelFetch(orderTex, coord, 0);
        return;
    }
    int start = (index / (2 * runLength)) * (2 * runLength);
    int lengthA = min(runLength, count - start);
    int lengthB = min(runLength, count - start - lengthA);
    int diagonal = index - start;
    int low = max(0, diagonal - lengthB);
    int high = min(diagonal, lengthA);
    // Find the partition for this output position in the two sorted runs.
    for (int step = 0; step < 22 && low < high; step++) {
        int mid = (low + high) / 2;
        int other = diagonal - mid;
        if (mid < lengthA && other > 0 && before(keyAt(start + mid, dims.x), keyAt(start + lengthA + other - 1, dims.x))) {
            low = mid + 1;
        } else {
            high = mid;
        }
    }
    int other = diagonal - low;
    vec2 a = low < lengthA ? keyAt(start + low, dims.x) : vec2(3.402823466e38);
    vec2 b = other < lengthB ? keyAt(start + lengthA + other, dims.x) : vec2(3.402823466e38);
    fragColor = vec4(before(a, b) ? a : b, 0.0, 1.0);
}
`,wgsl:`@group(0) @binding(0) var orderTex: texture_2d<f32>;
@group(0) @binding(1) var<uniform> runLength: i32;

fn keyAt(index: i32, width: i32) -> vec2f {
    return textureLoad(orderTex, vec2i(index % width, index / width), 0).rg;
}
fn before(a: vec2f, b: vec2f) -> bool {
    return a.x < b.x || (a.x == b.x && a.y <= b.y);
}

@fragment
fn main(@builtin(position) fragCoord: vec4f) -> @location(0) vec4f {
    let dims = vec2i(textureDimensions(orderTex, 0));
    let coord = vec2i(fragCoord.xy);
    let index = coord.y * dims.x + coord.x;
    let count = dims.x * dims.y;
    if (runLength >= count) { return textureLoad(orderTex, coord, 0); }
    let start = (index / (2 * runLength)) * (2 * runLength);
    let lengthA = min(runLength, count - start);
    let lengthB = min(runLength, count - start - lengthA);
    let diagonal = index - start;
    var low = max(0, diagonal - lengthB);
    var high = min(diagonal, lengthA);
    for (var step = 0; step < 22 && low < high; step++) {
        let mid = (low + high) / 2;
        let other = diagonal - mid;
        if (mid < lengthA && other > 0 && before(keyAt(start + mid, dims.x), keyAt(start + lengthA + other - 1, dims.x))) {
            low = mid + 1;
        } else {
            high = mid;
        }
    }
    let other = diagonal - low;
    var a = vec2f(3.402823466e38);
    var b = vec2f(3.402823466e38);
    if (low < lengthA) { a = keyAt(start + low, dims.x); }
    if (other < lengthB) { b = keyAt(start + lengthA + other, dims.x); }
    return vec4f(select(b, a, before(a, b)), 0.0, 1.0);
}
`},diffuse:{glsl:`#version 300 es
precision highp float;

// Diffuse Pass - Decay existing trail

uniform sampler2D trailTex;
uniform sampler2D defocusTex;
uniform vec2 resolution;
uniform float intensity;
uniform float aperture;
uniform int viewMode;
uniform int blendMode;

out vec4 fragColor;

vec4 sampleDefocus(vec2 uv) {
    // Internal targets use nearest sampling. Interpolate all four channels
    // explicitly so the lower-resolution footprint remains smooth.
    ivec2 dims = textureSize(defocusTex, 0);
    vec2 p = uv * vec2(dims) - 0.5;
    ivec2 lo = ivec2(floor(p));
    vec2 f = fract(p);
    ivec2 a = clamp(lo, ivec2(0), dims - 1);
    ivec2 b = clamp(lo + 1, ivec2(0), dims - 1);
    return mix(mix(texelFetch(defocusTex, a, 0), texelFetch(defocusTex, ivec2(b.x, a.y), 0), f.x),
        mix(texelFetch(defocusTex, ivec2(a.x, b.y), 0), texelFetch(defocusTex, b, 0), f.x), f.y);
}

void main() {
    vec2 uv = gl_FragCoord.xy / resolution;
    
    // Sample the trail texture directly (no blur)
    vec4 trailColor = texture(trailTex, uv);
    
    // Apply intensity decay (persistence)
    // intensity=100 means no decay, intensity=0 means instant fade
    float decay = clamp(intensity / 100.0, 0.0, 1.0);
    fragColor = clamp(trailColor * decay, 0.0, 1.0);
    if (blendMode == 0 && aperture > 0.0 && viewMode != 0) fragColor += sampleDefocus(uv);
}
`,wgsl:`// Diffuse Pass - Decay existing trail

struct Uniforms {
    resolution: vec2<f32>,
    intensity: f32,
    aperture: f32,
    viewMode: i32,
    blendMode: i32,
};

@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var trailTex: texture_2d<f32>;
@group(0) @binding(2) var trailSampler: sampler;
@group(0) @binding(3) var defocusTex: texture_2d<f32>;

fn sampleDefocus(uv: vec2f) -> vec4f {
    let dims = vec2i(textureDimensions(defocusTex));
    let p = uv * vec2f(dims) - 0.5;
    let lo = vec2i(floor(p));
    let f = fract(p);
    let a = clamp(lo, vec2i(0), dims - 1);
    let b = clamp(lo + 1, vec2i(0), dims - 1);
    return mix(mix(textureLoad(defocusTex, a, 0), textureLoad(defocusTex, vec2i(b.x, a.y), 0), f.x),
        mix(textureLoad(defocusTex, vec2i(a.x, b.y), 0), textureLoad(defocusTex, b, 0), f.x), f.y);
}

@fragment
fn main(@builtin(position) fragCoord: vec4<f32>) -> @location(0) vec4<f32> {
    let uv = fragCoord.xy / u.resolution;
    
    // Sample the trail texture directly (no blur)
    let trailColor = textureSample(trailTex, trailSampler, uv);
    
    // Apply intensity decay (persistence)
    // intensity=100 means no decay, intensity=0 means instant fade
    let decay = clamp(u.intensity / 100.0, 0.0, 1.0);
    let decayed = clamp(trailColor * decay, vec4<f32>(0.0), vec4<f32>(1.0));
    if (u.blendMode != 0 || u.aperture <= 0.0 || u.viewMode == 0) { return decayed; }
    return decayed + sampleDefocus(uv);
}
`},spriteMean:{glsl:`#version 300 es
precision highp float;
precision highp int;
uniform sampler2D tilesTex;
uniform int shapeMode;
uniform float aperture;
uniform int viewMode;
out vec4 fragColor;

float proceduralCoverage() {
    // Means of the same 5x5 centered SDF samples, evaluated in double
    // precision and rounded once to f32. Recompute if a shape changes.
    // Fixed values avoid driver-dependent coverage drift during defocus.
    if (shapeMode == 1) return 0.713220537;
    if (shapeMode == 2) return 0.310907274;
    if (shapeMode == 3) return 0.680000007;
    if (shapeMode == 4) return 0.519999981;
    if (shapeMode == 5) return 0.0951406509;
    if (shapeMode == 6) return 0.103062622;
    return 0.362012237; // Soft shape and the existing fallback.
}

void main() {
    if (aperture <= 0.0 || viewMode == 0) { fragColor = vec4(0.0); return; }
    if (shapeMode != 0) {
        fragColor = vec4(proceduralCoverage());
        return;
    }
    ivec2 origin = ivec2(gl_FragCoord.xy) * 32;
    vec4 total = vec4(0.0);
    for (int y = 0; y < 32; y++) {
        for (int x = 0; x < 32; x++) {
            total += texelFetch(tilesTex, origin + ivec2(x, y), 0);
        }
    }
    fragColor = total;
}
`,wgsl:`struct Uniforms {
    shapeMode: i32,
    aperture: f32,
    viewMode: i32,
}
@group(0) @binding(0) var tilesTex: texture_2d<f32>;
@group(0) @binding(1) var<uniform> u: Uniforms;

fn proceduralCoverage() -> f32 {
    // Means of the same 5x5 centered SDF samples, evaluated in double
    // precision and rounded once to f32. Recompute if a shape changes.
    // Fixed values avoid driver-dependent coverage drift during defocus.
    if (u.shapeMode == 1) { return 0.713220537; }
    if (u.shapeMode == 2) { return 0.310907274; }
    if (u.shapeMode == 3) { return 0.680000007; }
    if (u.shapeMode == 4) { return 0.519999981; }
    if (u.shapeMode == 5) { return 0.0951406509; }
    if (u.shapeMode == 6) { return 0.103062622; }
    return 0.362012237; // Soft shape and the existing fallback.
}

@fragment
fn main(@builtin(position) coord: vec4f) -> @location(0) vec4f {
    if (u.aperture <= 0.0 || u.viewMode == 0) { return vec4f(0.0); }
    if (u.shapeMode != 0) {
        return vec4f(proceduralCoverage());
    }
    let origin = vec2i(coord.xy) * 32;
    var total = vec4f(0.0);
    for (var y = 0; y < 32; y++) {
        for (var x = 0; x < 32; x++) {
            total += textureLoad(tilesTex, origin + vec2i(x, y), 0);
        }
    }
    return total;
}
`},spriteMeanTiles:{glsl:`#version 300 es
precision highp float;
precision highp int;
uniform sampler2D spriteTex;
uniform int shapeMode;
uniform float aperture;
uniform int viewMode;
out vec4 fragColor;

// Each of 5x5 spatial nodes has 32x32 reduction tiles. Bilinear weights
// preserve source mass and first moments independently for all RGBA channels.
void main() {
    if (shapeMode != 0 || aperture <= 0.0 || viewMode == 0) { fragColor = vec4(0.0); return; }
    ivec2 dims = textureSize(spriteTex, 0);
    ivec2 coord = ivec2(gl_FragCoord.xy);
    ivec2 node = coord / 32;
    ivec2 tile = coord % 32;
    ivec2 start = max(tile * dims / 32, (node - 1) * dims / 4 - 1);
    ivec2 end = min((tile + 1) * dims / 32, (node + 1) * dims / 4 + 1);
    vec4 total = vec4(0.0);
    for (int y = start.y; y < end.y; y++) {
        for (int x = start.x; x < end.x; x++) {
            vec2 uv = (vec2(x, y) + 0.5) / vec2(dims);
            vec2 weight = max(vec2(0.0), 1.0 - abs(uv * 4.0 - vec2(node)));
            total += texelFetch(spriteTex, ivec2(x, y), 0) * (weight.x * weight.y);
        }
    }
    fragColor = total / float(dims.x * dims.y);
}
`,wgsl:`struct Uniforms {
    shapeMode: i32,
    aperture: f32,
    viewMode: i32,
}
@group(0) @binding(0) var spriteTex: texture_2d<f32>;
@group(0) @binding(1) var<uniform> u: Uniforms;

// Bilinear spatial weights preserve RGBA mass and first moments.
@fragment
fn main(@builtin(position) coord: vec4f) -> @location(0) vec4f {
    if (u.shapeMode != 0 || u.aperture <= 0.0 || u.viewMode == 0) { return vec4f(0.0); }
    let dims = vec2i(textureDimensions(spriteTex, 0));
    let node = vec2i(coord.xy) / 32;
    let tile = vec2i(coord.xy) % 32;
    let start = max(tile * dims / 32, (node - vec2i(1)) * dims / 4 - vec2i(1));
    let end = min((tile + vec2i(1)) * dims / 32, (node + vec2i(1)) * dims / 4 + vec2i(1));
    var total = vec4f(0.0);
    for (var y = start.y; y < end.y; y++) {
        for (var x = start.x; x < end.x; x++) {
            let uv = (vec2f(f32(x), f32(y)) + 0.5) / vec2f(dims);
            let weight = max(vec2f(0.0), 1.0 - abs(uv * 4.0 - vec2f(node)));
            total += textureLoad(spriteTex, vec2i(x, y), 0) * (weight.x * weight.y);
        }
    }
    return total / f32(dims.x * dims.y);
}
`}},be=`# pointsBillboardRender

Render agent particles as billboard sprites with built-in shapes or texture sampling

## Description

Each particle is rendered as a quad with a procedural SDF shape or external texture. Shapes include circle, ring, square, diamond, triangle, star, and a soft gaussian glow. Particles can be sized, rotated, and varied per-particle using deterministic noise.

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| shapeMode | int | circle | texture/circle/ring/square/diamond/triangle/star/soft | Particle shape |
| spriteTex | surface | none | - | Sprite texture (only used when shape is "texture") |
| blendMode | int | additive | additive/alpha | Blend mode |
| depositOpacity | float | 20 | 1-100 | Deposit opacity \u2014 scales particle contribution to reduce additive blowout |
| pointSize | float | 8 | 1-64 | Point size |
| sizeVariation | float | 0 | 0-100 | Size variation |
| rotationVar | float | 0 | 0-100 | Rotation variation |
| seed | int | 42 | 0-1000 | Seed |
| density | float | 50 | 0-100 | Density |
| intensity | float | 75 | 0-100 | Trail intensity |
| inputIntensity | float | 10.15 | 0-100 | Input mix |
| viewMode | int | flat | flat/ortho/perspective | View |
| rotation | vec3 | 17.1887, 0, 0 | 0-360 per component | Turns the content about its centre, in degrees, X then Y then Z |
| translation | vec3 | 0, 0, 0 | -100-100 per component | Moves the turned content, in world units |
| zoom | float | 0.8 | 0.01-100 | Scales the projected image about its centre |
| sizeDistance | float | 0 | 0-12.5 | Distance from the camera, in world units, at which particle size reaches zero; 0 disables the fade |
| brightnessDistance | float | 0 | 0-12.5 | Distance from the camera, in world units, at which brightness and alpha reach zero; 0 disables the fade |
| aperture | float | 0 | 0-20 | Defocus strength in pixels; 0 keeps particles sharp |
| focalDistance | float | 2 | 0-12.5 | Depth along the camera's view, in world units, where particles stay sharp |
| stateSize | int | 256 | - | Particle state texture size, inherited from upstream pointsEmit (no UI control) |

The orthographic and perspective modes show the content through the program's camera, which \`camera(\u2026)\` declares (or the scene's \`camera()\` node), and which \`pointsRender\` and the other 3D renderers share. Agent positions map to world units by dividing by 40. \`rotation\` and \`translation\` place the content in the world; the camera's \`fov\` sets the perspective view and its \`height\` the orthographic one. Use \`heightGrid()\` after \`pointsEmit()\` to create an XZ landscape with Y elevation. The distance fades use the distance from the camera; focus uses the depth along its view; both run in the orthographic mode too. Perspective clips particles at or behind a view depth of 0.0025 world units, with no far plane, and sizes each one by its depth, at its own size 2 world units from a 60 degree camera. Set trail intensity to 0 for clean camera movement. Flat mode ignores \`rotation\`, \`translation\`, \`zoom\`, the camera and the distance controls, and in a tiled export it takes the tile as an image offset.

## Usage

\`\`\`
search synth, filter, render

noise(seed: 1, ridges: true)
  .write(o0)

noise(seed: 2, ridges: true)
  .pointsBillboardRender(spriteTex: read(o0))
  .write(o1)

render(o1)
\`\`\`
`;if(z&&Object.keys(ge).length>0){z.shaders||(z.shaders={});for(let[t,e]of Object.entries(ge))z.shaders[t]={...e}}z&&be&&(z.help=be);var at="render/pointsBillboardRender",lt="render",ct="pointsBillboardRender",ut=z;export{ut as default,at as effectId,ct as effectName,be as help,lt as namespace};
