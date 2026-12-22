# Operación

## Publicar

```bash
deploy/desplegar.sh          # usa el host SSH «ionos»
deploy/desplegar.sh otro-host
```

Requiere acceso SSH al servidor y los cambios en un commit. El script:

1. Envía el código del commit.
2. Construye la imagen; ahí corren tipos y pruebas. Si algo falla, sigue la versión anterior.
3. Reemplaza el contenedor y espera a que `/salud` responda con el commit nuevo.

Publicar la caja no reinicia Atlas ONE. Quien tenga la página abierta recibe la versión nueva al recargar.

## Verificar

```bash
curl -s https://pos.atlasone.com.mx/salud
curl -s -o /dev/null -w '%{http_code}\n' https://pos.atlasone.com.mx/api/users/me   # 401: el core responde
```

Después, entra con un cajero y revisa que abra Cobrar.

## Volver atrás

```bash
ssh ionos "cd /srv/apps/pos-atlasone && POS_VERSION=<commit> docker compose up -d --no-build"
```

Las versiones disponibles se ven en el servidor con `docker images pos-atlasone`.

## Proxy

Caddy debe mandar `/api/*` y `/static/*` al core y lo demás a este contenedor:

```caddyfile
pos.atlasone.com.mx {
	@core path /api/* /static/*
	handle @core {
		reverse_proxy atlas-one-prod:8000
	}
	handle {
		reverse_proxy pos-atlasone:8789
	}
}
```

## Preparar un equipo

1. Envía las ventas pendientes desde la caja anterior; no se pasan solas.
2. Abre `pos.atlasone.com.mx` en Chrome o Edge y entra con el usuario del cajero.
3. En **Configuración**, elige la impresora y acepta el permiso si el navegador lo pide.
4. Haz una venta pequeña: revisa ticket, cajón y corte.

## Si algo falla

| Síntoma | Qué revisar |
|---|---|
| La página no abre | `docker ps` y `docker logs --tail 50 pos-atlasone` |
| Abre, pero no deja entrar a nadie | Estado del core; el `401` de arriba debe responder |
| «Usuario o contraseña incorrectos» | La misma cuenta en `app.atlasone.com.mx` |
| «Tu usuario no tiene caja» | El rol del usuario en Atlas ONE |
| No imprime | Que el agente esté abierto y la impresora elegida en este dominio |
| Ventas pendientes que no salen | Abrir la lista y leer el motivo. **No borres los datos del navegador** |

Si la caja no se recupera pronto, se puede cobrar en `app.atlasone.com.mx`: usa los mismos datos.
