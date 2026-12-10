---
id: appdb-docker-multistage-build-kleine-images
title: Multi-stage Dockerfiles schrijven voor kleine productie-images
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je met multi-stage Dockerfiles bouwtools en broncode scheidt van het uiteindelijke productie-image om aanvalsoppervlak en imagegrootte te minimaliseren.
kind: procedure
platform: Linux / Docker
difficulty: gemiddeld
tech: [Docker, Dockerfile, BuildKit, Alpine Linux]
tags: [docker, dockerfile, multi-stage, buildkit, image-optimalisatie, distroless, alpine, containers, productie, security]
wp: [P2-K1-W3, B1-K3-W1]
related: [docker-basis-run-ps-logs, appdb-docker-non-root-readonly-filesystem, applicatie-graceful-shutdown-sigterm-containers]
status: practice
errorcodes: []
source: Docker Documentation | https://docs.docker.com/build/building/multi-stage/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Door een multi-stage Dockerfile te gebruiken scheid je de bouwfase (compiler, package manager, dev-dependencies) van de uiteindelijke runtime-fase. Het productie-image bevat alleen de gecompileerde applicatie en noodzakelijke runtime-bibliotheken, waardoor de omvang sterk daalt en het aanvalsoppervlak voor aanvallers aanzienlijk kleiner wordt.

## Werking en kernbegrippen

In een multi-stage Dockerfile staan meerdere `FROM`-instructies. Elke `FROM` start een nieuwe buildstage die je een naam geeft met `AS <naam>`. Met `COPY --from=<stage>` kopieer je uitsluitend de gewenste build-artefacten naar de laatste stage. Eerdere stages en hun tussenbestanden komen niet in het eindimage terecht.

| Onderdeel | Functie | Praktijkadvies |
| --- | --- | --- |
| `FROM ... AS builder` | Definieert de bouwfase met SDK of compiler | Pin altijd een exacte versie (bijv. `node:22-alpine`) |
| `COPY --from=builder` | Kopieert uitsluitend eindartefacten naar runtime | Kopieer nooit `node_modules` vol dev-tools of `.git` |
| `.dockerignore` | Sluit lokale mappen uit van de buildcontext | Negeer `.git`, `node_modules`, `.env` en lokale logs |
| `distroless` / `scratch` | Minimale runtime zonder shell of package manager | Ideaal voor Go, Rust en gecompileerde Java/Node-apps |
| `docker build --target` | Bouwt tot en met een specifieke stage | Handig om een `test`-stage in CI/CD los uit te voeren |

## Configuratie en commando's

Maak eerst een `.dockerignore`-bestand aan in de projectroot zodat onnodige bestanden niet naar de Docker-daemon worden gestuurd.

```text
.git
.env
node_modules
dist
coverage
*.log
```

Schrijf vervolgens een multi-stage `Dockerfile` waarin een Node.js-applicatie met TypeScript eerst wordt gecompileerd en daarna zonder TypeScript-compiler of broncode draait.

```dockerfile
# Stage 1: Dependencies en TypeScript-build
FROM node:22-alpine AS builder
WORKDIR /build

COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev

# Stage 2: Minimale productie-runtime
FROM node:22-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production
COPY --from=builder /build/package.json ./
COPY --from=builder /build/node_modules ./node_modules
COPY --from=builder /build/dist ./dist

USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]
```

Bouw het image met BuildKit en vergelijk de grootte direct met een eventueel eerder single-stage image.

```bash change
DOCKER_BUILDKIT=1 docker build --tag example-api:1.4.0 .
```

```bash safe
docker images example-api:1.4.0
docker history example-api:1.4.0
```

## Voorbeeld

Een succesvolle multi-stage build toont in `docker images` een compact eindimage en in `docker history` alleen de lagen van de uiteindelijke runtime-stage.

```text output
REPOSITORY    TAG     IMAGE ID       CREATED          SIZE
example-api   1.4.0   8f3a91c2b7d4   18 seconds ago   142MB

IMAGE          CREATED          CREATED BY                                      SIZE
8f3a91c2b7d4   18 seconds ago   CMD ["node" "dist/server.js"]                   0B
<missing>      18 seconds ago   EXPOSE map[3000/tcp:{}]                         0B
<missing>      18 seconds ago   USER node                                       0B
<missing>      18 seconds ago   COPY /build/dist ./dist # buildkit              184kB
<missing>      18 seconds ago   COPY /build/node_modules ./node_modules         16.4MB
```

## Veelvoorkomende fouten

- `COPY . .` uitvoeren vóór `npm ci` of `pip install`, waardoor elke codewijziging de dependency-cache ongeldig maakt en builds onnodig traag worden.
- Gevoelige bestanden zoals `.env` of SSH-sleutels in de buildcontext laten staan zonder `.dockerignore`, waardoor ze per ongeluk in een laag terechtkomen.
- Een native C/C++-extensie bouwen op Debian (`glibc`) en kopiëren naar Alpine (`musl`), wat bij opstarten leidt tot `not found`- of `Exec format`-fouten.
- `latest`-tags gebruiken voor basisimages, waardoor herbouwen op een later moment onverwacht een andere major versie meeneemt.

## Controle achteraf

Controleer dat er geen ontwikkeltools, broncode of root-rechten in het gebouwde productie-image aanwezig zijn.

```bash safe
docker run --rm example-api:1.4.0 id
docker run --rm example-api:1.4.0 ls -la /app
```

---
id: appdb-docker-non-root-readonly-filesystem
title: Containers gehard draaien met non-root en read-only rootfs
category: applicaties-databases
subcategory: Applicatiebeheer
description: Beschrijft hoe je Docker-containers beveiligt door ze als non-root gebruiker, met een read-only bestandssysteem en zonder overbodige Linux-capabilities te draaien.
kind: procedure
platform: Linux / Docker
difficulty: gevorderd
tech: [Docker, Docker Compose, Linux Capabilities, Seccomp]
tags: [docker, security, hardening, non-root, read-only, capabilities, tmpfs, no-new-privileges, containers, least-privilege]
wp: [P2-K1-W3, B1-K3-W2]
related: [appdb-docker-multistage-build-kleine-images, docker-compose-applicatiestack, applicatie-docker-compose-healthcheck-depends-on]
status: practice
errorcodes: []
source: Docker Documentation | https://docs.docker.com/engine/security/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard draaien veel containers als `root` met schrijfrechten op het volledige containerbestandssysteem en een set Linux-capabilities. Door een container als vaste non-root gebruiker, met een read-only rootbestandssysteem en minimale capabilities te starten beperk je de impact van een applicatiekwetsbaarheid drastisch.

## Werking en kernbegrippen

Linux-containers delen de kernel van de host. Als een aanvaller via een kwetsbaarheid in de applicatie code uitvoert binnen de container, voorkomt hardening dat schadelijke binaries worden weggeschreven of kernel-privileges worden uitgebreid. Voor tijdelijke bestanden (zoals PID-files of sessiecache) koppel je uitsluitend een beperkte `tmpfs`-mount aan.

| Hardening-optie | Docker CLI / Compose | Effect |
| --- | --- | --- |
| Non-root gebruiker | `--user 10001:10001` / `user:` | Proces draait zonder UID 0 in de container |
| Read-only rootfs | `--read-only` / `read_only: true` | Blokkeert schrijfacties op het containerimage |
| Tijdelijke opslag | `--tmpfs /tmp:rw,noexec,nosuid,size=64m` | Staat veilig tijdelijke schrijfacties toe in RAM |
| Capabilities strippen | `--cap-drop ALL` / `cap_drop: [ALL]` | Verwijdert alle standaard Linux-capabilities |
| Privilege-escalatie blokkeren | `--security-opt no-new-privileges:true` | Voorkomt setuid/setgid-escalatie door subproces |

## Configuratie en commando's

Maak in de `Dockerfile` expliciet een systeemgebruiker met vaste UID en GID aan, zodat bestandsrechten voorspelbaar blijven over verschillende hosts.

```dockerfile
FROM alpine:3.20
RUN addgroup -g 10001 -S appgroup \
  && adduser -u 10001 -S appuser -G appgroup \
  && mkdir -p /app \
  && chown -R appuser:appgroup /app

WORKDIR /app
COPY --chown=appuser:appgroup ./server /app/server
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["/app/server"]
```

Configureer in `compose.yaml` de volledige hardening voor productie. Gebruik een hogere poort zoals `8080` zodat `NET_BIND_SERVICE` niet nodig is.

```yaml change
services:
  webapi:
    image: example-api:1.4.0
    user: "10001:10001"
    read_only: true
    cap_drop:
      - ALL
    security_opt:
      - no-new-privileges:true
    tmpfs:
      - /tmp:rw,noexec,nosuid,size=64m
    ports:
      - "127.0.0.1:8080:8080"
    restart: unless-stopped
```

Start de geharde stack of test dezelfde instellingen direct via de Docker CLI.

```bash change
docker compose up -d
```

```bash change
docker run -d --name webapi-hardened \
  --user 10001:10001 \
  --read-only \
  --cap-drop ALL \
  --security-opt no-new-privileges:true \
  --tmpfs /tmp:rw,noexec,nosuid,size=64m \
  -p 127.0.0.1:8080:8080 \
  example-api:1.4.0
```

## Voorbeeld

Bij controle op een geharde container faalt een poging om een bestand in `/app` aan te maken, terwijl `/tmp` wel schrijfbaar is en het proces onder UID `10001` draait.

```text output
$ docker exec webapi-hardened id
uid=10001(appuser) gid=10001(appgroup)

$ docker exec webapi-hardened touch /app/testfile
touch: /app/testfile: Read-only file system

$ docker inspect --format 'ReadonlyRootfs={{.HostConfig.ReadonlyRootfs}} CapDrop={{.HostConfig.CapDrop}}' webapi-hardened
ReadonlyRootfs=true CapDrop=[ALL]
```

## Veelvoorkomende fouten

- Een webserver op poort `80` of `443` laten luisteren terwijl `cap_drop: [ALL]` actief is; geef de applicatie een poort boven `1024` (bijv. `8080`) of voeg expliciet alleen `NET_BIND_SERVICE` toe.
- Vergeten om `tmpfs` te mounten voor applicaties die tijdelijke bestanden schrijven (zoals NGINX `/var/cache/nginx` of `/var/run`), waardoor de container direct crasht met `Read-only file system`.
- Volumes koppelen waarvan de hostmap eigendom is van `root:root`, zodat de non-root gebruiker (`10001`) een `Permission denied`-fout krijgt.
- `privileged: true` aanzetten om een rechtenprobleem snel op te lossen; dit schakelt vrijwel alle containerisolatie uit.

## Controle achteraf

Verifieer de effectieve runtime-instellingen en capabilities van de draaiende container.

```bash safe
docker inspect --format '{{.Config.User}} | RO={{.HostConfig.ReadonlyRootfs}} | SecOpt={{.HostConfig.SecurityOpt}}' webapi-hardened
docker exec webapi-hardened grep '^CapEff:' /proc/1/status
```

---
id: appdb-docker-logging-drivers-rotatie
title: Docker-containerlogs beheren met rotatie en journald
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je voorkomt dat Docker-containerlogs schijven vullen door json-file logrotatie in te stellen of door te sturen naar journald en syslog.
kind: procedure
platform: Linux / Docker
difficulty: gemiddeld
tech: [Docker, daemon.json, systemd-journald, syslog]
tags: [docker, logging, logrotatie, json-file, journald, syslog, max-size, max-file, schijfruimte, beheer]
wp: [P2-K1-W3, B1-K3-W2]
related: [docker-basis-run-ps-logs, docker-compose-applicatiestack, appdb-opentelemetry-applicatie-instrumentatie]
status: practice
errorcodes: []
source: Docker Documentation | https://docs.docker.com/engine/logging/configure/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard gebruikt Docker de `json-file` logging-driver zonder maximale bestandsgrootte. Bij een spraakzame applicatie kan één container binnen enkele dagen de hele `/var/lib/docker`-partitie vullen. Met logrotatie of een centrale logging-driver zoals `journald` houd je het schijfverbruik onder controle en blijven logs doorzoekbaar.

## Werking en kernbegrippen

Docker vangt standaard `stdout` en `stderr` van het hoofdproces in de container op en geeft deze door aan de geconfigureerde logging-driver. Instellingen in `/etc/docker/daemon.json` gelden voor alle nieuw aangemaakte containers, maar je kunt per container of Compose-service afwijken.

| Logging-driver | Opslaglocatie | Voordeel | Aandachtspunt |
| --- | --- | --- | --- |
| `json-file` | `/var/lib/docker/containers/<id>/` | Werkt met `docker logs` en tooling | Zonder `max-size` groeit het bestand onbeperkt |
| `local` | `/var/lib/docker/containers/<id>/local-logs/` | Standaard rotatie (20MB x 5) en gzip-compressie | Binair formaat, alleen via `docker logs` te lezen |
| `journald` | Systemd-journal (`/var/log/journal`) | Centrale rotatie via `journald.conf`, werkt met `journalctl` | Vereist systemd op de Linux-host |
| `syslog` | Lokale of externe syslog-server | Directe doorstuur naar SIEM of logserver | `docker logs` werkt niet met `syslog`-driver |

## Configuratie en commando's

Configureer standaard logrotatie voor de hele Docker-host in `/etc/docker/daemon.json`.

```json change
{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "25m",
    "max-file": "5",
    "compress": "true"
  }
}
```

Herlaad of herstart de Docker-daemon nadat je de JSON-syntaxis hebt gevalideerd. Let op: bestaande containers nemen de nieuwe instelling pas over na opnieuw aanmaken (`docker compose up -d --force-recreate`).

```bash safe
jq empty /etc/docker/daemon.json
```

```bash change
sudo systemctl restart docker
```

Wil je voor een specifieke applicatie in `compose.yaml` afwijken en loggen naar `journald` met een herkenbare tag, configureer dan het `logging`-blok per service.

```yaml change
services:
  orders-api:
    image: example-api:1.4.0
    logging:
      driver: journald
      options:
        tag: "docker/{{.Name}}"
```

Lees containerlogs vanuit `journald` terug met `journalctl` of bekijk de huidige driver van een draaiende container.

```bash safe
docker inspect --format '{{.HostConfig.LogConfig.Type}} {{.HostConfig.LogConfig.Config}}' orders-api
journalctl CONTAINER_NAME=orders-api --since "1 hour ago" -n 50
```

## Voorbeeld

Na het inschakelen van `json-file` met rotatie zie je zowel via `docker info` als op schijf dat logbestanden netjes worden afgekapt en gecomprimeerd.

```text output
$ docker info --format '{{.LoggingDriver}}'
json-file

$ sudo ls -lh /var/lib/docker/containers/9c4f1a2b.../
-rw-r----- 1 root root  14M Dec 09 10:12 9c4f1a2b...-json.log
-rw-r----- 1 root root 1.8M Dec 09 09:40 9c4f1a2b...-json.log.1.gz
-rw-r----- 1 root root 1.7M Dec 09 08:15 9c4f1a2b...-json.log.2.gz
```

## Veelvoorkomende fouten

- `daemon.json` aanpassen en verwachten dat reeds draaiende containers direct logrotatie krijgen; bestaande containers behouden hun oude `LogConfig` tot ze opnieuw worden aangemaakt.
- Een ongeldige JSON-komma in `/etc/docker/daemon.json` plaatsen, waardoor `systemctl restart docker` faalt en alle containers stoppen.
- De applicatie binnen de container laten loggen naar een lokaal bestand zoals `/var/log/app.log` in plaats van `stdout`/`stderr`, waardoor Docker-logrotatie het bestand niet ziet en de container-overlay volloopt.
- De `syslog`-driver kiezen met TCP zonder `mode: non-blocking`, waardoor een onbereikbare syslog-server de applicatie in de container kan blokkeren.

## Controle achteraf

Controleer de actieve logging-driver op hostniveau en verifieer per container dat `max-size` en `max-file` actief zijn.

```bash safe
docker info --format 'Default Logging Driver: {{.LoggingDriver}}'
docker ps -q | xargs -r docker inspect --format '{{.Name}}: {{.HostConfig.LogConfig.Type}} {{.HostConfig.LogConfig.Config}}'
```

---
id: appdb-docker-volumes-bind-mounts-backup
title: Docker named volumes back-uppen, herstellen en migreren
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je persistente data in Docker named volumes veilig back-upt, herstelt en migreert naar een andere host zonder dataverlies.
kind: procedure
platform: Linux / Docker
difficulty: gemiddeld
tech: [Docker, Docker Volumes, tar, Linux]
tags: [docker, volumes, bind-mounts, backup, restore, migratie, persistentie, tar, disaster-recovery, containers]
wp: [P2-K1-W3, B1-K3-W1]
related: [docker-basis-run-ps-logs, docker-compose-applicatiestack, appdb-s3-minio-object-storage-apps]
status: practice
errorcodes: []
source: Docker Documentation | https://docs.docker.com/engine/storage/volumes/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Containers zijn vluchtig, maar databases, uploads en configuraties staan in persistente volumes. Door een vaste procedure te gebruiken voor het back-uppen en herstellen van Docker named volumes kun je data veilig verplaatsen naar een andere server of herstellen na een calamiteit zonder afhankelijk te zijn van interne hostpaden onder `/var/lib/docker/volumes`.

## Werking en kernbegrippen

Docker kent twee hoofdtypen opslag: **named volumes** (beheerd door Docker, ideaal voor applicatiedata en databases) en **bind mounts** (direct gekoppelde hostmappen, handig voor configuratiebestanden). Voor een consistente back-up van een named volume gebruik je een tijdelijke hulpcontainer die het volume read-only mount en met `tar` inpakt naar een back-upmap op de host.

| Aspect | Named volume | Bind mount |
| --- | --- | --- |
| Beheer | Door Docker (`docker volume`) | Handmatig via host-bestandssysteem |
| Overdraagbaarheid | Hoog, onafhankelijk van host-padstructuur | Laag, afhankelijk van exact hostpad |
| Gebruik in productie | Databases, uploads, stateful services | Read-only configbestanden (`nginx.conf`) |
| Back-upmethode | Tijdelijke hulpcontainer of logische dump (`pg_dump`) | Directe bestandsback-up op de host |

Let op: maak voor actieve databases bij voorkeur een logische dump (zoals `pg_dump` of `mysqldump`) of stop de databasecontainer kort vóór een bestandsgebaseerde volume-back-up om corrupte tabelbestanden te voorkomen.

## Configuratie en commando's

Bekijk eerst de bestaande volumes en controleer welke container het volume gebruikt.

```bash safe
docker volume ls
docker volume inspect app_uploads_data
```

Stop bij voorkeur de schrijvende container kort en maak een gecomprimeerde back-up via een tijdelijke Alpine-container. Het bronvolume wordt met `:ro` gekoppeld zodat de back-upcontainer niets kan wijzigen.

```bash change
mkdir -p /srv/backups/docker
docker stop webapp-prod

docker run --rm \
  -v app_uploads_data:/source:ro \
  -v /srv/backups/docker:/backup \
  alpine:3.20 \
  tar -czf /backup/app_uploads_data-20261209.tar.gz -C /source .

docker start webapp-prod
```

Herstel of migreer de back-up op een (nieuwe) Docker-host door eerst een leeg named volume aan te maken en het archief erin uit te pakken.

```bash change
docker volume create app_uploads_data

docker run --rm \
  -v app_uploads_data:/target \
  -v /srv/backups/docker:/backup:ro \
  alpine:3.20 \
  tar -xzf /backup/app_uploads_data-20261209.tar.gz -C /target
```

## Voorbeeld

Na het maken en inspecteren van het back-uparchief zie je de inhoud met behoud van relatieve paden en bestandsrechten.

```text output
$ ls -lh /srv/backups/docker/app_uploads_data-20261209.tar.gz
-rw-r--r-- 1 root root 48M Dec 09 11:05 /srv/backups/docker/app_uploads_data-20261209.tar.gz

$ tar -tzvf /srv/backups/docker/app_uploads_data-20261209.tar.gz | head -n 5
drwxr-xr-x 10001/10001       0 2026-12-09 10:50 ./
drwxr-xr-x 10001/10001       0 2026-12-09 10:50 ./invoices/
-rw-r--r-- 10001/10001  245120 2026-12-09 10:49 ./invoices/2026-1042.pdf
```

## Veelvoorkomende fouten

- Een draaiende PostgreSQL- of MySQL-container op bestandsniveau inpakken met `tar` zonder de database te stoppen; dit levert vaak een inconsistente of onbruikbare database op.
- Het archief uitpakken in een reeds gevuld volume zonder oude bestanden eerst op te schonen, waardoor verouderde bestanden achterblijven.
- Vergeten om `-C /source .` te gebruiken bij `tar`, waardoor er een extra bovenliggende map `/source/` in het volume ontstaat bij herstel.
- `docker compose down -v` uitvoeren tijdens onderhoud; de vlag `-v` verwijdert alle named volumes uit de stack onherroepelijk.

## Controle achteraf

Test het herstelde volume door de bestanden, rechten en eigenaarschap (UID/GID) te verifiëren voordat je de productiecontainer start.

```bash safe
docker run --rm -v app_uploads_data:/check:ro alpine:3.20 ls -la /check
sha256sum /srv/backups/docker/app_uploads_data-20261209.tar.gz
```

---
id: appdb-helm-charts-values-applicaties
title: Applicaties uitrollen en upgraden op Kubernetes met Helm
category: applicaties-databases
subcategory: Applicatiebeheer
description: Beschrijft hoe je Kubernetes-applicaties herhaalbaar installeert, configureert met values.yaml, veilig upgradet en terugrolt met Helm charts.
kind: procedure
platform: Kubernetes / Linux
difficulty: gevorderd
tech: [Helm, Kubernetes, YAML, kubectl]
tags: [helm, kubernetes, charts, values, release, upgrade, rollback, deployment, templating, gitops]
wp: [P2-K1-W3, P2-K2-W1]
related: [appdb-docker-multistage-build-kleine-images, appdb-docker-non-root-readonly-filesystem, applicatie-graceful-shutdown-sigterm-containers]
status: practice
errorcodes: []
source: Helm Documentation | https://helm.sh/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het handmatig beheren van losse Kubernetes-manifesten (`Deployment`, `Service`, `Ingress`, `ConfigMap`) voor meerdere omgevingen (ontwikkel, acceptatie, productie) is foutgevoelig. Met Helm verpak je alle manifesten als één geversioneerde chart en stuur je omgevingsspecifieke instellingen aan via `values.yaml`, inclusief veilige upgrades en snelle rollbacks.

## Werking en kernbegrippen

Een **chart** is een map of archief met Go-templates (`templates/`) en standaardwaarden (`values.yaml`). Wanneer je een chart op een Kubernetes-cluster installeert, ontstaat een **release** met een versienummer (revisie 1, 2, 3...). Helm bewaart de release-historie standaard als Kubernetes Secrets in dezelfde namespace, zodat je direct kunt terugkeren naar een eerdere werkende revisie.

| Helm-commando | Functie | Wanneer gebruiken |
| --- | --- | --- |
| `helm template` | Rendert manifesten lokaal zonder clusterwijziging | Controleren van gegenereerde YAML in CI/CD |
| `helm upgrade --install` | Installeert nieuwe release of werkt bestaande bij | Standaard uitrolcommando voor pipelines |
| `helm diff` / `--dry-run` | Simuleert uitrol tegen de Kubernetes API | Validatie vóór productie-upgrade |
| `helm history` | Toont alle revisies en status van een release | Overzicht bij incidenten of audits |
| `helm rollback` | Herstelt een eerdere revisie van de release | Snel herstel bij foutieve uitrol |

## Configuratie en commando's

Maak een omgevingsspecifiek bestand `values-prod.yaml` aan dat uitsluitend de afwijkingen ten opzichte van de standaardwaarden van de chart bevat.

```yaml change
replicaCount: 3

image:
  repository: registry.example.local/platform/orders-api
  tag: "1.4.2"
  pullPolicy: IfNotPresent

resources:
  requests:
    cpu: 200m
    memory: 256Mi
  limits:
    cpu: 500m
    memory: 512Mi

ingress:
  enabled: true
  className: nginx
  hosts:
    - host: orders.example.local
      paths:
        - path: /
          pathType: Prefix
```

Voeg een chart-repository toe (of gebruik een lokale chartmap), valideer de gerenderde YAML lokaal en voer de uitrol atomair uit met `--atomic` zodat Helm bij een timeout automatisch terugrolt.

```bash safe
helm lint ./charts/orders-api -f values-prod.yaml
helm template orders-api ./charts/orders-api -f values-prod.yaml --namespace prod
```

```bash change
helm upgrade --install orders-api ./charts/orders-api \
  --namespace prod \
  --create-namespace \
  --values values-prod.yaml \
  --atomic \
  --timeout 5m
```

Mocht een nieuwe versie ondanks geslaagde pod-start toch functionele fouten veroorzaken, bekijk dan de historie en rol direct terug naar de vorige revisie.

```bash safe
helm history orders-api --namespace prod
```

```bash change
helm rollback orders-api 2 --namespace prod --wait
```

## Voorbeeld

De uitvoer van `helm history` laat per revisie zien welke chart- en app-versie actief was en of een rollback heeft plaatsgevonden.

```text output
REVISION  UPDATED                   STATUS      CHART             APP VERSION  DESCRIPTION
1         Tue Dec 01 09:15:12 2026  superseded  orders-api-0.8.0  1.4.0        Install complete
2         Fri Dec 04 14:22:08 2026  superseded  orders-api-0.8.1  1.4.1        Upgrade complete
3         Wed Dec 09 10:05:44 2026  deployed    orders-api-0.8.2  1.4.2        Upgrade complete
```

## Veelvoorkomende fouten

- Wachtwoorden en API-sleutels in platte tekst in `values-prod.yaml` opslaan en in Git committen; gebruik hiervoor External Secrets Operator, Sealed Secrets of een secret-injectie vanuit de pipeline.
- De vlag `--set` herhaaldelijk gebruiken in plaats van geversioneerde `values-*.yaml`-bestanden, waardoor de daadwerkelijke configuratie niet meer reproduceerbaar is.
- Vergeten om `--reuse-values` te vermijden bij grote chart-upgrades; verouderde waarden kunnen conflicteren met nieuwe standaardinstellingen uit de chart.
- `image.tag: latest` gebruiken, waardoor Helm geen wijziging in de Deployment-spec detecteert en pods niet herstart bij een upgrade.

## Controle achteraf

Controleer zowel de Helm-release-status als de daadwerkelijke pods en hun uitrolstatus op het cluster.

```bash safe
helm status orders-api --namespace prod
kubectl rollout status deployment/orders-api --namespace prod
kubectl get pods -l app.kubernetes.io/instance=orders-api --namespace prod
```

---
id: appdb-msix-packaging-app-installer
title: Windows-applicaties verpakken in MSIX en bijwerken met App Installer
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je Windows-applicaties modern verpakt in een digitaal ondertekend MSIX-pakket en automatische updates configureert via een App Installer-bestand.
kind: procedure
platform: Windows
difficulty: gemiddeld
tech: [MSIX, App Installer, PowerShell, SignTool]
tags: [msix, windows, packaging, app-installer, signtool, makeappx, software-uitrol, updates, digitaal-certificaat, intune]
wp: [P2-K1-W3, B1-K2-W2]
related: [chocolatey-winget-intune-packaging, msiexec-silent-install-software-uitrol]
status: practice
errorcodes: []
source: Microsoft Learn | https://learn.microsoft.com/en-us/windows/msix/overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Klassieke Windows-installers (MSI en EXE) laten bij de-installatie vaak registerresten en verweesde bestanden achter. Met MSIX verpak je een applicatie in een geïsoleerde, digitaal ondertekende container die schoon installeert, volledig schoon verwijdert en via een `.appinstaller`-XML automatisch nieuwe versies ophaalt vanaf een interne HTTPS-server of fileshare.

## Werking en kernbegrippen

Een MSIX-pakket is een ZIP-gebaseerd archief met een `AppxManifest.xml` (identiteit, versie, capabilities en startpunt) en een verplichte digitale handtekening (Authenticode). Zonder vertrouwd code-signing certificaat weigert Windows de installatie. Een `.appinstaller`-bestand verwijst naar de locatie van het nieuwste `.msix`-pakket en bepaalt hoe vaak Windows op updates controleert.

| Onderdeel | Doel | Belangrijk detail |
| --- | --- | --- |
| `MakeAppx.exe` | Bouwt een `.msix`-archief uit een bronmap | Onderdeel van de Windows SDK |
| `SignTool.exe` | Ondertekent het MSIX-pakket met certificaat | `Publisher` in manifest moet exact matchen met certificaat-Subject |
| `.appinstaller` | XML-manifest voor automatische updates | Ondersteunt HTTP/HTTPS en UNC-paden |
| `Add-AppxPackage` | Installeert MSIX of App Installer via PowerShell | Gebruik `-ForceApplicationShutdown` bij updates |
| `UpdateBlocksActivation` | Forceert update vóór starten van de app | Nuttig bij verplichte beveiligingsupdates |

## Configuratie en commando's

Bouw het MSIX-pakket vanuit de voorbereide map (inclusief `AppxManifest.xml`) en onderteken het met een intern code-signing certificaat met timestamp.

```powershell change
& "C:\Program Files (x86)\Windows Kits\10\bin\10.0.22621.0\x64\makeappx.exe" pack `
  /d "C:\Build\ExampleApp_Stage" `
  /p "C:\Build\Output\ExampleApp_1.2.0.0_x64.msix" `
  /o

& "C:\Program Files (x86)\Windows Kits\10\bin\10.0.22621.0\x64\signtool.exe" sign `
  /fd SHA256 `
  /f "C:\Certs\CodeSign.pfx" `
  /p "<certificaat-wachtwoord>" `
  /tr "http://timestamp.digicert.com" `
  /td SHA256 `
  "C:\Build\Output\ExampleApp_1.2.0.0_x64.msix"
```

Maak daarna `ExampleApp.appinstaller` aan op de webserver zodat clients bij het opstarten automatisch controleren op nieuwe versies.

```xml change
<?xml version="1.0" encoding="utf-8"?>
<AppInstaller
    xmlns="http://schemas.microsoft.com/appx/appinstaller/2018"
    Version="1.2.0.0"
    Uri="https://apps.example.local/msix/ExampleApp.appinstaller">
  <MainPackage
      Name="ExampleCorp.ExampleApp"
      Publisher="CN=ExampleCorp Code Signing"
      Version="1.2.0.0"
      ProcessorArchitecture="x64"
      Uri="https://apps.example.local/msix/ExampleApp_1.2.0.0_x64.msix" />
  <UpdateSettings>
    <OnLaunch HoursBetweenUpdateChecks="4" ShowPrompt="true" />
  </UpdateSettings>
</AppInstaller>
```

Installeer de applicatie op een werkstation via PowerShell vanuit het App Installer-bestand.

```powershell change
Add-AppxPackage -AppInstallerFile "https://apps.example.local/msix/ExampleApp.appinstaller"
```

## Voorbeeld

Na installatie en verificatie met `Get-AppxPackage` zie je de exacte pakketidentiteit, versie en handtekeningstatus.

```text output
Name              : ExampleCorp.ExampleApp
Publisher         : CN=ExampleCorp Code Signing
Architecture      : X64
Version           : 1.2.0.0
SignatureKind     : Enterprise
Status            : Ok
```

## Veelvoorkomende fouten

- De `Publisher`-waarde in `AppxManifest.xml` wijkt één teken af van het `Subject` in het code-signing certificaat, waardoor `SignTool` foutcode `0x8007000B` teruggeeft.
- Het zelfondertekende of interne CA-certificaat ontbreekt in `LocalMachine\TrustedPeople` of `LocalMachine\Root` op de eindgebruikers-pc, waardoor installatie stopt met `0x800B0109`.
- De webserver serveert `.msix` of `.appinstaller` zonder de juiste MIME-types (`application/msix` en `application/appinstaller`) of zonder HTTP Range-request-ondersteuning.
- Het versienummer in het `.appinstaller`-bestand wel verhogen in `MainPackage`, maar vergeten in het root-attribuut `AppInstaller Version="..."`.

## Controle achteraf

Controleer de digitale handtekening van het pakket en verifieer de geregistreerde MSIX-installatie op het doelsysteem.

```powershell safe
Get-AuthenticodeSignature "C:\Build\Output\ExampleApp_1.2.0.0_x64.msix"
Get-AppxPackage -Name "ExampleCorp.ExampleApp" | Select-Object Name, Version, Status, InstallLocation
```

---
id: appdb-flatpak-snap-linux-desktop-apps
title: Linux-desktopapplicaties beheren en isoleren met Flatpak en Snap
category: applicaties-databases
subcategory: Applicatiebeheer
description: Vergelijkt Flatpak en Snap voor Linux-desktopapplicaties en laat zien hoe je pakketten installeert, bijwerkt en sandbox-rechten beheert.
kind: reference
platform: Linux
difficulty: beginner
tech: [Flatpak, Snap, Flathub, Linux Desktop]
tags: [flatpak, snap, linux, desktop, sandbox, flathub, pakketbeheer, isolatie, permissies, applicaties]
wp: [B1-K2-W2, P2-K1-W3]
related: [appdb-msix-packaging-app-installer, appdb-docker-non-root-readonly-filesystem]
status: practice
errorcodes: []
source: Flatpak Documentation | https://docs.flatpak.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditionele Linux-pakketbeheerders (`apt`, `dnf`) leveren vaak oudere versies van desktopapplicaties en delen systeem-bibliotheken. Met Flatpak en Snap installeer je actuele, distributie-onafhankelijke applicaties in een sandbox, zodat afhankelijkheden niet conflicteren en applicaties beperkt toegang hebben tot het hostbestandssysteem.

## Werking en kernbegrippen

Zowel Flatpak als Snap bundelen een applicatie met eigen runtime-bibliotheken. Flatpak richt zich op desktopapplicaties en werkt met gedecentraliseerde repositories (zoals Flathub) en **XDG Desktop Portals** voor gecontroleerde bestandstoegang. Snap gebruikt de centrale `snapd`-daemon, mount pakketten als read-only SquashFS-images en beheert permissies via **interfaces** (plugs en slots).

| Kenmerk | Flatpak | Snap |
| --- | --- | --- |
| Primaire doelgroep | Linux-desktopapplicaties | Desktop-, CLI- en serverapplicaties |
| Isolatietechniek | Bubblewrap (namespaces) + Portals | AppArmor, seccomp en SquashFS |
| Pakketbron | Meerdere remotes mogelijk (bijv. Flathub) | Centrale Snap Store via `snapd` |
| Automatische updates | Via desktop-store of `flatpak update` | Automatisch op de achtergrond via `snapd` |
| Permissiebeheer | `flatpak override` of Flatseal | `snap connect` / `snap disconnect` |

## Configuratie en commando's

Voeg voor Flatpak de Flathub-repository toe, installeer een applicatie en beperk daarna direct een te brede machtiging zoals volledige toegang tot de homemap.

```bash change
flatpak remote-add --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
flatpak install -y flathub org.mozilla.firefox
flatpak override --user --nofilesystem=home org.mozilla.firefox
```

Inspecteer de huidige Flatpak-permissies en werk alle geïnstalleerde apps bij.

```bash safe
flatpak info --show-permissions org.mozilla.firefox
flatpak list --app
```

```bash change
flatpak update -y
```

Installeer voor Snap een pakket via `snap`, bekijk de actieve interfaces en ontkoppel een niet-benodigde interface zoals `removable-media`.

```bash change
sudo snap install chromium
sudo snap disconnect chromium:removable-media
```

```bash safe
snap list
snap connections chromium
```

Beheer automatische Snap-updates of plan het update-venster zodat werkstations niet midden op de werkdag updaten.

```bash change
sudo snap set system refresh.timer=sun,02:00-04:00
```

## Voorbeeld

De uitvoer van `flatpak list --app` en `snap connections` geeft een direct overzicht van geïnstalleerde versies en gekoppelde sandbox-interfaces.

```text output
$ flatpak list --app --columns=application,version,branch,origin
org.mozilla.firefox    133.0.2    stable    flathub

$ snap connections chromium
Interface         Plug                      Slot               Notes
audio-playback    chromium:audio-playback   :audio-playback    -
network           chromium:network          :network           -
removable-media   chromium:removable-media  -                  -
```

## Veelvoorkomende fouten

- `flatpak override` met `--system` versus `--user` door elkaar halen; een `--user`-override overschrijft systeeminstellingen alleen voor de ingelogde gebruiker.
- Ongebruikte Flatpak-runtimes nooit opruimen, waardoor `/var/lib/flatpak` onnodig enkele gigabytes aan verouderde runtimes vasthoudt (los op met `flatpak uninstall --unused`).
- Een Snap-pakket met `--classic` installeren zonder te beseffen dat de classic-confinement vrijwel alle sandbox-isolatie uitschakelt.
- Vergeten dat oude Snap-revisies op schijf blijven staan (standaard 2 tot 3 versies); pas dit zo nodig aan met `sudo snap set system refresh.retain=2`.

## Controle achteraf

Controleer geïnstalleerde pakketten, actieve overrides en verwijder achtergebleven runtimes.

```bash safe
flatpak override --user --show org.mozilla.firefox
snap refresh --time
```

```bash change
flatpak uninstall --unused -y
```

---
id: appdb-s3-minio-object-storage-apps
title: Objectopslag (MinIO en AWS S3) koppelen met presigned URLs
category: applicaties-databases
subcategory: API en Integratie
description: Legt uit hoe je S3-compatibele objectopslag zoals MinIO of AWS S3 koppelt aan applicaties en bestanden veilig uploadt of downloadt met tijdelijke presigned URLs.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [MinIO, AWS S3, S3 API, Presigned URLs]
tags: [s3, minio, object-storage, presigned-url, uploads, downloads, buckets, iam, applicatie-integratie, opslag]
wp: [P2-K1-W3, B1-K3-W1]
related: [applicatie-bestandsuploads-veilig-afhandelen-opslag, appdb-docker-volumes-bind-mounts-backup, docker-compose-applicatiestack]
status: practice
errorcodes: []
source: MinIO Documentation | https://min.io/docs/minio/linux/index.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bestanden zoals facturen, foto's en exportbestanden lokaal op de webserver opslaan belemmert horizontaal schalen en maakt back-ups complex. Door S3-compatibele objectopslag (AWS S3 of een zelfgehoste MinIO-server) te koppelen en met tijdelijke **presigned URL's** te werken, blijven buckets privé terwijl browsers bestanden rechtstreeks en zonder zware belasting van de applicatieserver uploaden en downloaden.

## Werking en kernbegrippen

In objectopslag staan bestanden als objecten met een unieke sleutel (`key`) in een **bucket**. De applicatie-backend bezit beperkte S3-credentials (met alleen lees-/schrijfrechten op één bucket) en genereert daarmee cryptografisch ondertekende URL's met een korte geldigheidsduur (bijvoorbeeld 5 tot 15 minuten). De client gebruikt die URL rechtstreeks tegen de S3-endpoint zonder ooit de echte access key te zien.

| Concept | Beschrijving | Best practice |
| --- | --- | --- |
| Bucket | Logische container voor objecten | Blokkeer publieke toegang (`Block Public Access`) |
| Presigned GET URL | Tijdelijke ondertekende downloadlink | Korte TTL (bijv. 300 seconden) |
| Presigned PUT URL | Tijdelijke ondertekende uploadlink | Forceer `Content-Type` en maximale grootte via policy |
| Path-style vs. Virtual-host | URL-opbouw (`endpoint/bucket` vs. `bucket.endpoint`) | Zet `forcePathStyle: true` bij lokale MinIO zonder wildcard-DNS |
| Service account / IAM-beleid | Beperkte toegangssleutel voor één app | Gebruik nooit root-credentials in applicatieconfiguratie |

## Configuratie en commando's

Maak in MinIO met de MinIO Client (`mc`) een privébucket en een toegewijd service-account aan met minimale rechten.

```bash change
mc alias set prodminio https://s3.example.local <admin-user> <admin-wachtwoord>
mc mb prodminio/app-documents
mc anonymous set none prodminio/app-documents
```

```json change
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"],
      "Resource": ["arn:aws:s3:::app-documents/*"]
    }
  ]
}
```

Koppel het beleid aan een applicatiegebruiker in MinIO.

```bash change
mc admin policy create prodminio app-documents-rw app-documents-policy.json
mc admin user add prodminio example_app_user <app-secret-key>
mc admin policy attach prodminio app-documents-rw --user example_app_user
```

Genereer in de backend (bijvoorbeeld Node.js met AWS SDK v3) een tijdelijke presigned GET-URL van 5 minuten.

```javascript
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const s3 = new S3Client({
  region: "eu-west-1",
  endpoint: process.env.S3_ENDPOINT, // bijv. https://s3.example.local
  forcePathStyle: true,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY,
    secretAccessKey: process.env.S3_SECRET_KEY
  }
});

const command = new GetObjectCommand({
  Bucket: "app-documents",
  Key: "invoices/2026/inv-1042.pdf"
});

const url = await getSignedUrl(s3, command, { expiresIn: 300 });
```

## Voorbeeld

Een gegenereerde presigned URL bevat het algoritme, de vervaltijd en de HMAC-handtekening als queryparameters.

```text output
https://s3.example.local/app-documents/invoices/2026/inv-1042.pdf?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=example_app_user%2F20261209%2Feu-west-1%2Fs3%2Faws4_request&X-Amz-Date=20261209T112000Z&X-Amz-Expires=300&X-Amz-SignedHeaders=host&X-Amz-Signature=9f8e7d6c...
```

## Veelvoorkomende fouten

- De presigned URL ondertekenen met een interne Docker-hostnaam (`http://minio:9000`) terwijl de browser de URL via `https://s3.example.local` aanroept; omdat de `Host`-header onderdeel is van de handtekening faalt dit met `SignatureDoesNotMatch`.
- Vergeten om CORS-regels op de bucket in te stellen voor directe browser-uploads via `PUT`, waardoor de browser de preflight `OPTIONS`-aanvraag blokkeert.
- Klokafwijking (time skew) tussen de applicatieserver en de S3/MinIO-server van meer dan 5 tot 15 minuten, wat leidt tot `RequestTimeTooSkewed`.
- Een veel te lange geldigheid instellen (zoals 7 dagen) op presigned URL's voor gevoelige documenten, waardoor uitgelekte links lang bruikbaar blijven.

## Controle achteraf

Verifieer dat anonieme toegang tot de bucket geblokkeerd is en test een tijdelijke downloadlink met `curl`.

```bash safe
mc anonymous get prodminio/app-documents
curl -I "https://s3.example.local/app-documents/invoices/2026/inv-1042.pdf"
```

---
id: appdb-keycloak-sso-applicatie-koppeling
title: Applicaties beveiligen met Keycloak als OIDC Identity Provider
category: applicaties-databases
subcategory: API en Integratie
description: Beschrijft hoe je Keycloak inricht als centrale OpenID Connect Identity Provider met realms, clients, rollen en PKCE voor veilige Single Sign-On.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Keycloak, OpenID Connect, OAuth 2.0, SAML 2.0]
tags: [keycloak, sso, oidc, oauth2, saml, identity-provider, pkce, rbac, authenticatie, jwt]
wp: [P2-K1-W3, P2-K1-W1]
related: [oauth2-oidc-jwt-authenticatie-applicaties, docker-compose-applicatiestack, appdb-opentelemetry-applicatie-instrumentatie]
status: practice
errorcodes: []
source: Keycloak Documentation | https://www.keycloak.org/documentation | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Door authenticatie centraal onder te brengen bij Keycloak voorkom je dat elke applicatie eigen gebruikersdatabases, wachtwoordbeleid en MFA-logica moet bouwen. Gebruikers loggen één keer in (Single Sign-On) via OpenID Connect (OIDC) of SAML 2.0, terwijl beheerders toegang, rollen en sessies centraal beheren en intrekken.

## Werking en kernbegrippen

Keycloak werkt met **realms** die gebruikers, rollen en applicaties (clients) logisch scheiden. Gebruik de `master`-realm uitsluitend voor het beheer van Keycloak zelf en maak voor je eigen organisatie of omgeving altijd een aparte applicatie-realm aan. Moderne web- en mobiele applicaties koppelen bij voorkeur via **OpenID Connect (Authorization Code Flow met PKCE)**; oudere enterprise-pakketten gebruiken vaak SAML 2.0.

| Keycloak-begrip | Functie | Richtlijn voor productie |
| --- | --- | --- |
| Realm | Geïsoleerde tenant voor gebruikers en clients | Maak een eigen realm (bijv. `corp-prod`), nooit `master` gebruiken |
| Confidential client | Backend-app met `client_id` en `client_secret` | Gebruik voor server-side webapps en API-gateways |
| Public client | SPA of mobiele app zonder geheim | Verplicht **PKCE (`S256`)** inschakelen |
| Valid Redirect URIs | Toegestane callback-URL's na inloggen | Gebruik exacte HTTPS-paden, nooit `*` wildcards |
| Discovery Endpoint | `/.well-known/openid-configuration` | Laat de app endpoints en JWKS-sleutels automatisch ophalen |

## Configuratie en commando's

Start Keycloak in productie achter een TLS-terminerende reverse proxy met expliciete hostnaam- en proxy-instellingen in `compose.yaml`.

```yaml change
services:
  keycloak:
    image: quay.io/keycloak/keycloak:26.0
    command: start
    environment:
      KC_DB: postgres
      KC_DB_URL: jdbc:postgresql://keycloak-db:5432/keycloak
      KC_DB_USERNAME: example_kc_user
      KC_DB_PASSWORD: <database-wachtwoord>
      KC_HOSTNAME: https://auth.example.local
      KC_PROXY_HEADERS: xforwarded
      KC_HTTP_ENABLED: "true"
      KC_HEALTH_ENABLED: "true"
    ports:
      - "127.0.0.1:8080:8080"
```

Maak via de Keycloak Admin CLI (`kcadm.sh`) in de container een nieuwe realm en een confidential OIDC-client aan met strikte redirect-URI en PKCE.

```bash change
docker exec -it keycloak /opt/keycloak/bin/kcadm.sh config credentials \
  --server http://localhost:8080 \
  --realm master \
  --user <admin-user> \
  --password <admin-wachtwoord>

docker exec -it keycloak /opt/keycloak/bin/kcadm.sh create realms \
  -s realm=corp-prod \
  -s enabled=true

docker exec -it keycloak /opt/keycloak/bin/kcadm.sh create clients -r corp-prod \
  -s clientId=orders-portal \
  -s protocol=openid-connect \
  -s publicClient=false \
  -s standardFlowEnabled=true \
  -s directAccessGrantsEnabled=false \
  -s 'redirectUris=["https://orders.example.local/auth/callback"]' \
  -s 'webOrigins=["https://orders.example.local"]' \
  -s 'attributes."pkce.code.challenge.method"=S256'
```

Controleer daarna het OIDC Discovery-document dat de applicatie gebruikt om de authorization-, token- en JWKS-endpoints op te halen.

```bash safe
curl -fsS https://auth.example.local/realms/corp-prod/.well-known/openid-configuration | jq '{issuer, authorization_endpoint, token_endpoint, jwks_uri}'
```

## Voorbeeld

Een correct geconfigureerde realm en reverse proxy geven via het discovery-endpoint overal de publieke HTTPS-hostnaam terug.

```text output
{
  "issuer": "https://auth.example.local/realms/corp-prod",
  "authorization_endpoint": "https://auth.example.local/realms/corp-prod/protocol/openid-connect/auth",
  "token_endpoint": "https://auth.example.local/realms/corp-prod/protocol/openid-connect/token",
  "jwks_uri": "https://auth.example.local/realms/corp-prod/protocol/openid-connect/certs"
}
```

## Veelvoorkomende fouten

- `KC_PROXY_HEADERS` of `KC_HOSTNAME` niet instellen achter NGINX/Traefik, waardoor Keycloak `http://localhost:8080` teruggeeft in het discovery-document en redirect-loops ontstaan.
- `Valid Redirect URIs` op `*` of `https://orders.example.local/*` zetten, wat open-redirect-kwetsbaarheden en tokendiefstal mogelijk maakt.
- `Direct Access Grants` (Resource Owner Password Credentials) onnodig aan laten staan voor webapps; schakel deze uit zodat wachtwoorden nooit via de client-applicatie lopen.
- Keycloak in productie starten met `start-dev` en een lokale H2-database, waardoor gebruikers en configuratie bij herstart verloren kunnen gaan en geen TLS wordt afgedwongen.

## Controle achteraf

Verifieer de health-endpoints van Keycloak en controleer of de client zonder `directAccessGrantsEnabled` en met exacte redirect-URI is opgeslagen.

```bash safe
curl -fsS http://127.0.0.1:9000/health/ready
docker exec keycloak /opt/keycloak/bin/kcadm.sh get clients -r corp-prod -q clientId=orders-portal --fields clientId,publicClient,directAccessGrantsEnabled,redirectUris
```

---
id: appdb-opentelemetry-applicatie-instrumentatie
title: Applicaties instrumenteren met OpenTelemetry SDK en Collector
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je applicaties vendor-onafhankelijk instrumenteert met OpenTelemetry SDK en OTLP-telemetrie verzamelt en doorstuurt via de OpenTelemetry Collector.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [OpenTelemetry, OTLP, OpenTelemetry Collector, Jaeger]
tags: [opentelemetry, otel, otlp, tracing, metrics, observability, collector, instrumentatie, distributed-tracing, apm]
wp: [P2-K1-W3, B1-K3-W2]
related: [applicatie-apm-distributed-tracing-basisconcept, appdb-docker-logging-drivers-rotatie, docker-compose-applicatiestack]
status: practice
errorcodes: []
source: OpenTelemetry Documentation | https://opentelemetry.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder gestandaardiseerde telemetrie zit je bij APM-tooling vaak vast aan één leverancier en mis je inzicht in trage databasequeries of ketenproblemen tussen microservices. Met OpenTelemetry (OTel) instrumenteer je applicaties eenmalig op basis van een open standaard en stuur je traces, metrics en logs via één OpenTelemetry Collector naar elk gewenst backend (zoals Jaeger, Tempo of Prometheus).

## Werking en kernbegrippen

De **OpenTelemetry SDK** in de applicatie verzamelt automatisch of handmatig spans (traces) en metrics en verstuurt deze via het **OTLP**-protocol (gRPC op poort `4317` of HTTP op poort `4318`) naar de **OpenTelemetry Collector**. De Collector bestaat uit drie bouwblokken in een pipeline: **receivers** (ontvangen), **processors** (batchen, filteren, anonimiseren) en **exporters** (doorsturen naar backends).

| Onderdeel | Voorbeeld | Functie |
| --- | --- | --- |
| Auto-instrumentatie | `@opentelemetry/auto-instrumentations-node`, `opentelemetry-instrument` | Voegt zonder codewijziging HTTP- en DB-traces toe |
| Resource-attributen | `service.name`, `deployment.environment` | Identificeert de applicatie en omgeving in elk dashboard |
| OTLP Receiver | `otlp` (gRPC `4317`, HTTP `4318`) | Ontvangt telemetrie van applicaties |
| Processors | `memory_limiter`, `batch` | Beschermt Collector-geheugen en bundelt uitgaand verkeer |
| Exporters | `otlp/tempo`, `prometheus`, `debug` | Stuurt gegevens naar opslag- of visualisatieplatform |

## Configuratie en commando's

Maak een `otel-collector-config.yaml` aan waarin de Collector OTLP-verkeer ontvangt, in batches verwerkt en zowel naar een trace-backend als naar Prometheus exporteert.

```yaml change
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
      http:
        endpoint: 0.0.0.0:4318

processors:
  memory_limiter:
    check_interval: 2s
    limit_mib: 512
  batch:
    send_batch_size: 1024
    timeout: 5s

exporters:
  otlp/jaeger:
    endpoint: jaeger:4317
    tls:
      insecure: true
  prometheus:
    endpoint: 0.0.0.0:8889

service:
  pipelines:
    traces:
      receivers: [otlp]
      processors: [memory_limiter, batch]
      exporters: [otlp/jaeger]
    metrics:
      receivers: [otlp]
      processors: [memory_limiter, batch]
      exporters: [prometheus]
```

Configureer een applicatie (bijvoorbeeld een Python- of Node.js-service) met standaard OpenTelemetry-omgevingsvariabelen zodat je zonder code-aanpassing direct traces verstuurt.

```bash change
export OTEL_SERVICE_NAME="orders-api"
export OTEL_RESOURCE_ATTRIBUTES="deployment.environment=production,service.version=1.4.2"
export OTEL_EXPORTER_OTLP_ENDPOINT="http://otel-collector:4317"
export OTEL_EXPORTER_OTLP_PROTOCOL="grpc"
export OTEL_TRACES_SAMPLER="parentbased_traceidratio"
export OTEL_TRACES_SAMPLER_ARG="0.2"

opentelemetry-instrument uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Start de OpenTelemetry Collector in Docker met de aangemaakte configuratie.

```bash change
docker run -d --name otel-collector \
  -p 4317:4317 -p 4318:4318 -p 8889:8889 \
  -v "$(pwd)/otel-collector-config.yaml:/etc/otelcol-contrib/config.yaml:ro" \
  otel/opentelemetry-collector-contrib:0.114.0
```

## Voorbeeld

Met de `debug`-exporter of via de Collector-logs controleer je of de pipelines actief zijn en of spans binnenkomen met de juiste `service.name`.

```text output
2026-12-09T11:42:10.412Z  info  service@v0.114.0/service.go:240  Everything is ready. Begin running and processing data.
2026-12-09T11:42:18.905Z  info  Traces  {"resource spans": 1, "spans": 4}
Resource attributes:
  -> service.name: Str(orders-api)
  -> deployment.environment: Str(production)
Span #0  GET /api/v1/orders  duration=42.8ms  status=OK
Span #1  SELECT orders       db.system=postgresql  duration=18.3ms
```

## Veelvoorkomende fouten

- `OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf` instellen maar verbinden met poort `4317` (gRPC) in plaats van `4318` (HTTP), waardoor alle exportpogingen stilzwijgend falen of timeouts geven.
- Geen sampling (`parentbased_traceidratio`) instellen op een drukbezochte productie-API, waardoor 100 procent van alle requests getraced wordt en opslagkosten en netwerkverkeer exploderen.
- `memory_limiter` weglaten uit de Collector-pipeline of ná `batch` plaatsen; plaats `memory_limiter` altijd als eerste processor om OOM-kills van de Collector te voorkomen.
- Vergeten om W3C `traceparent`-headers door te geven in interne HTTP-clients of message brokers, waardoor gedistribueerde traces per service in losse stukken breken.

## Controle achteraf

Valideer de Collector-configuratie, controleer of de Collector gezond draait en verifieer dat Prometheus-metrics op poort `8889` worden aangeboden.

```bash safe
docker logs --tail 30 otel-collector
curl -fsS http://127.0.0.1:8889/metrics | head -n 20
```
