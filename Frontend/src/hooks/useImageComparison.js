import {useState} from "react";
import {analyzeImages} from "../services/imageAnalysisApi";
export function useImageComparison(){
  const [loading,setLoading]=useState(false),[data,setData]=useState(null),[error,setError]=useState(null);
  async function run(original,comparison){
    setLoading(true);setError(null);
    try{setData(await analyzeImages(original,comparison));}
    catch(e){setError(e.message);}
    finally{setLoading(false);}
  }
  return {loading,data,error,run};
}
