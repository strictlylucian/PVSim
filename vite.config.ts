import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
 plugins:[react()],
 optimizeDeps:{entries:['index.html']},
 build:{
  rollupOptions:{output:{manualChunks(id){
   if(id.includes('/three/build/three.core'))return 'three-core'
   if(id.includes('/three/build/three.module'))return 'three-renderer'
   if(id.includes('/leaflet/'))return 'map'
   if(id.includes('/@turf/'))return 'geometry'
   if(id.includes('/zod/'))return 'validation'
  }}}
 }
})
