export const storage = {
 get(key,fallback=null) {try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}},
 set(key,value) {try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{throw new Error('No se pudo guardar en este dispositivo. Revisa el espacio y el permiso de almacenamiento.');}},
 remove(key) {localStorage.removeItem(key);}
};
