---
id: virt-docker-buildkit-secrets-ssh-mounts
title: Veilig secrets en SSH-keys gebruiken tijdens docker build met BuildKit
category: virtualisatie
subcategory: Containers
description: Praktische handleiding voor het veilig injecteren van private tokens en SSH-sleutels tijdens het bouwen van container-images met BuildKit zonder dat gevoelige data in image-lagen belandt.
kind: procedure
platform: Docker / Linux
difficulty: gemiddeld
tech: [Docker, BuildKit, Linux]
tags: [docker, buildkit, secrets, ssh-mount, dockerfile, security, ci-cd, private-repo]
wp: [B1-K2-W2, P2-K1-W2]
related: [docker-dockerfile-image-bouwen, virtualisatie-docker-build-cache-multistage-kleine-images, virtualisatie-docker-image-lagen-cache-optimaliseren, virt-docker-distroless-alpine-chainguard]
status: practice
errorcodes: []
source: Docker BuildKit Documentation | https://docs.docker.com/build/building/secrets/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens het bouwen van applicatie-images heb je vaak tijdelijk toegang nodig tot private Git-repositories, interne npm/PyPI-registries of API-tokens. Als je hiervoor `ARG`, `ENV` of `COPY` gebruikt, blijft het geheim zichtbaar in de image-geschiedenis (`docker history`) of in tussenliggende lagen. Met BuildKit `--mount=type=secret` en `--mount=type=ssh` maak je geheimen uitsluitend beschikbaar tijdens één `RUN`-instructie, zonder dat ze op schijf of in het uiteindelijke image achterblijven.

## Architectuur en kernbegrippen

BuildKit koppelt secrets en SSH-agent sockets tijdens de build als tijdelijke *tmpfs*-mounts in de build-container. Zodra het `RUN`-commando is afgerond, wordt de mount automatisch verwijderd en wordt er niets in de bestandssysteemlaag vastgelegd.

| Methode | Veiligheid in image-lagen | Typisch gebruik | Belangrijkste kenmerk |
| --- | --- | --- | --- |
| `ARG` / `ENV` | Onveilig (zichtbaar in `docker history`) | Niet-gevoelige versienummers of build-vlaggen | Wordt opgeslagen in image-metadata |
| `COPY` + `rm` | Onveilig (blijft in eerdere laag) | Niet gebruiken voor geheimen | Bestanden zijn herstelbaar uit lagere layers |
| `--mount=type=secret` | Veilig (tijdelijke tmpfs-mount) | Registry-tokens, `.npmrc`, `pip.conf`, licentiebestanden | Standaard gemount op `/run/secrets/<id>` |
| `--mount=type=ssh` | Veilig (doorgestuurde ssh-agent socket) | Private Git-repositories klonen via SSH | Privésleutel verlaat de host nooit |

## Configuratie en commando's

Schakel BuildKit in (standaard actief vanaf Docker 23.0) en gebruik de `# syntax=docker/dockerfile:1` directive bovenaan de `Dockerfile`:

```dockerfile
# syntax=docker/dockerfile:1
FROM python:3.12-slim

WORKDIR /app
COPY requirements.txt .

# Injecteer een tijdelijk pip-token via BuildKit secret mount
RUN --mount=type=secret,id=pip_token \
    PIP_TOKEN="$(cat /run/secrets/pip_token)" \
    pip install --no-cache-dir \
    --extra-index-url "https://oauth2:${PIP_TOKEN}@registry.voorbeeld.nl/simple" \
    -r requirements.txt

# Kloon een private Git-repository via de host ssh-agent
RUN --mount=type=ssh \
    mkdir -p -m 0700 ~/.ssh && \
    ssh-keyscan git.voorbeeld.nl >> ~/.ssh/known_hosts && \
    git clone git@git.voorbeeld.nl:team/interne-lib.git /app/lib
```

Bouw het image vanaf de host door het secret-bestand (of omgevingsvariabele) en de lokale `ssh-agent` door te geven:

```bash change admin
export DOCKER_BUILDKIT=1
eval "$(ssh-agent -s)"
ssh-add ~/.ssh/id_ed25519

docker build \
  --secret id=pip_token,src=./secrets/pip_token.txt \
  --ssh default \
  -t mijn-app:1.0 .
```

Controleer daarna of er geen gevoelige waarden in de image-geschiedenis of in het uiteindelijke bestandssysteem aanwezig zijn:

```bash safe
docker history --no-trunc mijn-app:1.0
docker run --rm mijn-app:1.0 ls -la /run/secrets
```

## Voorbeeld

Uitvoer van een succesvolle BuildKit-build met zowel een secret-mount als een SSH-mount:

```text output
[+] Building 14.2s (10/10) FINISHED                               docker:default
 => [internal] load build definition from Dockerfile                       0.0s
 => [internal] load metadata for docker.io/library/python:3.12-slim        0.6s
 => [1/4] FROM docker.io/library/python:3.12-slim                          0.0s
 => [2/4] WORKDIR /app                                                     0.0s
 => [3/4] COPY requirements.txt .                                          0.1s
 => [4/4] RUN --mount=type=secret,id=pip_token PIP_TOKEN="$(cat /run/...   9.8s
 => [5/5] RUN --mount=type=ssh mkdir -p -m 0700 ~/.ssh && ssh-keyscan...   3.1s
 => exporting to image                                                     0.6s
 => => writing image sha256:9b4e2f1c8d7a...                                0.0s
 => => naming to docker.io/library/mijn-app:1.0                            0.0s
```

## Veelvoorkomende fouten

- **Secret naar een bestand in het image kopiëren**: Als het `RUN`-commando de inhoud van `/run/secrets/pip_token` wegschrijft naar `/root/.netrc` of `/etc/pip.conf` zonder het in dezelfde `RUN`-laag te verwijderen, lekt het geheim alsnog in het image.
- **Vergeten van `ssh-agent` op de host**: De melding `invalid empty ssh agent socket` treedt op wanneer `SSH_AUTH_SOCK` niet gezet is of de sleutel niet met `ssh-add` is geladen.
- **Oude legacy builder actief**: Bij `DOCKER_BUILDKIT=0` faalt de build op `Unknown flag: mount`. Controleer met `docker buildx version` of BuildKit beschikbaar is.
- **Geen `known_hosts` voor SSH**: Zonder `ssh-keyscan` of een vooraf vertrouwde hostkey blijft `git clone` hangen op de interactieve hostkey-bevestiging en breekt de build af.

## Controle achteraf

- `docker history --no-trunc mijn-app:1.0` bevat geen tokenwaarde, wachtwoord of privésleutel.
- `docker run --rm mijn-app:1.0 test ! -e /run/secrets/pip_token` geeft exitcode `0` terug.
- Een scan met bijvoorbeeld `trivy image --scanners secret mijn-app:1.0` rapporteert geen gelekte credentials.

---
id: virt-docker-distroless-alpine-chainguard
title: Base images kiezen voor productiecontainers: Debian-slim, Alpine, Distroless en Wolfi
category: virtualisatie
subcategory: Containers
description: Vergelijking van Debian-slim, Alpine, Google Distroless en Wolfi/Chainguard base images op basis van grootte, libc-compatibiliteit, CVE-oppervlak en debugbaarheid in productie.
kind: concept
platform: Docker / Linux
difficulty: gemiddeld
tech: [Docker, Linux, Container Security]
tags: [docker, base-images, alpine, distroless, wolfi, chainguard, debian-slim, security, cve]
wp: [B1-K2-W1, P2-K1-W2]
related: [virtualisatie-docker-build-cache-multistage-kleine-images, virtualisatie-docker-image-lagen-cache-optimaliseren, virt-docker-buildkit-secrets-ssh-mounts, docker-dockerfile-image-bouwen]
status: practice
errorcodes: []
source: GoogleContainerTools Distroless & Chainguard Docs | https://github.com/GoogleContainerTools/distroless | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het gekozen base image bepaalt voor een groot deel de aanvalsoppervlakte, de image-grootte, de opstartsnelheid en de onderhoudslast (CVE-patching) van een productiecontainer. Dit artikel helpt je een onderbouwde keuze te maken tussen `debian-slim`, `alpine`, `distroless` en `Wolfi/Chainguard` images.

## Architectuur en kernbegrippen

Een standaard OS-image bevat een shell (`/bin/sh`), package manager (`apt`, `apk`) en honderden hulpmiddelen die een applicatie in productie nooit nodig heeft. Elke extra binary vergroot het aantal kwetsbaarheden en geeft een aanvaller na een inbraak direct gereedschap (*living off the land*). Met multi-stage builds compileer je de applicatie in een volledig build-image en kopieer je alleen het resultaat naar een minimaal runtime-image.

| Base image | C-bibliotheek | Shell & package manager | Gem. grootte | Sterke punten | Aandachtspunten |
| --- | --- | --- | --- | --- | --- |
| `debian:bookworm-slim` | glibc | Ja (`sh`, `apt`) | 75 - 120 MB | Maximale compatibiliteit met Python/Node/C-extensies | Groter aanvalsoppervlak en meer OS-CVE's |
| `alpine:3.20` | musl | Ja (`ash`, `apk`) | 7 - 15 MB | Zeer klein, snelle downloads, grote community | DNS- en compatibiliteitsverschillen met glibc-wheels |
| `gcr.io/distroless/*` | glibc | Nee (alleen in `:debug` tag) | 2 - 25 MB | Geen shell of `apt`, minimaal aanvalsoppervlak | Moeilijker live te debuggen zonder ephemeral container |
| `cgr.dev/chainguard/*` (Wolfi) | glibc | Nee (in productie-varianten) | 10 - 30 MB | glibc-compatibel, dagelijkse rebuilds, vrijwel 0 CVE's | Gratis tier beperkt tot `latest` tag; vaste tags betaald |

## Configuratie en commando's

Voorbeeld van een multi-stage `Dockerfile` voor een Go-applicatie die compileert op een volledig image en draait op Google Distroless als non-root gebruiker:

```dockerfile
# Stage 1: Bouwen
FROM golang:1.22-bookworm AS builder
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/api ./cmd/api

# Stage 2: Minimale productie-runtime zonder shell
FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=builder /out/api /api
EXPOSE 8080
USER nonroot:nonroot
ENTRYPOINT ["/api"]
```

Vergelijk lokaal de image-grootte, het aantal lagen en bekende kwetsbaarheden tussen verschillende base images:

```bash safe
docker images --format "table {{.Repository}}:{{.Tag}}\t{{.Size}}"
docker inspect --format '{{.Config.User}}' mijn-api:distroless
trivy image --severity HIGH,CRITICAL mijn-api:distroless
```

Wanneer je een distroless container toch moet onderzoeken in productie, koppel je een tijdelijke debug-container aan dezelfde netwerk- en PID-namespace zonder het productie-image aan te passen:

```bash safe
docker run --rm -it \
  --network container:mijn-api-prod \
  --pid container:mijn-api-prod \
  nicolaka/netshoot sh
```

## Voorbeeld

Vergelijking van image-groottes en gevonden kwetsbaarheden bij dezelfde Go-service op verschillende base images:

```text output
IMAGE                                  SIZE     HIGH   CRITICAL
mijn-api:debian-bookworm-slim          94.2MB   4      0
mijn-api:alpine-3.20                   18.6MB   0      0
mijn-api:distroless-static-nonroot     11.4MB   0      0
mijn-api:chainguard-static             12.1MB   0      0
```

## Veelvoorkomende fouten

- **Python-applicaties blind op Alpine zetten**: Veel Python-packages met C-extensies (`numpy`, `cryptography`, `psycopg2`) hebben geen voorgecompileerde musl-wheels. Daardoor moet de build `gcc` en `musl-dev` installeren, wat de build vertraagt en het image groter maakt dan `debian-slim`.
- **Vergeten van CA-certificaten en tijdzonebestanden**: In een leeg `scratch`-image ontbreken `/etc/ssl/certs/ca-certificates.crt` en `tzdata`, waardoor uitgaande HTTPS-verbindingen falen met `x509: certificate signed by unknown authority`. Gebruik daarom liever `distroless/static` of kopieer expliciet de certificaten.
- **Als `root` draaien in een minimaal image**: Een klein base image vervangt geen procesisolatie. Kies altijd een `:nonroot`-variant of definieer een expliciete `USER` met numerieke UID (bijv. `USER 65532:65532`).
- **`:latest` in productie vastpinnen zonder digest**: Vooral bij Chainguard of Distroless verandert `:latest` regelmatig. Pin productie-images bij voorkeur op een SHA256-digest (`@sha256:...`) voor reproduceerbare deployments.

## Controle achteraf

- `docker exec <container> /bin/sh` faalt op een Distroless- of Wolfi-runtime-container met `executable file not found`, wat bevestigt dat er geen shell aanwezig is.
- `docker inspect --format '{{.Config.User}}' <image>` toont een non-root UID of gebruikersnaam.
- De kwetsbaarheidsscanner (`trivy` of `grype`) meldt geen onnodige OS-pakketten of kritieke CVE's in de productielaag.

---
id: virt-docker-compose-networks-internal-isolatie
title: Databases isoleren met Docker Compose internal netwerken
category: virtualisatie
subcategory: Containers
description: Hoe je databases en backend-services volledig afschermt van internet en ongewenst verkeer door netwerksegmentatie en internal: true in Docker Compose.
kind: procedure
platform: Docker / Linux
difficulty: gemiddeld
tech: [Docker, Docker Compose, Linux Networking]
tags: [docker-compose, netwerken, internal, netwerkisolatie, database, security, firewall, bridge]
wp: [B1-K2-W2, P2-K2-W1]
related: [docker-netwerken-volumes-persistentie, virtualisatie-docker-compose-profielen-overrides-otap, virt-docker-dns-embedded-resolver-troubleshooting, virt-docker-socket-proxy-beveiliging]
status: practice
errorcodes: []
source: Docker Compose Networking Specification | https://docs.docker.com/compose/how-tos/networking/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een standaard Docker Compose-project zitten alle containers in één gedeeld bridge-netwerk en hebben alle containers standaard uitgaande internettoegang via NAT. Dat is onwenselijk voor databases, caches en interne queues. Door een apart netwerk met `internal: true` aan te maken en geen host-poorten (`ports:`) te publiceren, scherm je databases volledig af van zowel inkomend als uitgaand internetverkeer.

## Architectuur en kernbegrippen

Een Docker bridge-netwerk met `internal: true` krijgt geen default gateway naar de host-NAT en Docker voegt expliciete `iptables`/`nftables` `DROP`-regels toe voor verkeer dat het interne subnet probeert te verlaten. Alleen containers die zowel lid zijn van het publieke (`frontend`) als het interne (`backend`) netwerk — zoals een applicatieserver of reverse proxy — kunnen met de database communiceren.

| Netwerk | `internal` | Gekoppelde services | Internettoegang (uitgaand) | Bereikbaar vanaf host-LAN |
| --- | --- | --- | --- | --- |
| `frontend_net` | `false` | `nginx`, `webapp` | Ja (via host-NAT) | Alleen via gepubliceerde `ports:` |
| `backend_net` | `true` | `webapp`, `postgres`, `redis` | Nee (geblokkeerd door Docker) | Nee (geen route / geen `ports:`) |

## Configuratie en commando's

Definieer twee gescheiden netwerken in `compose.yaml`. Alleen `nginx` publiceert een poort op de host; `webapp` vormt de brug tussen beide netwerken en `postgres` hangt uitsluitend in `backend_net`:

```yaml
services:
  nginx:
    image: nginx:1.27-alpine
    ports:
      - "443:443"
    networks:
      - frontend_net
    depends_on:
      - webapp

  webapp:
    image: registry.voorbeeld.nl/webapp:2.4
    environment:
      DATABASE_URL: postgres://appuser@postgres:5432/appdb
    networks:
      - frontend_net
      - backend_net
    depends_on:
      - postgres

  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: appdb
      POSTGRES_USER: appuser
      POSTGRES_PASSWORD_FILE: /run/secrets/db_pass
    secrets:
      - db_pass
    networks:
      - backend_net
    volumes:
      - pgdata:/var/lib/postgresql/data

networks:
  frontend_net:
    driver: bridge
  backend_net:
    driver: bridge
    internal: true

volumes:
  pgdata:

secrets:
  db_pass:
    file: ./secrets/db_pass.txt
```

Start de stack en inspecteer de netwerkconfiguratie:

```bash change admin
docker compose up -d
```

Controleer met read-only commando's welke netwerken `Internal: true` hebben en test of `postgres` inderdaad geen route naar buiten heeft:

```bash safe
docker network inspect $(docker compose ps -q postgres | xargs docker inspect -f '{{range $k,$v := .NetworkSettings.Networks}}{{$k}}{{end}}') \
  --format '{{.Name}} -> Internal={{.Internal}}'
docker compose exec postgres ip route
docker compose exec webapp nc -zv postgres 5432
```

## Voorbeeld

Uitvoer van de routetabel en connectiviteitstest laat zien dat `postgres` geen `default via ...` route heeft, terwijl `webapp` wel poort `5432` kan bereiken:

```text output
app_backend_net -> Internal=true

172.24.0.0/16 dev eth0 scope link  src 172.24.0.2

postgres (172.24.0.2:5432) open
```

## Veelvoorkomende fouten

- **Toch `ports: - "5432:5432"` bij de database laten staan**: Docker maakt voor `ports:` eigen NAT-regels aan, waardoor de database alsnog direct vanaf het host-netwerk (en vaak buiten UFW om) bereikbaar wordt. Gebruik voor lokaal beheer hooguit `127.0.0.1:5432:5432` in een tijdelijke override.
- **Reverse proxy direct in `backend_net` plaatsen**: Als `nginx` ook lid is van `backend_net`, kan een gecompromitteerde webproxy direct de database bereiken. Houd `nginx` strikt op `frontend_net` en laat alleen de applicatielaag met de database praten.
- **Verwachten dat `postgres` nog externe pakketten kan downloaden**: Omdat `backend_net` geen uitgaande route heeft, mislukken `apk add` of externe webhooks vanuit een interne container. Installeer benodigde extensies altijd tijdens `docker build`.
- **Vergeten dat `internal: true` geen container-naar-container verkeer binnen hetzelfde netwerk blokkeert**: Als je tien verschillende microservices in één enkel `backend_net` zet, kunnen ze elkaar allemaal bereiken. Maak per applicatiestack een eigen geïsoleerd `backend_net`.

## Controle achteraf

- `docker compose port postgres 5432` geeft geen gepubliceerde hostpoort terug.
- `docker compose exec postgres ping -c 1 1.1.1.1` faalt direct met `Network is unreachable`.
- `docker compose exec nginx nc -zv -w 2 postgres 5432` kan `postgres` niet resolven of bereiken, terwijl `webapp` wel verbinding maakt.

---
id: virt-docker-daemon-json-configuratie
title: Docker daemon configureren via /etc/docker/daemon.json
category: virtualisatie
subcategory: Containers
description: Overzicht van essentiële productie-instellingen in /etc/docker/daemon.json zoals logrotatie, default-address-pools, live-restore en storage-driver.
kind: reference
platform: Docker / Linux
difficulty: gemiddeld
tech: [Docker, Linux, systemd]
tags: [docker, daemon-json, logging, address-pools, live-restore, storage-driver, configuratie, productie]
wp: [B1-K2-W2, P2-K1-W2]
related: [virtualisatie-docker-logging-drivers-json-file-rotatie, virt-docker-live-restore-daemon-upgrades, virt-docker-registry-mirror-pull-through-cache, docker-netwerken-volumes-persistentie]
status: practice
errorcodes: []
source: Docker Engine daemon configuration | https://docs.docker.com/reference/cli/dockerd/#daemon-configuration-file | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een standaard Docker-installatie gebruikt instellingen die in productie snel tot storingen leiden: onbegrensde logbestanden die `/var/lib/docker` volschrijven, standaard brugnetwerken die botsen met bedrijfs-VPN's (`172.17.0.0/16` t/m `172.31.0.0/16`) en containers die stoppen zodra `dockerd` herstart. Via `/etc/docker/daemon.json` leg je een consistente, veilige basisconfiguratie vast voor elke Docker-host.

## Architectuur en kernbegrippen

De Docker-daemon (`dockerd`) leest bij het opstarten (en gedeeltelijk bij `SIGHUP`) het JSON-bestand `/etc/docker/daemon.json`. Opties die ook als CLI-vlag in de systemd-unit (`/lib/systemd/system/docker.service`) staan, mogen niet dubbel in `daemon.json` voorkomen; anders weigert `dockerd` te starten.

| Parameter | Voorbeeldwaarde | Functie | Herladen met `SIGHUP` mogelijk? |
| --- | --- | --- | --- |
| `log-driver` & `log-opts` | `json-file`, `max-size: 20m`, `max-file: 5` | Voorkomt dat containerlogs de root-disk vullen | Alleen voor nieuwe containers |
| `default-address-pools` | `[{"base":"10.200.0.0/16","size":24}]` | Voorkomt IP-conflicten met bedrijfsnetwerken en beperkt subnetgrootte | Nee (herstart vereist) |
| `live-restore` | `true` | Houdt draaiende containers actief tijdens herstart/upgrade van `dockerd` | Ja |
| `storage-driver` | `overlay2` | Bepaalt het union-bestandssysteem voor image-lagen | Nee (herstart vereist) |
| `registry-mirrors` | `["https://mirror.intern.nl"]` | Gebruikt een lokale pull-through cache voor Docker Hub | Ja |
| `no-new-privileges` | `true` | Blokkeert standaard privilege-escalatie via setuid-binaries in containers | Alleen voor nieuwe containers |

## Configuratie en commando's

Maak of bewerk `/etc/docker/daemon.json` met een gevalideerde productieconfiguratie:

```json
{
  "storage-driver": "overlay2",
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "20m",
    "max-file": "5",
    "compress": "true"
  },
  "default-address-pools": [
    {
      "base": "10.200.0.0/16",
      "size": 24
    }
  ],
  "live-restore": true,
  "no-new-privileges": true,
  "userland-proxy": false
}
```

Valideer de JSON-syntaxis en test de daemon-configuratie vóórdat je Docker herstart:

```bash safe
jq empty /etc/docker/daemon.json
sudo dockerd --validate --config-file /etc/docker/daemon.json
```

Pas de wijziging toe via `systemd` (herladen voor live-opties of herstarten bij netwerk-/storage-aanpassingen):

```bash change admin
sudo systemctl reload docker
# Gebruik restart wanneer default-address-pools of storage-driver is gewijzigd:
sudo systemctl restart docker
```

## Voorbeeld

Uitvoer van `docker info` nadat de nieuwe `daemon.json` succesvol is ingeladen:

```text output
Server:
 Storage Driver: overlay2
 Logging Driver: json-file
 Cgroup Driver: systemd
 Cgroup Version: 2
 Live Restore Enabled: true
 Default Address Pools:
   Base: 10.200.0.0/16, Size: 24
```

## Veelvoorkomende fouten

- **Syntaxis- of komma-fout in JSON**: Een achtergebleven komma na het laatste element zorgt ervoor dat `docker.service` direct faalt met `unable to configure the Docker daemon with file /etc/docker/daemon.json`. Test altijd eerst met `jq empty` en `dockerd --validate`.
- **Conflict met `ExecStart` in `docker.service`**: Als `--hosts` of `--log-driver` al als vlag in `docker.service` staat én in `daemon.json` wordt opgegeven, start `dockerd` niet op met de melding `the following directives are specified both as a flag and in the configuration file`.
- **Verwachten dat bestaande containers de nieuwe `log-opts` of `default-address-pools` overnemen**: Bestaande containers en netwerken behouden hun oorspronkelijke configuratie. Ze moeten opnieuw worden aangemaakt (`docker compose up -d --force-recreate`) om de nieuwe standaardwaarden te krijgen.
- **Te grote `/16` subnetten niet verkleinen**: Zonder `default-address-pools` maakt Docker standaard `/16` of `/20` netwerken aan, waardoor na ongeveer 30 Compose-stacks de melding `could not find an available, non-overlapping IPv4 address pool` verschijnt. Met `size: 24` in een `/16` heb je ruimte voor 256 aparte netwerken.

## Controle achteraf

- `sudo systemctl is-active docker` geeft `active` terug.
- `docker info` toont `Live Restore Enabled: true`, `Logging Driver: json-file` en de ingestelde `Default Address Pools`.
- `sudo journalctl -u docker --since "5 minutes ago" --no-pager` bevat geen foutmeldingen over configuratieconflicten.

---
id: virt-docker-live-restore-daemon-upgrades
title: Containers laten doorlopen tijdens Docker daemon-herstarts met live-restore
category: virtualisatie
subcategory: Containers
description: Hoe je live-restore: true configureert en gebruikt om Docker Engine te herstarten of te upgraden zonder downtime voor draaiende containers.
kind: procedure
platform: Docker / Linux
difficulty: gemiddeld
tech: [Docker, containerd, systemd]
tags: [docker, live-restore, upgrade, zero-downtime, containerd, daemon, patching, operations]
wp: [B1-K2-W2, P2-K1-W1]
related: [virt-docker-daemon-json-configuratie, virtualisatie-docker-healthcheck-restart-policies, virt-docker-cgroups-v2-oom-diagnose, virt-docker-registry-mirror-pull-through-cache]
status: practice
errorcodes: []
source: Docker Engine Live Restore Guide | https://docs.docker.com/engine/daemon/live-restore/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard stopt Docker alle draaiende containers zodra `dockerd` wordt herstart voor een beveiligingsupdate of configuratiewijziging. Met `live-restore: true` blijven containers via `containerd` en `containerd-shim` actief terwijl `dockerd` stopt, bijwerkt en opnieuw opstart. Zo beperk je onderhoudsvensters en voorkom je onnodige applicatie-downtime.

## Architectuur en kernbegrippen

Docker Engine scheidt de beheer-daemon (`dockerd`) van de container-runtime (`containerd` + `containerd-shim-runc-v2`). Elke draaiende container heeft een eigen shim-proces als parent. Wanneer `live-restore` actief is, laat `dockerd` deze shim-processen ongemoeid bij een shutdown en koppelt ze bij het herstarten automatisch opnieuw aan de daemon-status.

| Component | Gedrag tijdens `systemctl restart docker` met `live-restore: true` | Gevolg voor applicaties |
| --- | --- | --- |
| `dockerd` | Stopt en start opnieuw op | Docker CLI en API zijn tijdelijk enkele seconden onbereikbaar |
| `containerd-shim-runc-v2` | Blijft actief draaien op de host | Applicatieprocessen en open TCP-sessies blijven intact |
| Container-netwerk (`veth`/bridge) | Blijft actief | Inkomend en uitgaand verkeer loopt gewoon door |
| `containerd.service` | Mag niet herstart worden voor zero-downtime | Een upgrade van `containerd.io` zelf vereist wél zorgvuldige planning |

## Configuratie en commando's

Schakel `live-restore` in via `/etc/docker/daemon.json` (zonder bestaande instellingen te overschrijven):

```json
{
  "live-restore": true
}
```

Valideer het bestand en herlaad `dockerd` zonder containers te stoppen:

```bash safe
sudo dockerd --validate --config-file /etc/docker/daemon.json
```

```bash change admin
sudo systemctl reload docker
```

Controleer of `live-restore` actief is voordat je een daemon-upgrade of herstart uitvoert:

```bash safe
docker info --format 'LiveRestoreEnabled={{.LiveRestoreEnabled}}'
docker ps --format 'table {{.Names}}\t{{.Status}}\t{{.RunningFor}}'
```

Voer vervolgens een pakketupgrade van `docker-ce` en `docker-ce-cli` uit of herstart `docker.service` en verifieer dat de uptime van de containers ononderbroken doorloopt:

```bash change admin
sudo apt-get update
sudo apt-get install --only-upgrade -y docker-ce docker-ce-cli
```

```bash safe
docker ps --format 'table {{.Names}}\t{{.Status}}\t{{.RunningFor}}'
```

## Voorbeeld

Voor en direct na `sudo systemctl restart docker` blijft de `STATUS` van de containers doorlopen zonder herstart:

```text output
LiveRestoreEnabled=true

NAMES           STATUS          RUNNING FOR
nginx-proxy     Up 14 days      2 weeks ago
webapp-prod     Up 14 days      2 weeks ago
postgres-prod   Up 14 days      2 weeks ago
```

## Veelvoorkomende fouten

- **`live-restore` combineren met Docker Swarm mode**: Docker ondersteunt `live-restore` niet op nodes die lid zijn van een Swarm-cluster (`--live-restore daemon configuration is incompatible with swarm mode`). Schakel het op Swarm-nodes uit en gebruik daar `docker node update --availability drain`.
- **Docker-daemon te lang uit laten staan**: Zolang `dockerd` gestopt is, worden container-logs (stdout/stderr) gebufferd in de pipe van `containerd-shim`. Als de buffer (64 KB) volloopt bij een druk loggende applicatie, kan het schrijfproces van de applicatie blokkeren totdat `dockerd` weer actief is.
- **Vergeten dat `containerd`-updates soms wél impact hebben**: Hoewel moderne `containerd`-versies shims meestal behouden bij herstart, kunnen grote major-upgrades van `containerd` of `runc` alsnog een gecontroleerd onderhoudsvenster vereisen. Controleer de release notes vóór major-upgrades.
- **Direct `systemctl restart docker` draaien vóór het herladen**: Als `live-restore: true` nieuw is toegevoegd aan `daemon.json`, moet je eerst `systemctl reload docker` uitvoeren zodat de lopende daemon de optie kent; anders stopt de eerste `restart` alsnog alle containers.

## Controle achteraf

- `docker info --format '{{.LiveRestoreEnabled}}'` retourneert `true`.
- De `STATUS`-kolom in `docker ps` toont na een `systemctl restart docker` geen geresette uptime (geen `Up 5 seconds`).
- Applicatie-healthchecks en `docker logs --tail 20 <container>` functioneren na het herstarten normaal.

---
id: virt-docker-dns-embedded-resolver-troubleshooting
title: Interne Docker DNS (127.0.0.11) en netwerk-aliases troubleshooten
category: virtualisatie
subcategory: Containers
description: Stappenplan voor het diagnosticeren en oplossen van naamresolutieproblemen via de ingebouwde Docker DNS-server (127.0.0.11) en netwerk-aliases.
kind: troubleshooting
platform: Docker / Linux
difficulty: gemiddeld
tech: [Docker, DNS, Linux Networking]
tags: [docker, dns, 127.0.0.11, troubleshooting, netwerk-aliases, bridge, resolv-conf, networking]
wp: [B1-K2-W2, P2-K2-W1]
related: [docker-netwerken-volumes-persistentie, virt-docker-compose-networks-internal-isolatie, virtualisatie-docker-compose-profielen-overrides-otap, virt-docker-daemon-json-configuratie]
status: practice
errorcodes: []
source: Docker Engine Container Networking DNS | https://docs.docker.com/engine/network/#dns-services | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In user-defined Docker bridge-netwerken kunnen containers elkaar bereiken op servicenaam, containernaam of netwerk-alias. Wanneer een applicatie echter foutmeldingen geeft zoals `Temporary failure in name resolution`, `EAI_AGAIN` of `could not translate host name`, moet je gericht kunnen controleren waar in de keten — container `/etc/resolv.conf`, ingebouwde DNS `127.0.0.11` of upstream host-DNS — het misgaat.

## Architectuur en kernbegrippen

Zodra een container aan een *user-defined* bridge-netwerk hangt, schrijft Docker `nameserver 127.0.0.11` in `/etc/resolv.conf` van de container. De ingebouwde Docker DNS-resolver luistert in de netwerk-namespace van de container op `127.0.0.11` en handelt lokale containernamen en aliases direct af. Alle onbekende externe domeinnamen stuurt hij door naar de upstream DNS-servers van de Docker-host.

| Netwerktype | `/etc/resolv.conf` in container | Onderlinge naamresolutie | Gebruik van `aliases` |
| --- | --- | --- | --- |
| Standaard `bridge` (`docker0`) | Kopie van host `/etc/resolv.conf` | Nee (alleen op IP-adres) | Niet ondersteund |
| User-defined `bridge` / Compose-netwerk | `nameserver 127.0.0.11` | Ja (containernaam, servicenaam, alias) | Ja, ondersteunt ook round-robin DNS |
| `network_mode: host` | Identiek aan host | Via host-DNS / `/etc/hosts` | Niet van toepassing |

## Configuratie en commando's

Controleer eerst de DNS-instellingen en netwerkkoppelingen van de container zonder iets te wijzigen:

```bash safe
docker exec webapp cat /etc/resolv.conf
docker inspect webapp --format '{{json .NetworkSettings.Networks}}' | jq 'to_entries[] | {network: .key, ip: .value.IPAddress, aliases: .value.Aliases}'
```

Test vervolgens zowel interne naamresolutie (via `127.0.0.11`) als externe resolutie met `dig` of `nslookup` (gebruik `nicolaka/netshoot` in de netwerk-namespace van de container als de container zelf geen DNS-tools heeft):

```bash safe
docker run --rm --network container:webapp nicolaka/netshoot \
  dig @127.0.0.11 postgres +short

docker run --rm --network container:webapp nicolaka/netshoot \
  dig @127.0.0.11 api.github.com +short
```

Wil je meerdere services onder één logische naam bereikbaar maken of migreren zonder applicatieconfiguratie aan te passen, voeg dan expliciete `aliases` toe in `compose.yaml`:

```yaml
services:
  postgres-primary:
    image: postgres:16-alpine
    networks:
      backend_net:
        aliases:
          - db.intern
          - postgres
```

Als externe DNS-resolutie faalt omdat de host `127.0.0.53` (`systemd-resolved`) gebruikt op een manier die niet bereikbaar is vanuit containers, configureer dan expliciete upstream DNS-servers in `/etc/docker/daemon.json` en herstart Docker:

```bash change admin
# Voeg bijvoorbeeld "dns": ["10.10.0.53", "10.10.0.54"] toe in /etc/docker/daemon.json
sudo systemctl restart docker
```

## Voorbeeld

Uitvoer van het inspecteren van `/etc/resolv.conf` en een geslaagde DNS-lookup met aliases via `127.0.0.11`:

```text output
# cat /etc/resolv.conf
search intern.voorbeeld.nl
nameserver 127.0.0.11
options ndots:0

# dig @127.0.0.11 db.intern +short
10.200.1.3

# dig @127.0.0.11 postgres +short
10.200.1.3
```

## Veelvoorkomende fouten

- **Containers draaien in het standaard `bridge`-netwerk**: In het standaard `docker0`-netwerk draait geen embedded DNS-server (`127.0.0.11`). Maak altijd een eigen netwerk aan met `docker network create` of via Docker Compose.
- **Host-firewall blokkeert UDP/TCP poort 53 naar interne DNS-server**: Wanneer de host een lokale DNS-resolver gebruikt (zoals Pi-hole of Unbound op het host-IP), blokkeert UFW of firewalld vaak pakketten vanaf het Docker-subnet (`10.200.0.0/16`). Sta poort `53` vanaf het Docker-subnet expliciet toe.
- **Underscores (`_`) in servicenamen of aliases**: Strikte DNS-clients (zoals Java, Go of Python-bibliotheken volgens RFC 1123) weigeren hostnamen met een underscore. Gebruik altijd koppeltekens (`-`), zoals `auth-service` in plaats van `auth_service`.
- **Alpine musl `ndots`- en zoekdomeingedrag**: Oudere Alpine-images verwerken `search`-domeinen anders dan glibc, wat tot extra timeouts kan leiden bij gedeeltelijke domeinnamen. Gebruik waar mogelijk korte servicenamen zonder punt of volledig gekwalificeerde namen met eindpunt.

## Controle achteraf

- `/etc/resolv.conf` in de container verwijst naar `127.0.0.11`.
- `dig @127.0.0.11 <servicenaam>` geeft het actuele container-IP uit hetzelfde user-defined netwerk terug.
- Externe domeinnamen worden binnen enkele milliseconden geresolved zonder `SERVFAIL` of `connection timed out`.

---
id: virt-docker-socket-proxy-beveiliging
title: Docker socket beveiligen met een read-only socket proxy
category: virtualisatie
subcategory: Containers
description: Waarom het mounten van /var/run/docker.sock gelijkstaat aan root-toegang op de host en hoe je dit risico beperkt met een Docker socket proxy.
kind: procedure
platform: Docker / Linux
difficulty: gevorderd
tech: [Docker, Docker Compose, Container Security]
tags: [docker, docker-sock, socket-proxy, security, least-privilege, traefik, portainer, hardening]
wp: [B1-K2-W2, P2-K1-W2]
related: [virt-docker-compose-networks-internal-isolatie, virt-docker-daemon-json-configuratie, virt-docker-distroless-alpine-chainguard, docker-netwerken-volumes-persistentie]
status: practice
errorcodes: []
source: Tecnativa Docker Socket Proxy & Docker Security Docs | https://docs.docker.com/engine/security/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tools zoals Traefik, Homepage, Diun of monitoring-agents hebben toegang nodig tot de Docker API om containers en labels uit te lezen. In veel voorbeelden wordt `/var/run/docker.sock` direct in de container gemount. Dat is een ernstig beveiligingsrisico, omdat toegang tot de Docker-socket effectief gelijkstaat aan ongeauthenticeerde `root`-rechten op de fysieke host. Met een **Docker socket proxy** filter je de API-aanroepen en geef je een container uitsluitend de strikt noodzakelijke read-only endpoints.

## Architectuur en kernbegrippen

Zelfs wanneer je `/var/run/docker.sock:/var/run/docker.sock:ro` mount, biedt de `:ro`-vlag op een Unix-socket géén bescherming tegen schrijfacties op de Docker API: HTTP `POST`- en `DELETE`-verzoeken (zoals het starten van een geprivilegieerde container met `-v /:/host`) werken nog steeds. Een socket proxy (gebaseerd op HAProxy, zoals `tecnativa/docker-socket-proxy`) fungeert als enige container met directe socket-toegang en blokkeert standaard alle `POST`-verzoeken en gevoelige API-paden.

| Aanpak | Directe host-root mogelijk bij compromis? | Ondersteunt endpoint-filtering | Aanbevolen voor productie |
| --- | --- | --- | --- |
| `/var/run/docker.sock` direct mounten | Ja (via `POST /containers/create`) | Nee | Nee |
| `/var/run/docker.sock:ro` mounten | Ja (`:ro` voorkomt geen API `POST`) | Nee | Nee |
| Docker socket proxy op `internal: true` netwerk | Nee (indien `POST=0` en alleen `CONTAINERS=1`) | Ja, per API-categorie | Ja |

## Configuratie en commando's

Plaats de socket proxy in een eigen `internal: true` netwerk zonder gepubliceerde hostpoorten. In dit voorbeeld krijgt `traefik` uitsluitend read-only toegang tot `CONTAINERS` en `EVENTS`:

```yaml
services:
  socket-proxy:
    image: tecnativa/docker-socket-proxy:0.3.0
    restart: unless-stopped
    environment:
      CONTAINERS: 1
      EVENTS: 1
      PING: 1
      VERSION: 1
      POST: 0
      AUTH: 0
      SECRETS: 0
      EXEC: 0
      IMAGES: 0
      VOLUMES: 0
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
    networks:
      - socket_proxy_net
    read_only: true
    tmpfs:
      - /run

  traefik:
    image: traefik:v3.1
    restart: unless-stopped
    command:
      - "--providers.docker=true"
      - "--providers.docker.endpoint=tcp://socket-proxy:2375"
      - "--providers.docker.exposedbydefault=false"
    ports:
      - "80:80"
      - "443:443"
    networks:
      - web_net
      - socket_proxy_net
    depends_on:
      - socket-proxy

networks:
  web_net:
    driver: bridge
  socket_proxy_net:
    driver: bridge
    internal: true
```

Start de stack en controleer vanuit het `socket_proxy_net` dat `GET /containers/json` werkt, terwijl een `POST`-verzoek direct met `403 Forbidden` wordt geweigerd:

```bash change admin
docker compose up -d
```

```bash safe
docker compose exec traefik wget -qO- http://socket-proxy:2375/version
docker run --rm --network "$(docker compose ps -q socket-proxy | xargs docker inspect -f '{{range $k,$v := .NetworkSettings.Networks}}{{$k}}{{end}}')" \
  curl -i -s -X POST http://socket-proxy:2375/containers/create | head -n 5
```

## Voorbeeld

Uitvoer waarbij het `POST`-verzoek naar `/containers/create` direct door de socket proxy wordt geblokkeerd:

```text output
HTTP/1.0 403 Forbidden
cache-control: no-cache
content-type: text/html

<html><body><h1>403 Forbidden</h1>
Request forbidden by administrative rules.
```

## Veelvoorkomende fouten

- **Poort `2375` van de socket proxy op de host publiceren**: Met `ports: - "2375:2375"` stel je de ongeauthenticeerde Docker API open op het netwerk. Publiceer de proxy-poort nooit naar de host en gebruik altijd een geïsoleerd `internal: true` netwerk.
- **Één gedeelde socket proxy met brede rechten voor alle tools**: Als één tool `POST=1` nodig heeft (zoals een deployment-agent) en een andere alleen `CONTAINERS=1` (zoals Traefik), geef ze dan elk een eigen socket-proxy-instantie met minimale rechten.
- **`POST=1` aanzetten zonder risicoanalyse**: Zodra `POST=1` en `CONTAINERS=1` actief zijn, kan een client opnieuw een geprivilegieerde container aanmaken. Gebruik `POST=1` alleen als het strikt onvermijdelijk is.
- **Vergeten van `PING: 1` of `VERSION: 1`**: Veel Docker-clients (waaronder Traefik en Portainer-agents) voeren bij het opstarten eerst een `/_ping` of `/version` API-call uit. Zonder deze vlaggen faalt de verbinding met een `403`.

## Controle achteraf

- `docker inspect traefik --format '{{json .Mounts}}'` bevat geen verwijzing naar `/var/run/docker.sock`.
- `POST /containers/create` tegen `http://socket-proxy:2375` geeft `HTTP/1.0 403 Forbidden`.
- Traefik of de gekoppelde monitoring-agent detecteert nieuwe containers en labels nog steeds correct.

---
id: virt-docker-cgroups-v2-oom-diagnose
title: cgroups v2, geheugenlimieten en OOM-crashes in Docker diagnosticeren
category: virtualisatie
subcategory: Containers
description: Praktische troubleshooting-gids voor het analyseren van Out-Of-Memory (OOM) containercrashes onder cgroups v2 met docker inspect, docker stats en kernel-logs.
kind: troubleshooting
platform: Docker / Linux
difficulty: gevorderd
tech: [Docker, Linux, cgroups v2]
tags: [docker, cgroups-v2, oom, oomkilled, exit-code-137, memory-limit, troubleshooting, docker-stats]
wp: [B1-K2-W2, P2-K2-W1]
related: [virtualisatie-docker-healthcheck-restart-policies, virt-docker-daemon-json-configuratie, virt-docker-live-restore-daemon-upgrades, virt-docker-dns-embedded-resolver-troubleshooting]
status: practice
errorcodes: []
source: Docker Engine Runtime Constraints & Linux cgroups v2 | https://docs.docker.com/engine/containers/resource_constraints/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een container plotseling stopt met **exitcode 137** (`SIGKILL`), is vaak de Linux OOM-killer (*Out-Of-Memory killer*) actief geweest. In dit artikel leer je hoe geheugenlimieten werken onder **cgroups v2**, hoe je het verschil ziet tussen een container-OOM en een host-OOM, en hoe je met `docker inspect`, `docker stats` en `dmesg` de exacte oorzaak vaststelt.

## Architectuur en kernbegrippen

Moderne Linux-distributies (Debian 11+, Ubuntu 22.04+, RHEL 9+) gebruiken standaard **cgroups v2** met de `systemd` cgroup-driver. Elke container krijgt een eigen cgroup-slice met harde (`memory.max`) en zachte (`memory.high`) geheugengrenzen. Overschrijdt het totale geheugenverbruik (RSS + anonieme pagina's, exclusief vrijgeefbare page cache) de harde limiet, dan beëindigt de kernel een proces binnen die cgroup en verhoogt de teller in `memory.events`.

| Parameter / Indicator | Betekenis | Waar te vinden |
| --- | --- | --- |
| `OOMKilled: true` | Kernel beëindigde het hoofdproces wegens geheugentekort | `docker inspect <container>` |
| `ExitCode: 137` | Proces gestopt door `SIGKILL` (128 + 9); vaak OOM of `docker kill` | `docker inspect` / `docker ps -a` |
| `memory.max` (`--memory`) | Harde geheugenlimiet voor de container | `/sys/fs/cgroup/.../memory.max` |
| `memory.swap.max` (`--memory-swap`) | Maximaal totaal geheugen + swap (gelijk aan `--memory` = geen swap) | `/sys/fs/cgroup/.../memory.swap.max` |
| `oom_kill` in `memory.events` | Aantal keren dat de kernel een proces in deze cgroup heeft gekilld | `/sys/fs/cgroup/.../memory.events` |

## Configuratie en commando's

Controleer eerst welke cgroup-versie actief is en inspecteer de exit-status van de gecrashte container:

```bash safe
docker info --format 'CgroupDriver={{.CgroupDriver}} CgroupVersion={{.CgroupVersion}}'
docker inspect webapp-prod --format 'Status={{.State.Status}} ExitCode={{.State.ExitCode}} OOMKilled={{.State.OOMKilled}} FinishedAt={{.State.FinishedAt}}'
```

Raadpleeg de kernel-logs om te zien welk proces exact is beëindigd en of de limiet van de container of van de volledige host werd geraakt:

```bash safe
sudo dmesg -T | grep -iE 'oom|killed process|memory cgroup' | tail -n 15
```

Monitor het actuele geheugen- en CPU-verbruik van draaiende containers zonder stream te blijven vasthouden (`--no-stream`):

```bash safe
docker stats --no-stream --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.MemPerc}}\t{{.PIDs}}"
```

Stel in `compose.yaml` duidelijke geheugenlimieten en reserveringen in, en voorkom ongewenste swap-vertraging door `memswap_limit` gelijk te zetten aan `mem_limit`:

```yaml
services:
  webapp-prod:
    image: registry.voorbeeld.nl/webapp:2.4
    mem_limit: 512m
    memswap_limit: 512m
    mem_reservation: 256m
    environment:
      NODE_OPTIONS: "--max-old-space-size=384"
```

## Voorbeeld

Uitvoer van `docker inspect` en `dmesg` na een container-OOM op een limiet van 512 MiB:

```text output
CgroupDriver=systemd CgroupVersion=2
Status=exited ExitCode=137 OOMKilled=true FinishedAt=2026-12-10T14:22:08.419Z

[Thu Dec 10 14:22:08 2026] memory: usage 524288kB, limit 524288kB, failcnt 0
[Thu Dec 10 14:22:08 2026] oom-kill:constraint=CONSTRAINT_MEMCG,nodemask=(null),cpuset=docker-8f3c...scope,mems_allowed=0,oom_memcg=/system.slice/docker-8f3c...scope,task=node,pid=19421,uid=1000
[Thu Dec 10 14:22:08 2026] Memory cgroup out of memory: Killed process 19421 (node) total-vm:1482912kB, anon-rss:518400kB, file-rss:1280kB
```

## Veelvoorkomende fouten

- **`OOMKilled: false` terwijl een subproces wél OOM-killed is**: Als een worker-proces (zoals een PHP-FPM of Gunicorn worker) wordt gekilld maar PID 1 blijft draaien, blijft `OOMKilled` op `false`. Controleer daarom altijd `dmesg` of `memory.events` in de cgroup.
- **JVM of Node.js niet afstemmen op de containerlimiet**: Oudere runtimes of verkeerd geconfigureerde heap-flags (`-Xmx`, `--max-old-space-size`) kijken naar het totale host-RAM in plaats van de cgroup-limiet, waardoor ze direct tegen `memory.max` aanlopen. Houd de heap op ongeveer 70-75% van `mem_limit`.
- **Alleen `mem_limit` zetten zonder `memswap_limit`**: Docker staat standaard een dubbele waarde toe voor geheugen + swap. Een lekkende applicatie gaat dan zwaar swappen en vertraagt de hele host in plaats van gecontroleerd te herstarten.
- **Geen limieten instellen op niet-kritische containers**: Zonder `mem_limit` kan één geheugenlek in een bijzaak-container het volledige host-RAM uitputten en via een host-OOM cruciale databases of `dockerd` zelf meenemen.

## Controle achteraf

- `docker inspect <container> --format '{{.HostConfig.Memory}} {{.HostConfig.MemorySwap}}'` toont de ingestelde limieten in bytes.
- `docker stats --no-stream` laat een stabiel geheugenpercentage onder 80% zien onder representatieve belasting.
- `sudo dmesg -T | grep -i oom` toont geen nieuwe `CONSTRAINT_MEMCG`-meldingen na het bijstellen van heap- of containerlimieten.

---
id: virt-docker-registry-mirror-pull-through-cache
title: Lokale Docker pull-through cache opzetten met Registry Mirror
category: virtualisatie
subcategory: Containers
description: Hoe je een lokale Docker Registry als pull-through cache inricht om Docker Hub rate limits te omzeilen en image-pulls in clusters te versnellen.
kind: procedure
platform: Docker / Linux
difficulty: gemiddeld
tech: [Docker, Docker Registry, Linux]
tags: [docker, registry-mirror, pull-through-cache, docker-hub, rate-limit, caching, bandwidth, operations]
wp: [B1-K2-W2, P2-K1-W2]
related: [virt-docker-daemon-json-configuratie, virtualisatie-docker-buildx-multi-arch-images, virtualisatie-docker-image-lagen-cache-optimaliseren, virt-docker-live-restore-daemon-upgrades]
status: practice
errorcodes: []
source: Docker Registry Pull-Through Cache Docs | https://distribution.github.io/distribution/recipes/mirror/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Docker Hub hanteert strikte pull-limieten (*rate limits*) voor anonieme en gratis accounts, vooral wanneer meerdere servers of CI-runners achter één publiek NAT-IP draaien (`toomanyrequests: You have reached your pull rate limit`). Met een lokale **pull-through cache** op basis van `registry:2` (CNCF Distribution) worden opgevraagde images lokaal gecachet en binnen milliseconden over het LAN uitgeleverd.

## Architectuur en kernbegrippen

Wanneer een Docker-host met geconfigureerde `registry-mirrors` een Docker Hub-image opvraagt (`docker pull nginx:1.27`), benadert `dockerd` eerst de lokale mirror. Staat het image al in de cache, dan controleert de mirror alleen het manifest (of levert direct uit cache) en stuurt de lagen over het lokale netwerk terug. Bij een cache-miss haalt de mirror het image éénmalig op bij Docker Hub en bewaart het voor alle volgende hosts.

| Component | Rol | Belangrijke eigenschap |
| --- | --- | --- |
| `registry:2` met `proxy.remoteurl` | Lokale pull-through cache | Alleen-lezen cache; geen directe `docker push` mogelijk |
| `proxy.username` / `proxy.password` | Docker Hub authenticatie op de mirror | Verhoogt upstream pull-limiet voor alle interne hosts |
| `registry-mirrors` in `daemon.json` | Verwijst clients naar de cache | Geldt voor `docker.io` pulls; valt terug op Docker Hub bij uitval |
| Persistent volume (`/var/lib/registry`) | Opslag van gecachte blobs | Voorkomt lege cache na container-herstart |

## Configuratie en commando's

Maak op een centrale infrastructuurserver een `config.yml` en `compose.yaml` aan voor de pull-through cache. Gebruik een eigen Docker Hub access token om de upstream rate limit te verhogen:

```yaml
# /srv/registry-mirror/config.yml
version: 0.1
log:
  fields:
    service: registry-mirror
storage:
  cache:
    blobdescriptor: inmemory
  filesystem:
    rootdirectory: /var/lib/registry
  delete:
    enabled: true
http:
  addr: :5000
proxy:
  remoteurl: https://registry-1.docker.io
  username: mijn-dockerhub-user
  password: "<DOCKERHUB_ACCESS_TOKEN>"
  ttl: 168h
```

Start de mirror met Docker Compose (plaats er in productie een reverse proxy met TLS-certificaat voor, zoals Nginx of Caddy op poort 443):

```yaml
# /srv/registry-mirror/compose.yaml
services:
  registry-mirror:
    image: registry:2
    restart: unless-stopped
    ports:
      - "127.0.0.1:5000:5000"
    volumes:
      - ./config.yml:/etc/docker/registry/config.yml:ro
      - registry_cache:/var/lib/registry

volumes:
  registry_cache:
```

Configureer vervolgens elke Docker-clienthost in `/etc/docker/daemon.json` om de mirror (via HTTPS) te gebruiken:

```json
{
  "registry-mirrors": [
    "https://registry-mirror.intern.voorbeeld.nl"
  ]
}
```

Herlaad of herstart de Docker-daemon op de clienthost en controleer of de mirror actief is geregistreerd:

```bash change admin
sudo systemctl reload docker
```

```bash safe
docker info | grep -A 3 "Registry Mirrors"
docker pull alpine:3.20
curl -s https://registry-mirror.intern.voorbeeld.nl/v2/_catalog
```

## Voorbeeld

Uitvoer op de clienthost en de catalogus van de lokale pull-through cache na de eerste pull:

```text output
 Registry Mirrors:
  https://registry-mirror.intern.voorbeeld.nl/

{"repositories":["library/alpine","library/nginx","library/postgres"]}
```

## Veelvoorkomende fouten

- **Proberen te pushen naar een mirror-registry**: Een `registry:2`-instantie met `proxy.remoteurl` werkt uitsluitend als read-only pull-through cache. Draai voor eigen privé-images een aparte registry-instantie (of Harbor).
- **Zonder TLS (`http://`) werken zonder `insecure-registries`**: Docker weigert standaard onversleutelde mirrors. Voorzie de mirror altijd van een geldig intern TLS-certificaat (vertrouwd in `/etc/ssl/certs` van de hosts) in plaats van `insecure-registries` te gebruiken.
- **Schijfruimte niet monitoren**: Hoewel `ttl` oude manifesten ververst, groeien gecachte blobs op `/var/lib/registry` gestaag. Plan een periodieke garbage collection of stel schijfruimte-alerting in op het cache-volume.
- **Verwachten dat `ghcr.io` of `quay.io` automatisch via dezelfde mirror lopen**: De `registry-mirrors`-optie in Docker geldt uitsluitend voor `docker.io` (Docker Hub). Voor andere registries zijn aparte proxy-instanties met expliciete prefix-URL's (of Harbor proxy cache) nodig.

## Controle achteraf

- `docker info` toont het verwachte adres onder `Registry Mirrors`.
- `curl -s https://registry-mirror.intern.voorbeeld.nl/v2/_catalog` laat de zojuist gepullde repositories zien.
- Een tweede `docker pull` vanaf een andere host in hetzelfde LAN voltooit zichtbaar sneller en verschijnt in de access-logs van de mirror.

---
id: virt-podman-compose-systemd-migratie
title: Docker Compose-stacks migreren naar rootless Podman en Quadlet systemd-units
category: virtualisatie
subcategory: Containers
description: Praktisch stappenplan om bestaande Docker Compose-stacks om te zetten naar rootless Podman-containers die betrouwbaar worden beheerd via Quadlet systemd-units.
kind: procedure
platform: Podman / Linux
difficulty: gevorderd
tech: [Podman, systemd, Quadlet, Linux]
tags: [podman, quadlet, systemd, rootless, docker-compose, migratie, containers, security]
wp: [B1-K2-W2, P2-K1-W1]
related: [auto-lnx-podman-quadlet-systemd-containers, docker-netwerken-volumes-persistentie, virt-docker-compose-networks-internal-isolatie, virt-docker-socket-proxy-beveiliging]
status: practice
errorcodes: []
source: Podman Quadlet Documentation | https://docs.podman.io/en/latest/markdown/podman-systemd.unit.5.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Organisaties migreren steeds vaker van Docker Engine naar **rootless Podman** om de centrale root-daemon (`dockerd`) te elimineren en containers direct onder `systemd` te beheren. In plaats van een losse `docker-compose.yml` met een eigen restart-loop vertaal je elke service, netwerk en volume naar declaratieve **Quadlet**-bestanden (`.container`, `.network`, `.volume`), waaruit `systemd` automatisch native service-units genereert.

## Architectuur en kernbegrippen

Podman werkt daemonless: elke container is een gewoon kindproces van `systemd` (via `conmon`) en draait als een reguliere Linux-gebruiker met *user namespaces* (`/etc/subuid` en `/etc/subgid`). Sinds Podman 4.4 is **Quadlet** de officiële opvolger van het verouderde `podman generate systemd`.

| Docker Compose-onderdeel | Podman Quadlet-equivalent (rootless) | Locatie voor gebruikers-units |
| --- | --- | --- |
| `services.<naam>` | `<naam>.container` | `~/.config/containers/systemd/` |
| `networks.<naam>` | `<naam>.network` | `~/.config/containers/systemd/` |
| `volumes.<naam>` | `<naam>.volume` | `~/.config/containers/systemd/` |
| `restart: unless-stopped` | `Restart=on-failure` onder `[Service]` | In het `.container`-bestand |
| `depends_on:` | `After=` en `Requires=` onder `[Unit]` | In het `.container`-bestand |

## Configuratie en commando's

Schakel eerst `linger` in voor de service-gebruiker zodat rootless containers ook na uitloggen en na een reboot actief blijven:

```bash change admin
sudo loginctl enable-linger appuser
```

Maak als `appuser` de Quadlet-map aan en definieer het interne netwerk (`app-backend.network`), het database-volume (`pgdata.volume`) en de containers (`postgres.container` en `webapp.container`):

```bash safe
mkdir -p ~/.config/containers/systemd
```

```ini
# ~/.config/containers/systemd/app-backend.network
[Network]
Internal=true
```

```ini
# ~/.config/containers/systemd/pgdata.volume
[Volume]
```

```ini
# ~/.config/containers/systemd/postgres.container
[Unit]
Description=PostgreSQL database (rootless Podman)

[Container]
Image=docker.io/library/postgres:16-alpine
ContainerName=postgres
Network=app-backend.network
Volume=pgdata.volume:/var/lib/postgresql/data:Z
Environment=POSTGRES_DB=appdb
Environment=POSTGRES_USER=appuser
Secret=db_pass,type=env,target=POSTGRES_PASSWORD

[Service]
Restart=always

[Install]
WantedBy=default.target
```

```ini
# ~/.config/containers/systemd/webapp.container
[Unit]
Description=Webapplicatie (rootless Podman)
After=postgres.service
Requires=postgres.service

[Container]
Image=registry.voorbeeld.nl/webapp:2.4
ContainerName=webapp
Network=app-backend.network
PublishPort=8080:8080
Environment=DATABASE_URL=postgres://appuser@postgres:5432/appdb

[Service]
Restart=always

[Install]
WantedBy=default.target
```

Maak het Podman-secret aan, laat `systemd` de Quadlet-bestanden genereren en start de diensten:

```bash change admin
printf '%s' 'vervang-door-echt-wachtwoord' | podman secret create db_pass -
systemctl --user daemon-reload
systemctl --user start webapp.service
```

Controleer de status van de gegenereerde units en de draaiende containers:

```bash safe
systemctl --user status postgres.service webapp.service --no-pager
podman ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
```

## Voorbeeld

Uitvoer van `podman ps` en `systemctl --user list-units` na een geslaagde Quadlet-migratie:

```text output
NAMES       STATUS            PORTS
postgres    Up 3 minutes
webapp      Up 3 minutes      0.0.0.0:8080->8080/tcp

UNIT                  LOAD   ACTIVE SUB     DESCRIPTION
postgres.service      loaded active running PostgreSQL database (rootless Podman)
webapp.service        loaded active running Webapplicatie (rootless Podman)
```

## Veelvoorkomende fouten

- **Vergeten van `loginctl enable-linger`**: Zonder linger stopt `systemd --user` alle rootless containers zodra de SSH-sessie van de gebruiker wordt afgesloten.
- **Geprivilegieerde poorten (`< 1024`) binden in rootless mode**: Een rootless gebruiker mag standaard geen poort `80` of `443` openen. Gebruik een hoge poort (zoals `8080`) achter een reverse proxy, of verlaag `net.ipv4.ip_unprivileged_port_start=80` via `sysctl`.
- **SELinux-permissiefouten op bind-mounts**: Op RHEL, Rocky Linux of Fedora blokkeert SELinux schrijftoegang op gemounte mappen tenzij je `:Z` (exclusief label) of `:z` (gedeeld label) aan het volume toevoegt.
- **Korte imagenamen zonder registry-prefix**: Anders dan Docker vereist Podman in niet-interactieve systemd-units een volledige imagenaam (zoals `docker.io/library/postgres:16-alpine`), anders faalt de start met `short-name resolution enforced`.

## Controle achteraf

- `loginctl show-user appuser -p Linger` toont `Linger=yes`.
- `journalctl --user -u webapp.service -n 20 --no-pager` toont een schone applicatiestart zonder permissie- of DNS-fouten.
- Na een volledige herstart van de server starten `postgres.service` en `webapp.service` automatisch zonder dat iemand hoeft in te loggen.
