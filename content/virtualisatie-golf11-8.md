---
id: virtualisatie-kubernetes-hpa-metrics-server
title: Kubernetes HorizontalPodAutoscaler en metrics-server toepassen
category: virtualisatie
subcategory: kubernetes
description: Stappenplan om pods automatisch te schalen op basis van CPU- of geheugengebruik.
kind: procedure
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, kubectl, metrics-server]
tags: [kubernetes, hpa, autoscaling, metrics-server, cpu, schalen]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Kubernetes | https://kubernetes.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je laat Kubernetes het aantal pods van een Deployment automatisch aanpassen aan de belasting. De HorizontalPodAutoscaler (HPA) leest meetwaarden van metrics-server en past het aantal replica's aan.

## Voorwaarden

- De Deployment heeft `resources.requests.cpu` ingesteld. Zonder request kan de HPA geen percentage berekenen en blijft de waarde `<unknown>`.
- metrics-server draait in het cluster.

## Stappen

1. Installeer metrics-server (controleer eerst de actuele releasepagina van het project):

```bash
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml
kubectl get apiservices v1beta1.metrics.k8s.io
kubectl top nodes
```

In een lab met zelfondertekende kubelet-certificaten kan het nodig zijn om het argument `--kubelet-insecure-tls` aan de metrics-server Deployment toe te voegen. Doe dit niet in productie.

2. Maak een HPA aan:

```bash
kubectl autoscale deployment web --cpu-percent=70 --min=2 --max=10
kubectl get hpa web --watch
```

3. Of gebruik een manifest met `autoscaling/v2`:

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: web
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: web
  minReplicas: 2
  maxReplicas: 10
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
```

## Gedrag

| Onderdeel | Uitleg |
|---|---|
| Doelwaarde | Percentage van de request, niet van de node |
| Opschalen | Gebeurt vrij snel zodra het gemiddelde boven het doel ligt |
| Afschalen | Wacht standaard een stabilisatieperiode van enkele minuten |
| Meetinterval | De HPA-controller kijkt periodiek, dus reactie duurt even |

## Controle achteraf

- `kubectl get hpa` toont een echte waarde bij TARGETS, geen `<unknown>`.
- `kubectl describe hpa web` toont geen foutmeldingen bij Conditions of Events.
- Genereer belasting op de Service en controleer dat het aantal replica's stijgt met `kubectl get deploy web`.
- Stop de belasting en controleer dat het aantal na de stabilisatieperiode weer daalt.

---
id: virtualisatie-kubernetes-taints-tolerations-affinity
title: Pods plaatsen met nodeSelector, taints, tolerations en node affinity
category: virtualisatie
subcategory: kubernetes
description: Legt uit hoe je bepaalt op welke nodes pods wel of niet draaien.
kind: concept
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, kubectl, scheduler]
tags: [kubernetes, taint, toleration, nodeselector, affinity, scheduler]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: Kubernetes | https://kubernetes.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard plaatst de scheduler pods op elke node met genoeg ruimte. Met labels, taints en affinity stuur je dat. Een pod komt dan alleen op bepaalde nodes terecht, of juist niet op andere.

## Het verschil in een oogopslag

| Mechanisme | Kant | Werking |
|---|---|---|
| nodeSelector | Pod | Pod mag alleen op nodes met een bepaald label |
| Node affinity | Pod | Zoals nodeSelector, maar met voorkeuren en operators |
| Taint | Node | Weert pods, tenzij ze een passende toleration hebben |
| Toleration | Pod | Staat toe dat de pod op een getainte node komt |

Een toleration trekt een pod niet naar een node toe. Het staat alleen toe. Wil je dat pods ook echt op die node komen, combineer je een toleration met een nodeSelector of affinity.

## Stappen

1. Label een node en gebruik het in een pod:

```bash
kubectl label node worker1 disk=ssd
kubectl get nodes --show-labels
```

```yaml
spec:
  nodeSelector:
    disk: ssd
```

2. Reserveer een node met een taint:

```bash
kubectl taint nodes worker1 dedicated=db:NoSchedule
kubectl describe node worker1 | grep -i taints
```

3. Geef de pod een toleration:

```yaml
spec:
  tolerations:
    - key: dedicated
      operator: Equal
      value: db
      effect: NoSchedule
```

4. Gebruik node affinity voor een harde eis:

```yaml
spec:
  affinity:
    nodeAffinity:
      requiredDuringSchedulingIgnoredDuringExecution:
        nodeSelectorTerms:
          - matchExpressions:
              - key: disk
                operator: In
                values: [ssd]
```

Effecten van een taint: `NoSchedule` (geen nieuwe pods), `PreferNoSchedule` (liever niet) en `NoExecute` (ook bestaande pods worden verwijderd).

Verwijder een taint met een min-teken achteraan:

```bash
kubectl taint nodes worker1 dedicated=db:NoSchedule-
```

## Controle achteraf

- `kubectl get pod -o wide` toont de pod op de verwachte node.
- Een pod zonder toleration blijft op `Pending` met een bericht over taints in `kubectl describe pod`.
- Na `NoExecute` is gecontroleerd dat alleen pods met toleration op de node zijn blijven draaien.

---
id: virtualisatie-kubeconfig-contexten
title: kubeconfig-bestanden en contexten beheren voor meerdere clusters
category: virtualisatie
subcategory: kubernetes
description: Beschrijft hoe je veilig wisselt tussen clusters, gebruikers en namespaces.
kind: command
platform: Kubernetes
difficulty: beginner
tech: [Kubernetes, kubectl]
tags: [kubernetes, kubeconfig, context, namespace, kubectl, clusters]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Kubernetes | https://kubernetes.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een kubeconfig-bestand bevat clusters, gebruikers en contexten. Een context koppelt een cluster aan een gebruiker en een standaard namespace. Als je meerdere clusters beheert, voorkom je met bewust wisselen dat je een commando op het verkeerde cluster uitvoert.

## Basiscommando's

```bash
kubectl config get-contexts
kubectl config current-context
kubectl config use-context test-cluster
kubectl config set-context --current --namespace=web
kubectl config rename-context oude-naam nieuwe-naam
```

Het standaardbestand is `~/.kube/config`. Met de omgevingsvariabele `KUBECONFIG` verwijs je naar andere of meerdere bestanden, gescheiden door een dubbele punt (Linux) of puntkomma (Windows).

## Meerdere bestanden samenvoegen

```bash
export KUBECONFIG=~/.kube/config:~/.kube/klant-a.yaml
kubectl config get-contexts
kubectl config view --flatten > ~/.kube/samengevoegd.yaml
```

Controleer het samengevoegde bestand voordat je het als `config` in gebruik neemt, en bewaar een kopie van het origineel.

## Per commando een andere context

```bash
kubectl --context=test-cluster get pods -n web
kubectl --kubeconfig ~/.kube/klant-a.yaml get nodes
```

## Veilig werken

| Maatregel | Reden |
|---|---|
| Duidelijke contextnamen, bijvoorbeeld `prod-eu` | Verkleint verwisselkans |
| Rechten van het bestand op 600 (`chmod 600 ~/.kube/config`) | Bevat toegangsgegevens |
| Prompt of tool toont huidige context | Je ziet altijd waar je werkt |
| Aparte kubeconfig per omgeving | Productie staat los van test |

Verwijder een context die niet meer nodig is:

```bash
kubectl config delete-context oud-cluster
```

Dit verwijdert alleen de verwijzing in je kubeconfig, niet het cluster zelf.

## Controle achteraf

- `kubectl config current-context` toont de verwachte context.
- `kubectl config view --minify` toont alleen de actieve cluster, gebruiker en namespace.
- `kubectl get nodes` geeft de nodes van het bedoelde cluster terug.
- Het bestand heeft beperkte rechten, zodat andere gebruikers het niet kunnen lezen.

---
id: virtualisatie-kubernetes-imagepullbackoff-pullsecrets
title: ImagePullBackOff oplossen en imagePullSecrets gebruiken in Kubernetes
category: virtualisatie
subcategory: kubernetes
description: Diagnosepad voor pods die hun image niet kunnen ophalen, inclusief private registries.
kind: troubleshooting
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, kubectl, containerregistry]
tags: [kubernetes, imagepullbackoff, errimagepull, imagepullsecrets, registry, troubleshooting]
wp: [B1-K3-W1, B1-K3-W2]
status: general
source: Kubernetes | https://kubernetes.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De status `ErrImagePull` of `ImagePullBackOff` betekent dat de node de containerimage niet kan ophalen. Kubernetes probeert het opnieuw met oplopende wachttijd. Dit artikel loopt de oorzaken af, van eenvoudig naar lastig.

## Diagnose

```bash
kubectl get pods
kubectl describe pod <podnaam>
```

Lees onderaan bij Events de exacte melding. Die wijst meestal direct naar de oorzaak.

| Melding in Events | Waarschijnlijke oorzaak |
|---|---|
| not found / manifest unknown | Verkeerde imagenaam of tag |
| pull access denied / unauthorized | Private registry zonder of met foute inloggegevens |
| no such host / timeout | DNS- of netwerkprobleem vanaf de node |
| too many requests | Pull-limiet van de registry bereikt |

## Oplossing voor een private registry

1. Maak een secret in dezelfde namespace als de pod:

```bash
kubectl create secret docker-registry regcred \
  --docker-server=registry.voorbeeld.nl \
  --docker-username=<gebruiker> \
  --docker-password='<wachtwoord>' \
  -n web
```

2. Verwijs ernaar in de pod of Deployment:

```yaml
spec:
  imagePullSecrets:
    - name: regcred
  containers:
    - name: app
      image: registry.voorbeeld.nl/team/app:1.4
```

3. Of koppel het secret aan een ServiceAccount, zodat alle pods ervan profiteren:

```bash
kubectl patch serviceaccount default -n web \
  -p '{"imagePullSecrets":[{"name":"regcred"}]}'
```

Een secret werkt alleen binnen de namespace waarin het staat. Bestaande pods pakken een gewijzigde ServiceAccount niet op; verwijder of herstart ze.

## Overige controles

- Test de naam en tag handmatig vanaf een node, bijvoorbeeld met `crictl pull <image>` als dat is geïnstalleerd.
- Gebruik geen `latest` in productie; een vaste tag maakt fouten reproduceerbaar.
- Controleer de proxy- en DNS-instellingen van de runtime op de node.

## Controle achteraf

- `kubectl get pods` toont `Running` in plaats van `ImagePullBackOff`.
- `kubectl describe pod` toont bij Events de regel `Successfully pulled image`.
- Het secret staat in de juiste namespace (`kubectl get secret regcred -n web`).
- Het wachtwoord staat niet in manifesten in versiebeheer.

---
id: virtualisatie-k3s-lichtgewicht-cluster
title: Een lichtgewicht Kubernetes-cluster installeren met k3s
category: virtualisatie
subcategory: kubernetes
description: Stappenplan voor een k3s-cluster voor lab, edge of klein productiegebruik.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [k3s, Kubernetes, Linux]
tags: [k3s, kubernetes, lab, edge, installatie, agent]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: K3s | https://k3s.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

K3s is een compacte, gecertificeerde Kubernetes-distributie in één binary. Het is geschikt voor een lab, edge-locaties of kleine omgevingen. Het levert standaard onder meer Traefik als ingress, een ingebouwde service-loadbalancer en opslag via local-path mee.

## Stappen

1. Installeer de server (control plane) op de eerste Linux-machine. Bekijk het installatiescript eerst als je niet blind een script wilt uitvoeren.

```bash
curl -sfL https://get.k3s.io -o k3s-install.sh
less k3s-install.sh
sudo sh k3s-install.sh
```

2. Controleer de service en de node:

```bash
sudo systemctl status k3s
sudo k3s kubectl get nodes
```

3. Haal het token op om workers toe te voegen:

```bash
sudo cat /var/lib/rancher/k3s/server/node-token
```

4. Installeer op elke worker de agent:

```bash
curl -sfL https://get.k3s.io | K3S_URL=https://<server-ip>:6443 K3S_TOKEN=<token> sh -
```

5. Gebruik kubectl vanaf je eigen machine door het bestand `/etc/rancher/k3s/k3s.yaml` van de server te kopiëren. Vervang daarin `127.0.0.1` door het IP-adres van de server en zet de rechten op 600.

## Belangrijke gegevens

| Onderdeel | Waarde |
|---|---|
| API-poort | 6443/tcp op de server |
| Kubeconfig | /etc/rancher/k3s/k3s.yaml |
| Servicenaam server | k3s |
| Servicenaam worker | k3s-agent |
| Standaard datastore | SQLite (enkele server); voor HA is een externe database of embedded etcd nodig |

Zorg dat de firewall tussen workers en de server poort 6443 toelaat en dat de hostnamen van de nodes uniek zijn.

## Verwijderen (wist het cluster)

Waarschuwing: dit verwijdert k3s en de clustergegevens van die machine.

```bash
/usr/local/bin/k3s-uninstall.sh
/usr/local/bin/k3s-agent-uninstall.sh
```

Het eerste script draai je op de server, het tweede op een worker.

## Controle achteraf

- `kubectl get nodes` toont alle machines met status `Ready`.
- `kubectl get pods -A` toont systeempods (CoreDNS, Traefik) in `Running`.
- Een testdeployment met een Service is bereikbaar binnen het cluster.

---
id: virtualisatie-metallb-loadbalancer-bare-metal
title: MetalLB: Services van het type LoadBalancer op eigen hardware
category: virtualisatie
subcategory: kubernetes
description: Legt uit hoe MetalLB externe IP-adressen uitdeelt in clusters zonder cloudprovider.
kind: procedure
platform: Kubernetes
difficulty: gevorderd
tech: [MetalLB, Kubernetes, kubectl]
tags: [metallb, loadbalancer, bare-metal, layer2, service, ip-pool]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: MetalLB | https://metallb.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een cloud krijgt een Service van het type `LoadBalancer` automatisch een extern IP-adres. Op eigen hardware blijft die Service op `<pending>` staan. MetalLB vult dat gat: het deelt adressen uit een pool uit en maakt ze bereikbaar op je netwerk.

## Werking

| Onderdeel | Taak |
|---|---|
| controller | Wijst een IP-adres uit de pool toe aan de Service |
| speaker | Draait op de nodes en maakt het adres bereikbaar |
| Layer 2-modus | Een node beantwoordt ARP (IPv4) of NDP (IPv6) voor het adres |
| BGP-modus | Nodes adverteren het adres naar een router |

Layer 2 is het eenvoudigst en vraagt geen routerconfiguratie. Daar staat tegenover dat al het verkeer voor een adres via één node loopt.

## Stappen

1. Installeer MetalLB met het manifest van de projectpagina voor de gewenste versie:

```bash
kubectl apply -f <url-van-metallb-native-manifest>
kubectl get pods -n metallb-system
```

2. Kies een vrij adresbereik in je netwerk, buiten de DHCP-range. Maak pool en advertentie aan (twee manifesten, eventueel in aparte bestanden):

```yaml
apiVersion: metallb.io/v1beta1
kind: IPAddressPool
metadata:
  name: lab-pool
  namespace: metallb-system
spec:
  addresses:
    - 192.168.10.240-192.168.10.250
```

```yaml
apiVersion: metallb.io/v1beta1
kind: L2Advertisement
metadata:
  name: lab-l2
  namespace: metallb-system
spec:
  ipAddressPools:
    - lab-pool
```

3. Maak een Service aan:

```bash
kubectl expose deployment web --port=80 --type=LoadBalancer
kubectl get svc web
```

Gebruikt kube-proxy de IPVS-modus, dan moet strictARP aan staan; zie de MetalLB-documentatie.

## Controle achteraf

- `kubectl get svc web` toont bij EXTERNAL-IP een adres uit de pool.
- Vanaf een andere machine in hetzelfde netwerk geeft `curl http://<extern-ip>` een antwoord.
- `kubectl get pods -n metallb-system` toont controller en speakers in `Running`.
- Het adresbereik botst niet met DHCP of vaste adressen.

---
id: virtualisatie-kubeadm-cluster-upgrade
title: Een Kubernetes-cluster upgraden met kubeadm
category: virtualisatie
subcategory: kubernetes
description: Beschrijft de upgradevolgorde van control plane, kubelet en worker nodes.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [kubeadm, Kubernetes, kubectl]
tags: [kubeadm, upgrade, kubelet, control-plane, drain, cordon]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Kubernetes | https://kubernetes.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je werkt een met kubeadm gebouwd cluster bij naar een nieuwe versie. De volgorde is vast: eerst de eerste control-plane node, dan de overige control-plane nodes, daarna de workers.

## Voorbereiding

- Lees de release notes van de doelversie.
- Upgrade maximaal één minor-versie tegelijk (bijvoorbeeld 1.30 naar 1.31, niet twee stappen in één keer).
- Maak een back-up van etcd en van `/etc/kubernetes`.
- Controleer dat alle nodes `Ready` zijn.

## Eerste control-plane node

Op Debian/Ubuntu met vastgezette pakketten (versienummers zijn placeholders):

```bash
sudo apt-mark unhold kubeadm
sudo apt-get update
sudo apt-get install -y kubeadm='<versie>-*'
sudo apt-mark hold kubeadm
kubeadm version
sudo kubeadm upgrade plan
sudo kubeadm upgrade apply v<versie>
```

Daarna kubelet en kubectl op die node:

```bash
kubectl drain <node> --ignore-daemonsets
sudo apt-mark unhold kubelet kubectl
sudo apt-get install -y kubelet='<versie>-*' kubectl='<versie>-*'
sudo apt-mark hold kubelet kubectl
sudo systemctl daemon-reload
sudo systemctl restart kubelet
kubectl uncordon <node>
```

## Overige control-plane nodes en workers

Installeer ook hier eerst de nieuwe kubeadm, maar gebruik een ander commando:

```bash
sudo kubeadm upgrade node
```

Doe vervolgens drain, kubelet en kubectl bijwerken, herstarten en uncordon zoals hierboven. Werk workers één voor één bij zodat de applicaties beschikbaar blijven. Draai `kubectl drain` vanaf een machine met kubectl, niet op de node zelf als daar geen toegang is.

## Aandachtspunten

| Punt | Reden |
|---|---|
| PodDisruptionBudgets controleren | Een drain kan anders blijven hangen |
| Pods met lokale opslag | Worden bij drain verwijderd en niet vanzelf teruggezet |
| kubelet mag niet nieuwer zijn dan de API-server | Versieverschil volgens het beleid van Kubernetes |

## Controle achteraf

- `kubectl get nodes` toont de nieuwe versie bij elke node en status `Ready`.
- `kubectl get pods -A` toont geen pods in `CrashLoopBackOff` of `Pending`.
- `kubeadm certs check-expiration` toont geldige certificaten.
- Applicaties reageren normaal.

---
id: virtualisatie-kubernetes-init-containers-sidecars
title: Init-containers en sidecar-containers in een Kubernetes-pod
category: virtualisatie
subcategory: kubernetes
description: Verklaart patronen met meerdere containers in één pod en hun opstartvolgorde.
kind: concept
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, kubectl]
tags: [kubernetes, init-container, sidecar, pod, opstartvolgorde, logging]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Kubernetes | https://kubernetes.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een pod mag meerdere containers bevatten die netwerk en volumes delen. Init-containers bereiden de omgeving voor. Sidecars draaien naast de hoofdapplicatie en nemen een hulptaak over, zoals logverzameling.

## Verschil

| Type | Draait wanneer | Eindigt |
|---|---|---|
| Init-container | Vóór de hoofdcontainers, één voor één in volgorde | Moet succesvol afronden |
| Gewone container | Gelijktijdig met andere containers | Blijft draaien |
| Sidecar | Naast de hoofdcontainer | Blijft draaien |

Als een init-container faalt, herstart Kubernetes die volgens het restartbeleid van de pod. De hoofdcontainers starten pas als alle init-containers klaar zijn.

## Voorbeeld met init-container

De pod wacht tot de database bereikbaar is:

```yaml
spec:
  initContainers:
    - name: wacht-op-db
      image: busybox
      command: ['sh', '-c', 'until nc -z db 5432; do sleep 2; done']
  containers:
    - name: app
      image: voorbeeld/app:1.0
```

## Voorbeeld met sidecar

Twee containers delen een `emptyDir`-volume. De app schrijft logs, de sidecar leest ze:

```yaml
spec:
  volumes:
    - name: logs
      emptyDir: {}
  containers:
    - name: app
      image: voorbeeld/app:1.0
      volumeMounts:
        - name: logs
          mountPath: /var/log/app
    - name: log-lezer
      image: busybox
      command: ['sh', '-c', 'tail -F /var/log/app/app.log']
      volumeMounts:
        - name: logs
          mountPath: /var/log/app
```

In recente Kubernetes-versies (beta vanaf 1.29, stabiel in latere versies) kun je een sidecar als init-container met `restartPolicy: Always` definiëren. Die start dan voor de hoofdcontainer, blijft draaien en stopt na de hoofdcontainer. Controleer of je clusterversie dit ondersteunt.

## Logs en status bekijken

```bash
kubectl get pod <pod>
kubectl logs <pod> -c wacht-op-db
kubectl logs <pod> -c log-lezer
kubectl describe pod <pod>
```

Een pod met status `Init:0/1` wacht nog op de eerste init-container.

## Controle achteraf

- De pod bereikt `Running` met alle containers `Ready` (bijvoorbeeld `2/2`).
- Init-containers staan als `Completed` in `kubectl describe pod`.
- De sidecar levert uitvoer via `kubectl logs -c`.

---
id: virtualisatie-k9s-terminal-clusterbeheer
title: Kubernetes-clusters verkennen en beheren met k9s
category: virtualisatie
subcategory: kubernetes
description: Introduceert de terminalinterface k9s voor snel inzicht in pods, logs en resources.
kind: reference
platform: Kubernetes
difficulty: beginner
tech: [k9s, Kubernetes, kubectl]
tags: [k9s, kubernetes, terminal, logs, pods, tui]
wp: [B1-K1-W3, B1-K3-W1]
status: general
source: k9s | https://k9scli.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

K9s is een terminalprogramma dat je kubeconfig gebruikt en clusterinhoud live toont. Je bladert door pods, bekijkt logs en opent een shell zonder telkens lange kubectl-commando's te typen.

## Installeren

Kies de pakketbeheerder van je systeem:

```bash
brew install k9s
```

```powershell
choco install k9s
scoop install k9s
```

Start daarna het programma met `k9s`. Het gebruikt de huidige context van `~/.kube/config`.

```bash
k9s
k9s -n web
k9s --context test-cluster
k9s --readonly
```

Met `--readonly` kun je niets wijzigen. Dat is handig bij een productiecluster.

## Veelgebruikte toetsen

| Toets | Actie |
|---|---|
| `:` | Commandomodus, bijvoorbeeld `:pods`, `:deploy`, `:ns`, `:svc` |
| `/` | Filter op tekst |
| `?` | Helpvenster met alle sneltoetsen |
| `Enter` | Open het geselecteerde onderdeel |
| `l` | Logs van de geselecteerde pod |
| `d` | Describe |
| `y` | Toon de YAML |
| `s` | Shell in de container |
| `Ctrl-d` | Verwijder de geselecteerde resource (met bevestiging) |
| `Esc` | Een stap terug |
| `:q` | Afsluiten |

## Werkwijze bij een storing

1. Typ `:pods` en filter met `/` op de applicatienaam.
2. Zoek pods met een afwijkende status zoals `CrashLoopBackOff`.
3. Druk op `d` voor de events en op `l` voor de logs.
4. Gebruik `s` om in de container te kijken als dat nodig is.

Pas op met verwijderen: `Ctrl-d` op een pod laat de Deployment een nieuwe maken, maar op een Deployment, PVC of namespace is het effect veel groter.

## Controle achteraf

- Het kopvenster toont de bedoelde context en cluster.
- `:ns` toont de verwachte namespaces.
- Je ziet de logs van een pod met `l`.
- Bij productie is `--readonly` gebruikt, tenzij wijzigen de bedoeling was.

---
id: virtualisatie-vdi-golden-image-optimaliseren
title: Golden image voor niet-persistente VDI-desktops voorbereiden en optimaliseren
category: virtualisatie
subcategory: vdi
description: Beschrijft hoe je een basisimage opschoont, optimaliseert en verzegelt voor VDI-pools.
kind: procedure
platform: Windows
difficulty: gevorderd
tech: [VDI, Windows, PowerShell]
tags: [vdi, golden-image, optimalisatie, snapshot, niet-persistent, windows]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: Microsoft | https://www.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij niet-persistente VDI worden alle desktops van één basisimage afgeleid en bij afmelden teruggezet. Een schoon, licht en goed gedocumenteerd image bepaalt de opstarttijd, het resourcegebruik en het beheergemak van de hele pool.

## Voorbereiding

- Gebruik een aparte image-VM met een recente snapshot als terugvalpunt.
- Houd een wijzigingslogboek bij: wat is geïnstalleerd, welke versie, wanneer.
- Volg voor de laatste stappen de documentatie van je VDI-leverancier. Sommige platformen vragen om sysprep of een specifieke agent-installatie, andere niet.

## Stappen

1. Installeer het besturingssysteem, de Windows-updates en alle bedrijfsapplicaties voor alle gebruikers (niet per gebruiker).
2. Verwijder overbodige onderdelen: voorgeïnstalleerde apps, hulpprogramma's van de hypervisor die niet nodig zijn en tijdelijke bestanden.
3. Pas optimalisaties toe met het hulpmiddel van de leverancier, zoals de VMware OS Optimization Tool of Citrix Optimizer. Deze schakelen onnodige services, geplande taken en visuele effecten uit.
4. Schakel taken uit die zinloos zijn op een pool die telkens wordt teruggezet, zoals defragmenteren en automatische updates tijdens de sessie. Updates voer je uit via een nieuwe imageversie.
5. Ruim componentopslag op:

```powershell
Dism /Online /Cleanup-Image /StartComponentCleanup
```

6. Installeer de VDI-agent en profielsoftware (bijvoorbeeld voor FSLogix) volgens de leveranciersvolgorde.
7. Maak de gebeurtenislogboeken leeg. Waarschuwing: dit wist de logs van de image-VM definitief.

```powershell
wevtutil el | ForEach-Object { wevtutil cl $_ }
```

8. Sluit de VM af, maak een snapshot met een duidelijke naam en versie, en gebruik die om de pool bij te werken.

## Aandachtspunten

| Punt | Reden |
|---|---|
| Test in een pilotpool | Fouten raken anders alle gebruikers |
| Gebruikersdata op profielshare | De desktop zelf wordt teruggezet |
| Houd vorige snapshots | Snel terugdraaien bij problemen |

## Controle achteraf

- Een testdesktop start binnen de verwachte tijd en de VDI-agent meldt zich correct.
- Applicaties starten zonder foutmeldingen en het profiel laadt correct.
- Na afmelden en opnieuw inloggen is de desktop weer schoon.
- De imageversie en snapshot staan in het logboek.
