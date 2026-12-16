import {createContext,useContext,useState} from "react";
const Context=createContext(null);
export function ComparisonProvider({children}){
 const [state,setState]=useState({original:null,comparison:null,result:null,selectedDifference:null});
 return <Context.Provider value={{state,setState}}>{children}</Context.Provider>
}
export const useComparison=()=>useContext(Context);
