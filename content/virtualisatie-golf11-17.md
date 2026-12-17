---
id: virt-skopeo-images-kopieren
title: Containerimages inspecteren en kopiëren tussen registries met Skopeo
category: virtualisatie
subcategory: containers
description: Images en hun metadata bekijken en overzetten zonder ze eerst lokaal te pullen.
kind: command
platform: Linux, Skopeo
difficulty: gemiddeld
tech: [Skopeo, OCI, Containerregistry]
tags: [skopeo, registry, image, inspect, copy, digest]
wp: [B1-K1-W2]
status: general
source: Skopeo | https://github.com/containers/skopeo | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Skopeo werkt rechtstreeks met containerregistries. Je bekijkt metadata van een image en kopieert het naar een andere registry of map, zonder daemon en zonder eerst `pull` en `push`.

## Bekijken

```bash safe
skopeo list-tags docker://docker.io/library/nginx
skopeo inspect docker://docker.io/library/nginx:1.27
skopeo inspect --raw docker://docker.io/library/nginx:1.27
```

`inspect` toont onder meer de digest, de labels en de architectuur. Met `--raw` krijg je het onbewerkte manifest.

## Kopiëren

Log eerst in op de doelregistry en kopieer dan.

```bash change
skopeo login registry.example.local
skopeo copy docker://docker.io/library/nginx:1.27 docker://registry.example.local/basis/nginx:1.27
```

Voor een offline overdracht kies je een ander transport:

| Transport | Betekenis |
| --- | --- |
| `docker://` | Een registry |
| `dir:/pad` | Een gewone map met lagen en manifest |
| `oci:/pad:tag` | Een OCI-layout in een map |
| `docker-archive:bestand.tar` | Een tar-bestand dat `docker load` kent |

```bash change
skopeo copy docker://docker.io/library/nginx:1.27 dir:/tmp/nginx-1.27
skopeo copy dir:/tmp/nginx-1.27 docker://registry.example.local/basis/nginx:1.27
```

Een image met meerdere architecturen kopieer je volledig met `--all`. Zonder die optie kopieert Skopeo alleen de variant die bij de huidige machine past.

```bash change
skopeo copy --all docker://docker.io/library/nginx:1.27 docker://registry.example.local/basis/nginx:1.27
```

## Inloggegevens meegeven

Gebruik bij voorkeur `skopeo login`. Moet het per opdracht, dan kan het met `--dest-creds gebruiker:<wachtwoord>`. Zet echte wachtwoorden niet in scripts of shellgeschiedenis.

## Veelgemaakte fouten

- Het doel zonder tag opgeven: dan komt het image onder `latest` terecht.
- Vergeten dat een tag kan verschuiven: de digest uit `inspect` blijft wel gelijk.

## Controle achteraf

1. `skopeo inspect` op het doel toont dezelfde digest als de bron.
2. `skopeo list-tags` op de doelregistry noemt de nieuwe tag.
3. Bij `--all` bevat het raw manifest meerdere architecturen.

---
id: virt-buildah-images-zonder-daemon
title: Containerimages bouwen zonder daemon met Buildah
category: virtualisatie
subcategory: containers
description: Images bouwen vanuit een Containerfile of stap voor stap met Buildah-opdrachten, ook rootless.
kind: procedure
platform: Linux, Buildah
difficulty: gemiddeld
tech: [Buildah, Containerfile, OCI]
tags: [buildah, containerfile, rootless, image, build, oci]
wp: [B1-K1-W2]
status: general
source: Buildah | https://buildah.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Buildah bouwt OCI-images zonder draaiende daemon. Je kunt dat als gewone gebruiker doen, wat handig is in CI en op servers waar geen Docker staat.

## Bouwen met een Containerfile

Maak een bestand `Containerfile` met een eenvoudig voorbeeld.

```text
FROM docker.io/library/alpine:3.20
RUN apk add --no-cache curl
CMD ["curl", "--version"]
```

Bouw het image:

```bash change
buildah bud -t mijn-curl:1.0 .
buildah images
```

`buildah bud` (ook `buildah build`) leest standaard de Containerfile of Dockerfile in de huidige map. Een ander bestand kies je met `-f`.

## Stap voor stap bouwen

Zonder Containerfile werk je met een werkcontainer.

```bash change
ctr=$(buildah from docker.io/library/alpine:3.20)
buildah run "$ctr" -- apk add --no-cache curl
buildah config --cmd 'curl --version' "$ctr"
buildah commit "$ctr" mijn-curl:2.0
buildah rm "$ctr"
```

| Opdracht | Doet |
| --- | --- |
| `buildah from` | Maakt een werkcontainer van een basisimage |
| `buildah run` | Voert een opdracht uit in die container |
| `buildah copy` | Kopieert bestanden naar de container |
| `buildah config` | Stelt CMD, ENTRYPOINT, labels en dergelijke in |
| `buildah commit` | Slaat het resultaat op als image |

## Uploaden

```bash change
buildah push mijn-curl:1.0 docker://registry.example.local/team/mijn-curl:1.0
```

## Rootless

Als gewone gebruiker werkt Buildah in een eigen opslag onder je thuismap. Voor rechten in de gebruikersnaamruimte is een ingestelde `/etc/subuid` en `/etc/subgid` nodig. Daarmee worden geen rootrechten op de host gebruikt.

## Veelgemaakte fouten

- Een werkcontainer niet verwijderen: `buildah containers` toont ze en `buildah rm` ruimt ze op.
- `buildah images` verwarren met `podman images`: de opslag is gedeeld, maar de opdrachten zijn aparte programma's.

## Controle achteraf

1. `buildah images` toont het nieuwe image met de juiste tag.
2. `podman run --rm mijn-curl:1.0` voert de CMD uit.
3. Je hebt geen daemon of rootshell nodig gehad.

---
id: virt-docker-compose-env-variabelen
title: Variabelen en .env-bestanden in Docker Compose: interpolatie en voorrang
category: virtualisatie
subcategory: containers
description: Hoe Compose variabelen uit .env, env_file en de shell combineert en welke waarde wint.
kind: reference
platform: Docker Compose
difficulty: gemiddeld
tech: [Docker Compose, YAML, Omgevingsvariabelen]
tags: [compose, env, env_file, interpolatie, variabelen, voorrang]
wp: [B1-K1-W2]
status: general
source: Docker Docs | https://docs.docker.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In Compose zijn er twee soorten variabelen die vaak door elkaar lopen: waarden die in het Compose-bestand zelf worden ingevuld (interpolatie) en waarden die in de container terechtkomen. Dit artikel legt uit welke bron waarvoor geldt en welke wint.

## Interpolatie in het Compose-bestand

Met `${NAAM}` vul je waarden in het bestand zelf in. Compose zoekt ze in deze volgorde, de eerste bron wint:

1. De omgeving van je shell.
2. Een bestand uit `--env-file`.
3. Het bestand `.env` in de projectmap.

| Syntaxis | Betekenis |
| --- | --- |
| `${POORT}` | Waarde, leeg als niet gezet |
| `${POORT:-8080}` | Standaard 8080 als leeg of niet gezet |
| `${POORT:?niet gezet}` | Stopt met een foutmelding als leeg of niet gezet |

```yaml
services:
  web:
    image: nginx:${NGINX_VERSIE:-1.27}
    ports:
      - "${POORT:-8080}:80"
```

## Variabelen in de container

Dit stelt de omgeving binnen de container in, niet de interpolatie.

```yaml
services:
  app:
    image: mijn-app:1.0
    env_file:
      - ./app.env
    environment:
      LOGNIVEAU: debug
```

Voorrang voor de container, hoog naar laag: `docker compose run -e`, dan `environment`, dan `env_file`, dan `ENV` in het image. Waarden uit `.env` komen dus niet vanzelf in de container.

## Resultaat bekijken

```bash safe
docker compose config
docker compose --env-file test.env config
docker compose exec app env
```

`config` toont het bestand na interpolatie, ideaal om te zien welke waarde echt gebruikt wordt.

## Geheimen

Zet `.env` met wachtwoorden niet in Git. Voor echte geheimen kennen Compose-bestanden een aparte `secrets`-sectie.

## Veelgemaakte fouten

- Een shellvariabele die een `.env`-waarde stilzwijgend overschrijft.
- Verwachten dat `env_file` de interpolatie beïnvloedt.

## Controle achteraf

1. `docker compose config` toont de verwachte waarden zonder `${...}`.
2. `docker compose exec app env` laat de containerwaarden zien.
3. Je kunt benoemen welke bron won.

---
id: virt-container-image-tags-digests
title: Containerimages vastpinnen: tags, latest en digests
category: virtualisatie
subcategory: containers
description: Waarom latest onvoorspelbaar is en hoe je met versietags en sha256-digests reproduceerbaar uitrolt.
kind: concept
platform: Docker, Podman, Kubernetes
difficulty: beginner
tech: [Containerimages, Registry, Docker, Kubernetes]
tags: [tag, latest, digest, sha256, pinnen, reproduceerbaar]
wp: [B1-K1-W2]
status: general
source: OCI | https://opencontainers.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een imagenaam wijst naar een bepaald image, maar niet altijd naar hetzelfde. Je leert waarom `latest` risico geeft en hoe je een versie echt vastlegt.

## Tag of digest

| Verwijzing | Voorbeeld | Vast? |
| --- | --- | --- |
| Zonder tag | `nginx` | Nee, geldt als `latest` |
| `latest` | `nginx:latest` | Nee, de uitgever verplaatst de tag |
| Versietag | `nginx:1.27.3` | Meestal, maar een tag kan verplaatst worden |
| Digest | `nginx@sha256:<digest>` | Ja, de inhoud bepaalt de hash |

`latest` is geen aanduiding van de nieuwste versie. Het is een gewone tag met een standaardnaam, en het is alleen de standaard als je niets opgeeft.

## Digest opzoeken

```bash safe
docker pull nginx:1.27.3
docker image inspect --format '{{index .RepoDigests 0}}' nginx:1.27.3
docker images --digests nginx
```

Zonder lokale kopie kan het ook via de registry:

```bash safe
skopeo inspect docker://docker.io/library/nginx:1.27.3
```

## Gebruiken

Een digest zet je achter de naam, eventueel met de tag erbij ter leesbaarheid:

```yaml
image: nginx:1.27.3@sha256:<digest>
```

Als je de tag en de digest allebei opgeeft, bepaalt de digest welk image gebruikt wordt.

## Kubernetes

De standaard `imagePullPolicy` is `Always` bij `latest` of geen tag, anders `IfNotPresent`. Bij `latest` kunnen twee nodes dus verschillende images draaien. Met een digest is dat uitgesloten.

## Afweging

- Digest: reproduceerbaar, maar je moet bewust bijwerken om beveiligingsfixes te krijgen.
- Versietag: leesbaar en eenvoudiger te beheren, met minder zekerheid.

Houd een proces om vastgepinde images regelmatig te vernieuwen.

## Controle achteraf

1. In je Compose- of manifestbestanden staat geen `latest`.
2. De digest van het draaiende image komt overeen met de vastgelegde waarde.
3. Je weet wanneer en hoe je de pin bijwerkt.

---
id: virt-k8s-labels-selectors-annotations
title: Labels, selectors en annotations in Kubernetes
category: virtualisatie
subcategory: kubernetes
description: Hoe labels objecten aan elkaar koppelen, hoe selectors filteren en waarvoor annotations dienen.
kind: concept
platform: Kubernetes
difficulty: beginner
tech: [Kubernetes, kubectl]
tags: [labels, selectors, annotations, service, deployment, kubectl]
wp: [B1-K1-W2]
status: general
source: Kubernetes | https://kubernetes.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Kubernetes koppelt objecten niet via namen maar via labels. Je leert hoe labels, selectors en annotations werken en hoe je ze met `kubectl` beheert.

## Het verschil

| Onderdeel | Doel | Gebruikt voor selectie |
| --- | --- | --- |
| Label | Identificerende sleutel-waarde | Ja |
| Annotation | Aanvullende, vrije metadata | Nee |

Een Service stuurt verkeer naar pods waarvan de labels overeenkomen met `spec.selector`. Een Deployment beheert pods via `spec.selector.matchLabels`.

```yaml
metadata:
  labels:
    app.kubernetes.io/name: web
    omgeving: productie
  annotations:
    beheerder: team-infra@example.local
```

## Selectors gebruiken

```bash safe
kubectl get pods --show-labels
kubectl get pods -l omgeving=productie
kubectl get pods -l 'omgeving in (productie,test)'
kubectl get pods -l 'app.kubernetes.io/name=web,omgeving!=test'
```

## Labels en annotations aanpassen

```bash change
kubectl label pod web-1 tier=frontend
kubectl label pod web-1 tier=backend --overwrite
kubectl label pod web-1 tier-
kubectl annotate pod web-1 beheerder=team-infra
```

Een streepje achter de sleutel verwijdert het label.

## Let op

- `spec.selector` van een Deployment kan na het aanmaken niet meer gewijzigd worden.
- Verander je het label van een pod handmatig, dan valt die buiten de ReplicaSet. Er komt dan een nieuwe pod bij.
- Een Service met een selector die nergens op past, heeft geen endpoints. Controleer met `kubectl get endpoints`.
- Annotations zijn bedoeld voor bijvoorbeeld beschrijvingen, build-informatie en instellingen voor tools.

## Controle achteraf

1. `kubectl get pods -l <selector>` toont precies de pods die je verwacht.
2. `kubectl get endpoints <service>` bevat adressen.
3. Je kunt uitleggen waarom iets een label of een annotation is.

---
id: virt-k8s-cni-plugins
title: CNI-plugins voor Kubernetes vergeleken: Flannel, Calico en Cilium
category: virtualisatie
subcategory: kubernetes
description: Wat een CNI-plugin doet en de verschillen in functies zoals network policies en eBPF.
kind: reference
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, CNI, Flannel, Calico, Cilium]
tags: [cni, flannel, calico, cilium, networkpolicy, ebpf]
wp: [B1-K1-W2]
status: general
source: Kubernetes | https://kubernetes.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De CNI-plugin (Container Network Interface) geeft elke pod een IP-adres en zorgt dat pods onderling kunnen praten. Kubernetes levert er zelf geen mee. Dit artikel helpt je kiezen en herkennen wat er ontbreekt.

## Vergelijking

| Eigenschap | Flannel | Calico | Cilium |
| --- | --- | --- | --- |
| Aanpak | Eenvoudig overlaynetwerk, standaard VXLAN | Routing, optioneel BGP, ook overlay | Gebaseerd op eBPF |
| NetworkPolicy | Nee | Ja | Ja |
| Eigen beleidsobjecten | Nee | Ja | Ja |
| Zichtbaarheid | Beperkt | Basis | Hubble voor verkeersinzicht |
| Complexiteit | Laag | Gemiddeld | Hoger |

Flannel past bij een klein lab. Heb je network policies nodig om verkeer tussen pods te beperken, kies dan Calico of Cilium. Een policy op een cluster met alleen Flannel wordt wel geaccepteerd, maar niet afgedwongen.

## Wat staat er op een node

```bash safe
ls /etc/cni/net.d/
ls /opt/cni/bin/
kubectl get pods -n kube-system -o wide
kubectl get nodes
```

De configuratie staat in `/etc/cni/net.d/` en de uitvoerbare plugins in `/opt/cni/bin/`.

## Symptomen van een ontbrekende CNI

- Nodes blijven `NotReady` met een melding dat het netwerk niet geïnitialiseerd is.
- Pods blijven in `ContainerCreating`.
- CoreDNS-pods starten niet.

```bash safe
kubectl describe node <node> | grep -i -A3 ready
kubectl describe pod <pod> | tail -n 15
```

## Kiezen

1. Alleen leren of testen: Flannel.
2. Policies nodig en bekende iptables-aanpak: Calico.
3. Diep inzicht en eBPF-gebaseerd netwerk: Cilium.

Wisselen van CNI op een draaiend cluster is ingrijpend. Plan het bij het opzetten van het cluster.

## Controle achteraf

1. Alle nodes zijn `Ready` en de CNI-pods in `kube-system` draaien.
2. Een testpod krijgt een IP uit het pod-netwerk.
3. Een proefpolicy blokkeert verkeer, anders dwingt je plugin niets af.

---
id: virt-k8s-coredns-troubleshooting
title: DNS in Kubernetes: CoreDNS en naamresolutie van Services troubleshooten
category: virtualisatie
subcategory: kubernetes
description: Hoe Service-namen worden opgelost en hoe je DNS-problemen in een pod stap voor stap test.
kind: troubleshooting
platform: Kubernetes, CoreDNS
difficulty: gemiddeld
tech: [Kubernetes, CoreDNS, DNS, kubectl]
tags: [coredns, dns, service, resolv.conf, ndots, troubleshooting]
wp: [B1-K3-W1]
status: general
source: Kubernetes | https://kubernetes.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Pods vinden Services op naam via CoreDNS. Dit artikel laat zien hoe die namen opgebouwd zijn en hoe je een storing in volgorde onderzoekt.

## Namen

Een Service heet volledig `service.namespace.svc.cluster.local`. Binnen dezelfde namespace werkt de korte naam `service`; vanuit een andere namespace gebruik je `service.namespace`.

## Stap 1: draait CoreDNS

```bash safe
kubectl get pods -n kube-system -l k8s-app=kube-dns
kubectl get svc -n kube-system kube-dns
kubectl logs -n kube-system -l k8s-app=kube-dns --tail=30
```

## Stap 2: test vanuit een pod

```bash change
kubectl run dnstest --rm -it --image=busybox:1.36 --restart=Never -- nslookup kubernetes.default
```

Slaagt dit, dan werkt de interne DNS. Probeer daarna de Service waar het om gaat, met de volledige naam.

## Stap 3: bekijk de configuratie in de pod

```bash safe
kubectl exec <pod> -- cat /etc/resolv.conf
```

Je ziet `nameserver` met het ClusterIP van `kube-dns`, een `search`-lijst en `options ndots:5`. Door `ndots:5` krijgen namen met minder dan vijf punten eerst de zoeksuffixen. Externe namen vragen daardoor extra opzoekingen. Eindig een externe naam met een punt om dat te vermijden.

## Stap 4: de Service zelf

```bash safe
kubectl get svc <service>
kubectl get endpoints <service>
```

Zonder endpoints wordt de naam wel opgelost, maar komt er geen verbinding. Dat wijst op een verkeerde selector, zie labels en selectors.

## Stap 5: CoreDNS-configuratie

```bash safe
kubectl -n kube-system get configmap coredns -o yaml
```

Let op de regel `forward`, die externe vragen doorstuurt.

## Overzicht

| Symptoom | Waarschijnlijke oorzaak |
| --- | --- |
| Alle namen falen | CoreDNS of CNI draait niet |
| Alleen externe namen falen | `forward` of upstream-DNS |
| Service-naam lost op, geen verbinding | Geen endpoints |

## Controle achteraf

1. `nslookup kubernetes.default` slaagt in een testpod.
2. De betrokken Service heeft endpoints.
3. Je kunt aanwijzen welke laag het probleem veroorzaakte.

---
id: virt-k8s-crd-operators-concept
title: Custom Resource Definitions en Operators in Kubernetes: concept
category: virtualisatie
subcategory: kubernetes
description: Hoe CRD's Kubernetes uitbreiden en hoe een Operator beheertaken voor een applicatie automatiseert.
kind: concept
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, CRD, Operator, kubectl]
tags: [crd, operator, controller, custom resource, reconcile, api]
wp: [B1-K1-W2]
status: general
source: Kubernetes | https://kubernetes.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Kubernetes kent standaardobjecten zoals Pod en Deployment. Met een Custom Resource Definition (CRD) voeg je een eigen objecttype toe. Een Operator voegt de logica toe die er iets mee doet.

## Twee delen

| Onderdeel | Rol |
| --- | --- |
| CRD | Definieert het nieuwe type en het schema in de API |
| Custom resource | Een concreet object van dat type |
| Controller | Vergelijkt gewenste en werkelijke toestand en grijpt in |
| Operator | Een controller met kennis van één applicatie, bijvoorbeeld een database |

Een CRD alleen slaat gegevens op, er gebeurt niets mee. De controller zorgt voor de werking.

## Voorbeeld

```yaml
apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: backups.voorbeeld.example.local
spec:
  group: voorbeeld.example.local
  scope: Namespaced
  names:
    plural: backups
    singular: backup
    kind: Backup
  versions:
    - name: v1
      served: true
      storage: true
      schema:
        openAPIV3Schema:
          type: object
          properties:
            spec:
              type: object
              properties:
                schema:
                  type: string
```

Daarna maak je een object van het nieuwe type:

```yaml
apiVersion: voorbeeld.example.local/v1
kind: Backup
metadata:
  name: nachtelijk
spec:
  schema: "0 2 * * *"
```

## Bekijken

```bash safe
kubectl get crd
kubectl api-resources | grep voorbeeld
kubectl get backups
kubectl explain backup.spec
```

## Hoe een Operator werkt

1. Je past een custom resource aan, bijvoorbeeld een aantal replica's.
2. De controller ziet de wijziging via de API.
3. Hij maakt of past pods, Services en opslag aan tot de werkelijke toestand klopt (reconciliation).

Bekende voorbeelden zijn de Prometheus Operator en cert-manager.

## Waarschuwing

Het verwijderen van een CRD verwijdert ook alle custom resources van dat type.

```bash change
kubectl delete crd backups.voorbeeld.example.local
```

## Controle achteraf

1. `kubectl get crd` toont je definitie.
2. Een custom resource wordt geaccepteerd en bij een fout schema geweigerd.
3. Je kunt uitleggen waarom een CRD zonder controller geen actie veroorzaakt.

---
id: virt-k8s-kubectl-debug-ephemeral
title: Pods debuggen met kubectl debug en ephemeral containers
category: virtualisatie
subcategory: kubernetes
description: Een tijdelijke debugcontainer naast een draaiende of minimale pod starten om problemen te onderzoeken.
kind: command
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, kubectl, Ephemeral containers]
tags: [kubectl debug, ephemeral container, debugging, pod, node, copy-to]
wp: [B1-K3-W1]
status: general
source: Kubernetes | https://kubernetes.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel productie-images bevatten geen shell of netwerktools. Met `kubectl debug` voeg je een tijdelijke container toe, zonder het image van de applicatie te veranderen.

## Ephemeral container toevoegen

```bash change
kubectl debug -it web-1 --image=busybox:1.36 --target=web
```

- `--image` is het image met de gereedschappen.
- `--target` deelt de procesnaamruimte met de genoemde container, zodat je daar de processen ziet.
- De sessie sluit je met `exit`; de ephemeral container kan daarna niet opnieuw gestart worden.

Binnen de sessie kun je bijvoorbeeld deze opdrachten gebruiken:

```bash safe
ps
nslookup kubernetes.default
wget -qO- http://localhost:8080
```

Een ephemeral container blijft in de pod staan tot die verwijderd wordt en kan niet worden aangepast of verwijderd.

## Een kopie debuggen

Wil je de pod niet aanraken, maak dan een kopie.

```bash change
kubectl debug web-1 -it --copy-to=web-1-debug --image=busybox:1.36 --share-processes
```

Je kunt met `--container` een andere container kiezen en met `--set-image` het image in de kopie vervangen. Ruim de kopie op als je klaar bent.

```bash change
kubectl delete pod web-1-debug
```

## Een node debuggen

```bash change
kubectl debug node/knoop-1 -it --image=busybox:1.36
```

Het bestandssysteem van de node is dan zichtbaar onder `/host`. Er wordt een pod op die node gestart, die je achteraf opruimt.

## Overzicht

| Doel | Aanpak |
| --- | --- |
| Draaiende pod bekijken | Ephemeral container met `--target` |
| Crashende pod onderzoeken | Kopie met `--copy-to` |
| Node controleren | `kubectl debug node/...` |

## Controle achteraf

1. `kubectl describe pod web-1` toont onder Ephemeral Containers je debugcontainer.
2. Je zag de processen van de doelcontainer.
3. Kopieën en node-debugpods zijn verwijderd.

---
id: virt-k8s-pending-pods-scheduling
title: Pods blijven Pending: schedulingfouten diagnosticeren met describe en events
category: virtualisatie
subcategory: kubernetes
description: Veelvoorkomende scheduler-meldingen lezen, zoals onvoldoende CPU of geheugen, en de oorzaak oplossen.
kind: troubleshooting
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, kubectl, Scheduler]
tags: [pending, scheduler, describe, events, taints, resources]
wp: [B1-K3-W1]
status: general
source: Kubernetes | https://kubernetes.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een pod in de status `Pending` is nog niet op een node geplaatst. De scheduler legt in de events uit waarom. Je leert die meldingen lezen en de oorzaak wegnemen.

## Stap 1: lees de events

```bash safe
kubectl get pods
kubectl describe pod <pod>
kubectl get events --sort-by=.lastTimestamp
```

Onderaan `describe` staan onder Events regels zoals:

```text output
Warning  FailedScheduling  default-scheduler  0/3 nodes are available: 3 Insufficient cpu.
```

## Veelvoorkomende meldingen

| Melding | Oorzaak | Oplossing |
| --- | --- | --- |
| `Insufficient cpu` of `Insufficient memory` | De requests passen op geen enkele node | Verlaag de requests of voeg capaciteit toe |
| `node(s) had untolerated taint` | De node heeft een taint die de pod niet verdraagt | Voeg een toleration toe of haal de taint weg |
| `didn't match Pod's node affinity/selector` | Geen node met het gevraagde label | Label een node of pas de selector aan |
| `unbound immediate PersistentVolumeClaims` | De opslagclaim is nog niet gekoppeld | Controleer de PVC en StorageClass |

## Stap 2: vergelijk met de nodes

```bash safe
kubectl describe node <node>
kubectl top nodes
```

Bij `Allocated resources` zie je hoeveel van de requests al vergeven is. Scheduling gaat uit van requests, niet van het feitelijke gebruik. `kubectl top` werkt alleen als metrics-server is geïnstalleerd.

## Stap 3: oplossen

Bekijk de requests van de pod:

```bash safe
kubectl get pod <pod> -o jsonpath='{.spec.containers[*].resources}'
```

Pas aan wat de melding aanwijst:

```bash change
kubectl label node <node> schijf=ssd
kubectl taint nodes <node> sleutel=waarde:NoSchedule-
```

Het streepje aan het eind van de taint verwijdert die. Doe dit alleen als de taint bewust weg mag.

## Controle achteraf

1. `kubectl get pod <pod>` toont `Running` en een node.
2. Er komen geen nieuwe `FailedScheduling`-events bij.
3. De requests passen binnen de capaciteit van de nodes.
