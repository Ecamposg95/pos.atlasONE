import sys,re,base64
d,out,title=sys.argv[1:4]; fa='fontawesome/'
b=lambda f:'data:font/woff2;base64,'+base64.b64encode(open(fa+'webfonts/'+f,'rb').read()).decode()
c=open(fa+'css/all.min.css').read()
c=re.sub(r'@font-face\{[^}]*\}',lambda m: re.sub(r'src:[^}]*','src:url(%s) format("woff2")'%b('fa-brands-400.woff2' if 'brands' in m[0] else 'fa-solid-900.woff2'),m[0]) if ('Font Awesome 6 Free' in m[0] and '900' in m[0]) or 'Font Awesome 6 Brands' in m[0] else '',c)
js=open(d+'/a.js').read().replace('</script','<\\/script'); css=open(d+'/a.css').read()
css=re.sub(r'@import[^;]*fonts\.googleapis[^;]*;(?:[^@;{}]*;)*','',css) if False else css
head='<!DOCTYPE html>\n<html lang="es"><head><meta charset="utf-8"><title>%s</title>\n<meta name="claude:search" content="Prototipo de la caja de Atlas ONE con las pantallas reales y datos ficticios: buscar o escanear productos, carrito, piezas y cajas, cobrar en efectivo, tarjeta, transferencia o mixto, pausar tickets, vender sin internet y cerrar turno. Punto de venta, POS.">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">\n'%title
open(out,'w').write(head+'<style>'+c+'</style><style>'+css+'</style></head><body><div id="root"></div><script type="module">'+js+'</script></body></html>')
