# Taller: Microservicio en Docker vs. Serverless
**ISWZ2202 — Diseño y Arquitectura de Software**

Este paquete contiene dos implementaciones equivalentes del endpoint `GET /hello?name=Ana`:

```
proyecto/
├── microservicio-docker/   → API Express + Dockerfile
└── serverless-function/    → Función AWS Lambda con Serverless Framework
```

---

## Parte 1 — Microservicio con Docker

### 1. La API
`microservicio-docker/app.js` expone:
- `GET /hello?name=Ana` → `{"message": "Hola Ana desde Docker"}`
- `GET /health` → chequeo de salud del contenedor

### 2. Construir la imagen
```bash
cd microservicio-docker
docker build -t hello-docker:1.0 .
```

### 3. Ejecutar y probar localmente
```bash
docker run -d -p 3000:3000 --name hello-docker hello-docker:1.0
curl "http://localhost:3000/hello?name=Ana"
# {"message":"Hola Ana desde Docker"}
```

### 4. Subir a Docker Hub
```bash
docker login
docker tag hello-docker:1.0 TU_USUARIO_DOCKERHUB/hello-docker:1.0
docker push TU_USUARIO_DOCKERHUB/hello-docker:1.0
```
Reemplaza `TU_USUARIO_DOCKERHUB` por tu usuario real. Después de esto, cualquiera puede ejecutar tu imagen con:
```bash
docker run -p 3000:3000 TU_USUARIO_DOCKERHUB/hello-docker:1.0
```

---

## Parte 2 — Función Serverless

`serverless-function/handler.js` implementa la misma lógica usando el formato de evento de **API Gateway + AWS Lambda**, orquestado con **Serverless Framework**.

### Opción A — Desplegar en AWS real
Requisitos: cuenta AWS + credenciales configuradas (`aws configure`) + Serverless Framework instalado (`npm install -g serverless`).

```bash
cd serverless-function
npm install
serverless deploy
```
Al finalizar, la consola muestra una URL del tipo:
```
https://xxxxxx.execute-api.us-east-1.amazonaws.com/dev/hello
```
Pruébala con:
```bash
curl "https://xxxxxx.execute-api.us-east-1.amazonaws.com/dev/hello?name=Ana"
```

### Opción B — Probar 100% en local (sin cuenta AWS)
```bash
cd serverless-function
npm install
npm install --save-dev serverless-offline
```
Agrega al final de `serverless.yml`:
```yaml
plugins:
  - serverless-offline
```
Luego:
```bash
serverless offline
curl "http://localhost:3000/dev/hello?name=Ana"
```

---

## Parte 3 — Respuestas

### ¿Qué fue más rápido de implementar y desplegar?
El **microservicio Docker** es más rápido de tener funcionando *localmente*: escribir la API, construir la imagen y levantar el contenedor toma minutos y no depende de ninguna cuenta externa. Sin embargo, si lo que se mide es el despliegue a un entorno público accesible por URL, **Serverless (con `serverless deploy`)** suele ser más rápido, porque en un solo comando aprovisiona la función Lambda, el API Gateway, los permisos IAM y los logs de CloudWatch, sin que el desarrollador tenga que gestionar servidores, balanceadores ni registries.

En resumen:
- **Para correr algo "ya" en tu máquina:** Docker gana.
- **Para tener una URL pública sin preocuparte de infraestructura:** Serverless gana.

### ¿Qué complejidad encontraste en cada tecnología?

**Docker:**
- Requiere escribir y entender el `Dockerfile` (capas, cache, imagen base).
- Hay que gestionar manualmente el ciclo de vida del contenedor (build, run, stop, logs).
- El despliegue a producción real exige un paso adicional: orquestación (Kubernetes, ECS, Docker Swarm) y un registry (Docker Hub, ECR), además de configurar balanceo de carga y escalado.
- Buen control sobre el entorno de ejecución (versión exacta del runtime, dependencias del sistema).

**Serverless:**
- La curva de entrada incluye entender el modelo de eventos (API Gateway → Lambda) y el formato específico de `event`/`response`.
- Depende de credenciales y permisos del proveedor cloud (IAM en AWS), lo que puede ser confuso al inicio.
- El "cold start" (latencia en la primera invocación tras inactividad) es una complejidad nueva que no existe en un contenedor siempre corriendo.
- A cambio, no hay que preocuparse por servidores, parches de sistema operativo ni escalado manual: la plataforma lo hace automáticamente.
- El versionado de dependencias y el tamaño del paquete de despliegue (deployment package) puede volverse un problema en proyectos grandes.

### ¿Qué arquitectura recomendarías para una aplicación con picos de alto volumen de tráfico?

**Serverless (AWS Lambda + API Gateway)** es, en general, la opción más adecuada para tráfico con picos altos e impredecibles:

- **Escalado automático e instantáneo:** cada petición puede ejecutarse en su propia instancia de función; el proveedor escala de 0 a miles de invocaciones concurrentes sin intervención manual.
- **Pago por uso real:** en los valles de tráfico bajo no se paga por capacidad ociosa, a diferencia de un clúster de contenedores dimensionado para el peor caso.
- **Sin gestión de infraestructura:** no hay que preconfigurar autoescalado de servidores ni preocuparse por saturar instancias.

La principal contrapartida es el **cold start** y los límites de tiempo de ejecución/memoria por invocación, que pueden ser un problema si cada petición es muy pesada o de muy larga duración.

**Cuándo preferir Docker/contenedores en su lugar:**
- Si el tráfico es alto pero **predecible y sostenido** (no picos puntuales), un clúster de contenedores (Kubernetes/ECS) con autoescalado bien ajustado puede ser más económico, porque Lambda cobra por invocación y puede salir más caro a volúmenes masivos constantes.
- Si se necesita control fino sobre el runtime, conexiones persistentes (WebSockets de larga duración), o cargas de trabajo muy intensivas en cómputo que excedan los límites de Lambda.

**Conclusión práctica:** para picos de tráfico variables e impredecibles, Serverless es la arquitectura recomendada; para carga alta y constante donde se puede optimizar el costo por instancia reservada, los contenedores orquestados son más eficientes. En muchos sistemas reales se usa una combinación: servicios "core" en contenedores y funciones serverless para picos puntuales o tareas event-driven.
