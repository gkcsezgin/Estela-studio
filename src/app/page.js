'use client'
// ↑ Bu satır zorunlu. Next.js 14'te bileşenler varsayılan olarak
// sunucu tarafında çalışır. useState, useRef, canvas gibi
// tarayıcı API'leri kullandığımız için "client component" 
// olarak işaretliyoruz.

import EstelaStudio from './EstelaStudio'
// ↑ Tüm UI ve mantık EstelaStudio.js dosyasında.
// page.js sadece onu import edip render ediyor.

export default function Home() {
  return <EstelaStudio />
}
// ↑ Next.js, "/" rotasına gidildiğinde bu fonksiyonu çalıştırır.
// Başka bir şey gerekmiyor.