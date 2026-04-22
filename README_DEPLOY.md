Rules Extractor - Guia de despliegue (servidor CodeHive)

Rutas
- Fuente: `/home/codehive/codehive/workspaces/projects/rules-extractor`
- Deployment: `/home/codehive/codehive-app-state/deployments/srapper/workspace`
- Traefik dynamic: `/home/codehive/infrastructure/traefik/dynamic/deployment-scrapper.yml`

Dominio y puertos
- Dominio: `scrapper.code-hive.space`
- host_port: `4106`
- public_service: `app`
- internal_port: `3000`

Comando canonico de despliegue
```bash
docker compose -p deployment_srapper \
  -f /home/codehive/codehive-app-state/deployments/srapper/workspace/docker-compose.production.yml \
  -f /home/codehive/codehive-app-state/deployments/srapper/workspace/docker-compose.override.generated.yml \
  up -d --build
```

Post-despliegue
1. Ejecutar migraciones:
   `docker compose -p deployment_srapper -f docker-compose.production.yml -f docker-compose.override.generated.yml exec app npm run migrate`
2. Comprobar salud local:
   `curl -I http://127.0.0.1:4106/health`
3. Comprobar dominio:
   `curl -I https://scrapper.code-hive.space/health`
