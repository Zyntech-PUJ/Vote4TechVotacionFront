# Guía de Despliegue — VotacionFront

Este documento describe el despliegue de **VotacionFront** (aplicación Angular) en el VM de frontends compartido con RegistraduriaFront.

---

## Infraestructura Completa del Sistema

| Servicio               | VM Producción    | VM QA            | Puerto |
|------------------------|------------------|------------------|--------|
| RegistraduriaFront     | `10.43.97.237`   | `10.43.97.232`   | `80`   |
| **VotacionFront**      | `10.43.97.237`   | `10.43.97.232`   | `4201` |
| RegistraduriaBack      | `10.43.100.131`  | `10.43.99.3`     | `8080` |
| **VotacionBack**       | `10.43.100.131`  | `10.43.99.3`     | `8081` |
| PostgreSQL             | `10.43.101.13`   | `10.43.98.254`   | `5432` |
| CouchDB                | `10.43.101.13`   | `10.43.98.254`   | `5984` |

> Todos los servicios corren como **contenedores Docker**. Los dos frontends comparten la VM de frontends en puertos distintos (80 y 4201); los dos backends comparten otro VM (8080 y 8081); las bases de datos comparten un tercer VM.

El acceso externo se realiza mediante **Cloudflare Quick Tunnel** (URL temporal generada automáticamente en cada arranque).

---

## Acceso a los VMs

### SSH

```bash
ssh estudiante@10.43.101.13    # VM Bases de datos
ssh estudiante@10.43.100.131   # VM Backends
ssh estudiante@10.43.97.237    # VM Frontends
```

En Windows, abrir **PowerShell** o **CMD** para usar `ssh` (ya viene instalado en Windows 10/11).

### Escritorio Remoto (RDP / xrdp)

1. `Win + R` → `mstsc` → ingresar la IP del VM deseado
2. Usuario: `estudiante`, contraseña del VM
3. Abrir una terminal desde el escritorio

---

## Pre-requisitos

Antes de desplegar VotacionFront, asegurarse de que:

1. **VM de BDs (`10.43.101.13`):** PostgreSQL y CouchDB corriendo.
2. **VM Backend (`10.43.100.131`):** VotacionBack corriendo en el puerto 8081.
   → Ver `DEPLOY.md` en el repositorio `Vote4TechVotacionBack`.
3. **VM Frontend (`10.43.97.237`):** Docker instalado, puerto 4201 libre.

---

## Paso 1 — VotacionFront (`10.43.97.237`, puerto 4201)

Conectarse por SSH al VM de frontends:

```bash
ssh estudiante@10.43.97.237
```

### 1.1 Subir el código

**Opción A — git:**

```bash
cd ~
git clone <URL_DEL_REPOSITORIO> Vote4TechVotacionFront
# o si ya existe:
cd ~/Vote4TechVotacionFront && git pull
```

**Opción B — PowerShell local (Windows):**

```powershell
robocopy "C:\ruta\al\Vote4TechVotacionFront" "$env:TEMP\vfront-deploy" /E /XD node_modules .angular
scp -r "$env:TEMP\vfront-deploy" estudiante@10.43.97.237:~/Vote4TechVotacionFront
```

### 1.2 Levantar los contenedores

```bash
cd ~/Vote4TechVotacionFront
docker compose -f docker/docker-compose.prod.yml up -d --build
```

Verificar que los contenedores están corriendo:

```bash
docker ps
```

Deben aparecer dos contenedores: `vote4tech-votacion-front` y `vote4tech-votacion-cloudflared`.

> **Nota:** RegistraduriaFront también corre en este mismo VM en el puerto 80 con sus propios contenedores (`vote4tech-front` y `vote4tech-cloudflared`). Los dos frontends son independientes y no se interfieren.

---

## Paso 2 — Obtener el URL de Cloudflare

Obtener el URL generado por el túnel de VotacionFront:

```bash
docker logs vote4tech-votacion-cloudflared 2>&1 | grep trycloudflare
```

El URL tiene la forma `https://xxxx-xxxx-xxxx-xxxx.trycloudflare.com`.

### 2.1 Actualizar CORS en VotacionBack

Conectarse al VM Backend y editar `docker/docker-compose.prod.yml`:

```bash
ssh estudiante@10.43.100.131
nano ~/Vote4TechVotacionBack/docker/docker-compose.prod.yml
```

Actualizar `CORS_ALLOWED_ORIGINS`:

```yaml
CORS_ALLOWED_ORIGINS: "http://10.43.97.237:4201,https://NUEVO_URL.trycloudflare.com"
```

Reconstruir el backend:

```bash
cd ~/Vote4TechVotacionBack
docker compose -f docker/docker-compose.prod.yml up -d --build
```

---

## Paso 3 — Verificar el despliegue

Desde el VM Frontend, verificar que el API gateway de nginx funciona:

```bash
curl http://localhost:4201/api/eleccion/activa
```

Debe devolver un JSON con la elección activa (o vacío si no hay ninguna).

Verificar acceso externo desde un navegador:

```
https://xxxx-xxxx-xxxx-xxxx.trycloudflare.com
```

---

## Actualizar el Despliegue con Nuevos Cambios

Conectarse al VM Frontend (`10.43.97.237`):

**Opción A — git:**

```bash
cd ~/Vote4TechVotacionFront
git pull
docker compose -f docker/docker-compose.prod.yml up -d --build
```

**Opción B — código manual (desde PowerShell local):**

```powershell
robocopy "C:\ruta\al\Vote4TechVotacionFront" "$env:TEMP\vfront-deploy" /E /XD node_modules .angular
scp -r "$env:TEMP\vfront-deploy" estudiante@10.43.97.237:~/Vote4TechVotacionFront
```

Luego en el VM:

```bash
cd ~/Vote4TechVotacionFront
docker compose -f docker/docker-compose.prod.yml up -d --build
```

> `--build` es obligatorio. Sin él, Docker usa la imagen cacheada y los cambios no se aplican.

---

## Ambiente QA

El ambiente QA usa VMs distintas. Los pasos son idénticos, cambiando solo las IPs.

| Servicio               | VM Producción    | VM QA            | Puerto |
|------------------------|------------------|------------------|--------|
| RegistraduriaFront     | `10.43.97.237`   | `10.43.97.232`   | `80`   |
| VotacionFront          | `10.43.97.237`   | `10.43.97.232`   | `4201` |
| RegistraduriaBack      | `10.43.100.131`  | `10.43.99.3`     | `8080` |
| VotacionBack           | `10.43.100.131`  | `10.43.99.3`     | `8081` |
| PostgreSQL             | `10.43.101.13`   | `10.43.98.254`   | `5432` |
| CouchDB                | `10.43.101.13`   | `10.43.98.254`   | `5984` |

### Cambios en VM Frontend QA (`10.43.97.232`)

En `docker/nginx.conf` de VotacionFront, cambiar el `proxy_pass`:

```nginx
# De:
proxy_pass http://10.43.100.131:8081/;
# A:
proxy_pass http://10.43.99.3:8081/;
```

Reconstruir:

```bash
cd ~/Vote4TechVotacionFront
docker compose -f docker/docker-compose.prod.yml up -d --build
```

Obtener el URL de Cloudflare QA:

```bash
docker logs vote4tech-votacion-cloudflared 2>&1 | grep trycloudflare
```

Actualizar `CORS_ALLOWED_ORIGINS` en el backend QA con este URL y `http://10.43.97.232:4201`.

---

## Troubleshooting

### Puerto 4201 ocupado

```bash
sudo ss -tlnp | grep 4201
sudo kill -9 $(sudo lsof -t -i:4201)
```

### El contenedor del frontend no levanta

```bash
docker logs vote4tech-votacion-front --tail=50
```

### El API gateway devuelve 502 Bad Gateway

El backend no está respondiendo. Verificar desde el VM Frontend:

```bash
curl http://10.43.100.131:8081/eleccion/activa
```

Si no responde, revisar los logs del backend en `10.43.100.131`.

### El URL de Cloudflare cambió

El URL cambia cada vez que el contenedor `vote4tech-votacion-cloudflared` se reinicia.

1. Obtener el nuevo URL: `docker logs vote4tech-votacion-cloudflared 2>&1 | grep trycloudflare`
2. Actualizar `CORS_ALLOWED_ORIGINS` en `docker/docker-compose.prod.yml` de VotacionBack
3. Reconstruir VotacionBack: `docker compose -f docker/docker-compose.prod.yml up -d --build`

### Reconstruir completamente

```bash
cd ~/Vote4TechVotacionFront
docker compose -f docker/docker-compose.prod.yml down
docker compose -f docker/docker-compose.prod.yml up -d --build
```

### Ver logs del frontend

```bash
docker logs vote4tech-votacion-front --tail=50
```

### Reconstruir completamente el frontend

```bash
cd ~/Vote4TechVotacionFront
docker compose -f docker/docker-compose.prod.yml down
docker compose -f docker/docker-compose.prod.yml up -d --build
```

---

## Actualizar el Despliegue con Nuevos Cambios de Código

### Actualizar VotacionFront

Conectarse al VM del frontend (`10.43.97.237`):

**Opción A — si el repositorio está en git:**

```bash
cd ~/Vote4TechVotacionFront
git pull
docker compose -f docker/docker-compose.prod.yml up -d --build
```

**Opción B — si se sube el código manualmente (desde PowerShell local):**

```powershell
robocopy "C:\ruta\al\Vote4TechVotacionFront" "$env:TEMP\vote4tech-vfront-deploy" /E /XD node_modules .angular
scp -r "$env:TEMP\vote4tech-vfront-deploy" estudiante@10.43.97.237:~/Vote4TechVotacionFront
```

Luego en el VM:

```bash
cd ~/Vote4TechVotacionFront
docker compose -f docker/docker-compose.prod.yml up -d --build
```

> **Importante:** el flag `--build` es obligatorio. Sin él, Docker usa la imagen anterior cacheada y los cambios no se aplican.

### Actualizar VotacionBack

Conectarse al VM del backend (`10.43.100.131`):

**Opción A — si el repositorio está en git:**

```bash
cd ~/Vote4TechVotacionBack
git pull
# Luego reiniciar el proceso Maven (ver Paso 1.5)
```

**Opción B — si se sube el código manualmente:**

```powershell
robocopy "C:\ruta\al\Vote4TechVotacionBack" "$env:TEMP\vote4tech-vback-deploy" /E /XD target .git
scp -r "$env:TEMP\vote4tech-vback-deploy" estudiante@10.43.100.131:~/Vote4TechVotacionBack
```

Luego en el VM, detener el proceso actual (desde tmux, Ctrl+C) y volver a arrancar:

```bash
mvn spring-boot:run 2>&1 | tee /tmp/votacion-back.log
```
