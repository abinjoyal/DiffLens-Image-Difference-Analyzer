import {useState} from "react";
export function useImageUpload(){
  const [file,setFile]=useState(null);
  const onFile=(next)=>{
    if(!next) return;
    if(!next.type.startsWith("image/")) throw new Error("Please select an image");
    if(next.size>10*1024*1024) throw new Error("Maximum file size is 10 MB");
    setFile(next);
  };
  return {file,onFile,clear:()=>setFile(null)};
}
