---
id: virt-cont-oci-image-spec-layers-digests
title: OCI-containerimages begrijpen: manifest lists, digests en lagen
category: virtualisatie
subcategory: Containers
description: Uitleg over de OCI Image Specification, inclusief image indexes (manifest lists), content-addressable SHA-256 digests en bestandssysteemlagen.
kind: concept
platform: Docker / OCI
difficulty: gemiddeld
tech: [OCI, Docker, Containerd]
tags: [oci, container-image, manifest-list, image-index, sha256, digest, layers, overlayfs, registry, immutability]
wp: [B1-K2-W1, P2-K1-W1]
related: [docker-dockerfile-image-bouwen, virtualisatie-docker-image-lagen-cache-optimaliseren, virtualisatie-docker-buildx-multi-arch-images, virt-cont-buildah-skopeo-images-kopieren]
status: practice
errorcodes: []
source: OCI Image Format Specification | https://github.com/opencontainers/image-spec | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe containerimages volgens de *Open Container Initiative (OCI) Image Specification* intern zijn opgebouwd. Kennis van manifest lists, content-addressable digests (`sha256:`) en lagen helpt om reproduceerbare deployments af te dwingen, multi-architecture images te inspecteren en caching of opslagproblemen op te lossen.

## Architectuur en kernbegrippen

Een OCI-containerimage is geen enkel binair bestand, maar een keten van JSON-documenten en gecomprimeerde tar-archieven (*blobs*) die allemaal worden geïdentificeerd door hun cryptografische SHA-256 hash. Omdat de inhoud zelf het adres bepaalt (*content-addressable storage*), is een image-digest onveranderlijk: één gewijzigde byte levert een compleet andere digest op.

Een tag zoals `:latest` of `:1.27-alpine` is slechts een veranderlijke verwijzing (*mutable pointer*) naar een digest. Voor multi-architecture images (bijvoorbeeld `linux/amd64` en `linux/arm64`) wijst de tag naar een **Image Index** (voorheen Docker Manifest List), die op zijn beurt verwijst naar een specifiek **Image Manifest** per CPU-architectuur. Elk manifest verwijst naar één **Image Config** (met `ENV`, `ENTRYPOINT`, `USER`) en een geordende lijst van **Layers** (read-only tar-blobs) die door `overlay2` worden gestapeld.

| OCI-onderdeel | Media Type (OCI) | Functie binnen het image | Belangrijk kenmerk |
| --- | --- | --- | --- |
| Image Index | `application/vnd.oci.image.index.v1+json` | Verzamelt manifests voor meerdere architecturen | Zorgt voor automatische `amd64`/`arm64`-selectie |
| Image Manifest | `application/vnd.oci.image.manifest.v1+json` | Lijst van config-blob en layer-blobs voor één platform | Heeft een unieke `sha256:`-digest |
| Image Config | `application/vnd.oci.image.config.v1+json` | Bevat metadata, `Env`, `Cmd`, `RootFS` (DiffIDs) | Koppelt ongecomprimeerde laag-hashes aan runtime |
| Layer Blob | `application/vnd.oci.image.layer.v1.tar+gzip` | Bestandssysteemwijzigingen (bestanden en whiteouts) | Read-only en gedeeld tussen images met zelfde digest |
| Digest (`sha256:`) | Hash van het manifest of de blob | Onveranderlijke identificatie van exacte inhoud | Voorkomt onverwachte updates via hergebruikte tags |

## Configuratie en commando's

Met `docker buildx imagetools inspect` of `docker manifest inspect` bekijk je het ruwe manifest of de manifest list direct vanuit de registry zonder het hele image te downloaden:

```bash safe
docker buildx imagetools inspect nginx:1.27-alpine
docker manifest inspect --verbose nginx:1.27-alpine
```

Lokaal inspecteer je de opgeslagen RepoDigests en de ongecomprimeerde laag-hashes (`RootFS.Layers`, ook wel *DiffIDs*) van een gedownload image:

```bash safe
docker image inspect nginx:1.27-alpine --format '{{json .RepoDigests}}'
docker image inspect nginx:1.27-alpine --format '{{json .RootFS.Layers}}'
```

Om een productie-deployment vast te pinnen op exact dezelfde bytes (ongeacht of de tag later wordt overschreven), pull of refereer je direct via de digest:

```bash change admin
docker pull nginx@sha256:9c367186df9a6b18c6735357b8eb7f407347e84aea09beb184961cb83543d46e
```

## Voorbeeld

Uitvoer van `docker buildx imagetools inspect nginx:1.27-alpine` met de OCI Image Index en onderliggende platform-manifests:

```text output
Name:      docker.io/library/nginx:1.27-alpine
MediaType: application/vnd.oci.image.index.v1+json
Digest:    sha256:9c367186df9a6b18c6735357b8eb7f407347e84aea09beb184961cb83543d46e

Manifests:
  Name:        docker.io/library/nginx:1.27-alpine@sha256:41f689c209100e6cadf3be7fdd0ebb035e7a81be5202863574a9881762f6041c
  MediaType:   application/vnd.oci.image.manifest.v1+json
  Platform:    linux/amd64

  Name:        docker.io/library/nginx:1.27-alpine@sha256:a7b9f8e12c3041b99e5082a9c4213e7b11509e1234567890abcdef1234567890
  MediaType:   application/vnd.oci.image.manifest.v1+json
  Platform:    linux/arm64
```

## Veelvoorkomende fouten

- **Image ID verwarren met Registry Digest**: De lokale `IMAGE ID` uit `docker images` is de SHA-256 van de Image Config JSON, terwijl de registry-digest (`@sha256:...`) de hash is van het Manifest of de Image Index. Deze twee waarden zijn nooit gelijk.
- **Alleen een tag pinnen in productie**: Een tag als `:1.27-alpine` wordt regelmatig opnieuw gepusht bij security-patches van de base layer. Zonder `@sha256:`-pinning kunnen twee nodes op verschillende momenten verschillende binaries draaien.
- **Grote bestanden verwijderen in een latere laag**: Een `RUN rm /tmp/installer.tar` in een nieuwe Dockerfile-instructie maakt alleen een *whiteout*-bestand aan in de bovenste laag; de onderliggende tar-blob blijft gewoon deel uitmaken van het image en wordt nog steeds gedownload.

## Controle achteraf

- `docker image inspect <image> --format '{{.RepoDigests}}'` toont de exacte `sha256:`-digest waarmee het image uit de registry is opgehaald.
- `docker buildx imagetools inspect <image>` bevestigt dat de verwachte platformen (`linux/amd64`, `linux/arm64`) in de Image Index aanwezig zijn.
- In productie-manifests (Compose of Kubernetes) staat het image vastgepind met `<repo>@sha256:<digest>` of voorzien van tag én digest (`<repo>:<tag>@sha256:<digest>`).

---
id: virt-cont-docker-compose-watch-develop
title: Lokale ontwikkelworkflows met Docker Compose develop.watch, .env en include
category: virtualisatie
subcategory: Containers
description: Efficiënte lokale ontwikkel- en testomgevingen inrichten met Docker Compose v2 via develop.watch, variabelebeheer met .env en modulaire include-bestanden.
kind: procedure
platform: Docker / Linux
difficulty: gemiddeld
tech: [Docker, Docker Compose, Linux]
tags: [docker-compose, develop-watch, hot-reload, dotenv, compose-include, dev-workflow, bind-mount, containers]
wp: [B1-K2-W2, P2-K1-W2]
related: [docker-netwerken-volumes-persistentie, docker-dockerfile-image-bouwen, virt-cont-multi-stage-go-python-node-patronen, virt-cont-docker-healthcheck-startup-period]
status: practice
errorcodes: []
source: Docker Compose Specification | https://docs.docker.com/compose/how-tos/file-watch/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een snelle en reproduceerbare lokale ontwikkelworkflow bouwen met Docker Compose v2 zonder trage bind-mounts over de volledige projectmap of handmatige herstarts. Met `develop.watch` synchroniseer je broncode gericht naar draaiende containers, met `.env` scheid je omgevingsvariabelen van de definitie en met `include` deel je grote stacks op in herbruikbare deelbestanden.

## Architectuur en kernbegrippen

Traditionele bind-mounts (`.:/app`) veroorzaken vaak bestandsrechtenproblemen (UID/GID), slechte I/O-prestaties op Docker Desktop en overschrijven mappen zoals `node_modules`. De `develop.watch`-sectie in Compose v2 (vanaf v2.22) bewaakt specifieke lokale paden op de host en voert per pad een gerichte actie uit: bestanden kopiëren (`sync`), het image opnieuw bouwen (`rebuild`) of synchroniseren gevolgd door een containerherstart (`sync+restart`).

Daarnaast ondersteunt Compose v2 de top-level sleutel `include` om sub-stacks (zoals een gedeelde database of observability-stack) modulair te importeren, inclusief hun eigen `.env`-bestanden en relatieve paden.

| Compose-functie | Sleutel / Actie | Gedrag tijdens ontwikkeling | Typisch gebruik |
| --- | --- | --- | --- |
| Bestanden synchroniseren | `action: sync` | Kopieert gewijzigde bestanden direct in de container | Hot-reload broncode (`./src` naar `/app/src`) |
| Synchroniseren + herstart | `action: sync+restart` | Kopieert bestanden en herstart de container | Configuratiebestanden zonder hot-reload (`nginx.conf`) |
| Opnieuw bouwen | `action: rebuild` | Triggert een nieuwe image-build en vervangt container | Dependency-bestanden (`package.json`, `requirements.txt`) |
| Modulaire stacks | `include:` | Laadt externe Compose-bestanden als subproject | Gedeelde Postgres/Redis-stack voor meerdere apps |
| Omgevingsvariabelen | `.env` en `env_file:` | Vult `${VAR}` in `compose.yaml` of in de container | Poorten, versies en lokale debug-vlaggen |

## Stappenplan

Maak een modulaire opzet met een apart `infra/db.compose.yaml` bestand voor de database en een hoofd-`compose.yaml` met `include` en `develop.watch`:

```yaml
include:
  - path: ./infra/db.compose.yaml

services:
  web:
    build:
      context: .
      target: dev
    ports:
      - "${APP_PORT:-3000}:3000"
    env_file:
      - .env.local
    develop:
      watch:
        - action: sync
          path: ./src
          target: /app/src
          ignore:
            - "**/*.test.ts"
        - action: sync+restart
          path: ./config/app.yaml
          target: /app/config/app.yaml
        - action: rebuild
          path: ./package.json
```

Controleer eerst de samengestelde configuratie (inclusief geëxpandeerde `.env`-variabelen en `include`-bestanden) zonder containers te starten:

```bash safe
docker compose config
```

Start de stack vervolgens in watch-modus (Compose v2.24+ ondersteunt `--watch` direct op `up` om logs en watch-events samen te tonen):

```bash change admin
docker compose up --watch
```

## Voorbeeld

Uitvoer van `docker compose up --watch` wanneer een bronbestand wordt aangepast en daarna `package.json` wordt gewijzigd:

```text output
[+] Running 2/2
 ✔ Container project-db-1   Started                                        0.4s
 ✔ Container project-web-1  Started                                        0.6s
Watch enabled
web-1  | Listening on port 3000 (dev mode)
       ⦿ Syncing service "web" after 1 changes were detected
web-1  | [watch] Reloaded /app/src/routes/health.ts
       ⦿ Rebuilding service "web" after changes were detected:
         - package.json
[+] Building 3.2s (11/11) FINISHED
 ✔ Container project-web-1  Recreated                                      0.5s
```

## Veelvoorkomende fouten

- **Bind-mount en `develop.watch` op hetzelfde pad combineren**: Als `./src:/app/src` ook onder `volumes:` staat, is `action: sync` overbodig en ontstaan er dubbele events of lock-conflicten. Verwijder de bind-mount voor paden die door `watch` worden beheerd.
- **`.env` verwarren met `env_file`**: Het standaard `.env`-bestand in de projectmap wordt gebruikt voor variabele-interpolatie in `compose.yaml` (`${APP_PORT}`), maar injecteert die variabelen niet automatisch in de container. Gebruik daarvoor expliciet `env_file:` of `environment:`.
- **Verouderde Docker Compose-versie**: `develop.watch` en `include` werken niet met het oude `docker-compose` v1 (Python). Gebruik altijd de Go-plugin `docker compose` (v2.22 of hoger).
- **Geen `ignore`-patronen instellen**: Zonder `ignore` worden tijdelijke editor-bestanden, `.git` of test-artefacten continu gesynchroniseerd, wat onnodige CPU-belasting en herstarts veroorzaakt.

## Controle achteraf

- `docker compose version` toont versie `v2.22.0` of hoger.
- `docker compose config --services` toont zowel de hoofdservices als de via `include` geladen services.
- Een testwijziging in `./src` verschijnt binnen enkele seconden in de uitvoer van `docker compose up --watch` met `Syncing service`, zonder dat het image opnieuw wordt gebouwd.

---
id: virt-cont-buildah-skopeo-images-kopieren
title: Containerimages bouwen zonder Docker-daemon met Buildah en kopiëren met Skopeo
category: virtualisatie
subcategory: Containers
description: Daemonless en rootless OCI-images bouwen met Buildah en images rechtstreeks tussen registries of air-gapped archieven kopiëren met Skopeo.
kind: procedure
platform: Linux / Podman / OCI
difficulty: gevorderd
tech: [Buildah, Skopeo, OCI, Linux]
tags: [buildah, skopeo, daemonless, rootless, oci-image, registry, air-gapped, ci-cd, container-tools]
wp: [B1-K2-W2, P2-K1-W2]
related: [virt-cont-oci-image-spec-layers-digests, auto-lnx-podman-quadlet-systemd-containers, docker-dockerfile-image-bouwen, virt-cont-sbom-attestations-cosign-verify]
status: practice
errorcodes: []
source: Buildah & Skopeo Documentation | https://github.com/containers/buildah | unverified | niet live gecontroleerd (2026-12)
---

## Doel

OCI-containerimages bouwen en transporteren zonder een achtergrond-daemon met rootrechten (`dockerd`). In CI/CD-runners, Kubernetes-buildpods en streng beveiligde Linux-omgevingen bieden **Buildah** (bouwen) en **Skopeo** (inspecteren en kopiëren) een lichtgewicht, rootless alternatief dat volledig compatibel is met standaard Dockerfiles en registries.

## Architectuur en kernbegrippen

Buildah en Skopeo maken deel uit van de *containers*-gereedschapskist (samen met Podman) en delen dezelfde `containers/image`- en `containers/storage`-bibliotheken. Ze werken direct via Linux user namespaces en fork-exec processen, zonder socket-toegang tot `/var/run/docker.sock`.

Buildah ondersteunt twee bouwmethoden: het verwerken van een bestaande `Containerfile`/`Dockerfile` (`buildah build`) én scriptmatig bouwen vanuit een lege basis (`buildah from scratch`), waarbij je host-pakketbeheerders gebruikt om minimale images zonder shell te produceren. Skopeo werkt volledig zonder lokale container-storage: het kopieert manifests en lagen direct van bron- naar doeltransport (zoals `docker://`, `oci-archive:`, `dir:` of `containers-storage:`).

| Tool | Primaire taak | Lokale daemon nodig | Typisch transport / formaat |
| --- | --- | --- | --- |
| `buildah build` | OCI-image bouwen uit Dockerfile/Containerfile | Nee (rootless mogelijk) | `containers-storage:` |
| `buildah from` / `commit` | Scriptmatig image bouwen via mountpoint | Nee | `scratch` of base image |
| `skopeo inspect` | Manifest, tags en metadata op afstand lezen | Nee | `docker://registry/repo:tag` |
| `skopeo copy` | Images kopiëren tussen registries of tar-archieven | Nee | `docker://`, `oci-archive:`, `docker-archive:` |
| `skopeo sync` | Complete repositories spiegelen voor air-gapped gebruik | Nee | `registry` naar `dir` of interne registry |

## Configuratie en commando's

Inspecteer eerst een remote image met Skopeo zonder iets lokaal te pullen, en bekijk beschikbare tags in een repository:

```bash safe
skopeo inspect docker://docker.io/library/alpine:3.20
skopeo list-tags docker://docker.io/library/alpine
```

Bouw een OCI-image vanuit een bestaande `Containerfile` of `Dockerfile` met Buildah (met `--format oci` voor volledige OCI-metadata):

```bash change admin
buildah build --format oci -t registry.internal.local/apps/webapp:1.4.0 -f Containerfile .
```

Kopieer een image rechtstreeks van een publieke registry naar een interne registry, inclusief alle architecturen (`--all`), of exporteer naar een OCI-archief voor een air-gapped omgeving:

```bash change admin
skopeo copy --all docker://docker.io/library/nginx:1.27-alpine docker://registry.internal.local/mirror/nginx:1.27-alpine
skopeo copy docker://registry.internal.local/apps/webapp:1.4.0 oci-archive:webapp-1.4.0.tar
```

## Voorbeeld

Uitvoer van `skopeo copy --all` bij het spiegelen van een multi-architecture image naar een interne registry:

```text output
Copying image sha256:41f689c209100e6cadf3be7fdd0ebb035e7a81be5202863574a9881762f6041c (1/2)
Getting image source signatures
Copying blob 4abcf2066143 done   |
Copying blob 9b30c1a88e21 done   |
Copying config 8f12c9e401 done   |
Writing manifest to image destination
Copying image sha256:a7b9f8e12c3041b99e5082a9c4213e7b11509e1234567890abcdef1234567890 (2/2)
Copying blob 2c771a904f10 done   |
Writing manifest list to image destination
```

## Veelvoorkomende fouten

- **`--all` vergeten bij `skopeo copy`**: Zonder `--all` kopieert Skopeo standaard alleen het manifest voor de architectuur van de host waarop het commando draait (bijvoorbeeld `amd64`), waardoor ARM-nodes het gekopieerde image niet kunnen starten.
- **Ontbrekende `subuid`/`subgid`-bereiken voor rootless Buildah**: Als `/etc/subuid` en `/etc/subgid` geen UID-range voor de gebruiker bevatten, faalt Buildah met een user-namespace fout. Controleer met `grep $USER /etc/subuid` en voeg zo nodig een bereik toe via `usermod --add-subuids`.
- **Verkeerde transport-prefix bij Skopeo**: Skopeo vereist altijd een expliciete prefix zoals `docker://` of `oci-archive:`. Zonder prefix meldt Skopeo `Invalid image name`.
- **TLS-verificatie uitschakelen in productie**: Het gebruik van `--dest-tls-verify=false` omzeilt certificaatcontrole. Installeer in plaats daarvan het interne CA-certificaat in `/etc/containers/certs.d/<registry-host>/ca.crt`.

## Controle achteraf

- `buildah images` toont het nieuw gebouwde image in de lokale containers-storage.
- `skopeo inspect --raw docker://registry.internal.local/mirror/nginx:1.27-alpine` bevestigt dat de volledige Image Index (manifest list) aanwezig is op de doelregistry.
- Het gekopieerde image heeft dezelfde digest (`sha256:`) als de bron wanneer geen hercompressie is afgedwongen.

---
id: virt-cont-sbom-attestations-cosign-verify
title: Container-supply-chain beveiligen met Syft SBOM, Trivy en Cosign
category: virtualisatie
subcategory: Containers
description: Software Bill of Materials (SBOM) genereren met Syft, kwetsbaarheden scannen met Trivy en containerimages cryptografisch ondertekenen en verifiëren met Cosign.
kind: procedure
platform: Linux / OCI
difficulty: gevorderd
tech: [Syft, Trivy, Cosign, OCI]
tags: [supply-chain, sbom, syft, trivy, cosign, sigstore, attestation, cve-scan, container-security, oci]
wp: [P2-K1-W2, P2-K2-W1]
related: [virt-cont-oci-image-spec-layers-digests, virt-cont-buildah-skopeo-images-kopieren, virt-cont-multi-stage-go-python-node-patronen, docker-dockerfile-image-bouwen]
status: practice
errorcodes: []
source: Sigstore Cosign & Aqua Trivy Docs | https://docs.sigstore.dev/cosign/overview/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De integriteit en herkomst van containerimages aantoonbaar beveiligen van build tot productie (*software supply chain security*). Met **Syft** leg je exact vast welke pakketten in een image zitten (SBOM), met **Trivy** blokkeer je bekende kwetsbaarheden (CVE's) en met **Cosign** onderteken en verifieer je images en attestaties direct in de OCI-registry.

## Architectuur en kernbegrippen

Een containerimage kan ongemerkt kwetsbare OS-pakketten, verouderde taalbibliotheken of gemanipuleerde binaries bevatten. Door in de CI/CD-pipeline een **SBOM** (*Software Bill of Materials*, in SPDX- of CycloneDX-formaat) te genereren, kun je later bij nieuwe zero-day meldingen direct opzoeken welke images geraakt zijn zonder elk image opnieuw uit te pakken.

**Cosign** (onderdeel van Sigstore) slaat handtekeningen en *in-toto attestations* (zoals een ondertekende SBOM) op als OCI-artefacten naast het image in dezelfde registry. Je kunt zowel met eigen sleutelparen (`cosign generate-key-pair`) als *keyless* via OIDC (GitHub Actions, GitLab CI) en het Rekor-transparantielogboek werken.

| Tool | Rol in de keten | Output / Artefact | Integratiepunt |
| --- | --- | --- | --- |
| Syft | Inventariseert OS- en applicatiepakketten | `spdx-json` of `cyclonedx-json` SBOM | Direct na `docker build` / `buildah build` |
| Trivy | Scant image of SBOM op CVE's en misconfiguraties | Tabel, JSON of SARIF-rapport | CI-gate (`--exit-code 1` bij `CRITICAL`) |
| Cosign (`sign`) | Ondertekent de exacte image-digest | Handtekening als OCI-artefact in registry | Na push naar registry (op `@sha256:`) |
| Cosign (`attest`) | Koppelt een ondertekende SBOM aan het image | In-toto DSSE-attestatie in registry | Naast de image-handtekening |
| Cosign (`verify`) | Controleert handtekening en attestatie voor deploy | Gevalideerde JSON-payload + exitcode `0` | Admission controller of deploy-script |

## Configuratie en commando's

Genereer een SPDX-JSON SBOM van het gebouwde image met Syft en scan het image (of de SBOM) met Trivy op `HIGH`- en `CRITICAL`-kwetsbaarheden waarvoor een fix bestaat:

```bash safe
syft registry.internal.local/apps/api@sha256:5e1f9a2b... -o spdx-json=api-sbom.spdx.json
trivy image --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 registry.internal.local/apps/api@sha256:5e1f9a2b...
```

Maak een sleutelpaar aan voor interne ondertekening, onderteken het image op basis van zijn onveranderlijke digest en voeg de SBOM toe als ondertekende attestatie:

```bash change admin
cosign generate-key-pair
cosign sign --key cosign.key registry.internal.local/apps/api@sha256:5e1f9a2b...
cosign attest --key cosign.key --predicate api-sbom.spdx.json --type spdxjson registry.internal.local/apps/api@sha256:5e1f9a2b...
```

Verifieer voorafgaand aan een deployment zowel de image-handtekening als de SBOM-attestatie met de publieke sleutel:

```bash safe
cosign verify --key cosign.pub registry.internal.local/apps/api@sha256:5e1f9a2b...
cosign verify-attestation --key cosign.pub --type spdxjson registry.internal.local/apps/api@sha256:5e1f9a2b...
```

## Voorbeeld

Uitvoer van `cosign verify` wanneer de handtekening geldig is voor de opgegeven digest:

```text output
Verification for registry.internal.local/apps/api@sha256:5e1f9a2b8c14... --
The following checks were performed on each of these signatures:
  - The cosign claims were validated
  - The signatures were verified against the specified public key

[{"critical":{"identity":{"docker-reference":"registry.internal.local/apps/api"},"image":{"docker-manifest-digest":"sha256:5e1f9a2b8c14..."},"type":"cosign container image signature"},"optional":{}}]
```

## Veelvoorkomende fouten

- **Ondertekenen op basis van een tag in plaats van een digest**: Als je `cosign sign repo:latest` gebruikt, kan de tag tussen build en ondertekening veranderen (TOCTOU-risico). Onderteken altijd op `<repo>@sha256:<digest>`.
- **Privésleutel (`cosign.key`) in Git committen**: Bewaar `cosign.key` nooit in een repository. Gebruik een KMS (Vault, AWS KMS, Azure Key Vault) of CI-secrets met strikte toegangsrechten, of stap over op OIDC keyless signing.
- **Scannen zonder up-to-date Trivy-database**: In air-gapped netwerken mislukt `trivy image` als de kwetsbaarhedendatabase niet wordt gedownload of periodiek lokaal wordt bijgewerkt met `--skip-db-update` en een vooraf gesynchroniseerde cache.
- **Alleen op build-tijd scannen**: Een image dat vandaag schoon is, kan morgen een kritieke CVE bevatten. Bewaar de SBOM-attestaties en scan draaiende productie-images periodiek opnieuw.

## Controle achteraf

- `cosign verify --key cosign.pub <image@sha256:...>` retourneert exitcode `0` en toont de verwachte `docker-manifest-digest`.
- `cosign triangulate <image@sha256:...>` laat zien dat het `.sig`-artefact daadwerkelijk in de registry aanwezig is.
- `trivy sbom api-sbom.spdx.json` rapporteert nul `CRITICAL`-kwetsbaarheden met beschikbare patches.

---
id: virt-cont-gvisor-kata-sandbox-runtime
title: Sterkere container-isolatie met gVisor (runsc) en Kata Containers
category: virtualisatie
subcategory: Containers
description: Onbetrouwbare of multi-tenant containerworkloads extra isoleren met user-space kernel gVisor (runsc) of lichtgewicht microVM's via Kata Containers.
kind: concept
platform: Linux / Containerd
difficulty: gevorderd
tech: [gVisor, Kata Containers, Containerd, Docker]
tags: [gvisor, runsc, kata-containers, sandbox, container-isolation, microvm, kvm, oci-runtime, security, multi-tenant]
wp: [B1-K2-W1, P2-K1-W1]
related: [containers-versus-vms, virt-cont-cgroups-namespaces-onder-de-motorkap, auto-lnx-podman-quadlet-systemd-containers, virt-cont-sbom-attestations-cosign-verify]
status: practice
errorcodes: []
source: gVisor & Kata Containers Docs | https://gvisor.dev/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen wanneer standaard Linux-containerisolatie (`runc`) niet voldoende is en hoe je **gVisor (`runsc`)** of **Kata Containers** inzet als sandbox-runtime. Dit is essentieel voor multi-tenant platforms, CI-runners die onbekende gebruikerscode uitvoeren of publieke web-workloads met een hoog risico op container-escapes.

## Architectuur en kernbegrippen

Standaard OCI-containers (`runc`) delen direct de Linux-kernel van de host. Een kwetsbaarheid in een kernel-syscall kan daardoor leiden tot een *container escape* naar de host. Sandbox-runtimes plaatsen een extra beveiligingsgrens tussen de applicatie in de container en de host-kernel, terwijl ze aan de buitenkant nog steeds volledig voldoen aan de OCI Runtime Specification.

**gVisor (`runsc`)** onderschept syscalls vanuit de container en handelt deze af in een in Go geschreven *user-space kernel* (de *Sentry*). De host-kernel ziet nog maar een klein aantal streng gefilterde syscalls. **Kata Containers** kiest een andere benadering: elke container of pod draait in een eigen, ultrakleine hardware-geïsoleerde microVM (via KVM met QEMU, Cloud Hypervisor of Firecracker) met een eigen minimalistische Linux-kernel.

| Eigenschap | Standaard (`runc`) | gVisor (`runsc`) | Kata Containers (`kata-runtime`) |
| --- | --- | --- | --- |
| Isolatiegrens | Gedeelde host-kernel (namespaces/seccomp) | User-space kernel (Sentry) + seccomp | Hardware-virtualisatie (KVM microVM + eigen kernel) |
| Hardware-vereiste | Geen (draait overal, ook in VM's) | Geen (nested virtualisatie niet nodig) | Intel VT-x / AMD-V (`/dev/kvm` vereist) |
| Geheugenoverhead | Zeer laag (~enkele MB) | Laag (~15-30 MB per sandbox) | Gemiddeld (~50-130 MB per microVM) |
| Syscall-compatibiliteit | 100% native Linux | Hoog, maar sommige syscalls ontbreken | ~100% native (echte Linux-kernel) |
| I/O- en netwerkprestaties | Native | Lagere syscall- en bestands-I/O-snelheid | Goed (via virtio-fs / virtio-net) |

## Configuratie en commando's

Controleer op de host of hardware-virtualisatie beschikbaar is (vereist voor Kata Containers) en inspecteer de geconfigureerde runtimes in Docker:

```bash safe
ls -l /dev/kvm
docker info --format '{{json .Runtimes}}'
```

Registreer `runsc` (na installatie van het `runsc`-pakket) in `/etc/docker/daemon.json` zodat je per container kunt kiezen voor de gVisor-sandbox:

```bash change admin
runsc install
systemctl reload docker
```

Start vervolgens een container met de `--runtime=runsc` vlag om een onbetrouwbare workload in gVisor te isoleren:

```bash change admin
docker run --rm --runtime=runsc --name sandbox-test alpine:3.20 uname -a
```

In Kubernetes activeer je gVisor of Kata per pod via een `RuntimeClass` (`handler: runsc` of `handler: kata-clh`) in combinatie met containerd-configuratie in `/etc/containerd/config.toml`.

## Voorbeeld

Uitvoer van `docker run --rm --runtime=runsc alpine:3.20 dmesg` en `uname -a`, waaruit blijkt dat de container tegen de gVisor user-space kernel draait in plaats van de host-kernel:

```text output
Linux 6f3a81e2c904 4.4.0 #1 SMP Sun Jan 10 15:06:54 PST 2016 x86_64 Linux
[    0.000000] Starting gVisor...
[    0.184102] Mounting root filesystem...
[    0.291445] Creating process schedule...
[    0.342018] Ready!
```

## Veelvoorkomende fouten

- **Kata Containers uitrollen op cloud-VM's zonder nested virtualization**: Als `/dev/kvm` ontbreekt, start Kata niet. Gebruik in dat geval gVisor (`runsc`) of kies bare-metal/nested-virt instanties.
- **I/O-intensieve databases onder gVisor draaien**: Door de extra syscall-interceptie in user space presteren databases met veel kleine `fsync`-operaties aanzienlijk trager in gVisor. Zet sandbox-runtimes gericht in voor applicatie- en untrusted workloads.
- **Vergeten dat `runsc` niet elke Linux-feature ondersteunt**: Applicaties die vertrouwen op `io_uring`, specifieke eBPF-calls of privileged host-devices werken niet binnen gVisor; test workloads altijd eerst in een acceptatie-omgeving.
- **Runtime globaal overschrijven zonder uitzonderingen**: Zet `default-runtime` niet blindelings op `runsc` op een host waar ook monitoring-agents (zoals cAdvisor of node-exporter) draaien die directe host-toegang nodig hebben.

## Controle achteraf

- `docker info` toont `runsc` (of `kata-runtime`) onder het kopje `Runtimes`.
- `docker inspect --format '{{.HostConfig.Runtime}}' <container>` bevestigt dat de workload daadwerkelijk onder de sandbox-runtime draait.
- `uname -a` binnen een gVisor-container toont de karakteristieke gVisor-kernelversie in plaats van de exacte host-kernelstring.

---
id: virt-cont-cgroups-namespaces-onder-de-motorkap
title: Hoe Linux-containers echt werken: namespaces, cgroups en pivot_root
category: virtualisatie
subcategory: Containers
description: Technische verdieping in de Linux-kernelbouwstenen achter containers: PID/NET/MNT/USER namespaces, cgroups v2-limieten en bestandssysteemisolatie met pivot_root.
kind: concept
platform: Linux / Containers
difficulty: gevorderd
tech: [Linux, Cgroups v2, Namespaces, OCI]
tags: [linux-namespaces, cgroups-v2, pivot-root, unshare, nsenter, overlayfs, kernel, container-internals]
wp: [B1-K2-W1, P2-K1-W1]
related: [containers-versus-vms, virt-cont-gvisor-kata-sandbox-runtime, virt-cont-docker-network-troubleshooting-netshoot, virt-cont-oci-image-spec-layers-digests]
status: practice
errorcodes: []
source: Linux Kernel Documentation (namespaces & cgroups-v2) | https://docs.kernel.org/admin-guide/cgroup-v2.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen dat een Linux-container geen lichtgewicht VM is, maar een regulier Linux-proces dat door de kernel wordt afgeschermd met **namespaces**, begrensd met **cgroups v2** en verplaatst naar een eigen root-bestandssysteem via **`pivot_root`**. Deze kennis maakt container-troubleshooting, performance-analyse en security-hardening direct inzichtelijk.

## Architectuur en kernbegrippen

Wanneer een runtime zoals `runc` een container start, roept deze de kernel-syscall `clone()` (of `unshare()`) aan om het proces in geïsoleerde **namespaces** te plaatsen. Namespaces bepalen *wat het proces mag zien*. Tegelijkertijd plaatst de runtime het proces in een **cgroup v2**-hiërarchie onder `/sys/fs/cgroup`, die bepaalt *hoeveel resources (CPU, RAM, I/O, PID's) het proces mag gebruiken*.

Voor het bestandssysteem koppelt de runtime eerst een OverlayFS-mount (de gestapelde read-only OCI-lagen plus een beschrijfbare upperdir) en voert daarna `pivot_root` uit. Anders dan het oudere `chroot`, wisselt `pivot_root` het daadwerkelijke root-mountpoint van de mount-namespace om en ontkoppelt de oude host-root volledig, zodat een proces niet kan ontsnappen naar de host-mappen.

| Kernel-mechanisme | Type / Pad | Wat het isoleert of begrenst | Praktijkvoorbeeld in containers |
| --- | --- | --- | --- |
| `PID` namespace | `/proc/<pid>/ns/pid` | Procesboom en PID-nummering | Container-init ziet zichzelf als PID `1` |
| `NET` namespace | `/proc/<pid>/ns/net` | Netwerkinterfaces, routes, poorten, iptables | Eigen `eth0` (veth) en eigen `lo` |
| `MNT` namespace | `/proc/<pid>/ns/mnt` | Mount-tabel en zichtbare bestandssystemen | Eigen rootfs via OverlayFS + `pivot_root` |
| `USER` namespace | `/proc/<pid>/ns/user` | Mapping van UID/GID (rootless containers) | UID `0` in container = UID `100000` op host |
| `UTS` & `IPC` | `/proc/<pid>/ns/{uts,ipc}` | Hostnaam en gedeeld geheugen/semaphores | Eigen container-hostname zonder host te wijzigen |
| `cgroups v2` | `/sys/fs/cgroup/...` | CPU (`cpu.max`), RAM (`memory.max`), `pids.max` | OOM-killer stopt alleen container bij geheugenlimiet |

## Configuratie en commando's

Bekijk op de Linux-host welke namespaces actief zijn voor een draaiende container en lees de bijbehorende cgroup v2-limieten rechtstreeks uit de kernel-interfaces:

```bash safe
PID=$(docker inspect --format '{{.State.Pid}}' webapp)
ls -l /proc/$PID/ns/
cat /proc/$PID/cgroup
lsns -p $PID
```

Controleer de exacte geheugen- en CPU-limieten van die container in `/sys/fs/cgroup`:

```bash safe
CGROUP_PATH=$(awk -F: '{print $3}' /proc/$PID/cgroup)
cat /sys/fs/cgroup${CGROUP_PATH}/memory.max
cat /sys/fs/cgroup${CGROUP_PATH}/memory.current
cat /sys/fs/cgroup${CGROUP_PATH}/cpu.max
```

Experimenteer handmatig zonder Docker om te zien hoe de kernel een proces isoleert in een eigen PID-, UTS- en mount-namespace:

```bash change admin
unshare --pid --uts --mount --fork --mount-proc /bin/sh -c 'hostname isolated-box; ps aux; hostname'
```

## Voorbeeld

Uitvoer van `lsns -p $PID` voor een draaiende Nginx-container, waarbij elk namespace-type een eigen inode-ID krijgt los van de host:

```text output
        NS TYPE   NPROCS   PID USER     COMMAND
4026531837 user        2 14820 root     nginx: master process nginx -g daemon off;
4026532491 mnt         2 14820 root     nginx: master process nginx -g daemon off;
4026532492 uts         2 14820 root     nginx: master process nginx -g daemon off;
4026532493 ipc         2 14820 root     nginx: master process nginx -g daemon off;
4026532494 pid         2 14820 root     nginx: master process nginx -g daemon off;
4026532495 net         2 14820 root     nginx: master process nginx -g daemon off;
4026532496 cgroup      2 14820 root     nginx: master process nginx -g daemon off;
```

## Veelvoorkomende fouten

- **Aannemen dat UID 0 in een container veilig is zonder USER namespace**: Zonder user-namespace remapping (`userns-remap` of rootless mode) is UID 0 in de container exact dezelfde root-gebruiker als op de host; bij een gemounte host-map kan de container direct hostbestanden overschrijven.
- **Geen geheugen- of PID-limiet instellen**: Zonder `memory.max` of `pids.max` kan één lekke applicatie of fork-bomb het hele host-geheugen uitputten en de host-OOM-killer activeren.
- **Verkeerde `free -m` of `nproc` interpretatie in oudere runtimes**: Oudere applicaties lezen `/proc/meminfo` (host-geheugen) in plaats van cgroup v2 (`memory.max`), waardoor bijvoorbeeld een JVM te veel heap reserveert en direct wordt gedood met exitcode `137`.
- **PID 1 negeert `SIGTERM` en ruimt zombies niet op**: Omdat het hoofdproces in een PID-namespace PID 1 is, moet het signalen afhandelen en zombie-childprocessen opruimen; gebruik `--init` (`tini`) als je applicatie dat niet zelf doet.

## Controle achteraf

- `stat -fc %T /sys/fs/cgroup` geeft `cgroup2fs` terug, wat bevestigt dat de host op cgroups v2 draait.
- `lsns -p $(docker inspect -f '{{.State.Pid}}' <container>)` toont gescheiden inodes voor `pid`, `net`, `mnt`, `uts` en `ipc` ten opzichte van PID `1` op de host.
- `docker inspect --format '{{.HostConfig.Memory}} {{.HostConfig.PidsLimit}}' <container>` bevestigt dat limieten zijn toegepast.

---
id: virt-cont-docker-healthcheck-startup-period
title: Robuuste HEALTHCHECK met --start-period en --retries voor trage apps
category: virtualisatie
subcategory: Containers
description: Betrouwbare Docker HEALTHCHECK-instructies configureren met --start-period, --start-interval en --retries zodat traag opstartende applicaties niet voortijdig als unhealthy worden gemarkeerd.
kind: procedure
platform: Docker / Linux
difficulty: gemiddeld
tech: [Docker, Docker Compose, Linux]
tags: [docker, healthcheck, start-period, start-interval, retries, depends-on, service-healthy, containers]
wp: [B1-K2-W2, P2-K1-W2]
related: [virtualisatie-docker-healthcheck-restart-policies, docker-dockerfile-image-bouwen, virt-cont-docker-compose-watch-develop, virt-cont-multi-stage-go-python-node-patronen]
status: practice
errorcodes: []
source: Docker Reference (HEALTHCHECK) | https://docs.docker.com/reference/dockerfile/#healthcheck | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat containers met een lange opstarttijd (zoals Java/Spring Boot, .NET met database-migraties of grote ML-modellen) ten onrechte de status `unhealthy` krijgen. Met een goed afgestemde `HEALTHCHECK` in de Dockerfile of `compose.yaml` weet Docker exact wanneer een service daadwerkelijk klaar is om verkeer te ontvangen.

## Architectuur en kernbegrippen

Een draaiend containerproces (`Up`) betekent niet automatisch dat de applicatie klaar is om verzoeken te verwerken. Met `HEALTHCHECK` voert de Docker-daemon periodiek een commando uit binnen de container. Exitcode `0` betekent `healthy`; exitcode `1` betekent een mislukte poging. Pas nadat `--retries` pogingen achtereen falen, schakelt de status over naar `unhealthy`.

Tijdens de `--start-period` telt een mislukte check **niet** mee voor het aantal `--retries`. Zodra één check binnen de startperiode slaagt, wordt de container direct `healthy` en vervalt de resterende startperiode. Vanaf Docker Engine 25.0 (en Compose v2.20+) bestaat bovendien `--start-interval`, waarmee je tijdens het opstarten sneller (bijvoorbeeld elke 2 seconden) kunt pollen terwijl de normale `--interval` na opstarten rustig op 30 seconden blijft staan.

| Parameter | Standaardwaarde | Werking | Advies voor trage apps |
| --- | --- | --- | --- |
| `--interval` | `30s` | Tijd tussen reguliere healthchecks | `30s` (houdt CPU-overhead laag) |
| `--timeout` | `30s` | Maximale duur van één check-commando | `5s` tot `10s` (faal snel bij hangende app) |
| `--start-period` | `0s` | Opstartvenster waarin fouten niet meetellen | `60s` tot `120s` (afhankelijk van warmup) |
| `--start-interval` | `5s` | Poll-interval specifiek tijdens `start-period` | `2s` tot `5s` voor snelle `healthy`-detectie |
| `--retries` | `3` | Aantal opeenvolgende fouten voor `unhealthy` | `3` (voorkomt flapping bij korte piek) |

## Configuratie en commando's

Definieer de `HEALTHCHECK` in de Dockerfile bij voorkeur met een lichtgewicht commando dat al in het image aanwezig is (of een kleine eigen health-binary bij distroless images):

```dockerfile
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --start-interval=3s --retries=3 \
  CMD curl -fsS http://127.0.0.1:8080/actuator/health || exit 1
```

In `compose.yaml` kun je de healthcheck overschrijven per omgeving en afhankelijke services pas laten starten wanneer de status `healthy` is via `condition: service_healthy`:

```yaml
services:
  api:
    image: registry.internal.local/apps/api:2.1.0
    healthcheck:
      test: ["CMD-SHELL", "wget -qO- http://127.0.0.1:8080/health || exit 1"]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 60s
      start_interval: 3s

  proxy:
    image: nginx:1.27-alpine
    depends_on:
      api:
        condition: service_healthy
```

Inspecteer de actuele status en de laatste vijf healthcheck-resultaten (inclusief stdout/stderr en exitcodes) met:

```bash safe
docker inspect --format '{{json .State.Health}}' api
```

## Voorbeeld

Uitvoer van `docker inspect` (geformatteerd) tijdens het herstel na een opstartperiode van een API-container:

```text output
{
  "Status": "healthy",
  "FailingStreak": 0,
  "Log": [
    {
      "Start": "2026-12-10T09:14:02.114Z",
      "End": "2026-12-10T09:14:02.152Z",
      "ExitCode": 1,
      "Output": "curl: (7) Failed to connect to 127.0.0.1 port 8080: Connection refused\n"
    },
    {
      "Start": "2026-12-10T09:14:05.161Z",
      "End": "2026-12-10T09:14:05.198Z",
      "ExitCode": 0,
      "Output": "{\"status\":\"UP\"}"
    }
  ]
}
```

## Veelvoorkomende fouten

- **`curl` of `wget` gebruiken in een distroless/scratch image**: Als de tool ontbreekt in het image, faalt elke check met exitcode `127` (`command not found`). Bouw een kleine `--healthcheck`-vlag in je eigen applicatiebinary of controleer met een minimaal script.
- **Verwachten dat Docker `unhealthy` containers automatisch herstart**: Standaard Docker Engine herstart een `unhealthy` container **niet** (`restart: always` reageert alleen op gestopte processen). Alleen orchestrators zoals Docker Swarm of Kubernetes (livenessProbe) herstarten automatisch.
- **Te zware healthcheck-endpoint**: Een healthcheck die bij elke poll zware database-queries uitvoert kan een belaste applicatie juist onderuit halen. Maak een lichtgewicht `/health`-endpoint dat alleen essentiële bereikbaarheid controleert.
- **Alleen `curl http://...` zonder `-f` (`--fail`)**: Zonder `-f` geeft `curl` bij een HTTP `500 Internal Server Error` toch exitcode `0` terug, waardoor Docker de kapotte applicatie als `healthy` blijft zien.

## Controle achteraf

- `docker ps` toont `(health: starting)` direct na start en schakelt naar `(healthy)` zodra de applicatie reageert.
- `docker inspect --format '{{.State.Health.FailingStreak}}' <container>` staat op `0`.
- Een afhankelijke service met `condition: service_healthy` start pas nadat de hoofdservice de status `healthy` heeft bereikt.

---
id: virt-cont-multi-stage-go-python-node-patronen
title: Praktische multi-stage Dockerfile-patronen voor Go, Python, Node.js en .NET
category: virtualisatie
subcategory: Containers
description: Bewezen multi-stage Dockerfile-patronen om kleine, veilige productie-images zonder build-tools te bouwen voor Go, Python, Node.js en .NET.
kind: reference
platform: Docker / OCI
difficulty: gemiddeld
tech: [Docker, BuildKit, Go, Python]
tags: [dockerfile, multi-stage, distroless, buildkit, go, python, nodejs, dotnet, container-security, image-size]
wp: [B1-K2-W2, P2-K1-W2]
related: [docker-dockerfile-image-bouwen, virtualisatie-docker-build-cache-multistage-kleine-images, virtualisatie-docker-image-lagen-cache-optimaliseren, virt-cont-sbom-attestations-cosign-verify]
status: practice
errorcodes: []
source: Docker Multi-Stage Builds | https://docs.docker.com/build/building/multi-stage/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Productie-images zo klein mogelijk en met een minimaal aanvalsoppervlak bouwen door compiler-, SDK- en pakketbeheerlagen strikt te scheiden van de uiteindelijke runtime-laag. Dit naslagwerk biedt direct toepasbare multi-stage patronen voor de vier meest voorkomende server-talen: Go, Python, Node.js en .NET.

## Architectuur en kernbegrippen

In een multi-stage `Dockerfile` gebruik je meerdere `FROM`-instructies. De eerste fase (`AS builder`) bevat de volledige SDK, compilers (`gcc`, `go`, `dotnet sdk`, `npm`) en build-caches via BuildKit (`--mount=type=cache`). De laatste fase kopieert via `COPY --from=builder` uitsluitend de gecompileerde binary of de productie-dependencies naar een minimalistisch runtime-image (zoals `distroless`, `alpine` of `-slim`) en schakelt over naar een non-root gebruiker.

| Taal / Stack | Builder-stage image | Productie runtime-image | Wat kopieer je met `COPY --from=builder` | Typische eindgrootte |
| --- | --- | --- | --- | --- |
| Go (statisch) | `golang:1.23-alpine` | `gcr.io/distroless/static-debian12:nonroot` | Eén gecompileerde binary (`CGO_ENABLED=0`) | ~10 - 20 MB |
| Python | `python:3.12-slim` | `python:3.12-slim` | Virtualenv (`/opt/venv`) + broncode | ~130 - 180 MB |
| Node.js | `node:22-alpine` | `node:22-alpine` (of distroless) | `dist/` + productie `node_modules/` | ~140 - 190 MB |
| .NET 8 | `mcr.microsoft.com/dotnet/sdk:8.0` | `mcr.microsoft.com/dotnet/aspnet:8.0-chiseled` | `/app/publish` uit `dotnet publish` | ~110 - 140 MB |

## Configuratie en commando's

**Patroon 1: Go (statische binary naar Distroless non-root)**

```dockerfile
# syntax=docker/dockerfile:1
FROM golang:1.23-alpine AS builder
WORKDIR /src
COPY go.mod go.sum ./
RUN --mount=type=cache,target=/go/pkg/mod go mod download
COPY . .
RUN --mount=type=cache,target=/root/.cache/go-build \
    CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /out/server ./cmd/server

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=builder /out/server /server
EXPOSE 8080
USER nonroot:nonroot
ENTRYPOINT ["/server"]
```

**Patroon 2: Python (geïsoleerde virtualenv zonder `gcc` in productie)**

```dockerfile
# syntax=docker/dockerfile:1
FROM python:3.12-slim AS builder
WORKDIR /app
RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"
COPY requirements.txt .
RUN --mount=type=cache,target=/root/.cache/pip \
    pip install --no-cache-dir -r requirements.txt

FROM python:3.12-slim
RUN useradd --create-home --uid 10001 appuser
WORKDIR /app
COPY --from=builder /opt/venv /opt/venv
COPY --chown=appuser:appuser ./src ./src
ENV PATH="/opt/venv/bin:$PATH" PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
USER appuser
CMD ["python", "-m", "src.main"]
```

**Patroon 3: Node.js en .NET (kernprincipes)**
Voor **Node.js** bouw je TypeScript in de builder-stage met `npm ci && npm run build`, draai je `npm prune --omit=dev` (of installeer je alleen productie-packages) en kopieer je alleen `dist/` en `node_modules/` naar de runtime-stage met `USER node`. Voor **.NET** voer je `dotnet publish -c Release -o /app/publish --no-restore` uit in de `sdk:8.0`-stage en kopieer je `/app/publish` naar `aspnet:8.0-chiseled` (die standaard al een non-root gebruiker gebruikt).

Bouw en vergelijk de uiteindelijke image-grootte met BuildKit ingeschakeld:

```bash change admin
DOCKER_BUILDKIT=1 docker build -t apps/go-server:1.0 .
```

## Voorbeeld

Vergelijking via `docker images` tussen een single-stage Go-build en de multi-stage distroless-variant:

```text output
REPOSITORY          TAG          IMAGE ID       CREATED          SIZE
apps/go-server      1.0          4c91e0b77a12   10 seconds ago   14.8MB
apps/go-server      single-old   9a20d4f11c88   2 minutes ago    312MB
```

## Veelvoorkomende fouten

- **Dependencies en broncode in één `COPY . .` vóór `install`**: Hierdoor vervalt de Docker-laagcache bij elke kleine codewijziging. Kopieer altijd eerst alleen `go.mod`, `requirements.txt`, `package-lock.json` of `*.csproj`.
- **`.dockerignore` vergeten**: Zonder `.dockerignore` worden `.git/`, lokale `node_modules/`, `.venv/` of `.env`-bestanden meegestuurd in de build-context, wat builds vertraagt en secrets kan lekken.
- **Dynamisch gelinkte Go-binary naar `scratch`/`distroless/static` kopiëren**: Zonder `CGO_ENABLED=0` verwacht de binary `glibc`/`musl` en crasht het image bij start met `exec /server: no such file or directory`.
- **Productie-container als `root` laten draaien**: Voeg in de eindfase altijd een expliciete `USER`-instructie toe (zoals `USER nonroot`, `USER node` of een eigen `appuser`).

## Controle achteraf

- `docker images <repo>` bevestigt een drastisch kleiner image ten opzichte van de SDK-basis.
- `docker run --rm <image> id` (of `docker inspect --format '{{.Config.User}}' <image>`) toont een non-root gebruiker.
- `docker history <image>` laat geen build-commando's of compilers in de lagen van het eindimage zien.

---
id: virt-cont-portainer-dockge-beheer-ui
title: Docker-hosts en Compose-stacks beheren met Portainer of Dockge
category: virtualisatie
subcategory: Containers
description: Docker-containers en Compose-stacks overzichtelijk beheren via een web-UI met Portainer CE of Dockge, inclusief veilige socket-toegang en reverse-proxy hardening.
kind: procedure
platform: Docker / Linux
difficulty: beginner
tech: [Docker, Portainer, Dockge, Docker Compose]
tags: [portainer, dockge, docker-ui, compose-stacks, docker-socket, security, reverse-proxy, container-beheer]
wp: [B1-K2-W2, P2-K1-W2]
related: [docker-netwerken-volumes-persistentie, virt-cont-docker-compose-watch-develop, virt-cont-docker-healthcheck-startup-period, virt-cont-docker-network-troubleshooting-netshoot]
status: practice
errorcodes: []
source: Portainer & Dockge Documentation | https://docs.portainer.io/start/install-ce/server/docker/linux | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Docker-hosts, containers, logs en `compose.yaml`-stacks centraal en visueel beheren zonder voor elke statuscontrole via SSH in te loggen. Dit artikel vergelijkt **Portainer CE** en **Dockge** en laat zien hoe je ze veilig uitrolt zonder de Docker-socket onnodig bloot te stellen.

## Architectuur en kernbegrippen

Zowel Portainer als Dockge communiceren via `/var/run/docker.sock` met de Docker-daemon. Omdat toegang tot deze socket gelijkstaat aan volledige **root-toegang** op de host, is strikte afscherming van de web-UI cruciaal.

**Portainer CE** is een uitgebreid beheerplatform voor meerdere Docker-hosts (via Portainer Agent of Edge Agent), Docker Swarm en Kubernetes, inclusief RBAC, registry-beheer en GitOps-stacks. **Dockge** (van de maker van Uptime Kuma) is lichtgewicht en puur gericht op Docker Compose: het slaat elke stack als een echt, leesbaar `compose.yaml`-bestand op in een lokale map op de host (bijvoorbeeld `/opt/stacks`), zodat je zowel via de UI als via de CLI volledig synchroon blijft.

| Kenmerk | Portainer CE | Dockge |
| --- | --- | --- |
| Scope | Containers, volumes, netwerken, Swarm, K8s | Focus op Docker Compose-stacks en container-terminal |
| Opslag van Compose-bestanden | Interne database + interne stack-map | Direct in zelfgekozen host-map (`/opt/stacks/<stack>/`) |
| Multi-host beheer | Ja (via Portainer Agent / Edge Agent) | Ja (via Dockge Agent over WebSockets) |
| Gebruikers & RBAC | Uitgebreid (teams, rollen, LDAP/OAuth) | Basis (single-user / eenvoudige login) |
| Resourceverbruik | Gemiddeld (~50-100 MB RAM) | Lichtgewicht (~30-60 MB RAM) |

## Configuratie en commando's

Rol **Dockge** uit via Docker Compose, waarbij de UI alleen op `127.0.0.1` luistert zodat toegang verplicht via een TLS-beveiligde reverse proxy of SSH-tunnel/VPN verloopt:

```yaml
services:
  dockge:
    image: louislam/dockge:1
    restart: unless-stopped
    ports:
      - "127.0.0.1:5001:5001"
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
      - ./data:/app/data
      - /opt/stacks:/opt/stacks
    environment:
      - DOCKGE_STACKS_DIR=/opt/stacks
```

Voor **Portainer CE** gebruik je een vergelijkbare aanpak op poort `9443` (HTTPS) met een persistent volume voor de configuratie:

```bash change admin
docker volume create portainer_data
docker run -d \
  -p 127.0.0.1:9443:9443 \
  --name portainer \
  --restart=unless-stopped \
  -v /var/run/docker.sock:/var/run/docker.sock \
  -v portainer_data:/data \
  portainer/portainer-ce:lts
```

Controleer na het starten of de container draait en alleen op loopback (of het interne beheer-VLAN) is gebonden:

```bash safe
docker ps --filter "name=portainer"
ss -tlnp | grep -E '9443|5001'
```

## Voorbeeld

Uitvoer van `docker ps` en `ss -tlnp` nadat Portainer veilig op `127.0.0.1:9443` is gestart:

```text output
CONTAINER ID   IMAGE                        COMMAND        CREATED          STATUS          PORTS                      NAMES
a4d81c2e901b   portainer/portainer-ce:lts   "/portainer"   15 seconds ago   Up 14 seconds   127.0.0.1:9443->9443/tcp   portainer

LISTEN 0      4096       127.0.0.1:9443       0.0.0.0:*    users:(("docker-proxy",pid=4812,fd=4))
```

## Veelvoorkomende fouten

- **Beheer-UI direct op internet publiceren (`0.0.0.0:9443`)**: Elke kwetsbaarheid of zwak wachtwoord in de UI geeft direct root-controle over de host via `docker.sock`. Publiceer uitsluitend op een beheer-VLAN, VPN (WireGuard/Tailscale) of achter een reverse proxy met MFA.
- **Portainer initialisatie-timeout negeren**: Uit veiligheidsoverwegingen vergrendelt Portainer zichzelf als je niet binnen 5 minuten na de eerste start een admin-account aanmaakt; herstart de container (`docker restart portainer`) om het venster opnieuw te openen.
- **Ongelijke paden bij Dockge (`DOCKGE_STACKS_DIR`)**: Het pad aan de linker- en rechterkant van de volume-mount (`/opt/stacks:/opt/stacks`) moet exact overeenkomen met `DOCKGE_STACKS_DIR`, anders werken relatieve bind-mounts in sub-stacks niet.
- **Onversleutelde poort `9000` (HTTP) openzetten**: Gebruik bij Portainer altijd poort `9443` (HTTPS) of beëindig TLS op een lokale reverse proxy.

## Controle achteraf

- `ss -tlnp` bevestigt dat poort `9443` of `5001` niet op `0.0.0.0` (publiek) luistert.
- Na inloggen via de browser zijn draaiende containers en logs direct zichtbaar.
- Een test-stack aangemaakt in Dockge verschijnt als geldig `compose.yaml`-bestand onder `/opt/stacks/<stacknaam>/`.

---
id: virt-cont-docker-network-troubleshooting-netshoot
title: Container-netwerkstoringen debuggen met nicolaka/netshoot
category: virtualisatie
subcategory: Containers
description: Netwerkproblemen in minimalistische containers (zoals distroless of Alpine) analyseren door nicolaka/netshoot te koppelen aan de netwerk-namespace van de doelcontainer.
kind: troubleshooting
platform: Docker / Linux
difficulty: gemiddeld
tech: [Docker, Linux, Netshoot, Networking]
tags: [netshoot, docker-network, troubleshooting, netns, tcpdump, dig, curl, ss, distroless, containers]
wp: [B1-K2-W2, P2-K2-W1]
related: [docker-netwerken-volumes-persistentie, virt-cont-cgroups-namespaces-onder-de-motorkap, virt-cont-multi-stage-go-python-node-patronen, virt-cont-docker-healthcheck-startup-period]
status: practice
errorcodes: []
source: Netshoot Documentation | https://github.com/nicolaka/netshoot | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Netwerkstoringen (DNS-fouten, time-outs, geweigerde poorten of TLS-handshakeproblemen) oplossen in draaiende productiecontainers zonder extra pakketten te installeren of het containerimage aan te passen. Met `nicolaka/netshoot` voeg je tijdelijk een complete netwerk-gereedschapskist toe aan exact dezelfde netwerk-namespace als de doelcontainer.

## Architectuur en kernbegrippen

Moderne productiecontainers (zoals `distroless` of geharde `slim`-images) bevatten bewust geen shell, `ping`, `dig`, `curl`, `ss` of `tcpdump`. Dankzij Linux network namespaces kan Docker met de vlag `--network container:<naam>` een tweede container starten die **dezelfde netwerkstack** (IP-adres, `eth0`, `lo`, routetabel, `/etc/resolv.conf` en iptables-regels) deelt met de doelcontainer.

Hierdoor zie je vanuit `netshoot` exact wat de applicatie zelf ziet: je kunt `127.0.0.1` van de app testen, interne Docker-DNS (`127.0.0.11`) bevragen en live pakketten vastleggen met `tcpdump` zonder de productiecontainer te herstarten of te vervuilen.

| Tool in `netshoot` | Waarvoor je het inzet | Voorbeeldcommando |
| --- | --- | --- |
| `dig` / `drill` | Interne Docker-DNS (`127.0.0.11`) en externe DNS testen | `dig @127.0.0.11 postgres +short` |
| `ss` | Luisterende poorten en actieve TCP-verbindingen inspecteren | `ss -tulpn` |
| `curl` / `openssl` | HTTP-statuscodes, headers en TLS-certificaten controleren | `curl -vk https://api:8443/health` |
| `tcpdump` | Live netwerkverkeer op `eth0` of `lo` vastleggen | `tcpdump -i eth0 -nn port 5432` |
| `ip` / `mtr` | IP-adressen, routetabel en packet loss analyseren | `ip addr; ip route` |

## Stappenplan

Start een tijdelijke (`--rm`) interactieve `netshoot`-container gekoppeld aan de netwerk-namespace van de doelcontainer `webapp`:

```bash change admin
docker run --rm -it --network container:webapp nicolaka/netshoot
```

Voer binnen de `netshoot`-shell stap voor stap de diagnose uit: controleer eerst interfaces en routes, daarna de lokale luisterpoorten, vervolgens Docker-DNS en tot slot een live pakketcapture:

```bash safe
ip -br addr
ip route
ss -tlnp
dig +short db
curl -v --max-time 5 http://127.0.0.1:8080/health
```

Wil je ook pakketten vastleggen op een container met strikte capabilities of op host-niveau (`--network host`), voeg dan expliciet `--cap-add NET_RAW --cap-add NET_ADMIN` toe en draai `tcpdump`:

```bash change admin
docker run --rm -it --network container:webapp --cap-add NET_RAW --cap-add NET_ADMIN \
  nicolaka/netshoot tcpdump -i eth0 -nn -c 20 port 5432
```

## Voorbeeld

Uitvoer van een `netshoot`-sessie in de netwerk-namespace van `webapp`, waarbij blijkt dat de applicatie alleen op `127.0.0.1` luistert (en dus onbereikbaar is vanaf andere containers) terwijl DNS naar `db` wel werkt:

```text output
lo               UNKNOWN        127.0.0.1/8 ::1/128
eth0@if42        UP             172.20.0.4/16

State      Recv-Q Send-Q Local Address:Port   Peer Address:Port
LISTEN     0      4096       127.0.0.1:8080        0.0.0.0:*

; <<>> DiG 9.18.28 <<>> +short db
172.20.0.2
```

## Veelvoorkomende fouten

- **Applicatie bindt op `127.0.0.1` in plaats van `0.0.0.0`**: Via `ss -tlnp` in `netshoot` zie je direct `127.0.0.1:8080`. Verkeer van buiten de container (of via een reverse proxy) wordt dan geweigerd met `Connection refused`.
- **Docker-DNS werkt niet op het standaard `bridge`-netwerk**: De ingebouwde DNS-resolver (`127.0.0.11`) voor resolutie op containernaam werkt alleen op *user-defined* bridge-netwerken (zoals Compose standaard aanmaakt), niet op het default `bridge`-netwerk.
- **Verkeerde netwerk-overlap tussen containers**: Als `webapp` en `db` niet in hetzelfde Docker-netwerk zitten, geeft `dig db` `NXDOMAIN`. Controleer met `docker inspect --format '{{json .NetworkSettings.Networks}}' webapp`.
- **`netshoot`-container laten draaien na troubleshooting**: Gebruik altijd `--rm` zodat de debug-container met verhoogde netwerk-capabilities direct wordt verwijderd zodra je de sessie sluit.

## Controle achteraf

- `docker ps -a --filter "ancestor=nicolaka/netshoot"` toont geen achtergebleven debug-containers.
- Na het verhelpen van de oorzaak (bijvoorbeeld binden op `0.0.0.0` of koppelen aan het juiste bridge-netwerk) bevestigt `curl -fsS` vanuit het doelnetwerk dat de service bereikbaar is.
- De oorspronkelijke productiecontainer draait nog steeds ongewijzigd op zijn minimalistische image zonder geïnstalleerde debug-pakketten.
