// Small WebGL viewer for the archive GLB files. viewer(canvas) returns show({blob,skin}). skin (optional PNG blob) replaces the texture of the "Skin" material.
let stopViewer=()=>{};
function viewer(cv){
  const gl=cv.getContext('webgl',{antialias:true});if(!gl||!gl.getExtension('OES_element_index_uint')){cv.replaceWith('3D preview needs WebGL.');return()=>{}}
  const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);return x},P=gl.createProgram();
  gl.attachShader(P,sh(gl.VERTEX_SHADER,'attribute vec3 p,n;attribute vec2 t;uniform vec3 c;uniform vec4 r;uniform vec2 s;varying vec2 u;varying float l;vec3 R(vec3 v){v=vec3(r.x*v.x+r.y*v.z,v.y,r.x*v.z-r.y*v.x);return vec3(v.x,r.z*v.y-r.w*v.z,r.w*v.y+r.z*v.z);}void main(){vec3 v=R(p-c);u=t;l=.55+.45*max(0.,dot(R(n),vec3(.3,.6,.74)));gl_Position=vec4(v.xy*s,-v.z*s.y*.3,1.);}'));
  gl.attachShader(P,sh(gl.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D m;uniform vec4 k;uniform float cut;varying vec2 u;varying float l;void main(){vec4 a=texture2D(m,u);if(a.a<cut)discard;gl_FragColor=vec4(a.rgb*k.rgb*l,1.);}'));
  gl.linkProgram(P);gl.useProgram(P);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
  const U=n=>gl.getUniformLocation(P,n),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let M=null,yaw=.6,pitch=.45,drag=null,raf,seq=0;
  cv.onpointerdown=e=>{drag=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)};cv.onpointerup=cv.onpointercancel=()=>drag=null;
  cv.onpointermove=e=>{if(drag){yaw+=(e.clientX-drag[0])*.01;pitch=Math.max(-1.5,Math.min(1.5,pitch+(e.clientY-drag[1])*.01));drag=[e.clientX,e.clientY]}};
  function frame(){
    raf=requestAnimationFrame(frame);const d=devicePixelRatio||1,w=cv.clientWidth*d|0,h=cv.clientHeight*d|0;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
    gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);if(!M)return;
    if(!drag&&!still)yaw+=.006;const z=1.7/M.size;
    gl.uniform3fv(U('c'),M.c);gl.uniform4f(U('r'),Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch));gl.uniform2f(U('s'),z*Math.min(1,h/w),z*Math.min(1,w/h));
    for(const x of M.prims){gl.bindTexture(gl.TEXTURE_2D,x.tex);gl.uniform4fv(U('k'),x.k);gl.uniform1f(U('cut'),x.cut);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,x.ib);gl.drawElements(gl.TRIANGLES,x.n,gl.UNSIGNED_INT,0)}
  }
  frame();stopViewer=()=>{cancelAnimationFrame(raf);gl.getExtension('WEBGL_lose_context')?.loseContext();stopViewer=()=>{}};
  return async f=>{
    const me=++seq,b=await f.blob.arrayBuffer(),n=new DataView(b).getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,n))),bin=28+n;
    const view=i=>{const v=j.bufferViews[i];return new Uint8Array(b,bin+v.byteOffset,v.byteLength)};
    const imgs=await Promise.all((j.images||[]).map(i=>createImageBitmap(new Blob([view(i.bufferView)],{type:'image/png'}),{premultiplyAlpha:'none'}))),skin=f.skin&&await createImageBitmap(f.skin,{premultiplyAlpha:'none'});if(me!==seq||gl.isContextLost())return;
    const at=j.meshes[0].primitives[0].attributes,ab=(name,a,k)=>{const l=gl.getAttribLocation(P,name);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,view(j.accessors[a].bufferView),gl.STATIC_DRAW);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,k,gl.FLOAT,false,0,0)};
    ab('p',at.POSITION,3);ab('n',at.NORMAL,3);ab('t',at.TEXCOORD_0,2);
    const{min,max}=j.accessors[at.POSITION],prims=j.meshes[0].primitives.map(x=>{
      const m=j.materials[x.material],pb=m.pbrMetallicRoughness,t=pb.baseColorTexture&&j.textures[pb.baseColorTexture.index],im=skin&&m.name==='Skin'?skin:t&&imgs[t.source],tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
      if(im)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
      const pot=!im||!(im.width&im.width-1)&&!(im.height&im.height-1);
      for(const q of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,q,gl.NEAREST);for(const q of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,q,pot?gl.REPEAT:gl.CLAMP_TO_EDGE);
      const ib=gl.createBuffer(),a=j.accessors[x.indices];gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,view(a.bufferView),gl.STATIC_DRAW);
      return{tex,ib,n:a.count,k:pb.baseColorFactor,cut:m.alphaMode==='MASK'?m.alphaCutoff:0};
    });
    M={c:min.map((x,i)=>(x+max[i])/2),size:Math.hypot(...min.map((x,i)=>max[i]-x))||1,prims};
  };
}
