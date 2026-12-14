// GeoJSON uses longitude/latitude; recorded GPS objects use latitude/longitude.
export function satellitePolygons(value) {
  if(typeof value==='string'){try{return satellitePolygons(JSON.parse(value));}catch{return [];}}
  if(!value)return [];
  if(value.type==='Feature')return satellitePolygons(value.geometry);
  let polygons;
  if(value.type==='MultiPolygon')polygons=value.coordinates;
  else if(value.type==='Polygon')polygons=[value.coordinates];
  else if(Array.isArray(value)&&value.length){
    if(value[0]&&typeof value[0]==='object'&&!Array.isArray(value[0]))polygons=[[value.map(p=>[p?.longitude,p?.latitude])]];
    else if(Array.isArray(value[0])&&typeof value[0][0]==='number')polygons=[[value]];
    else if(Array.isArray(value[0])&&Array.isArray(value[0][0]))polygons=[value];
  }
  if(!Array.isArray(polygons)||polygons.length>100)return [];
  let vertices=0;
  for(const rings of polygons){if(!Array.isArray(rings)||!rings.length)return [];for(const ring of rings){if(!Array.isArray(ring)||ring.length<3)return [];for(const p of ring){vertices++;if(vertices>5000||!Array.isArray(p)||p.length<2||p[0]==null||p[1]==null||!Number.isFinite(Number(p[0]))||!Number.isFinite(Number(p[1]))||Math.abs(Number(p[0]))>180||Math.abs(Number(p[1]))>85.05112878)return [];}}}
  return polygons.map(rings=>rings.map(ring=>ring.map(p=>[Number(p[0]),Number(p[1])])));
}
export function worldPoint(point,zoom){const size=256*2**zoom,lat=point[1]*Math.PI/180;return [(point[0]+180)/360*size,(1-Math.log(Math.tan(lat)+1/Math.cos(lat))/Math.PI)/2*size];}
export function fitSatellite(polygons,width,height){const points=polygons.flat(2);if(!points.length)return null;const projected=points.map(p=>worldPoint(p,0)),xs=projected.map(p=>p[0]),ys=projected.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);const z=Math.max(2,Math.min(19,Math.floor(Math.log2(Math.min(Math.max(1,width-64)/Math.max(.000001,maxX-minX),Math.max(1,height-64)/Math.max(.000001,maxY-minY))))));return {zoom:z,x:(minX+maxX)/2*2**z,y:(minY+maxY)/2*2**z};}
