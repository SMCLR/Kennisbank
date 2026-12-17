---
id: virt-k8s-topology-spread
title: Pods verdelen over nodes en zones met topology spread constraints
category: virtualisatie
subcategory: Kubernetes
description: Verklaart maxSkew en topologyKey zodat replica's gelijkmatig over het cluster worden gespreid.
kind: concept
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, kube-scheduler]
tags: [kubernetes, scheduling, topologyspreadconstraints, maxskew, zones, hoge-beschikbaarheid]
wp: [B1-K2-W1]
status: general
source: Kubernetes documentatie | https://kubernetes.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder extra regels plaatst de scheduler pods waar ruimte is. Alle replica's van een Deployment kunnen dan op één node of in één zone belanden, waardoor één storing de hele dienst raakt. Met `topologySpreadConstraints` bepaal je hoe gelijkmatig pods over nodes, zones of racks worden verdeeld.

## Belangrijkste velden

| Veld | Betekenis |
| --- | --- |
| `maxSkew` | Maximaal toegestaan verschil in aantal pods tussen de drukste en de minst drukke topologiedomeinen |
| `topologyKey` | Nodelabel dat de domeinen bepaalt, bijvoorbeeld `kubernetes.io/hostname` of `topology.kubernetes.io/zone` |
| `whenUnsatisfiable` | `DoNotSchedule` (harde eis) of `ScheduleAnyway` (voorkeur) |
| `labelSelector` | Welke pods meetellen bij het berekenen van de verdeling |

## Voorbeeld

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 6
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      topologySpreadConstraints:
        - maxSkew: 1
          topologyKey: topology.kubernetes.io/zone
          whenUnsatisfiable: DoNotSchedule
          labelSelector:
            matchLabels:
              app: web
        - maxSkew: 1
          topologyKey: kubernetes.io/hostname
          whenUnsatisfiable: ScheduleAnyway
          labelSelector:
            matchLabels:
              app: web
      containers:
        - name: web
          image: nginx:1.27
```

Met drie zones en zes replica's krijgt elke zone twee pods. De tweede regel spreidt binnen elke zone over nodes, maar blokkeert niets als dat niet lukt.

## Let op

- Het veld `labelSelector` moet de labels van de eigen pods bevatten, anders telt de scheduler de verkeerde pods.
- Met `DoNotSchedule` blijft een pod `Pending` als er geen geldige plaats is, bijvoorbeeld bij een zone zonder vrije capaciteit.
- De regels werken alleen bij het plaatsen. Na het verwijderen van pods of het toevoegen van nodes wordt niets automatisch herverdeeld; daarvoor bestaat de Descheduler als aparte component.
- De nodes moeten het gekozen label hebben. Controleer dit met `kubectl get nodes -L topology.kubernetes.io/zone`.

## Controle achteraf

```bash
kubectl get pods -l app=web -o wide
kubectl get nodes -L topology.kubernetes.io/zone
kubectl describe pod <podnaam>
```

Tel de pods per zone en controleer dat het verschil niet groter is dan `maxSkew`. Bij een pod in `Pending` toont `kubectl describe pod` onder Events de reden, bijvoorbeeld een melding over niet voldoende aan de spreidingsregel.

---
id: virt-kubectl-port-forward-proxy
title: Pods en Services bereiken vanaf je werkplek met kubectl port-forward en kubectl proxy
category: virtualisatie
subcategory: Kubernetes
description: Beschrijft hoe je tijdelijk en veilig bij interne diensten komt zonder ze extern te publiceren.
kind: command
platform: Kubernetes
difficulty: beginner
tech: [Kubernetes, kubectl]
tags: [kubernetes, kubectl, port-forward, proxy, debugging, toegang]
wp: [B1-K1-W2]
status: general
source: Kubernetes documentatie | https://kubernetes.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Diensten met type `ClusterIP` zijn alleen binnen het cluster bereikbaar. Voor tests of foutzoeken wil je er soms vanaf je eigen computer bij, zonder een LoadBalancer of Ingress aan te maken. `kubectl port-forward` en `kubectl proxy` maken hiervoor een tijdelijke tunnel via de API-server.

## kubectl port-forward

Het commando koppelt een lokale poort aan een poort van een pod of service.

```bash
# Lokale poort 8080 naar poort 80 van een pod
kubectl port-forward pod/web-5d8f7c9b6-abcde 8080:80 -n demo

# Via een service of deployment (kiest één pod)
kubectl port-forward svc/web 8080:80 -n demo
kubectl port-forward deployment/web 8080:80 -n demo

# Alleen op localhost luisteren (standaard) of op alle interfaces
kubectl port-forward svc/web 8080:80 --address 127.0.0.1
```

Test daarna in een tweede venster met `curl http://127.0.0.1:8080/`. Het commando blijft draaien tot je het afbreekt met Ctrl+C. Bij een service wordt één achterliggende pod gekozen; de verbinding volgt een herstart van die pod niet.

## kubectl proxy

Dit commando opent een lokale poort naar de Kubernetes API zelf, waarlangs je ook services bereikt.

```bash
kubectl proxy --port=8001
curl http://127.0.0.1:8001/api/v1/namespaces/demo/services/web:80/proxy/
```

## Rechten en veiligheid

- Voor `port-forward` heb je RBAC-rechten nodig op `pods/portforward` (werkwoord `create`).
- Gebruik geen `--address 0.0.0.0` op een gedeelde computer: iedereen in het netwerk komt dan via jouw rechten bij de dienst.
- Beide commando's zijn bedoeld voor beheer en tests, niet voor productieverkeer.

## Controle achteraf

Controleer dat de tunnel werkt met `curl` en dat de poort alleen lokaal luistert (`netstat -an` of `ss -ltn` op Linux). Stop daarna het commando en bevestig dat de poort niet meer bereikbaar is. Zie je `unable to listen on port`, dan gebruikt een ander proces de lokale poort; kies dan een ander lokaal poortnummer.

---
id: virt-k8s-volumesnapshots-csi
title: VolumeSnapshots en CSI-drivers in Kubernetes
category: virtualisatie
subcategory: Kubernetes
description: Legt uit hoe CSI-drivers opslag koppelen en hoe je snapshots van een PVC maakt en terugzet.
kind: procedure
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, CSI]
tags: [kubernetes, csi, volumesnapshot, pvc, storageclass, back-up, herstel]
wp: [B1-K2-W2]
status: general
source: Kubernetes documentatie | https://kubernetes.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het Container Storage Interface (CSI) is de standaard waarmee Kubernetes met opslagsystemen praat. Een CSI-driver maakt volumes aan, koppelt ze aan nodes en kan, als de storage dat ondersteunt, snapshots maken. Met een `VolumeSnapshot` leg je de toestand van een PVC vast en maak je er later een nieuw volume van.

## Onderdelen

| Object | Rol |
| --- | --- |
| CSI-driver | Praat met de opslag; staat in `StorageClass` onder `provisioner` |
| `VolumeSnapshotClass` | Beschrijft welke driver snapshots maakt en wat er met de snapshot gebeurt bij verwijderen (`deletionPolicy`) |
| `VolumeSnapshot` | Aanvraag voor een snapshot van een PVC, in een namespace |
| `VolumeSnapshotContent` | De werkelijke snapshot op de storage, clusterbreed |

De snapshot-CRD's en de snapshot-controller zijn geen onderdeel van een kale Kubernetes-installatie. Veel beheerde clusters leveren ze mee; anders installeer je ze apart. Controleer dit met `kubectl get crd | grep snapshot`.

## Snapshot maken

```yaml
apiVersion: snapshot.storage.k8s.io/v1
kind: VolumeSnapshot
metadata:
  name: db-snap-1
  namespace: demo
spec:
  volumeSnapshotClassName: csi-snapclass
  source:
    persistentVolumeClaimName: db-data
```

## Terugzetten naar een nieuwe PVC

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: db-data-restore
  namespace: demo
spec:
  storageClassName: csi-fast
  dataSource:
    name: db-snap-1
    kind: VolumeSnapshot
    apiGroup: snapshot.storage.k8s.io
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 10Gi
```

De nieuwe PVC mag niet kleiner zijn dan het oorspronkelijke volume en moet dezelfde driver gebruiken.

## Let op

Een snapshot is meestal crashconsistent. Voor een database leg je eerst de schrijfacties stil of gebruik je een applicatiespecifieke back-up. Een snapshot op dezelfde storage is geen echte back-up bij uitval van het systeem.

## Controle achteraf

```bash
kubectl get volumesnapshot -n demo
kubectl get volumesnapshotcontent
kubectl get pvc db-data-restore -n demo
```

De kolom `READYTOUSE` van de snapshot moet `true` zijn. Mount de herstelde PVC in een testpod en controleer de gegevens voordat je iets vervangt.

---
id: virt-k8s-vpa
title: Vertical Pod Autoscaler: requests automatisch laten aanpassen
category: virtualisatie
subcategory: Kubernetes
description: Beschrijft de modi van de VPA en hoe die aanbevelingen voor CPU en geheugen doet of toepast.
kind: concept
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, VPA]
tags: [kubernetes, vpa, autoscaling, requests, limits, resources, rightsizing]
wp: [B1-K2-W2]
status: general
source: Kubernetes autoscaler-project | https://github.com/kubernetes/autoscaler | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Te hoge `requests` verspillen capaciteit, te lage veroorzaken throttling of OOM-kills. De Vertical Pod Autoscaler (VPA) kijkt naar het werkelijke verbruik en adviseert passende waarden voor CPU en geheugen, of past ze zelf aan. De VPA is geen onderdeel van Kubernetes zelf: je installeert hem apart vanuit het autoscaler-project en hij heeft de Metrics Server nodig.

## Componenten

| Component | Taak |
| --- | --- |
| Recommender | Berekent aanbevelingen uit historisch en actueel verbruik |
| Updater | Verwijdert pods waarvan de requests te ver afwijken, zodat ze opnieuw worden aangemaakt |
| Admission controller | Zet de aanbevolen waarden in nieuwe pods |

## Modi (`updatePolicy.updateMode`)

| Modus | Gedrag |
| --- | --- |
| `Off` | Alleen aanbevelingen, niets wordt aangepast |
| `Initial` | Waarden worden alleen bij het aanmaken van een pod gezet |
| `Recreate` | Pods worden herstart om nieuwe waarden toe te passen |
| `Auto` | Op dit moment gelijk aan `Recreate`; kan in nieuwere versies in-place aanpassen gebruiken |

## Voorbeeld

```yaml
apiVersion: autoscaling.k8s.io/v1
kind: VerticalPodAutoscaler
metadata:
  name: web-vpa
  namespace: demo
spec:
  targetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: web
  updatePolicy:
    updateMode: "Off"
  resourcePolicy:
    containerPolicies:
      - containerName: "*"
        minAllowed:
          cpu: 50m
          memory: 64Mi
        maxAllowed:
          cpu: "2"
          memory: 2Gi
```

Begin met `Off`: zo zie je eerst of de aanbevelingen redelijk zijn.

## Beperkingen

- Gebruik de VPA niet samen met een HPA op dezelfde resource (CPU of geheugen) van dezelfde workload.
- Met `Recreate` en `Auto` herstarten pods; zorg voor meerdere replica's en een PodDisruptionBudget.
- Een aanbeveling heeft enkele dagen verbruik nodig om betrouwbaar te worden.

## Controle achteraf

```bash
kubectl describe vpa web-vpa -n demo
```

Onder Recommendation staan Lower Bound, Target en Upper Bound per container. Vergelijk Target met de huidige requests uit `kubectl get deployment web -o yaml` en pas ze handmatig aan of schakel een actievere modus in.

---
id: virt-k8s-cluster-autoscaler-karpenter
title: Cluster Autoscaler en Karpenter: nodes automatisch bijschalen
category: virtualisatie
subcategory: Kubernetes
description: Verklaart hoe een cluster nodes toevoegt of verwijdert op basis van wachtende pods.
kind: concept
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, Cluster Autoscaler, Karpenter]
tags: [kubernetes, cluster-autoscaler, karpenter, nodes, autoscaling, capaciteit]
wp: [B1-K2-W2]
status: general
source: Kubernetes autoscaler-project | https://github.com/kubernetes/autoscaler | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De HPA schaalt pods, maar als er geen node meer ruimte heeft blijven nieuwe pods in `Pending`. Een node-autoscaler voegt dan nodes toe en verwijdert nodes die niet nodig zijn. Dit werkt alleen op infrastructuur met een API om machines aan te maken, zoals een cloudprovider; op een kale server of in een lab zonder zo'n koppeling is er niets om bij te schalen.

## Twee benaderingen

| Kenmerk | Cluster Autoscaler | Karpenter |
| --- | --- | --- |
| Werkt met | Vooraf gedefinieerde node-groepen (bijvoorbeeld autoscaling groups) | Directe aanvraag van passende machines bij de provider |
| Kiest machinetype | Per node-groep vast | Op basis van de requests van de wachtende pods |
| Configuratie | Min en max per node-groep, vlaggen op de controller | `NodePool` en een provider-specifieke nodeklasse |
| Ondersteuning | Veel providers | Vooral AWS, daarnaast enkele andere providers |

## Bijschalen

De Cluster Autoscaler kijkt naar pods met de status `Pending` omdat er geen node past. Hij simuleert of een nieuwe node uit een node-groep zou helpen en verhoogt dan de gewenste grootte van die groep. Pods die door selectoren of taints nergens passen, lossen dit niet op.

## Afschalen

Een node wordt overwogen voor verwijdering als het gebruik lang genoeg laag is (standaard na ongeveer tien minuten) en de pods elders passen. Pods kun je beschermen:

```yaml
metadata:
  annotations:
    cluster-autoscaler.kubernetes.io/safe-to-evict: "false"
```

Pods zonder controller, met lokale opslag of met een strikt PodDisruptionBudget kunnen een node vasthouden.

## Praktische regels

- Vul altijd realistische `requests` in; beide systemen rekenen daarmee.
- Stel een bovengrens in om onverwachte kosten te voorkomen.
- Gebruik PodDisruptionBudgets zodat het afschalen de dienst niet onderbreekt.

## Controle achteraf

```bash
kubectl get nodes
kubectl get pods -A --field-selector=status.phase=Pending
kubectl -n kube-system logs deployment/cluster-autoscaler
```

Maak een testdeployment met meer replica's dan het cluster aankan en controleer dat er nodes bijkomen. Verwijder de deployment en controleer dat de extra nodes na de wachttijd verdwijnen. Bij Karpenter lees je de logs van de Karpenter-controller en bekijk je `kubectl get nodeclaims`.

---
id: virt-k8s-static-pods
title: Static pods en de manifestmap van de kubelet
category: virtualisatie
subcategory: Kubernetes
description: Laat zien hoe control-plane-componenten als static pods draaien en hoe je ze bekijkt en aanpast.
kind: concept
platform: Kubernetes (kubeadm)
difficulty: gevorderd
tech: [Kubernetes, kubelet, kubeadm]
tags: [kubernetes, static-pods, kubelet, kubeadm, control-plane, manifests]
wp: [B1-K2-W1]
status: general
source: Kubernetes documentatie | https://kubernetes.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een static pod wordt rechtstreeks door de kubelet op één node beheerd, zonder tussenkomst van de scheduler of controllers. In een met kubeadm gebouwd cluster draaien de control-plane-componenten zo. Dat lost het kip-en-eiprobleem op: de API-server kan niet door Kubernetes worden gestart als Kubernetes zelf nog niet draait.

## Hoe het werkt

De kubelet bekijkt een map met manifestbestanden en start voor elk bestand een pod. Verdwijnt het bestand, dan stopt de pod. Bij een crash start de kubelet de pod opnieuw. De kubelet maakt in de API een spiegelpod aan, zodat je de pod met `kubectl get pods` ziet. De naam krijgt de nodenaam als achtervoegsel, bijvoorbeeld `kube-apiserver-cp1`. Die spiegelpod is alleen-lezen: verwijderen via kubectl stopt de echte pod niet.

## Locatie en inhoud

De map staat in de kubelet-configuratie als `staticPodPath`. Bij kubeadm is dat:

```bash
grep staticPodPath /var/lib/kubelet/config.yaml
ls /etc/kubernetes/manifests
```

Je ziet daar normaal `etcd.yaml`, `kube-apiserver.yaml`, `kube-controller-manager.yaml` en `kube-scheduler.yaml`.

## Een eigen static pod toevoegen

Zet een gewoon podmanifest in de map:

```bash
sudo tee /etc/kubernetes/manifests/demo-static.yaml > /dev/null <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: demo-static
spec:
  containers:
    - name: nginx
      image: nginx:1.27
EOF
```

Static pods kunnen geen ConfigMaps, Secrets of ServiceAccounts gebruiken en horen niet bij een Deployment.

## Een controlplane-component aanpassen

Wijzig het bestand in de manifestmap (bijvoorbeeld een vlag van de API-server). De kubelet ziet de wijziging en herstart de pod. Maak eerst een kopie buiten de manifestmap; een fout in de YAML of een foute vlag kan de API-server uitschakelen en dan werkt `kubectl` niet meer.

## Controle achteraf

```bash
kubectl get pods -n kube-system -o wide
sudo crictl ps
journalctl -u kubelet --since "10 minutes ago"
```

Controleer dat de pod draait en dat `kubectl get nodes` weer antwoord geeft. Haal je demo-bestand weg, dan moet de pod na enkele seconden verdwenen zijn.

---
id: virt-kubeadm-join-nodes
title: Nodes toevoegen aan een kubeadm-cluster met join-tokens en certificate keys
category: virtualisatie
subcategory: Kubernetes
description: Beschrijft hoe je een nieuwe worker of control-plane-node veilig aan een bestaand cluster koppelt.
kind: procedure
platform: Kubernetes (kubeadm)
difficulty: gevorderd
tech: [Kubernetes, kubeadm]
tags: [kubernetes, kubeadm, join, token, certificate-key, worker, control-plane]
wp: [B1-K2-W1]
status: general
source: Kubernetes documentatie | https://kubernetes.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een kubeadm-cluster voeg je nodes toe met `kubeadm join`. Daarvoor heeft de nieuwe node een token nodig om zich te authenticeren en de hash van het CA-certificaat om de API-server te vertrouwen. Voor een extra control-plane-node komt er een certificate key bij.

## Voorwaarden

De nieuwe node heeft een containerruntime, `kubelet`, `kubeadm` en dezelfde Kubernetes-minorversie als het cluster. Swap staat uit (tenzij bewust anders ingesteld) en poort 6443 van de API-server is vanaf de nieuwe node bereikbaar.

## Worker toevoegen

Op een control-plane-node maak je een nieuw token en het volledige joincommando:

```bash
kubeadm token create --print-join-command
```

De uitvoer lijkt hierop; voer dit uit als root op de nieuwe node:

```bash
kubeadm join <api-server>:6443 --token <token> \
  --discovery-token-ca-cert-hash sha256:<hash>
```

Tokens zijn standaard 24 uur geldig. Overzicht en opruimen:

```bash
kubeadm token list
kubeadm token delete <token>
```

Mis je de CA-hash, dan bereken je die op de control-plane-node:

```bash
openssl x509 -pubkey -in /etc/kubernetes/pki/ca.crt \
  | openssl rsa -pubin -outform der 2>/dev/null \
  | openssl dgst -sha256 -hex | sed 's/^.* //'
```

## Control-plane-node toevoegen

Upload eerst de clustercertificaten versleuteld naar het cluster:

```bash
sudo kubeadm init phase upload-certs --upload-certs
```

Het commando toont een certificate key. Die is twee uur geldig en bij een nieuwe aanvraag krijg je een nieuwe. Gebruik hem op de nieuwe node:

```bash
kubeadm join <api-server>:6443 --token <token> \
  --discovery-token-ca-cert-hash sha256:<hash> \
  --control-plane --certificate-key <certificate-key>
```

Bij een cluster met meerdere control-plane-nodes moet `controlPlaneEndpoint` een stabiel adres zijn, zoals een load balancer.

## Veiligheid

Behandel token en certificate key als geheimen: wie ze heeft kan binnen de geldigheidsduur een node aanmelden. Laat ze niet in scripts of tickets staan en gebruik korte geldigheid (`--ttl`).

## Controle achteraf

```bash
kubectl get nodes -o wide
kubectl get pods -n kube-system -o wide
```

De nieuwe node moet na enkele minuten de status `Ready` krijgen. Blijft hij `NotReady`, bekijk dan `journalctl -u kubelet` op de node en controleer of de netwerkplugin (CNI) op de node draait.

---
id: virt-k8s-volumetypen
title: Kubernetes-volumetypen: emptyDir, hostPath, configMap en projected volumes
category: virtualisatie
subcategory: Kubernetes
description: Vergelijkt tijdelijke en node-gebonden volumetypen en wanneer je welke gebruikt.
kind: reference
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes]
tags: [kubernetes, volumes, emptydir, hostpath, configmap, projected, secret]
wp: [B1-K2-W2]
status: general
source: Kubernetes documentatie | https://kubernetes.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Niet elk volume is persistent opslag via een PVC. Veel pods gebruiken volumes voor tijdelijke ruimte of om configuratie in het bestandssysteem aan te bieden. Dit overzicht vergelijkt de vier meest gebruikte typen.

## Vergelijking

| Type | Levensduur | Typisch gebruik | Let op |
| --- | --- | --- | --- |
| `emptyDir` | Zolang de pod op de node draait | Scratch-ruimte, cache, delen tussen containers in één pod | Data verdwijnt bij verwijderen van de pod |
| `hostPath` | Blijft op de node bestaan | Toegang tot node-bestanden door agents (logs, socket) | Gebonden aan één node, beveiligingsrisico |
| `configMap` | Volgt het ConfigMap-object | Configuratiebestanden | Alleen-lezen aangeboden, grootte beperkt |
| `projected` | Volgt de bronnen | Meerdere bronnen in één map | Bronnen: configMap, secret, downwardAPI, serviceAccountToken |

## Voorbeeld

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: volumes-demo
spec:
  containers:
    - name: app
      image: busybox:1.36
      command: ["sleep", "3600"]
      volumeMounts:
        - name: scratch
          mountPath: /scratch
        - name: config
          mountPath: /etc/app
          readOnly: true
        - name: gecombineerd
          mountPath: /etc/combined
          readOnly: true
  volumes:
    - name: scratch
      emptyDir:
        sizeLimit: 500Mi
    - name: config
      configMap:
        name: app-config
    - name: gecombineerd
      projected:
        sources:
          - configMap:
              name: app-config
          - secret:
              name: app-secret
```

Met `emptyDir: { medium: Memory }` staat de inhoud in RAM (tmpfs); dat telt mee voor het geheugengebruik van de pod.

## Keuzes

- Wil je gegevens bewaren na het verwijderen van de pod, gebruik dan een PVC en geen `emptyDir`.
- Gebruik `hostPath` alleen als het echt moet. Een pod met schrijfrechten op de node kan daarmee de node beschadigen. Zet `readOnly: true` en kies een smal pad. Pod Security Standards beperken `hostPath` vaak.
- ConfigMap-volumes worden na een wijziging na korte tijd bijgewerkt, behalve bij gebruik van `subPath`; dan blijft de oude inhoud staan.

## Controle achteraf

```bash
kubectl exec volumes-demo -- ls /scratch /etc/app /etc/combined
kubectl describe pod volumes-demo
```

Controleer onder Volumes dat de typen kloppen en dat de bestanden aanwezig zijn. Verwijder de pod en maak hem opnieuw: de inhoud van `/scratch` moet leeg zijn.

---
id: virt-k8s-deprecated-apis
title: Verouderde Kubernetes-API's opsporen vóór een upgrade met kubent en Pluto
category: virtualisatie
subcategory: Kubernetes
description: Laat zien hoe je manifesten en Helm-releases controleert op apiVersions die in een nieuwe versie verdwijnen.
kind: procedure
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, kubent, Pluto, Helm]
tags: [kubernetes, upgrade, deprecated, apiversion, kubent, pluto, helm]
wp: [B1-K3-W1]
status: general
source: Pluto | https://pluto.docs.fairwinds.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Kubernetes verwijdert oude API-versies na een aankondigingsperiode. Een manifest met bijvoorbeeld `apiVersion: policy/v1beta1` voor PodSecurityPolicy of `extensions/v1beta1` voor Ingress werkt na een upgrade niet meer. Door dit vooraf te zoeken voorkom je mislukte deployments en kapotte Helm-releases. Twee veelgebruikte hulpmiddelen zijn `kubent` (kube-no-trouble) en Pluto.

## Wanneer gebruik je wat

| Hulpmiddel | Sterk in |
| --- | --- |
| `kubent` | Snel het draaiende cluster scannen, ook Helm-releases |
| Pluto | Bestanden in een map of Git-repository controleren, Helm-releases en clusterobjecten |

## kubent op het cluster

Met een werkende kubeconfig:

```bash
kubent
```

De uitvoer toont per object de apiVersion, de versie waarin die verdwijnt en de aanbevolen vervanger.

## Pluto

```bash
# Manifesten in een map
pluto detect-files -d ./manifests

# Helm-releases in het cluster
pluto detect-helm -o wide

# Alle objecten in het cluster
pluto detect-all-in-cluster -o wide

# Controleren tegen een doelversie
pluto detect-files -d ./manifests --target-versions k8s=v1.32.0
```

Pas de doelversie aan naar de versie waar je naartoe wilt. Pluto geeft een afwijkende exitcode als er verouderde API's zijn, wat handig is in een CI-pijplijn.

## Aandachtspunten

- Een scan van het cluster ziet alleen wat nu bestaat. Controleer ook Helm-charts, CI-templates en operators die later objecten aanmaken.
- Een object dat door de API-server als `v1` wordt opgeslagen kan toch in je Git-repository nog een oude versie hebben. Pas de bron aan, niet alleen het cluster.
- Werk Helm-charts bij naar een versie die de nieuwe API gebruikt; bij een Helm-release met een verwijderde API kan `helm upgrade` falen. Raadpleeg de Helm-documentatie over het mapkubeapi-plugin voor herstel.
- Lees ook de officiële lijst Deprecated API Migration Guide op kubernetes.io.

## Controle achteraf

Pas de manifesten aan, voer de scan opnieuw uit en controleer dat er geen meldingen meer zijn. Test daarna de gewijzigde manifesten op een testcluster van de doelversie met:

```bash
kubectl apply --dry-run=server -f ./manifests
```

---
id: virt-talos-linux
title: Talos Linux: een onveranderlijk besturingssysteem voor Kubernetes-nodes
category: virtualisatie
subcategory: Kubernetes
description: Beschrijft het API-gestuurde beheer zonder SSH van Talos en hoe je er een cluster mee opbouwt.
kind: concept
platform: Talos Linux
difficulty: gevorderd
tech: [Talos Linux, talosctl, Kubernetes]
tags: [talos, kubernetes, immutable, talosctl, api, zonder-ssh, besturingssysteem]
wp: [B1-K2-W1]
status: general
source: Talos Linux | https://www.talos.dev/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Talos Linux is een minimaal besturingssysteem dat alleen bedoeld is om Kubernetes te draaien. Het bestandssysteem is onveranderlijk, er is geen shell en geen SSH. Alle beheer verloopt via een gRPC-API met het hulpprogramma `talosctl`, gebaseerd op een machineconfiguratie in YAML. Dat verkleint het aanvalsoppervlak en maakt nodes herhaalbaar.

## Werkwijze in vergelijking

| Aspect | Klassieke Linux-node | Talos |
| --- | --- | --- |
| Beheer | SSH, pakketbeheer, scripts | `talosctl` en configuratie via API |
| Wijzigingen | Aanpassen op de node | Nieuwe configuratie toepassen of imagewijziging |
| Updates | Pakketten bijwerken | Het hele systeemimage upgraden |
| Configuratiedrift | Mogelijk | Beperkt door onveranderlijkheid |

## Cluster opbouwen

De stappen hieronder zijn de globale volgorde. Kies de exacte opties en versies uit de actuele documentatie.

```bash
# 1. Configuratiebestanden genereren
talosctl gen config mijncluster https://<controlplane-ip>:6443

# 2. Configuratie toepassen op een node die net vanaf de installatiemedia is gestart
talosctl apply-config --insecure --nodes <controlplane-ip> --file controlplane.yaml
talosctl apply-config --insecure --nodes <worker-ip> --file worker.yaml

# 3. Eenmalig de etcd van het cluster initialiseren
talosctl bootstrap --nodes <controlplane-ip> --endpoints <controlplane-ip> \
  --talosconfig ./talosconfig

# 4. Kubeconfig ophalen
talosctl kubeconfig --nodes <controlplane-ip> --endpoints <controlplane-ip> \
  --talosconfig ./talosconfig
```

`bootstrap` voer je maar één keer uit, op één control-plane-node. Het gegenereerde `talosconfig` bevat de sleutels voor beheer en `controlplane.yaml` bevat geheimen; bewaar ze veilig en niet in een openbare repository.

## Dagelijks gebruik

```bash
talosctl --talosconfig ./talosconfig --nodes <ip> dmesg
talosctl --talosconfig ./talosconfig --nodes <ip> services
talosctl --talosconfig ./talosconfig --nodes <ip> upgrade --image <installer-image>
```

Omdat er geen shell is, voer je foutzoeken uit met deze commando's en met `kubectl`.

## Controle achteraf

```bash
talosctl --talosconfig ./talosconfig --nodes <controlplane-ip> health
kubectl get nodes -o wide
```

Alle nodes moeten `Ready` zijn en `talosctl health` moet zonder fouten eindigen. Controleer ook dat poort 22 niet openstaat: Talos biedt geen SSH.
