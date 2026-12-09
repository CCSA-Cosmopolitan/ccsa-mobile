const labels:Record<string,string>={farmCapture:'Capture a farm',photoUrl:'Farmer photo',headPhotoUrl:'Household head photo',houseFrontPhotoUrl:'House front capture',nin:'NIN',headNin:'Head NIN',bvn:'BVN',lga:'Local government',farmLocalGovernment:'Farm local government',soilPH:'Soil pH',whatsAppNumber:'WhatsApp number'};
export const reviewFieldLabel=(field:string)=>labels[field]||field.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase());
export const isReviewPhoto=(field:string)=>['photoUrl','headPhotoUrl','houseFrontPhotoUrl'].includes(field);
/** Server results can contain large evidence; keep offline list/detail caches lightweight. Draft media is stored separately. */
export function cacheableReview(value:any){
 if(!value?.values)return value;
 const clean=(record:Record<string,unknown>)=>Object.fromEntries(Object.entries(record).map(([key,v])=>[key,isReviewPhoto(key)&&typeof v==='string'&&v.startsWith('data:')?null:v]));
 return {...value,values:clean(value.values),...(value.review?.proposal?{review:{...value.review,proposal:{...value.review.proposal,changes:clean(value.review.proposal.changes||{})}}}:{})};
}
