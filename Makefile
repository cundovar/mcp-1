###############
# CONFIG
###############

# Nom du service dans docker-compose.yml
SERVICE = mcp-node

# Racine docker compose relative (remonte au dossier principal du projet)
COMPOSE = docker compose

# Dossier du code Node (où est package.json)
CODE_DIR = .

###############
# COMMANDES DOCKER
###############

## Build de l'image du MCP
build:
	$(COMPOSE) build $(SERVICE)

## Démarrage du MCP (seul)
up:
	$(COMPOSE) up $(SERVICE)

## Démarre tout Docker + MCP
up-all:
	$(COMPOSE) up

## Arrête uniquement le MCP
down:
	$(COMPOSE) stop $(SERVICE)

## Arrête tout
down-all:
	$(COMPOSE) down

## Redémarre uniquement le MCP
restart:
	$(COMPOSE) stop $(SERVICE)
	$(COMPOSE) up -d $(SERVICE)

## Logs temps réel du MCP
logs:
	$(COMPOSE) logs -f $(SERVICE)

## Accéder au container pour un shell
sh:
	$(COMPOSE) exec $(SERVICE) sh


###############
# NODEJS
###############

## Installe les dépendances Node (dans le conteneur)
install:
	$(COMPOSE) run --rm $(SERVICE) npm install

## Met à jour les dépendances
update:
	$(COMPOSE) run --rm $(SERVICE) npm update

## Exécute le serveur MCP localement sans Docker
run-local:
	npm start


###############
# DEV QUALITY
###############

## Nettoie node_modules + rebuild docker
reset:
	rm -rf node_modules package-lock.json
	$(COMPOSE) build --no-cache $(SERVICE)

## Reconstruit l'image + redémarre le service
rebuild:
	$(COMPOSE) build $(SERVICE)
	$(COMPOSE) up -d $(SERVICE)


###############
# HELP
###############

help:
	@echo ""
	@echo "💡 Commandes Make disponibles :"
	@echo ""
	@echo "  build         -> Build de l'image MCP"
	@echo "  up            -> Démarrer MCP uniquement"
	@echo "  up-all        -> Démarrer tout Docker"
	@echo "  down          -> Stopper MCP"
	@echo "  down-all      -> Stopper tout"
	@echo "  restart       -> Redémarrer MCP"
	@echo "  logs          -> Voir logs en direct"
	@echo "  sh            -> Ouvrir un shell dans MCP"
	@echo ""
	@echo "  install       -> npm install dans le conteneur"
	@echo "  update        -> npm update dans le conteneur"
	@echo "  run-local     -> Exécute MCP localement sans Docker"
	@echo ""
	@echo "  reset         -> Supprime node_modules + rebuild docker"
	@echo "  rebuild       -> Rebuild image + restart service"
	@echo ""
