import * as T from 'three/webgpu';

// Humanoit bind-space landmarks. Apply once before posing the skeleton.
export function applyAppearance(scene: T.Group, signs: Set<string>) {
  const bell = (d: number, width: number) => Math.exp(-((d / width) ** 2));
  const eyes = signs.has('pink-eyes-right-crusting');
  const flush = signs.has('flushed');
  const tired = signs.has('fatigue');
  const shin = signs.has('right-shin-inflammation');
  const knee = signs.has('right-knee-enlargement');
  const head = scene.getObjectByName('mixamorigHead')!;
  const hand = scene.getObjectByName('mixamorigRightHandIndex2')!;
  const joint = scene.getObjectByName('mixamorigRightLeg')!;
  const center = scene.worldToLocal(joint.getWorldPosition(new T.Vector3()));
  const ankle = scene.worldToLocal(scene.getObjectByName('mixamorigRightFoot')!.getWorldPosition(new T.Vector3()));
  const target = center.clone().lerp(ankle, knee ? 0 : 0.47);
  scene.traverse(mesh => {
    if (!(mesh instanceof T.SkinnedMesh)) return;
    const material = mesh.material;
    const geo = mesh.geometry;
    const pos = geo.attributes.position;
    if (eyes && material.name === 'Cornea and iris') {
      geo.computeBoundingBox();
      const right = geo.boundingBox!.max.x < 0;
      mesh.material = material.clone();
      mesh.material.color.setHex(right ? 0xff8984 : 0xffc5bf);
    }
    if (material.name !== 'Character surface') return;
    if (flush || tired || eyes) {
      const color = geo.attributes.color ?? new T.BufferAttribute(new Float32Array(pos.count * 3).fill(1),3);
      for (let i=0;i<pos.count;i++) {
        const x = Math.abs(pos.getX(i)), y = pos.getY(i);
        if (y < 1.49 || y > 1.61 || pos.getZ(i) < .045) continue;
        const cheek = flush ? .52*bell(x-.043,.026)*bell(y-1.548,.023) : 0;
        const lid = bell(x-.032,.019)*bell(y-1.574,.008);
        const shadow = tired ? .29*lid : 0;
        color.setXYZ(i, color.getX(i)*(1-shadow+.13*cheek),
          color.getY(i)*(1-shadow-.47*cheek-(eyes ? .44*lid : 0)),
          color.getZ(i)*(1-shadow-.31*cheek-(eyes ? .35*lid : 0)));
      }
      geo.setAttribute('color',color);
      material.vertexColors = true;
    }
    if (shin || knee) {
      for (let i=0;i<pos.count;i++) {
        const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
        if (x >= 0 || Math.abs(y-target.y) > .16) continue;
        const amount = knee ? .19*bell(y-target.y,.052) :
          .085*bell(y-target.y,.075)*bell(z-target.z-.045,.045);
        pos.setXYZ(i,x+(x-target.x)*amount,y,z+(z-target.z)*amount);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    }
  });
  function bead(x:number,y:number,z:number,r:number,h:number,clear=false) {
    const drop = new T.Mesh(new T.SphereGeometry(1,12,8),new T.MeshStandardMaterial({
      color: clear ? 0xe4f6ff : 0xe3bf79, roughness: clear ? .09 : .62,
      transparent: clear, opacity: clear ? .4 : 1,
    }));
    drop.scale.set(r,h,r);
    drop.position.copy(head.worldToLocal(scene.localToWorld(new T.Vector3(x,y,z))));
    drop.raycast = () => {};
    if (!clear) drop.name = 'lash-crust';
    head.add(drop);
  }
  if (eyes) {
    for (const [x,y,z,r,h] of [
      [-.019,1.58,.093,.002,.0016],[-.021,1.579,.094,.0021,.0013],
      [-.024,1.578,.094,.0014,.0018],[-.027,1.578,.094,.001,.001],
      [-.032,1.577,.094,.0014,.001],[-.034,1.578,.093,.001,.0009],
    ]) bead(x,y,z,r,h);
  }
  if (signs.has('runny-nose')) {
    bead(-.009,1.542,.116,.0025,.004,true);
    bead(-.009,1.538,.116,.002,.002,true);
  }
  if (signs.has('tissue')) {
    const paper = new T.PlaneGeometry(.095,.095,9,9);
    const p = paper.attributes.position;
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i), y=p.getY(i);
      p.setXYZ(i,x*(.7-5*y),y-.035,.008*Math.sin(200*x+24*y)+.004*Math.cos(114*y));
    }
    paper.computeVertexNormals();
    const tissue = new T.Mesh(paper,new T.MeshStandardMaterial({color:0xfffefa,side:T.DoubleSide}));
    tissue.raycast = () => {};
    hand.add(tissue);
    tissue.position.set(0,0,.007);
  }
}

// Work in bind space so garments and skin keep the same proportions through poses.
export function personalize(scene:T.Group,id:string){
  const index=Number(id.split('_')[1])-1;
  const styles=[
    [0x759bb3,.97,.75,0x743923],[0xe3b28d,1,1,0x281e20],[0x70ad9a,1.04,.62,0x5a3122],
    [0xc58270,1.07,.91,0x211819],[0xcab3dd,.96,1.08,0x724131],[0x7aafba,1,.7,0x553527],
    [0xb3ad77,1.05,.84,0x362226],[0x946b86,1.04,.65,0x887876],[0x497988,.97,.86,0xaca7a2]
  ];
  const style=styles[index];
  if(!style)return;
  const [color,width,length,tint]=style;
  scene.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh))return;
    const mat=mesh.material;
    if(['bodice','sleeves','neckline','cuffs'].includes(mat.name))mat.color.setHex(color);
    const hair=mat.name==='Fitted cards';
    if(hair){
      mat.emissive.setHex(tint);
      mat.emissiveMap=mat.map;
      mat.emissiveIntensity=index>=7?1:1.7;
    }
    const pos=mesh.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
      const y=pos.getY(i),x=pos.getX(i);
      if(hair && y<1.56)pos.setY(i,1.56+(y-1.56)*length);
      const shape=(width-1)*Math.exp(-(((y-1.04)/.28)**2));
      pos.setX(i,x*(1+shape));
      pos.setZ(i,pos.getZ(i)*(1+shape));
    }
    pos.needsUpdate=true;
    mesh.geometry.computeBoundingSphere();
  });
}
