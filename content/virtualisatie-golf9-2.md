---
id: virtualisatie-podman-rootless-quadlet-systemd-containers
title: Podman rootless containers beheren met Quadlet en systemd
category: virtualisatie
subcategory: Containers
description: Draai containers zonder rootrechten met Podman en beheer ze automatisch als systemd-services via Quadlet-unitbestanden.
kind: procedure
platform: Linux / Docker / Podman / Kubernetes
difficulty: gemiddeld
tech: [Linux, Podman]
tags: [podman, rootless, quadlet, systemd, containers, daemonless, linger, loginctl, user-namespaces, subuid, linux-containers, containerbeheer]
wp: [B1-K2-W1, B1-K2-W2]
related: [containers-versus-vms, docker-basis-run-ps-logs, virtualisatie-docker-compose-profielen-overrides-otap, virtualisatie-docker-buildx-multi-arch-images]
status: practice
errorcodes: []
source: Podman Documentation | https://docs.podman.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Podman draai je OCI-containers zonder centrale achtergronddaemon en zonder rootrechten. Door Quadlet te gebruiken beschrijf je een container declaratief in een `.container`-bestand, waarna `systemd` automatisch een service-unit genereert die de container start, herstart en logt.

## Werking van rootless Podman en Quadlet

Een rootless container draait binnen de Linux user namespace van een gewone gebruiker. De gebruiker krijgt via `/etc/subuid` en `/etc/subgid` een bereik van onderliggende UID's en GID's toegewezen, zodat processen in de container geisoleerd blijven van root op de host. Quadlet leest bestanden uit `~/.config/containers/systemd/` tijdens een `daemon-reload` en vertaalt ze rechtstreeks naar tijdelijke systemd-units.

| Quadlet-sectie | Sleutel | Functie |
| --- | --- | --- |
| `[Unit]` | `Description`, `After` | Beschrijft de service en startvolgorde na `network-online.target` |
| `[Container]` | `Image`, `PublishPort`, `Volume` | Definieert image, poortmapping en opslagkoppelingen |
| `[Container]` | `AutoUpdate=registry` | Laat `podman-auto-update` nieuwe imageversies controleren |
| `[Service]` | `Restart=always` | Herstart de container automatisch bij uitval |
| `[Install]` | `WantedBy=default.target` | Start de user-service automatisch bij gebruikerssessie of boot |

## Configureren en starten

Controleer eerst of Podman beschikbaar is en of de gebruiker een `subuid`-bereik heeft.

```bash safe
podman --version
grep "^$USER:" /etc/subuid /etc/subgid
```

Maak daarna de Quadlet-map aan en schrijf het bestand `~/.config/containers/systemd/webapp.container`.

```bash change
mkdir -p ~/.config/containers/systemd ~/webapp-html
```

```ini change
[Unit]
Description=Rootless Nginx Webapplicatie
After=network-online.target

[Container]
Image=docker.io/library/nginx:1.27-alpine
ContainerName=webapp
PublishPort=8080:80
Volume=%h/webapp-html:/usr/share/nginx/html:ro,Z
AutoUpdate=registry

[Service]
Restart=always
TimeoutStartSec=300

[Install]
WantedBy=default.target
```

Laad systemd opnieuw in, start de gegenereerde service en schakel `linger` in zodat de container blijft draaien nadat de gebruiker uitlogt.

```bash change
systemctl --user daemon-reload
systemctl --user start webapp.service
loginctl enable-linger "$USER"
```

## Voorbeeld

Na het laden en starten toont systemd de gegenereerde Quadlet-unit als actief en draait de container onder de eigen gebruiker.

```text output
● webapp.service - Rootless Nginx Webapplicatie
     Loaded: loaded (/home/beheer/.config/containers/systemd/webapp.container; generated)
     Active: active (running) since Tue 2026-12-06 09:14:22 CET; 18s ago
   Main PID: 4182 (conmon)
     Memory: 14.2M
     CGroup: /user.slice/user-1000.slice/user@1000.service/app.slice/webapp.service

CONTAINER ID  IMAGE                            COMMAND               CREATED         STATUS         PORTS                 NAMES
9a4f21c8e301  docker.io/library/nginx:1.27...  nginx -g daemon o...  18 seconds ago  Up 18 seconds  0.0.0.0:8080->80/tcp  webapp
```

## Veelvoorkomende fouten

- **Container stopt na uitloggen:** `loginctl enable-linger` is niet ingeschakeld, waardoor `systemd --user` alle gebruikersservices afsluit bij het sluiten van de SSH-sessie.
- **Permission denied op bind-mount (SELinux):** Op RHEL-, Fedora- of Rocky Linux-hosts ontbreekt het `:Z`-label op de `Volume`-regel.
- **Poort 80 of 443 niet toegestaan:** Rootless containers mogen standaard alleen poorten vanaf 1024 binden; gebruik een hogere poort (zoals `8080`) achter een reverse proxy of pas `net.ipv4.ip_unprivileged_port_start` aan.
- **Unit wordt niet gevonden:** Een syntaxis- of sectiefout in het `.container`-bestand voorkomt dat de Quadlet-generator de `.service`-unit aanmaakt; inspecteer fouten met `/usr/libexec/podman/quadlet --user --dryrun`.

## Controle achteraf

Verifieer de servicestatus, de draaiende container, het logboek en de linger-instelling.

```bash safe
systemctl --user status webapp.service --no-pager
podman ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
journalctl --user -u webapp.service -n 20 --no-pager
loginctl show-user "$USER" -p Linger
```

---
id: virtualisatie-docker-compose-profielen-overrides-otap
title: Docker Compose profielen en overrides inrichten voor OTAP
category: virtualisatie
subcategory: Containers
description: Scheid ontwikkel-, test-, acceptatie- en productie-instellingen in Docker Compose met override-bestanden, env-files en profiles.
kind: procedure
platform: Linux / Docker / Podman / Kubernetes
difficulty: gemiddeld
tech: [Linux, Docker]
tags: [docker-compose, otap, profiles, overrides, env-file, compose-yaml, ontwikkelomgeving, productieomgeving, configuratiebeheer, microservices, yaml-merge, docker]
wp: [B1-K2-W1, B1-K2-W2]
related: [docker-compose-applicatiestack, docker-netwerken-volumes-persistentie, virtualisatie-podman-rootless-quadlet-systemd-containers, virtualisatie-docker-buildx-multi-arch-images]
status: practice
errorcodes: []
source: Docker Compose Documentation | https://docs.docker.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met een gelaagde Docker Compose-structuur houd je een gedeelde basisconfiguratie aan voor Ontwikkeling, Test, Acceptatie en Productie (OTAP). Zo voorkom je gekopieerde YAML-bestanden en start je hulpdiensten alleen wanneer een omgeving die echt nodig heeft.

## Lagen, overrides en profielen

Docker Compose kan meerdere YAML-bestanden achter elkaar samenvoegen met de vlag `-f`. Velden uit een later bestand overschrijven overeenkomende sleutels uit eerdere bestanden, terwijl lijsten zoals `ports` en `volumes` worden samengevoegd. Met `profiles` koppel je optionele containers, zoals een databasebeheertool of test-mailserver, aan een profielnaam zodat ze standaard niet starten.

| Onderdeel | Bestand of vlag | Typisch gebruik in OTAP |
| --- | --- | --- |
| Basisstack | `compose.yaml` | Gedeelde services, netwerken en volumes voor elke fase |
| Lokale override | `compose.override.yaml` | Wordt automatisch geladen bij `docker compose up` voor lokaal ontwikkelen |
| Omgevings-override | `-f compose.prod.yaml` | Productie-instellingen zoals `restart: always`, limieten en logging |
| Omgevingsvariabelen | `--env-file .env.prod` | Scheidt imagetags, domeinnamen en wachtwoorden per OTAP-fase |
| Optionele services | `profiles: [debug]` | Start beheer- en testtools alleen bij `--profile debug` |

## OTAP-bestanden opzetten

Definieer de kernservices in `compose.yaml` en voorzie hulpdiensten van een profiel.

```yaml change
services:
  api:
    image: registry.voorbeeld.nl/team/api:${APP_VERSION:-latest}
    environment:
      APP_ENV: ${APP_ENV:-development}
      DB_HOST: db
    depends_on:
      - db

  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: ${DB_NAME}
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - pgdata:/var/lib/postgresql/data

  adminer:
    image: adminer:4
    profiles: [debug]
    ports:
      - "127.0.0.1:8081:8080"

volumes:
  pgdata:
```

Maak daarna een apart `compose.prod.yaml`-bestand aan voor de productie-instellingen.

```yaml change
services:
  api:
    restart: unless-stopped
    ports:
      - "443:8443"
    deploy:
      resources:
        limits:
          memory: 512M
  db:
    restart: unless-stopped
```

Controleer eerst het samengevoegde resultaat voordat je de stack start.

```bash safe
docker compose -f compose.yaml -f compose.prod.yaml --env-file .env.prod config
```

Start de stack voor ontwikkeling inclusief debug-profiel, of voor productie zonder lokale override.

```bash change
docker compose --profile debug up -d
docker compose -f compose.yaml -f compose.prod.yaml --env-file .env.prod up -d
```

## Voorbeeld

Met `config --services` en `ps` controleer je welke services actief zijn in de gekozen combinatie van bestanden en profielen.

```text output
$ docker compose -f compose.yaml -f compose.prod.yaml --env-file .env.prod config --services
api
db

NAME             IMAGE                                  SERVICE  STATUS         PORTS
stack-api-1      registry.voorbeeld.nl/team/api:2.4.1   api      Up 2 minutes   0.0.0.0:443->8443/tcp
stack-db-1       postgres:16-alpine                     db       Up 2 minutes   5432/tcp
```

## Veelvoorkomende fouten

- **Onbedoeld `compose.override.yaml` laden:** Wanneer je geen `-f`-vlag opgeeft, laadt Compose automatisch `compose.override.yaml`; gebruik op T, A en P altijd expliciet `-f compose.yaml -f compose.<fase>.yaml`.
- **Dubbele poortmappings na merge:** Lijsten onder `ports` worden opgeteld; zet omgevingsgebonden poorten daarom niet in de basis, maar in de specifieke override-bestanden.
- **Geheimen in Git:** Plaats `.env.prod` en `.env.acc` in `.gitignore` en bewaar alleen een leeg `.env.example`-sjabloon in versiebeheer.
- **Profiel vergeten bij opruimen:** Een service met een profiel blijft soms achter bij `docker compose down`; gebruik `docker compose --profile "*" down` om ook profielservices te stoppen.

## Controle achteraf

Valideer de effectieve configuratie, containerstatus en geinjecteerde variabelen.

```bash safe
docker compose -f compose.yaml -f compose.prod.yaml --env-file .env.prod config --quiet
docker compose -f compose.yaml -f compose.prod.yaml ps
docker inspect -f '{{.Config.Env}}' stack-api-1
```

---
id: virtualisatie-docker-buildx-multi-arch-images
title: Multi-architecture containerimages bouwen met Docker Buildx
category: virtualisatie
subcategory: Containers
description: Bouw en publiceer containerimages voor zowel amd64 als arm64 met Docker Buildx, BuildKit en manifest lists.
kind: procedure
platform: Linux / Docker / Podman / Kubernetes
difficulty: gevorderd
tech: [Linux, Docker]
tags: [docker-buildx, buildkit, multi-arch, amd64, arm64, manifest-list, oci-image, qemu, cross-compilation, registry, container-images, docker]
wp: [B1-K2-W1, B1-K3-W1]
related: [docker-basis-run-ps-logs, docker-compose-applicatiestack, virtualisatie-docker-compose-profielen-overrides-otap, virtualisatie-podman-rootless-quadlet-systemd-containers]
status: practice
errorcodes: []
source: Docker Buildx Documentation | https://docs.docker.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Moderne infrastructuren combineren `linux/amd64`-servers met `linux/arm64`-systemen zoals Apple Silicon-werkstations, Raspberry Pi-nodes en ARM-cloudinstances. Met Docker Buildx bouw je vanuit een enkele Dockerfile een multi-architecture image en publiceer je een gezamenlijke OCI-manifest list naar een containerregistry.

## Buildx-drivers en manifest lists

De standaard `docker`-builder bouwt alleen voor de hostarchitectuur en ondersteunt geen multi-platform exports. Door een builder met de `docker-container`-driver aan te maken, draait BuildKit in een eigen container en kan het met behulp van QEMU (`binfmt_misc`) of cross-compilatie images voor meerdere CPU-architecturen bouwen. De registry slaat per architectuur een image op en koppelt deze onder een gedeelde tag via een manifest list (OCI Image Index).

| Optie of onderdeel | Betekenis | Aandachtspunt |
| --- | --- | --- |
| `--driver docker-container` | Start BuildKit in een geisoleerde builder-container | Vereist voor multi-arch builds en externe caches |
| `--platform linux/amd64,linux/arm64` | Doelarchitecturen voor de build | Basisimage moet alle gekozen platforms aanbieden |
| `--push` | Publiceert alle images en de manifest list naar de registry | Vereist geldige `docker login`-sessie |
| `--load` | Laadt een enkel platform in de lokale Docker-daemon | Werkt niet in combinatie met meerdere platforms tegelijk |
| `TARGETARCH` / `BUILDPLATFORM` | Automatische build-argumenten van BuildKit | Gebruik bij native cross-compilatie voor hogere snelheid |

## Builder inrichten en multi-arch bouwen

Inspecteer eerst de huidige builders en beschikbare platforms op de host.

```bash safe
docker buildx ls
```

Maak een `docker-container`-builder aan, selecteer deze als standaard en start hem op met `--bootstrap`.

```bash change
docker buildx create --name multiarch --driver docker-container --use --bootstrap
```

Zorg in je `Dockerfile` dat je geen architectuurspecifieke downloads hardcodet, maar gebruikmaakt van `TARGETARCH`.

```yaml change
# Voorbeeld in Dockerfile (bouwinstructie met BuildKit-argumenten)
# FROM --platform=$BUILDPLATFORM golang:1.23-alpine AS build
# ARG TARGETOS TARGETARCH
# RUN CGO_ENABLED=0 GOOS=$TARGETOS GOARCH=$TARGETARCH go build -o /out/app .
```

Log in op de registry en bouw de beide architecturen inclusief registry-cache.

```bash change
docker login registry.voorbeeld.nl
docker buildx build \
  --platform linux/amd64,linux/arm64 \
  -t registry.voorbeeld.nl/app/web:1.2.0 \
  -t registry.voorbeeld.nl/app/web:latest \
  --cache-from type=registry,ref=registry.voorbeeld.nl/app/web:buildcache \
  --cache-to type=registry,ref=registry.voorbeeld.nl/app/web:buildcache,mode=max \
  --push .
```

## Voorbeeld

Met `imagetools inspect` controleer je dat een enkele tag verwijst naar digests voor zowel `amd64` als `arm64`.

```text output
Name:      registry.voorbeeld.nl/app/web:1.2.0
MediaType: application/vnd.oci.image.index.v1+json
Digest:    sha256:4c8a91e3b7d2...

Manifests:
  Name:        registry.voorbeeld.nl/app/web:1.2.0@sha256:81b20f4e91a0...
  MediaType:   application/vnd.oci.image.manifest.v1+json
  Platform:    linux/amd64

  Name:        registry.voorbeeld.nl/app/web:1.2.0@sha256:d45e9a01c312...
  MediaType:   application/vnd.oci.image.manifest.v1+json
  Platform:    linux/arm64
```

## Veelvoorkomende fouten

- **`--load` gebruiken met meerdere platforms:** De klassieke lokale image-store kan geen multi-arch manifest list laden; gebruik `--push` naar een registry of bouw lokaal voor een enkel platform.
- **`exec format error` tijdens bouwen:** QEMU-emulatie (`binfmt`) is niet geinstalleerd op de Linux-host; installeer `qemu-user-static` of registreer de emulators met `tonistiigi/binfmt`.
- **Trage builds onder QEMU:** Volledige emulatie voor compilatiestappen is traag; compileer liever op `--platform=$BUILDPLATFORM` met `TARGETARCH` als cross-compile doel.
- **Vergeten in te loggen bij de registry:** Zonder geldige credentials faalt `--push` pas aan het einde van de build met `unauthorized`.

## Controle achteraf

Verifieer de manifest list in de registry en controleer de status van de Buildx-builder.

```bash safe
docker buildx imagetools inspect registry.voorbeeld.nl/app/web:1.2.0
docker buildx inspect multiarch
```

---
id: virtualisatie-kubernetes-ingress-nginx-routing-basis
title: HTTP- en HTTPS-verkeer routeren met Kubernetes Ingress NGINX
category: virtualisatie
subcategory: Kubernetes
description: Publiceer meerdere Kubernetes-services onder domeinnamen en URL-paden via een Ingress-resource en de NGINX Ingress Controller.
kind: procedure
platform: Linux / Docker / Podman / Kubernetes
difficulty: gemiddeld
tech: [Linux, Kubernetes]
tags: [kubernetes, ingress, ingress-nginx, routing, host-based, path-based, tls, service, clusterip, reverse-proxy, kubectl, k8s]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1]
related: [kubernetes-basisbegrippen-pods-services, docker-netwerken-volumes-persistentie, virtualisatie-kubernetes-persistentvolume-pvc-opslag, virtualisatie-docker-compose-profielen-overrides-otap]
status: practice
errorcodes: []
source: Kubernetes Ingress Documentation | https://kubernetes.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met een Kubernetes `Ingress` publiceer je meerdere interne `ClusterIP`-services via een enkel extern IP-adres op basis van domeinnaam (host-based) en URL-pad (path-based). Daarnaast verzorgt de NGINX Ingress Controller centrale TLS-terminatie voor HTTPS-verkeer.

## Architectuur en belangrijke velden

Een `Ingress`-object bevat alleen de routeringsregels; zonder draaiende Ingress Controller (zoals `ingress-nginx`) gebeurt er niets. De controller kijkt naar het veld `ingressClassName`, vertaalt elke regel naar NGINX-configuratie en stuurt binnenkomende verzoeken door naar de achterliggende Service-endpoints.

| Ingress-veld | Voorbeeldwaarde | Betekenis |
| --- | --- | --- |
| `spec.ingressClassName` | `nginx` | Koppelt de Ingress aan de juiste Ingress Controller |
| `rules[].host` | `portaal.voorbeeld.nl` | Filtert verkeer op de HTTP `Host`-header |
| `paths[].pathType` | `Prefix` of `Exact` | Bepaalt of subpaden onder het opgegeven pad ook matchen |
| `backend.service` | `name: api-svc`, `port.number: 8080` | Doelservice en servicepoort binnen dezelfde namespace |
| `spec.tls[].secretName` | `portaal-tls` | Kubernetes `kubernetes.io/tls`-Secret met certificaat en sleutel |

## Ingress-manifest opstellen en toepassen

Controleer eerst of de NGINX Ingress Controller en de bijbehorende `IngressClass` actief zijn.

```bash safe
kubectl get ingressclass
kubectl get pods,svc -n ingress-nginx
```

Maak daarna een TLS-Secret aan (indien nog niet aanwezig via bijvoorbeeld cert-manager) en pas het Ingress-manifest toe in de namespace `productie`.

```bash change
kubectl create secret tls portaal-tls \
  --cert=portaal.crt \
  --key=portaal.key \
  -n productie
```

```yaml change
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: portaal-ingress
  namespace: productie
  annotations:
    nginx.ingress.kubernetes.io/ssl-redirect: "true"
spec:
  ingressClassName: nginx
  tls:
    - hosts:
        - portaal.voorbeeld.nl
      secretName: portaal-tls
  rules:
    - host: portaal.voorbeeld.nl
      http:
        paths:
          - path: /api
            pathType: Prefix
            backend:
              service:
                name: api-svc
                port:
                  number: 8080
          - path: /
            pathType: Prefix
            backend:
              service:
                name: frontend-svc
                port:
                  number: 80
```

```bash change
kubectl apply -f portaal-ingress.yaml
```

## Voorbeeld

Zodra de controller het manifest heeft verwerkt, krijgt de Ingress een extern adres en beantwoordt NGINX verzoeken voor het ingestelde domein.

```text output
NAME              CLASS   HOSTS                  ADDRESS        PORTS     AGE
portaal-ingress   nginx   portaal.voorbeeld.nl   203.0.113.25   80, 443   45s

HTTP/2 200
server: nginx
content-type: application/json
```

## Veelvoorkomende fouten

- **Kolom `ADDRESS` blijft leeg:** `ingressClassName` ontbreekt of komt niet overeen met de geinstalleerde `IngressClass`, of de controller-Service heeft geen extern IP gekregen.
- **`503 Service Temporarily Unavailable`:** De naam of poort van `backend.service` klopt niet, of de achterliggende Pods zijn niet `Ready` waardoor de Service geen endpoints heeft.
- **`404 Not Found` op subpaden:** De applicatie verwacht `/` terwijl NGINX `/api/...` doorstuurt; gebruik indien nodig de annotatie `nginx.ingress.kubernetes.io/rewrite-target` of pas de base-path van de applicatie aan.
- **Standaard zelfondertekend certificaat van NGINX:** Het TLS-Secret staat in een andere namespace dan de Ingress of bevat een ongeldige sleutel-certificaatcombinatie.

## Controle achteraf

Controleer de Ingress-definitie, de achterliggende endpoints, de controllerlogs en een directe HTTP-aanvraag met `Host`-header.

```bash safe
kubectl get ingress -n productie
kubectl describe ingress portaal-ingress -n productie
kubectl get endpoints api-svc frontend-svc -n productie
curl -Ik --resolve portaal.voorbeeld.nl:443:203.0.113.25 https://portaal.voorbeeld.nl/api/health
```

---
id: virtualisatie-kubernetes-persistentvolume-pvc-opslag
title: Persistente opslag koppelen met PersistentVolume en PVC in Kubernetes
category: virtualisatie
subcategory: Kubernetes
description: Richt blijvende schijfopslag voor stateful Kubernetes-workloads in met StorageClass, PersistentVolume en PersistentVolumeClaim.
kind: procedure
platform: Linux / Docker / Podman / Kubernetes
difficulty: gevorderd
tech: [Linux, Kubernetes]
tags: [kubernetes, persistentvolume, pvc, storageclass, opslag, volumes, stateful, accessmodes, reclaimpolicy, dynamic-provisioning, kubectl, k8s]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1]
related: [kubernetes-basisbegrippen-pods-services, docker-netwerken-volumes-persistentie, virtualisatie-kubernetes-ingress-nginx-routing-basis, virtualisatie-podman-rootless-quadlet-systemd-containers]
status: practice
errorcodes: []
source: Kubernetes Storage Documentation | https://kubernetes.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Containerbestanden binnen een Kubernetes Pod zijn tijdelijk: zodra een Pod opnieuw wordt ingepland, gaat lokale data verloren. Met een `StorageClass`, `PersistentVolume` (PV) en `PersistentVolumeClaim` (PVC) koppel je duurzame opslag die onafhankelijk van de levensduur van een Pod blijft bestaan.

## StorageClass, PV en PVC in vogelvlucht

Een `PersistentVolume` vertegenwoordigt een concreet stuk clusteropslag (zoals een CSI-blockvolume of NFS-share). Een applicatie vraagt capaciteit aan via een `PersistentVolumeClaim` binnen zijn eigen namespace. Bij dynamische provisioning maakt de opgegeven `StorageClass` automatisch een bijpassende PV aan en koppelt deze (`Bound`) aan de PVC.

| Eigenschap | Waarde | Gedrag en toepassing |
| --- | --- | --- |
| `accessModes` | `ReadWriteOnce` (`RWO`) | Lezen en schrijven vanaf een enkele node tegelijk (standaard voor block-storage) |
| `accessModes` | `ReadOnlyMany` (`ROX`) | Alleen-lezen vanaf meerdere nodes tegelijk |
| `accessModes` | `ReadWriteMany` (`RWX`) | Gelijktijdig lezen en schrijven vanaf meerdere nodes (bijv. NFS of CephFS) |
| `reclaimPolicy` | `Retain` | Bewaart de PV en data nadat de PVC is verwijderd (veilig voor databases) |
| `reclaimPolicy` | `Delete` | Verwijdert de onderliggende schijf automatisch bij het verwijderen van de PVC |
| `volumeBindingMode` | `WaitForFirstConsumer` | Maakt het volume pas aan in dezelfde zone zodra een Pod wordt ingepland |

## PVC aanmaken en koppelen aan een workload

Bekijk eerst welke `StorageClass`-profielen in het cluster beschikbaar zijn.

```bash safe
kubectl get storageclass
```

Maak daarna een `PersistentVolumeClaim` aan in `postgres-pvc.yaml` en koppel deze in `postgres-deployment.yaml`. Gebruik voor een `ReadWriteOnce`-database `strategy.type: Recreate` (of een `StatefulSet`) zodat twee Pods het volume niet gelijktijdig proberen te mounten.

```yaml change
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: postgres-data-pvc
  namespace: data
spec:
  accessModes:
    - ReadWriteOnce
  storageClassName: fast-ssd
  resources:
    requests:
      storage: 10Gi
```

```yaml change
apiVersion: apps/v1
kind: Deployment
metadata:
  name: postgres
  namespace: data
spec:
  replicas: 1
  strategy:
    type: Recreate
  selector:
    matchLabels:
      app: postgres
  template:
    metadata:
      labels:
        app: postgres
    spec:
      containers:
        - name: postgres
          image: postgres:16-alpine
          env:
            - name: POSTGRES_PASSWORD
              valueFrom:
                secretKeyRef:
                  name: postgres-secret
                  key: password
          volumeMounts:
            - name: pgdata
              mountPath: /var/lib/postgresql/data
      volumes:
        - name: pgdata
          persistentVolumeClaim:
            claimName: postgres-data-pvc
```

Pas beide manifesten toe op het cluster.

```bash change
kubectl apply -f postgres-pvc.yaml -f postgres-deployment.yaml
```

## Voorbeeld

Zodra de Pod op een node is ingepland, koppelt de provisioner een PV aan de PVC en verschijnt de status `Bound`.

```text output
NAME                STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS   AGE
postgres-data-pvc   Bound    pvc-7f1e9c2a-4b31-4a8e-9d11-8c2f01a3e910   10Gi       RWO            fast-ssd       32s

NAME                                       CAPACITY   ACCESS MODES   RECLAIM POLICY   STATUS   CLAIM                    STORAGECLASS
pvc-7f1e9c2a-4b31-4a8e-9d11-8c2f01a3e910   10Gi       RWO            Retain           Bound    data/postgres-data-pvc   fast-ssd
```

## Veelvoorkomende fouten

- **PVC blijft op `Pending` staan:** Er is geen standaard `StorageClass`, de gevraagde naam bestaat niet, of `WaitForFirstConsumer` wacht tot een Pod de PVC daadwerkelijk gebruikt.
- **`Multi-Attach error` bij updates:** Een Deployment met `RollingUpdate` start een nieuwe Pod op een andere node terwijl het `RWO`-volume nog vastzit aan de oude Pod; schakel over op `Recreate` of gebruik een `StatefulSet`.
- **Onverwacht dataverlies bij opruimen:** De `StorageClass` heeft `reclaimPolicy: Delete`, waardoor het verwijderen van de PVC direct de onderliggende cloud- of SAN-schijf wist.
- **Schrijfrechtenfout in de container:** De gemounte schijf is eigendom van `root`, terwijl de database draait als niet-root gebruiker; stel `securityContext.fsGroup` in op de Pod-spec.

## Controle achteraf

Controleer of de PVC gebonden is, inspecteer events en controleer het aangekoppelde bestandssysteem in de draaiende Pod.

```bash safe
kubectl get pvc,pv -n data
kubectl describe pvc postgres-data-pvc -n data
kubectl exec -n data deploy/postgres -- df -h /var/lib/postgresql/data
```
