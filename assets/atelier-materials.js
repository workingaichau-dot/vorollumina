/* Lighting and surfaces of the display model. The studio and the GLB export
   retain their own illumination controls. No product photograph is mapped. */
(() => {
  let reflections;
  function softboxes(T) {
    if (reflections) return reflections;
    const width=512,height=256,channels=new Float32Array(width*height*4);
    const panels=[[.21,.34,.09,.16,4.2],[.64,.27,.055,.14,2.3],[.85,.44,.025,.22,1.6]];
    for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
      const u=x/width,v=y/height;
      let light=.045+.09*Math.max(0,1-2*v);
      for(const [cx,cy,rx,ry,power] of panels) {
        const dx=(u-cx)/rx,dy=(v-cy)/ry;
        light+=power*Math.exp(-Math.pow(dx,4)-Math.pow(dy,4));
      }
      channels.set([light*.99,light,light*1.045,1],4*(x+y*width));
    }
    reflections=new T.DataTexture(channels,width,height,T.RGBAFormat,T.FloatType);
    reflections.mapping=T.EquirectangularReflectionMapping;
    reflections.minFilter=T.LinearFilter;reflections.magFilter=T.LinearFilter;
    reflections.needsUpdate=true;
    return reflections;
  }
  function frostedLens(T,cool) {
    return new T.ShaderMaterial({
      uniforms:{edge:{value:new T.Color(cool?0x8e81ff:0xffb650)},core:{value:new T.Color(cool?0xedf6ff:0xfff2d7)}},
      vertexShader:`varying vec3 n; varying vec3 sight; varying float h;
        void main(){vec4 mv=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);sight=-mv.xyz;h=position.y;gl_Position=projectionMatrix*mv;}`,
      fragmentShader:`uniform vec3 edge,core;varying vec3 n,sight;varying float h;
        void main(){float facing=max(0.,dot(normalize(n),normalize(sight)));float body=1.-smoothstep(-.2,1.,h);
        float density=pow(facing,.82)*(.62+.38*body);
        vec3 color=mix(edge,core,density)*1.65;
        gl_FragColor=vec4(color,density*(.9+.10*body));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`,
      transparent:true,depthWrite:false
    });
  }
  window.VoroAtelierSurface=(T,model,sku)=>{
    const materials=model.userData.materials;
    for(const mat of new Set(Object.values(materials))) {
      if(!mat.isMeshStandardMaterial)continue;
      mat.envMap=softboxes(T);
      mat.envMapIntensity = (mat === materials.gold || mat === materials.halo) ? 0.68 : 0.60;
      mat.needsUpdate=true;
    }
    for(const mat of [materials.wood,materials.woodDark]){
      mat.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec3 timber;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n timber=position;');
        shader.fragmentShader='varying vec3 timber;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
          float grain=timber.x+0.09*sin(timber.z*4.1)+.025*sin(timber.y*18.);
          diffuseColor.rgb*=.91+.09*sin(grain*110.+sin(grain*61.))+.07*sin(grain*35.);`);
      };
      mat.needsUpdate=true;
    }
    model.traverse(node=>{
      if(node.name==='Emitter_Point') {
        node.color.set(sku==='C1'?0xbab7ff:0xffce8a);
        node.position.y=.49;
        node.intensity=sku==='C1'?.77:.63;
      }
      if(node.name!=='Emitter_Glow')return;
      node.geometry.dispose();
      node.geometry=new T.SphereGeometry(1,32,20);
      node.material=frostedLens(T,sku==='C1');
      node.position.y=.35;
      node.scale.set(.275,.32,.275);
      node.castShadow=false;node.receiveShadow=false;
    });
  };
})();
