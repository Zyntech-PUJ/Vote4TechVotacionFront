# Guía de Despliegue — VotacionFront

Este documento describe **todo lo necesario** para desplegar VotacionFront sin problemas, incluyendo los errores conocidos y cómo resolverlos.

> **VotacionFront** es una aplicación Angular que corre en el VM de frontends (`10.43.97.237`) en el **puerto 4201**.

---

## Infraestructura del Sistema

| Servicio               | VM Producción    | Puerto |
|------------------------|------------------|--------|
| RegistraduriaFront     | `10.43.97.237`   | `8090` |
| **VotacionFront**      | `10.43.97.237`   | `4201` |
| RegistraduriaBack      | `10.43.100.131`  | `8080` |
| **VotacionBack**       | `10.43.100.131`  | `8081` |
| PostgreSQL             | `10.43.101.13`   | `5432` |
| CouchDB                | `10.43.101.13`   | `5984` |

Ambos frontends comparten el mismo VM en puertos diferentes y son completamente independientes. El acceso externo usa **Cloudflare Quick Tunnel** (URL temporal que cambia cada vez que el contenedor reinicia).

---

## Ejecución Local

> Para probar la aplicación completa sin acceso a los VMs de producción.

### Opción A — Full Docker (un solo comando, recomendado)

El `docker-compose.yml` de la **raíz del workspace** levanta toda la infraestructura local en un solo paso:

```bash
# Desde la carpeta raíz ("Arquitectura de Software")
docker compose up -d
```

| Servicio | URL local | Nota |
|----------|-----------|------|
| RegistraduriaFront | http://localhost:4200 | |
| **VotacionFront** | http://localhost:4201 | nginx sirve el build Angular |
| RegistraduriaBack | http://localhost:8082 | Puerto 8082, no 8080 |
| **VotacionBack** | http://localhost:8081 | |
| PostgreSQL | localhost:5432 | DB: `vote4tech`, user: `postgres`, pass: `postgres123` |
| CouchDB | localhost:5984 | user: `admin`, pass: `admin123` |

> Las credenciales de BD son **distintas** a producción. El seed de datos se ejecuta automáticamente al iniciar los backends por primera vez.

**Primera vez — crear las bases de CouchDB:**

El docker-compose levanta CouchDB pero **no crea las bases de datos automáticamente**. Ejecutar una sola vez:

```bash
curl -X PUT http://admin:admin123@localhost:5984/votos_urna
curl -X PUT http://admin:admin123@localhost:5984/votos_domicilio
# Verificar:
curl http://admin:admin123@localhost:5984/_all_dbs
```

Para ver los logs de este servicio:

```bash
docker compose logs -f votacion-front
```

Para parar todo:

```bash
docker compose down
# Para borrar también los volúmenes de BD (reset completo):
docker compose down -v
```

---

### Opción B — `ng serve` con hot reload

Útil para desarrollo Angular activo: los cambios de código se reflejan en el navegador al instante.

**Paso 1 — Levantar solo DBs y backend con Docker:**

```bash
# Desde la carpeta raíz del workspace
docker compose up -d postgres couchdb votacion-back
```

VotacionBack queda disponible en `http://localhost:8081`.

No olvidar crear las bases de CouchDB si es la primera vez (ver arriba).

**Paso 2 — El archivo `proxy.conf.json` ya está configurado correctamente** para local:

```json
{
  "/api": {
    "target": "http://localhost:8081",
    "secure": false,
    "pathRewrite": {
      "^/api": ""
    },
    "changeOrigin": true,
    "logLevel": "debug"
  }
}
```

> El `pathRewrite` elimina el prefijo `/api` antes de reenviar al backend.
> Los controllers de VotacionBack no tienen prefijo `/api`
> (`@RequestMapping("/eleccion")`, `@RequestMapping("/ciudadano")`, etc.).
> Sin `pathRewrite`, todas las llamadas devolverían 404.

**Paso 3 — Instalar dependencias y arrancar Angular:**

```bash
cd Vote4TechVotacionFront
npm install
ng serve
```

Abre http://localhost:4200 (Angular DevServer usa 4200 por defecto).

> `angular.json` ya tiene `proxyConfig: "proxy.conf.json"` configurado en la sección `serve`,
> por lo que el proxy se activa automáticamente con solo `ng serve` — no hace falta ningún flag adicional.

---

## Archivos con Configuración Crítica

| Archivo | Qué contiene |
|---------|-------------|
| `docker/docker-compose.prod.yml` | Nombre de proyecto Docker (`name: vote4tech-votacion`) y puerto 4201 |

> A diferencia de RegistraduriaFront, VotacionFront no tiene fixes adicionales de código Angular que copiar con `scp`. Solo el compose es suficiente.

---

## Despliegue Completo (Primera Vez)

### Prerequisitos

- El VM de backends (`10.43.100.131`) ya tiene VotacionBack corriendo en el puerto 8081.
- El VM de BDs (`10.43.101.13`) ya tiene PostgreSQL y CouchDB corriendo.
- Acceso SSH al VM `10.43.97.237`.

### Paso 1 — Limpiar contenedores anteriores (VM `10.43.97.237`)

Si hay contenedores de una versión anterior, eliminarlos primero:

```bash
docker rm -f vote4tech-votacion-front vote4tech-votacion-cloudflared
```

Si el comando da error diciendo que no existen, no importa — continuar.

### Paso 2 — Clonar el repositorio (VM `10.43.97.237`)

```bash
cd ~
git clone https://github.com/Zyntech-PUJ/Vote4TechVotacionFront.git
```

Si la carpeta ya existe:

```bash
cd ~/Vote4TechVotacionFront
git pull
```

### Paso 3 — Copiar el docker-compose con fixes (desde tu PC, PowerShell)

```powershell
$base = "C:\Users\javie\OneDrive\Documentos\unijaveriana\SEMESTRE 7\Arquitectura de Software\Vote4TechVotacionFront"
scp "$base\docker\docker-compose.prod.yml" estudiante@10.43.97.237:~/Vote4TechVotacionFront/docker/docker-compose.prod.yml
```

### Paso 4 — Construir y levantar (VM `10.43.97.237`)

```bash
cd ~/Vote4TechVotacionFront
docker compose -f docker/docker-compose.prod.yml up -d --build
```

La primera vez tarda 5-10 minutos. Para ver el progreso:

```bash
docker logs -f vote4tech-votacion-front
```

Verificar que ambos contenedores están corriendo:

```bash
docker ps
```

Deben aparecer: `vote4tech-votacion-front` (puerto 4201) y `vote4tech-votacion-cloudflared`.

### Paso 5 — Obtener la URL de Cloudflare

```bash
docker logs vote4tech-votacion-cloudflared 2>&1 | grep trycloudflare
```

La URL tiene la forma `https://xxxx-xxxx-xxxx-xxxx.trycloudflare.com`. Anotarla.

### Paso 6 — Actualizar CORS en VotacionBack

> Este paso es **obligatorio** cada vez que la URL de Cloudflare cambie. Sin él el navegador bloquea todas las peticiones API con error CORS.

**Desde tu PC (PowerShell)** — editar el compose del backend y copiarlo:

En el archivo `C:\...\Vote4TechVotacionBack\docker\docker-compose.prod.yml`, actualizar la línea:

```yaml
CORS_ALLOWED_ORIGINS: "http://10.43.97.237:4201,https://TU_NUEVA_URL.trycloudflare.com"
```

Subir el archivo al VM de backends:

```powershell
$base = "C:\Users\javie\OneDrive\Documentos\unijaveriana\SEMESTRE 7\Arquitectura de Software\Vote4TechVotacionBack"
scp "$base\docker\docker-compose.prod.yml" estudiante@10.43.100.131:~/Vote4TechVotacionBack/docker/docker-compose.prod.yml
```

En el VM de backends (`10.43.100.131`), reiniciar el contenedor:

```bash
cd ~/Vote4TechVotacionBack
docker compose -f docker/docker-compose.prod.yml up -d
```

---

## Actualizar con Nuevos Cambios de Código

```bash
# En el VM 10.43.97.237
cd ~/Vote4TechVotacionFront
git pull
docker compose -f docker/docker-compose.prod.yml up -d --build
```

Si el docker-compose.prod.yml fue modificado localmente, copiarlo antes con `scp` (ver Paso 3).

> **Importante:** `--build` es siempre obligatorio para reconstruir la imagen Angular. Sin él los cambios de código no se aplican.

---

## Problemas Conocidos y Soluciones

### Problema: Los dos frontends colisionan al usar `docker compose`

**Síntoma:** Al levantar VotacionFront después de RegistraduriaFront, Docker reporta que los contenedores `frontend` o `cloudflared` ya existen.

**Causa:** Cuando `docker-compose.prod.yml` no tiene la clave `name:` al inicio, Docker Compose usa el nombre de la carpeta del archivo como nombre de proyecto. Si ambos compose viven en carpetas con el mismo nombre padre, los proyectos colisionan y los contenedores se sobreescriben entre sí.

**Solución:** El archivo `docker/docker-compose.prod.yml` de VotacionFront debe tener al inicio:

```yaml
name: vote4tech-votacion
```

El de RegistraduriaFront debe tener:

```yaml
name: vote4tech-registraduria
```

No eliminar esas líneas. Si se hace `git pull` y el repositorio las sobreescribe sin ellas, volver a copiar el archivo con `scp`.

---

### Problema: Login redirige a `/login?error` o devuelve HTML en lugar de JWT

**Síntoma:** Al hacer POST a `/api/registrador/login`, el servidor responde con HTML (página de login) en vez de un token, o redirige con código 302.

**Causa:** VotacionBack tiene Spring Security configurado por defecto, lo que activa el formulario de login de Spring. Sin un `SecurityConfig` que lo deshabilite, cualquier petición POST a un endpoint protegido redirige al login de Spring.

**Solución:** VotacionBack debe tener el archivo `src/main/java/PortalVotacionBack/config/SecurityConfig.java` con:

```java
@Configuration
@EnableWebSecurity
public class SecurityConfig {
    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .formLogin(form -> form.disable())
            .httpBasic(basic -> basic.disable())
            .authorizeHttpRequests(auth -> auth.anyRequest().permitAll());
        return http.build();
    }
}
```

Si falta, ver `DEPLOY.md` de `Vote4TechVotacionBack` para instrucciones de cómo subirlo y reconstruir el backend.

---

### Problema: Error CORS en el navegador

**Síntoma:** `Access to XMLHttpRequest ... has been blocked by CORS policy`.

**Causa:** La URL de Cloudflare cambió y no se actualizó `CORS_ALLOWED_ORIGINS` en VotacionBack.

**Solución:** Seguir el Paso 6 con la nueva URL de Cloudflare.

---

### Problema: Puerto 4201 ocupado

**Síntoma:** El contenedor `vote4tech-votacion-front` falla con `bind: address already in use` en el puerto 4201.

**Diagnóstico:**

```bash
sudo lsof -i :4201
```

**Solución:**

```bash
sudo fuser -k 4201/tcp
```

O eliminar el contenedor que lo ocupa:

```bash
docker ps -a | grep 4201
docker rm -f <CONTAINER_ID>
```

---

### Problema: 502 Bad Gateway en la app

**Síntoma:** La URL de Cloudflare abre pero las peticiones API devuelven 502.

**Causa:** VotacionBack no está respondiendo.

**Diagnóstico desde el VM de frontends:**

```bash
curl http://10.43.100.131:8081/eleccion/activa
```

Si no responde, revisar los logs del backend en `10.43.100.131`:

```bash
# En el VM 10.43.100.131
docker logs vote4tech-votacion-back --tail=50
```

---

## Comandos de Diagnóstico Rápido

```bash
# Ver todos los contenedores corriendo
docker ps

# Ver logs del frontend
docker logs vote4tech-votacion-front --tail=50

# Ver la URL de Cloudflare actual
docker logs vote4tech-votacion-cloudflared 2>&1 | grep trycloudflare

# Verificar que el backend responde desde el VM de frontends
curl http://10.43.100.131:8081/eleccion/activa

# Verificar que el proxy nginx funciona
curl http://localhost:4201/api/eleccion/activa

# Bajar todo y volver a levantar desde cero
docker compose -f docker/docker-compose.prod.yml down
docker compose -f docker/docker-compose.prod.yml up -d --build

# Reconstruir sin caché si los cambios no se reflejan
docker compose -f docker/docker-compose.prod.yml build --no-cache
docker compose -f docker/docker-compose.prod.yml up -d
```

---

## Cómo Funciona el Build Docker (multi-stage)

El `Dockerfile` tiene **2 etapas**. Entenderlas explica por qué el primer build es lento, los siguientes son rápidos, y por qué a veces los cambios no se reflejan.

```
┌─────────────────────────────────────────────────────────┐
│  ETAPA 1: builder  (imagen node:22-alpine)              │
│                                                         │
│  1. COPY package.json package-lock.json  ← cacheado     │
│  2. RUN npm ci --prefer-offline          ← cacheado si  │
│                                            package.json  │
│                                            no cambió     │
│  3. COPY . .          ← copia el código fuente          │
│  4. RUN npm run build ← compila Angular en modo prod    │
│                                                         │
│  Resultado: /app/dist/portal-votacion/browser/          │
└──────────────────────┬──────────────────────────────────┘
                       │ solo se copian los archivos
                       │ compilados (HTML/JS/CSS)
┌──────────────────────▼──────────────────────────────────┐
│  ETAPA 2: production  (imagen nginx:alpine)             │
│                                                         │
│  1. COPY dist/...   → /usr/share/nginx/html/            │
│  2. COPY nginx.conf → /etc/nginx/conf.d/default.conf    │
│  3. EXPOSE 80                                           │
│  4. CMD nginx -g "daemon off;"                          │
│                                                         │
│  Imagen final: ~50 MB (solo nginx + HTML/JS/CSS)        │
│  node_modules (~300 MB) nunca llega a la imagen final   │
└─────────────────────────────────────────────────────────┘
```

**¿Por qué el primer build tarda tanto?**
- Docker descarga `node:22-alpine` y `nginx:alpine`
- `npm ci` instala todas las dependencias de `node_modules`
- Angular compila el proyecto completo

**¿Por qué los builds siguientes son más rápidos?**
- Docker cachea las capas. Si `package.json` no cambió, reutiliza el `npm ci` cacheado
- Solo recompila desde `COPY . .` en adelante

---

## Cómo Funciona nginx como API Gateway

El nginx dentro del contenedor hace **dos cosas**:

```
┌─────────────────────────────────────────────────────────────┐
│              nginx (dentro del contenedor)                  │
│                                                             │
│  Puerto 80 → expuesto como 4201 en el host                  │
│                                                             │
│  Petición GET /api/eleccion/activa                          │
│      ↓                                                      │
│  location /api/ → proxy_pass http://10.43.100.131:8081/    │
│      ↓  (elimina el prefijo /api/)                          │
│  Backend recibe: GET /eleccion/activa                       │
│                                                             │
│  Petición GET /votar (o cualquier ruta Angular)             │
│      ↓                                                      │
│  location / → try_files $uri /index.html                    │
│      ↓                                                      │
│  Devuelve index.html → Angular maneja el routing            │
└─────────────────────────────────────────────────────────────┘
```

**Implicaciones importantes:**

1. **El `apiUrl` en Angular es `/api`** (relativo). Las llamadas van a nginx primero, que las reenvía al backend en `10.43.100.131:8081`.

2. **CORS dentro del contenedor no aplica** — el navegador hace peticiones a `/api/...` en el mismo origen (nginx), y nginx las reenvía al backend sin el encabezado `Origin` del navegador.

3. **Si nginx.conf tiene la IP del backend incorrecta**, todas las peticiones API devuelven 502 Bad Gateway. Verificar `docker/nginx.conf`: `proxy_pass http://10.43.100.131:8081/`.

4. **Si nginx.conf se actualiza**, se necesita `--build` para que la nueva configuración entre en la imagen. Cambiar solo el archivo en el VM sin reconstruir no tiene efecto.

---

## Gestión de Imágenes Docker

```bash
# Ver todas las imágenes locales (incluye tamaños)
docker images

# Ver solo las imágenes de este proyecto
docker images | grep vote4tech-votacion

# Eliminar imágenes sin usar (dangling)
docker image prune

# Limpieza completa: imágenes + contenedores parados + redes huérfanas
docker system prune

# Ver cuánto espacio usa Docker en total
docker system df
```

Flujo cuando el VM se queda sin espacio:

```bash
# Verificar espacio
df -h

# Ver qué ocupa Docker
docker system df

# Limpiar imágenes intermedias (seguro)
docker image prune -f

# Limpiar imagen específica (solo si el contenedor no está corriendo)
docker rmi vote4tech-votacion-front:latest
```

> **No ejecutar `docker system prune -a`** si RegistraduriaFront también está corriendo en el mismo VM. Eliminaría su imagen también y el siguiente build descargaría todo desde cero.

---

## Ambiente QA

| Servicio          | VM Producción    | VM QA          |
|-------------------|------------------|----------------|
| VotacionFront     | `10.43.97.237`   | `10.43.97.232` |
| VotacionBack      | `10.43.100.131`  | `10.43.99.3`   |
| PostgreSQL/Couch  | `10.43.101.13`   | `10.43.98.254` |

En `docker/nginx.conf` de VotacionFront QA, cambiar el `proxy_pass`:

```nginx
# Producción:
proxy_pass http://10.43.100.131:8081/;
# QA:
proxy_pass http://10.43.99.3:8081/;
```

En `docker-compose.prod.yml` de VotacionBack QA, `CORS_ALLOWED_ORIGINS` debe incluir `http://10.43.97.232:4201` y la URL de Cloudflare QA.
