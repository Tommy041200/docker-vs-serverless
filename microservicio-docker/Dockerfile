# Imagen base ligera de Node.js
FROM node:20-alpine

# Directorio de trabajo dentro del contenedor
WORKDIR /usr/src/app

# Copiamos primero los archivos de dependencias para aprovechar la cache de Docker
COPY package*.json ./

RUN npm install --production

# Copiamos el resto del código fuente
COPY . .

# Puerto en el que escucha la app
EXPOSE 3000

ENV PORT=3000

# Comando de arranque
CMD ["node", "app.js"]
