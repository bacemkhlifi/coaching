// Keep uploads small enough for mobile connections and Netlify Functions.
export async function preparePhoto(file){
  const type=file.type||(/\.(jpe?g|png|webp)$/i.test(file.name)?'image/'+(/\.png$/i.test(file.name)?'png':/\.webp$/i.test(file.name)?'webp':'jpeg'):'');
  if(!['image/jpeg','image/png','image/webp'].includes(type)||!file.size||file.size>20*1024*1024)throw new Error('photoInvalid');
  let image,close=()=>{};
  try{
    if(typeof createImageBitmap==='function')try{image=await createImageBitmap(file,{imageOrientation:'from-image'});close=()=>image.close();}catch{}
    if(!image){
      const url=URL.createObjectURL(file);image=new Image();
      try{await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=url;});}finally{URL.revokeObjectURL(url);}
    }
    const width=image.width||image.naturalWidth,height=image.height||image.naturalHeight;
    if(!width||!height||width>12000||height>12000)throw new Error('photoDecode');
    const scale=Math.min(1,1600/Math.max(width,height)),canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));
    const context=canvas.getContext('2d');if(!context)throw new Error('photoDecode');
    context.fillStyle='#ffffff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);
    for(const quality of [0.86,0.72,0.58]){
      const photo=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
      if(photo&&photo.size<=1024*1024)return photo;
    }
    throw new Error('photoDecode');
  }catch(error){throw new Error(error.message==='photoInvalid'?'photoInvalid':'photoDecode');}finally{close();}
}
