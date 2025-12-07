# microservice/mcp-node/Dockerfile
FROM node:20-alpine

WORKDIR /app

# Copie des fichiers de dépendances
COPY package*.json ./

# Installation des dépendances
RUN npm install

# Copie du code
COPY . .

# Port sur lequel ton MCP écoute (à adapter si besoin)
EXPOSE 4100

# Commande de démarrage (à adapter si tu as un autre fichier)
CMD ["node", "src/index.js"]
