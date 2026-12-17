---
id: virt-k8s-cni-cilium-calico-flannel-keuze
title: Kubernetes CNI-plugins vergelijken met Flannel, Calico en Cilium
category: virtualisatie
subcategory: Kubernetes
description: Vergelijking van Flannel, Calico en Cilium als Kubernetes CNI-plugin, inclusief dataplane-architectuur, NetworkPolicy-ondersteuning en eBPF kube-proxy replacement.
kind: concept
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, Cilium, Calico, Linux]
tags: [kubernetes, cni, cilium, calico, flannel, ebpf, vxlan, bgp, networkpolicy, kube-proxy]
wp: [B1-K2-W1, P2-K1-W1]
related: [kubernetes-basisbegrippen-pods-services, kubernetes-networkpolicy-pod-isolatie, virt-k8s-metallb-bare-metal-loadbalancer, virt-k8s-service-mesh-istio-linkerd-mtls]
status: practice
errorcodes: []
source: Cilium Documentation | https://docs.cilium.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een onderbouwde keuze maken tussen Flannel, Calico en Cilium als *Container Network Interface* (CNI) voor een Kubernetes-cluster. De CNI bepaalt hoe pods IP-adressen krijgen, hoe verkeer tussen nodes wordt gerouteerd en of geavanceerde functies zoals `NetworkPolicy`, encryptie en eBPF-versnelling beschikbaar zijn.

## Architectuur en kernbegrippen

Kubernetes schrijft voor dat elke pod een uniek routable IP-adres krijgt en zonder NAT met andere pods kan communiceren. De CNI-plugin implementeert deze netwerklaag via een overlay-netwerk (zoals VXLAN of Geneve) of via directe routering (zoals BGP).

- **Flannel** biedt een lichte VXLAN- of host-gw-overlay voor pod-connectiviteit, maar handhaaft zelf geen `NetworkPolicy`-regels.
- **Calico** gebruikt standaard L3-routering (BGP of IP-in-IP/VXLAN), ondersteunt uitgebreide L3/L4- en GlobalNetworkPolicies en biedt naast iptables ook een eBPF-dataplane.
- **Cilium** draait volledig op eBPF in de Linux-kernel, kan `kube-proxy` volledig vervangen (*kube-proxy replacement*) en biedt L7-aware policies, transparante WireGuard-encryptie en diepe flow-observability via Hubble.

| Eigenschap | Flannel | Calico | Cilium |
| --- | --- | --- | --- |
| Standaard dataplane | VXLAN / host-gw | iptables / eBPF (optioneel) | Volledig eBPF |
| `NetworkPolicy` (L3/L4) | Nee (niet ondersteund) | Ja (inclusief Global Policies) | Ja (L3/L4 én L7 HTTP/gRPC/DNS) |
| Routeringsopties | Overlay (VXLAN), host-gw | BGP, VXLAN, IP-in-IP | Native routing, VXLAN, Geneve, BGP |
| `kube-proxy` replacement | Nee | Optioneel (in eBPF-modus) | Ja (standaard kernfunctie) |
| Observability | Basis (node-level) | Calico Whisker / Flow logs | Hubble UI, CLI en Prometheus metrics |
| Typisch gebruiksdoel | Eenvoudige labs / dev-clusters | Enterprise clusters met BGP/policies | High-scale productie, zero-trust en observability |

## Configuratie en commando's

Controleer welke CNI-plugin momenteel actief is op een Kubernetes-cluster en inspecteer de CNI-configuratie op een node:

```bash safe
kubectl get pods -n kube-system -o wide
ls -la /etc/cni/net.d/
cat /etc/cni/net.d/05-cilium.conflist
```

Cilium installeren met `kube-proxy` replacement ingeschakeld via de officiële Helm-chart (op een cluster dat zonder `kube-proxy` is geïnitialiseerd):

```bash change admin
helm repo add cilium https://helm.cilium.io/
helm repo update
helm install cilium cilium/cilium --version 1.16.4 \
  --namespace kube-system \
  --set kubeProxyReplacement=true \
  --set k8sServiceHost=192.168.10.10 \
  --set k8sServicePort=6443 \
  --set hubble.relay.enabled=true \
  --set hubble.ui.enabled=true
```

Inspecteer na installatie de Cilium-status en verifieer dat `kube-proxy` replacement actief is:

```bash safe
cilium status --wait
kubectl -n kube-system exec ds/cilium -- cilium-dbg status | grep -E "KubeProxyReplacement|Cluster health"
```

## Voorbeeld

Uitvoer van `cilium status` op een gezond 3-node cluster met eBPF-dataplane en Hubble:

```text output
    /¯¯\
 /¯¯\__/¯¯\    Cilium:             OK
 \__/¯¯\__/    Operator:           OK
 /¯¯\__/¯¯\    Envoy DaemonSet:    OK
 \__/¯¯\__/    Hubble Relay:       OK
    \__/       ClusterMesh:        disabled

DaemonSet              cilium                   Desired: 3, Ready: 3/3, Available: 3/3
DaemonSet              cilium-envoy             Desired: 3, Ready: 3/3, Available: 3/3
Deployment             cilium-operator          Desired: 2, Ready: 2/2, Available: 2/2
Deployment             hubble-relay             Desired: 1, Ready: 1/1, Available: 1/1
Deployment             hubble-ui                Desired: 1, Ready: 1/1, Available: 1/1
```

## Veelvoorkomende fouten

- **NetworkPolicy aanmaken op een Flannel-cluster**: Kubernetes accepteert het YAML-manifest zonder foutmelding, maar Flannel negeert alle `NetworkPolicy`-objecten stilzwijgend. Gebruik Calico of Cilium zodra microsegmentatie vereist is.
- **Overlappende pod-CIDR met het fysieke LAN**: Als de pod-CIDR (bijvoorbeeld `10.244.0.0/16`) overlapt met bedrijfsnetwerken of VPN-ranges, ontstaan onvoorspelbare routeringsfouten. Kies altijd een strikt gereserveerde RFC1918-range.
- **Oude CNI-bestanden laten staan bij wisselen van plugin**: Achtergebleven `.conf`- of `.conflist`-bestanden in `/etc/cni/net.d/` zorgen dat kubelet de verkeerde plugin laadt. Ruim `/etc/cni/net.d/` op en herstart nodes bij een CNI-migratie.
- **Te oude Linux-kernel bij Cilium eBPF**: Geavanceerde eBPF-functies zoals socket-level loadbalancing vereisen een moderne kernel (minimaal 5.10+). Controleer altijd de kernelversie op alle worker-nodes vóór installatie.

## Controle achteraf

- Alle nodes staan in `kubectl get nodes` op status `Ready` en pods in `kube-system` draaien zonder herstarts.
- `cilium connectivity test` (of een eigen pod-naar-pod `curl`/DNS-test over twee verschillende nodes) slaagt volledig.
- Een test-`NetworkPolicy` met default-deny blokkeert daadwerkelijk verkeer tussen twee testpods in dezelfde namespace.

---
id: virt-k8s-metallb-bare-metal-loadbalancer
title: Bare-metal Kubernetes LoadBalancer-services aanbieden met MetalLB
category: virtualisatie
subcategory: Kubernetes
description: Externe IP-adressen automatisch toewijzen aan Kubernetes Service type LoadBalancer op bare-metal en on-premises clusters met MetalLB in L2- of BGP-modus.
kind: procedure
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, MetalLB, BGP]
tags: [kubernetes, metallb, loadbalancer, bare-metal, bgp, arp, l2-advertisement, ingress, networking]
wp: [B1-K2-W2, P2-K1-W2]
related: [kubernetes-basisbegrippen-pods-services, virtualisatie-kubernetes-ingress-nginx-routing-basis, virt-k8s-cni-cilium-calico-flannel-keuze]
status: practice
errorcodes: []
source: MetalLB Documentation | https://metallb.universe.tf/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een on-premises of bare-metal Kubernetes-cluster (zonder cloudprovider zoals AWS of Azure) blijven services van het type `LoadBalancer` standaard hangen in de status `<pending>`. Met MetalLB wijs je automatisch echte IP-adressen uit je eigen netwerk toe aan `LoadBalancer`-services via Layer 2 (ARP/NDP) of BGP.

## Architectuur en kernbegrippen

MetalLB bestaat uit twee componenten: een **controller** (Deployment) die IP-adressen uit een `IPAddressPool` toekent aan services, en een **speaker** (DaemonSet op elke node) die het toegewezen IP-adres kenbaar maakt aan het externe netwerk.

- **Layer 2 (L2) modus**: Eén node per service beantwoordt ARP-verzoeken (IPv4) of NDP-verzoeken (IPv6) voor het externe VIP. Dit werkt op elk standaard VLAN zonder routerconfiguratie, maar al het inkomende verkeer voor dat IP passeert eerst één node (failover duurt enkele seconden).
- **BGP-modus**: Elke node zet een BGP-sessie op met je Top-of-Rack router of firewall en adverteert het service-IP via `/32`-routes. Met ECMP (*Equal-Cost Multi-Path*) verdeelt de router verkeer direct over meerdere nodes.

| Kenmerk | Layer 2 (ARP/NDP) | BGP-modus |
| --- | --- | --- |
| Netwerkvereisten | Standaard L2-subnet, geen routerwijziging | Router/firewall met BGP- en ECMP-ondersteuning |
| Verkeersspreiding | Eén actieve leader-node per VIP | Echte multi-node loadbalancing via ECMP |
| Failover-snelheid | Enkele seconden (gratuitous ARP) | Sub-seconde tot enkele seconden (BFD/BGP timers) |
| Bereikbaarheid | Alleen binnen hetzelfde L2-domein / gerouteerd subnet | Over meerdere subnets en routers heen |
| Complexiteit | Laag (ideaal voor homelab en MKB) | Gemiddeld tot hoog (productie-datacenters) |

## Configuratie en commando's

Controleer eerst of `strictARP` aan staat wanneer `kube-proxy` in IPVS-modus draait, en installeer MetalLB via het officiële manifest:

```bash safe
kubectl get configmap kube-proxy -n kube-system -o yaml | grep -E "mode:|strictARP:"
```

```bash change admin
kubectl apply -f https://raw.githubusercontent.com/metallb/metallb/v0.14.8/config/manifests/metallb-native.yaml
kubectl wait --namespace metallb-system \
  --for=condition=ready pod \
  --selector=app=metallb \
  --timeout=90s
```

Definieer een `IPAddressPool` buiten de DHCP-range van je netwerk (`metallb-pool.yaml`):

```yaml
apiVersion: metallb.io/v1beta1
kind: IPAddressPool
metadata:
  name: lan-pool
  namespace: metallb-system
spec:
  addresses:
  - 192.168.10.220-192.168.10.240
```

Koppel deze pool aan een `L2Advertisement` (`metallb-l2.yaml`) zodat de MetalLB-speakers de adressen via ARP/NDP adverteren:

```yaml
apiVersion: metallb.io/v1beta1
kind: L2Advertisement
metadata:
  name: lan-l2-advert
  namespace: metallb-system
spec:
  ipAddressPools:
  - lan-pool
```

Pas de pool en advertisement toe en test met een `LoadBalancer`-service:

```bash change admin
kubectl apply -f metallb-pool.yaml
kubectl apply -f metallb-l2.yaml
kubectl create deployment web-test --image=nginx:1.27-alpine --port=80
kubectl expose deployment web-test --type=LoadBalancer --port=80
```

## Voorbeeld

Uitvoer van `kubectl get svc` en `kubectl describe svc web-test` nadat MetalLB een IP-adres uit `lan-pool` heeft toegewezen:

```text output
NAME         TYPE           CLUSTER-IP      EXTERNAL-IP      PORT(S)        AGE
kubernetes   ClusterIP      10.96.0.1       <none>           443/TCP        12d
web-test     LoadBalancer   10.104.18.92    192.168.10.220   80:31482/TCP   18s

Events:
  Type    Reason        Age   From                Message
  ----    ------        ----  ----                -------
  Normal  IPAllocated   18s   metallb-controller  Assigned IP ["192.168.10.220"]
  Normal  nodeAssigned  17s   metallb-speaker     announcing from node "k8s-worker-02" with protocol "layer2"
```

## Veelvoorkomende fouten

- **IP-range overlapt met DHCP-server**: Wanneer de `IPAddressPool` adressen bevat die ook door DHCP worden uitgedeeld, ontstaan IP-conflicten en onbereikbare services. Reserveer altijd een exclusieve range buiten de DHCP-scope.
- **Vergeten een `L2Advertisement` of `BGPAdvertisement` aan te maken**: MetalLB kent dan wel een `EXTERNAL-IP` toe aan de service, maar adverteert het adres niet op het netwerk. Clients krijgen daardoor geen ARP-antwoord.
- **Verkeerde `externalTrafficPolicy` bij bron-IP behoud**: Met de standaard `Cluster`-policy ziet de applicatie het node-IP door SNAT. Gebruik `externalTrafficPolicy: Local` op de service om het echte client-IP te behouden en onnodige extra hops te vermijden.
- **MetalLB combineren met Cilium L2/BGP zonder scheiding**: Laat nooit twee systemen tegelijk hetzelfde IP-bereik adverteren via ARP of BGP. Gebruik óf MetalLB óf de ingebouwde L2/BGP-functie van Cilium.

## Controle achteraf

- `kubectl get pods -n metallb-system` toont een gezonde controller en één `speaker`-pod op elke node.
- De testservice krijgt binnen enkele seconden een `EXTERNAL-IP` uit de geconfigureerde `IPAddressPool`.
- Vanaf een extern werkstation in het LAN geeft `curl -I http://192.168.10.220` een geldige `HTTP/1.1 200 OK` terug.

---
id: virt-k8s-csi-snapshots-volume-expansion
title: Kubernetes CSI VolumeSnapshots maken en PVC's online vergroten
category: virtualisatie
subcategory: Kubernetes
description: Applicatiedata op PersistentVolumes veilig vastleggen met CSI VolumeSnapshots en PersistentVolumeClaims zonder herinrichting vergroten via online volume expansion.
kind: procedure
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, CSI, Opslag]
tags: [kubernetes, csi, volumesnapshot, pvc, storageclass, volume-expansion, persistentvolume, backup]
wp: [B1-K2-W2, P2-K1-W2]
related: [virtualisatie-kubernetes-persistentvolume-pvc-opslag, kubernetes-pvc-storageclass-diagnose, virt-k8s-longhorn-rook-ceph-storage, kubernetes-statefulset-stabiele-identiteit]
status: practice
errorcodes: []
source: Kubernetes Storage Documentation | https://kubernetes.io/docs/concepts/storage/volume-snapshots/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een punt-in-tijd kopie maken van een `PersistentVolumeClaim` (PVC) via de gestandaardiseerde *Container Storage Interface* (CSI) VolumeSnapshot API, en bestaande PVC's veilig vergroten wanneer schijfruimte voor databases of applicaties vol raakt.

## Architectuur en kernbegrippen

CSI scheidt de Kubernetes-opslag-API van het onderliggende opslagsysteem (zoals Ceph RBD, Longhorn, NetApp of VMware vSphere CSI). Voor snapshots gebruikt Kubernetes drie objecten die analoog werken aan `StorageClass`, `PVC` en `PV`:

| Kubernetes-object | Scope | Functie |
| --- | --- | --- |
| `VolumeSnapshotClass` | Cluster | Definieert de CSI-driver (`driver`) en het verwijderbeleid (`deletionPolicy: Retain` of `Delete`) |
| `VolumeSnapshot` | Namespace | Aanvraag van een gebruiker om een snapshot van een specifieke `PVC` te maken |
| `VolumeSnapshotContent` | Cluster | Vertegenwoordigt de daadwerkelijke snapshot op de onderliggende storage-backend |
| `allowVolumeExpansion: true` | `StorageClass` | Stelt gebruikers in staat `spec.resources.requests.storage` van een bestaande PVC te verhogen |

Bij **online volume expansion** vergroot de CSI-controller eerst het block-volume op de storage-backend, waarna de kubelet op de worker-node automatisch het bestandssysteem (zoals `ext4` of `xfs`) op het gemounte volume uitbreidt zodra de pod draait.

## Configuratie en commando's

Controleer eerst of de CSI-snapshot CRD's aanwezig zijn en of de `StorageClass` uitbreiding ondersteunt:

```bash safe
kubectl get volumesnapshotclass
kubectl get storageclass -o custom-columns=NAME:.metadata.name,PROVISIONER:.provisioner,EXPAND:.allowVolumeExpansion
```

Maak een `VolumeSnapshot` van een bestaande PVC `pg-data-0` in namespace `database`:

```yaml
apiVersion: snapshot.storage.k8s.io/v1
kind: VolumeSnapshot
metadata:
  name: pg-data-snap-20261210
  namespace: database
spec:
  volumeSnapshotClassName: csi-rbd-snapclass
  source:
    persistentVolumeClaimName: pg-data-0
```

Herstel indien nodig een nieuwe PVC vanuit deze snapshot met `dataSource`:

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: pg-data-restored
  namespace: database
spec:
  storageClassName: ceph-block
  dataSource:
    name: pg-data-snap-20261210
    kind: VolumeSnapshot
    apiGroup: snapshot.storage.k8s.io
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 50Gi
```

Vergroot een bestaande PVC van `50Gi` naar `80Gi` met `kubectl patch`:

```bash change admin
kubectl apply -f pg-snapshot.yaml
kubectl -n database patch pvc pg-data-0 -p '{"spec":{"resources":{"requests":{"storage":"80Gi"}}}}'
```

## Voorbeeld

Uitvoer van `kubectl get volumesnapshot` en `kubectl describe pvc` tijdens en direct na het vergroten van het volume:

```text output
NAME                     READYTOUSE   SOURCEPVC   RESTORESIZE   SNAPSHOTCLASS       AGE
pg-data-snap-20261210    true         pg-data-0   50Gi          csi-rbd-snapclass   42s

Status:
  Capacity:
    storage:  80Gi
  Conditions:
    Type                      Status  Message
    FileSystemResizePending   False   File system resize completed
Events:
  Normal  Resizing                  25s  external-resizer  External resizer is resizing volume pvc-4a8e9c12
  Normal  FileSystemResizeSuccessful 12s kubelet           MountVolume.NodeExpandVolume succeeded for volume "pvc-4a8e9c12"
```

## Veelvoorkomende fouten

- **PVC proberen te verkleinen**: Kubernetes en vrijwel alle CSI-drivers blokkeren het verkleinen van een PVC om bestandssysteemcorruptie te voorkomen. Om een volume kleiner te maken moet je een nieuwe kleinere PVC aanmaken en de data migreren.
- **`allowVolumeExpansion` ontbreekt op de StorageClass**: De patch op de PVC wordt direct geweigerd met `only dynamically provisioned pvc can be resized and the storageclass that provisions the pvc must support resize`.
- **Snapshot maken van een actieve database zonder quiesce**: Een CSI-snapshot is standaard *crash-consistent*, niet *application-consistent*. Voer bij relationele databases eerst een checkpoint of applicatie-freeze uit, of gebruik een database-operator voor consistente back-ups.
- **Volume blijft hangen op `FileSystemResizePending`**: Bij sommige CSI-drivers (of wanneer geen pod het volume mount) breidt het bestandssysteem pas uit zodra een pod de PVC mount of opnieuw wordt gestart.

## Controle achteraf

- `kubectl -n database get volumesnapshot` toont `READYTOUSE: true` en een geldige `RESTORESIZE`.
- `kubectl -n database get pvc pg-data-0` toont de nieuwe `CAPACITY` (`80Gi`).
- In de draaiende pod bevestigt `df -h /var/lib/postgresql/data` dat de extra schijfruimte daadwerkelijk beschikbaar is voor het besturingssysteem.

---
id: virt-k8s-longhorn-rook-ceph-storage
title: Gedistribueerde block-storage in Kubernetes met Longhorn en Rook-Ceph
category: virtualisatie
subcategory: Kubernetes
description: Vergelijking en basisconfiguratie van Longhorn en Rook-Ceph voor hoogbeschikbare, gerepliceerde persistent storage in on-premises Kubernetes-clusters.
kind: concept
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, Longhorn, Rook-Ceph, Opslag]
tags: [kubernetes, longhorn, rook, ceph, storage, block-storage, rwx, csi, high-availability]
wp: [B1-K2-W1, P2-K1-W1]
related: [virtualisatie-kubernetes-persistentvolume-pvc-opslag, kubernetes-pvc-storageclass-diagnose, virt-k8s-csi-snapshots-volume-expansion, kubernetes-statefulset-stabiele-identiteit]
status: practice
errorcodes: []
source: Rook Documentation | https://rook.io/docs/rook/latest/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Hoogbeschikbare, gerepliceerde opslag aanbieden binnen een on-premises Kubernetes-cluster zonder afhankelijk te zijn van een extern SAN. Dit artikel vergelijkt **Longhorn** en **Rook-Ceph** en laat zien hoe je de gezondheid en storage-classes controleert.

## Architectuur en kernbegrippen

Zowel Longhorn als Rook-Ceph draaien als *cloud-native* opslaglaag direct op de worker-nodes van je Kubernetes-cluster (hyperconverged) en bieden dynamische PVC-provisioning via CSI.

- **Longhorn** (CNCF-project, gestart door Rancher) maakt voor elk volume een eigen lichte microservice-controller en synchrone replica's op meerdere nodes (standaard 3). Longhorn gebruikt standaard al gemounte Linux-bestandssystemen (`/var/lib/longhorn`), heeft een overzichtelijke web-UI en biedt ingebouwde incrementele back-ups naar S3 of NFS.
- **Rook-Ceph** gebruikt de Rook-operator om een volledig enterprise Ceph-cluster in Kubernetes te beheren. Ceph vereist rauwe, ongeformatteerde blokdevices (dedicated NVMe/SSD's) voor zijn OSD's en levert naast block-storage (`CephBlockPool`/RBD) ook gedeeld bestandssysteem (`CephFilesystem`/CephFS voor `ReadWriteMany`) en S3-objectopslag (`CephObjectStore`/RGW).

| Kenmerk | Longhorn | Rook-Ceph |
| --- | --- | --- |
| Schijfvereisten | Bestaand bestandssysteem (bijv. ext4/xfs directory) | Dedicated ongeformatteerde block-devices per OSD |
| Minimale clusteromvang | 3 nodes (lichte overhead, ook voor edge/MKB) | Minimaal 3 nodes, bij voorkeur 10 GbE storage-netwerk |
| Ondersteunde opslagtypen | Block (`RWO`), `RWX` via geïntegreerde NFS-share | Block (`RWO`), CephFS (`RWX`), Object (`S3`/RGW) |
| Beheercomplexiteit | Laag (eigen web-UI, snelle installatie) | Hoog (Ceph-kennis vereist voor tuning en recovery) |
| Schaalbaarheid en IOPS | Zeer goed tot tientallen TB / middelgrote clusters | Extreem schaalbaar tot petabytes en hoge doorvoer |

## Configuratie en commando's

Installeer Longhorn op een cluster waarop `open-iscsi` op alle worker-nodes aanwezig is:

```bash change admin
helm repo add longhorn https://charts.longhorn.io
helm repo update
helm install longhorn longhorn/longhorn \
  --namespace longhorn-system \
  --create-namespace \
  --version 1.7.2
```

Controleer bij een bestaand Rook-Ceph cluster de status van het `CephCluster`-object en voer `ceph status` uit via de Rook-toolbox:

```bash safe
kubectl -n rook-ceph get cephcluster
kubectl -n rook-ceph exec deploy/rook-ceph-tools -- ceph status
kubectl -n rook-ceph exec deploy/rook-ceph-tools -- ceph osd df
```

Voorbeeld van een `StorageClass` voor Rook-Ceph block-storage (RBD) met online uitbreiding:

```yaml
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: rook-ceph-block
provisioner: rook-ceph.rbd.csi.ceph.com
parameters:
  clusterID: rook-ceph
  pool: replicapool
  imageFormat: "2"
  imageFeatures: layering
  csi.storage.k8s.io/provisioner-secret-name: rook-ceph-csi-rbd-provisioner
  csi.storage.k8s.io/provisioner-secret-namespace: rook-ceph
  csi.storage.k8s.io/node-stage-secret-name: rook-ceph-csi-rbd-node
  csi.storage.k8s.io/node-stage-secret-namespace: rook-ceph
reclaimPolicy: Delete
allowVolumeExpansion: true
```

## Voorbeeld

Uitvoer van `kubectl -n rook-ceph get cephcluster` en de bijbehorende `StorageClass`-lijst:

```text output
NAME        DATADIRHOSTPATH   MONCOUNT   AGE   PHASE   MESSAGE                        HEALTH      EXTERNAL
rook-ceph   /var/lib/rook     3          21d   Ready   Cluster created successfully   HEALTH_OK   false

NAME              PROVISIONER                    RECLAIMPOLICY   VOLUMEBINDINGMODE   ALLOWVOLUMEEXPANSION
rook-ceph-block   rook-ceph.rbd.csi.ceph.com     Delete          Immediate           true
rook-cephfs       rook-ceph.cephfs.csi.ceph.com  Delete          Immediate           true
```

## Veelvoorkomende fouten

- **`open-iscsi` ontbreekt op worker-nodes bij Longhorn**: Pods blijven hangen in `ContainerCreating` met mount-fouten omdat Longhorn iSCSI gebruikt om volumes aan de host te koppelen. Installeer en activeer `iscsid` op elke node vooraf.
- **Rook-Ceph installeren op nodes met maar één schijf of 1 Gbps netwerk**: Ceph gebruikt rauwe schijven voor OSD's en repliceert synchroon over het netwerk. Zonder aparte datadisks en voldoende netwerkbandbreedte (minimaal 10 GbE) ontstaan hoge latencies en `HEALTH_WARN`-meldingen.
- **Een node verwijderen zonder eerst replica's te verplaatsen**: Zowel bij Longhorn als Rook-Ceph kan het abrupt uitschakelen van meerdere nodes tegelijk leiden tot *degraded* of *faulted* volumes en quorumverlies. Gebruik altijd `kubectl drain` en wacht tot rebuilds klaar zijn.
- **Geen externe back-up naast replicatie**: 3-voudige replicatie beschermt tegen hardware-uitval, maar niet tegen per ongeluk verwijderde databases of ransomware. Configureer altijd off-cluster back-ups (bijvoorbeeld naar S3 via Longhorn BackupTarget of Velero).

## Controle achteraf

- Alle opslag-pods in `longhorn-system` of `rook-ceph` draaien zonder fouten en rapporteren gezonde replica's (`HEALTH_OK`).
- Een test-PVC met de nieuwe `StorageClass` gaat direct naar status `Bound` en kan door een pod beschreven en na een pod-verplaatsing naar een andere node opnieuw gelezen worden.
- De beschikbare opslagcapaciteit op alle nodes blijft onder de 75% om ruimte over te houden voor automatische herbouw bij node-uitval.

---
id: virt-k8s-etcd-backup-restore-snapshot
title: Kubernetes etcd-database veilig back-uppen en herstellen met etcdctl
category: virtualisatie
subcategory: Kubernetes
description: Consistente snapshots maken van de Kubernetes etcd key-value store met etcdctl snapshot save en een control-plane herstellen vanuit een back-up.
kind: procedure
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, etcd, Linux]
tags: [kubernetes, etcd, etcdctl, backup, restore, snapshot, disaster-recovery, control-plane]
wp: [B1-K2-W2, P2-K2-W1]
related: [virt-k8s-kubeadm-cluster-upgrade-volgorde, kubernetes-node-drain-onderhoud, kubernetes-configmap-secret-updatebeheer]
status: practice
errorcodes: []
source: Kubernetes Operating etcd clusters | https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De volledige clusterstatus van Kubernetes — inclusief Deployments, Services, ConfigMaps, Secrets en RBAC-regels — wordt opgeslagen in `etcd`. Met `etcdctl` maak je geverifieerde snapshots en herstel je het cluster bij dataverlies, corruptie of een mislukte upgrade.

## Architectuur en kernbegrippen

In een met `kubeadm` opgezet cluster draait `etcd` als een *static pod* op elke control-plane node (`/etc/kubernetes/manifests/etcd.yaml`) en slaat data op in `/var/lib/etcd`. Communicatie is beveiligd met wederzijdse TLS (mTLS) via certificaten in `/etc/kubernetes/pki/etcd/`.

| Parameter / Pad | Functie |
| --- | --- |
| `ETCDCTL_API=3` | Forceert de v3-API van `etcdctl` (verplicht voor moderne Kubernetes-clusters) |
| `--endpoints=https://127.0.0.1:2379` | Het lokale HTTPS-eindpunt van de etcd-server |
| `--cacert=/etc/kubernetes/pki/etcd/ca.crt` | CA-certificaat om de identiteit van de etcd-server te valideren |
| `--cert=/etc/kubernetes/pki/etcd/server.crt` | Client-certificaat voor mTLS-authenticatie op etcd |
| `--key=/etc/kubernetes/pki/etcd/server.key` | Privésleutel behorend bij het client-certificaat |
| `--data-dir` | Doelmap waarin `etcdutl snapshot restore` een schone nieuwe database opbouwt |

## Configuratie en commando's

Controleer eerst de gezondheid van het etcd-cluster op een control-plane node:

```bash safe
ETCDCTL_API=3 etcdctl \
  --endpoints=https://127.0.0.1:2379 \
  --cacert=/etc/kubernetes/pki/etcd/ca.crt \
  --cert=/etc/kubernetes/pki/etcd/server.crt \
  --key=/etc/kubernetes/pki/etcd/server.key \
  endpoint health --write-out=table
```

Maak een consistente snapshot en controleer direct de integriteit van het snapshot-bestand met `etcdutl` (of `etcdctl snapshot status`):

```bash change admin
ETCDCTL_API=3 etcdctl \
  --endpoints=https://127.0.0.1:2379 \
  --cacert=/etc/kubernetes/pki/etcd/ca.crt \
  --cert=/etc/kubernetes/pki/etcd/server.crt \
  --key=/etc/kubernetes/pki/etcd/server.key \
  snapshot save /var/backups/etcd-snapshot-$(date +%Y%m%d-%H%M).db

etcdutl snapshot status /var/backups/etcd-snapshot-20261210-1400.db --write-out=table
```

Herstel een single-control-plane cluster vanuit een snapshot door de data naar een nieuwe map te herstellen en het static pod manifest te laten verwijzen naar die nieuwe map (of na verplaatsen van de oude `/var/lib/etcd`):

```bash change admin
mv /etc/kubernetes/manifests/kube-apiserver.yaml /tmp/
mv /etc/kubernetes/manifests/etcd.yaml /tmp/

mv /var/lib/etcd /var/lib/etcd.bak-$(date +%Y%m%d)
etcdutl snapshot restore /var/backups/etcd-snapshot-20261210-1400.db \
  --data-dir=/var/lib/etcd

mv /tmp/etcd.yaml /etc/kubernetes/manifests/
mv /tmp/kube-apiserver.yaml /etc/kubernetes/manifests/
```

## Voorbeeld

Uitvoer van `etcdutl snapshot status` op een geldig snapshot-bestand:

```text output
+----------+----------+------------+------------+
|   HASH   | REVISION | TOTAL KEYS | TOTAL SIZE |
+----------+----------+------------+------------+
| 9e4b2c18 |   184291 |       1482 |     8.4 MB |
+----------+----------+------------+------------+
```

## Veelvoorkomende fouten

- **Snapshot alleen lokaal op de control-plane opslaan**: Als de server of schijf defect raakt, ben je zowel het cluster als de back-up kwijt. Kopieer elke snapshot versleuteld naar een externe opslaglocatie (S3, NFS of back-upserver).
- **Secrets in etcd staan standaard niet versleuteld op schijf**: Een etcd-snapshot bevat standaard alle Kubernetes `Secrets` in base64. Behandel snapshots als hoogst vertrouwelijk en schakel waar mogelijk *Encryption at Rest* (`EncryptionConfiguration`) in op de API-server.
- **Herstellen over een bestaande `/var/lib/etcd`-map zonder deze te verplaatsen**: `etcdutl snapshot restore` weigert te schrijven naar een niet-lege map. Maak altijd eerst een back-upkopie of herstel naar een nieuwe data-dir.
- **HA-cluster herstellen zonder cluster-vlaggen**: Bij een 3-node HA control-plane moet je de restore op alle drie control-plane nodes uitvoeren met dezelfde snapshot en de vlaggen `--name`, `--initial-cluster`, `--initial-cluster-token` en `--initial-advertise-peer-urls`.

## Controle achteraf

- `kubectl get nodes` en `kubectl get pods -A` reageren weer normaal en tonen de verwachte clusterstatus van het snapshot-moment.
- `etcdctl endpoint status --write-out=table` toont een gezonde leader en actuele revisienummers.
- `crictl ps` op de control-plane node bevestigt dat `etcd` en `kube-apiserver` stabiel draaien zonder CrashLoop.

---
id: virt-k8s-kubeadm-cluster-upgrade-volgorde
title: Self-managed Kubernetes-cluster zonder downtime upgraden met kubeadm
category: virtualisatie
subcategory: Kubernetes
description: Stapsgewijze upgradevolgorde voor een kubeadm Kubernetes-cluster over minor-versies heen, inclusief control-plane, kubelet, kubectl en veilig drainen van worker-nodes.
kind: procedure
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, kubeadm, Linux]
tags: [kubernetes, kubeadm, upgrade, control-plane, worker-node, drain, kubelet, zero-downtime]
wp: [B1-K2-W2, P2-K2-W1]
related: [virt-k8s-etcd-backup-restore-snapshot, kubernetes-node-drain-onderhoud, kubernetes-statefulset-stabiele-identiteit]
status: practice
errorcodes: []
source: Kubernetes Upgrading kubeadm clusters | https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-upgrade/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een self-managed Kubernetes-cluster (geïnstalleerd met `kubeadm`) gecontroleerd en zonder applicatiedowntime upgraden naar de volgende minor-versie (bijvoorbeeld van `1.30` naar `1.31`), met behoud van workload-beschikbaarheid.

## Architectuur en kernbegrippen

Kubernetes hanteert een strikte *Version Skew Policy*: je mag altijd maar **één minor-versie per keer** omhoog (dus `1.30` naar `1.31`, nooit direct naar `1.32`), en de control-plane (`kube-apiserver`) moet altijd gelijk aan of nieuwer zijn dan de `kubelet` op worker-nodes.

| Stap | Doelcomponent | Belangrijkste actie |
| --- | --- | --- |
| 1 | Voorbereiding | Maak een etcd-snapshot en controleer deprecated API's en CNI-compatibiliteit |
| 2 | Primaire control-plane | Upgrade `kubeadm`, voer `kubeadm upgrade plan` en `kubeadm upgrade apply` uit |
| 3 | Overige control-planes (HA) | Upgrade `kubeadm` en voer `kubeadm upgrade node` uit (één node tegelijk) |
| 4 | Control-plane kubelet/kubectl | Drain node, upgrade `kubelet` en `kubectl`, herstart `kubelet`, uncordon |
| 5 | Worker-nodes (één voor één) | Drain node, upgrade `kubeadm`, `kubeadm upgrade node`, upgrade `kubelet`, uncordon |

## Configuratie en commando's

Controleer de huidige node-versies en beschikbare upgrade-doelen op de primaire control-plane node:

```bash safe
kubectl get nodes -o wide
```

Upgrade eerst de package-repository (Debian/Ubuntu) naar de nieuwe minor-versie en upgrade `kubeadm` op de eerste control-plane node:

```bash change admin
apt-mark unhold kubeadm
apt-get update
apt-get install -y kubeadm='1.31.3-1.1'
apt-mark hold kubeadm

kubeadm upgrade plan
kubeadm upgrade apply v1.31.3
```

Drain daarna de control-plane node, upgrade `kubelet` en `kubectl`, herstart `kubelet` en geef de node weer vrij:

```bash change admin
kubectl drain k8s-cp-01 --ignore-daemonsets --delete-emptydir-data

apt-mark unhold kubelet kubectl
apt-get install -y kubelet='1.31.3-1.1' kubectl='1.31.3-1.1'
apt-mark hold kubelet kubectl

systemctl daemon-reload
systemctl restart kubelet
kubectl uncordon k8s-cp-01
```

Herhaal op elke worker-node (vanaf het beheerstation drainen, op de worker upgraden):

```bash change admin
# Op beheerstation:
kubectl drain k8s-worker-01 --ignore-daemonsets --delete-emptydir-data

# Op k8s-worker-01:
apt-mark unhold kubeadm kubelet
apt-get update
apt-get install -y kubeadm='1.31.3-1.1' kubelet='1.31.3-1.1'
apt-mark hold kubeadm kubelet
kubeadm upgrade node
systemctl daemon-reload
systemctl restart kubelet

# Op beheerstation:
kubectl uncordon k8s-worker-01
```

## Voorbeeld

Uitvoer van `kubeadm upgrade plan` vóór het uitvoeren van `kubeadm upgrade apply`:

```text output
[upgrade/config] Reading configuration from the cluster...
[preflight] Running pre-flight checks.
[upgrade] Running cluster health checks
[upgrade] Fetching available versions to upgrade to

Components that must be upgraded manually after you have upgraded the control plane with 'kubeadm upgrade apply':
COMPONENT   NODE        CURRENT   TARGET
kubelet     k8s-cp-01   v1.30.6   v1.31.3

Upgrade to the latest stable version:

COMPONENT                 NODE        CURRENT   TARGET
kube-apiserver            k8s-cp-01   v1.30.6   v1.31.3
kube-controller-manager   k8s-cp-01   v1.30.6   v1.31.3
kube-scheduler            k8s-cp-01   v1.30.6   v1.31.3
kube-proxy                            1.30.6    v1.31.3
CoreDNS                               v1.11.1   v1.11.3
etcd                      k8s-cp-01   3.5.12-0  3.5.15-0
```

## Veelvoorkomende fouten

- **Twee minor-versies overslaan**: Direct upgraden van `1.29` naar `1.31` wordt door `kubeadm` geblokkeerd en kan API- en etcd-migraties breken. Upgrade altijd stap voor stap per minor-versie.
- **Worker-nodes upgraden vóór de control-plane**: Een nieuwere `kubelet` tegen een oudere `kube-apiserver` schendt de *Version Skew Policy* en veroorzaakt onvoorspelbare fouten.
- **PodDisruptionBudget (PDB) blokkeert `kubectl drain`**: Als een applicatie een PDB heeft met `minAvailable: 1` en slechts één replica draait, blijft `drain` oneindig wachten. Schaal de deployment tijdelijk op naar 2 replica's vóór het onderhoud.
- **Deprecated API's of oude CNI-versie niet vooraf gecontroleerd**: Controleer altijd de release notes van de nieuwe Kubernetes-versie en upgrade je CNI-plugin en Ingress-controller eerst naar een compatibele versie.

## Controle achteraf

- `kubectl get nodes` toont alle control-plane en worker-nodes op de nieuwe versie (`v1.31.3`) met status `Ready` (en niet `SchedulingDisabled`).
- `kubectl get pods -A` toont geen pods in `Pending`, `Error` of `CrashLoopBackOff`.
- `kubectl get --raw='/readyz?verbose'` rapporteert `readyz check passed`.

---
id: virt-k8s-sealed-secrets-sops-beveiliging
title: Kubernetes Secrets veilig versiebeheren in Git met Sealed Secrets en SOPS
category: virtualisatie
subcategory: Kubernetes
description: Versleutelde Kubernetes Secrets veilig opslaan in Git-repositories met Bitnami Sealed Secrets of Mozilla SOPS en age/KMS binnen GitOps-workflows.
kind: procedure
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, Sealed Secrets, SOPS]
tags: [kubernetes, secrets, gitops, sealed-secrets, sops, age, encryptie, security, kubeseal]
wp: [B1-K2-W2, P2-K1-W2]
related: [kubernetes-configmap-secret-updatebeheer, virt-k8s-etcd-backup-restore-snapshot, virt-k8s-resourcequota-limitrange-namespaces]
status: practice
errorcodes: []
source: Bitnami Sealed Secrets Documentation | https://sealed-secrets.netlify.app/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat gevoelige gegevens (wachtwoorden, API-sleutels, TLS-privésleutels) in platte tekst of base64 in een Git-repository belanden. Met **Bitnami Sealed Secrets** of **SOPS** sla je versleutelde manifesten veilig op in Git, waarna alleen het doelcluster ze kan ontsleutelen.

## Architectuur en kernbegrippen

Standaard Kubernetes `Secret`-manifesten gebruiken alleen base64-codering, wat geen versleuteling is. In een GitOps-workflow (met Argo CD of Flux) los je dit op door secrets aan de clientzijde te versleutelen:

- **Bitnami Sealed Secrets**: Een controller in het cluster genereert een asymmetrisch sleutelpaar. Met de CLI-tool `kubeseal` versleutel je een gewoon `Secret`-manifest met de publieke sleutel tot een `SealedSecret`-CRD. Alleen de controller in het cluster bezit de privésleutel en zet het `SealedSecret` automatisch om in een regulier `Secret`.
- **SOPS (Secrets OPerationS)**: Versleutelt uitsluitend de waarden (*values*) in YAML/JSON-bestanden terwijl de sleutelnamen leesbaar blijven (handig voor Git-diffs). SOPS ondersteunt `age`, PGP en cloud-KMS (AWS KMS, Azure Key Vault, GCP KMS) en integreert direct met Flux en Argo CD.

| Kenmerk | Bitnami Sealed Secrets | SOPS (met age / KMS) |
| --- | --- | --- |
| Encryptiemodel | Asymmetrisch (publieke sleutel van cluster) | Symmetrische datasleutel + `age` / KMS / PGP |
| Leesbaarheid in Git | Volledige waarde versleuteld als CRD | YAML-sleutels blijven leesbaar, alleen waarden versleuteld |
| Multi-cluster gebruik | Per cluster opnieuw versleutelen (tenzij sleutel gedeeld) | Eenvoudig herbruikbaar over meerdere clusters met KMS/age |
| Back-up van sleutel | Cruciaal: privésleutel van controller back-uppen | Sleutel beheerd in KMS of veilige password-vault |
| Kubernetes-afhankelijkheid | Vereist in-cluster controller + CRD | Tool-agnostisch (werkt ook voor Terraform/Ansible) |

## Configuratie en commando's

Installeer de Sealed Secrets controller in `kube-system`:

```bash change admin
helm repo add sealed-secrets https://bitnami-labs.github.io/sealed-secrets
helm repo update
helm install sealed-secrets sealed-secrets/sealed-secrets \
  --namespace kube-system \
  --set-string fullnameOverride=sealed-secrets-controller
```

Genereer een tijdelijk `Secret`-manifest (zonder het op het cluster toe te passen) en zet het met `kubeseal` direct om in een veilig `SealedSecret`-bestand voor Git:

```bash change admin
kubectl create secret generic app-db-credentials \
  --namespace productie \
  --from-literal=DB_USER=appuser \
  --from-literal=DB_PASSWORD=VeranderMijBijAanmaak! \
  --dry-run=client -o yaml | \
kubeseal \
  --controller-name=sealed-secrets-controller \
  --controller-namespace=kube-system \
  --format yaml > app-db-sealedsecret.yaml

kubectl apply -f app-db-sealedsecret.yaml
```

Alternatief met **SOPS** en een `age`-sleutel om een secret-bestand te versleutelen vóór een Git-commit:

```bash change admin
age-keygen -o age-key.txt
sops --encrypt \
  --age age1examplepublickey000000000000000000000000000000000000000000 \
  --encrypted-regex '^(data|stringData)$' \
  app-db-secret.yaml > app-db-secret.enc.yaml
```

## Voorbeeld

Uitvoer van het gegenereerde `SealedSecret`-manifest dat veilig in Git kan worden opgeslagen:

```text output
apiVersion: bitnami.com/v1alpha1
kind: SealedSecret
metadata:
  name: app-db-credentials
  namespace: productie
spec:
  encryptedData:
    DB_PASSWORD: AgBy8k9xL2mPqR7v...<versleutelde-ciphertext>...
    DB_USER: AgC4nT1wZ9kLmV3p...<versleutelde-ciphertext>...
  template:
    metadata:
      name: app-db-credentials
      namespace: productie
    type: Opaque
```

## Veelvoorkomende fouten

- **Naam of namespace achteraf wijzigen bij `SealedSecret`**: Standaard gebruikt `kubeseal` de *strict*-scope, waarbij naam en namespace deel uitmaken van de cryptografische sleutel. Wijzig je de namespace in het YAML-bestand, dan weigert de controller het secret te ontsleutelen.
- **De sealing-key van de controller niet back-uppen**: Bij herinstallatie van het cluster genereert de controller een nieuw sleutelpaar en zijn alle bestaande `SealedSecrets` in Git onbruikbaar. Maak een versleutelde off-cluster back-up van het `sealed-secrets-key`-secret.
- **De `age`-privésleutel per ongeluk committen in Git**: Voeg `*.key`, `age-key.txt` en onversleutelde `*-secret.yaml`-bestanden altijd toe aan `.gitignore` en gebruik een pre-commit secret scanner.
- **Vergeten `--encrypted-regex '^(data|stringData)$'` bij SOPS**: Zonder deze filter versleutelt SOPS ook `apiVersion`, `kind` en `metadata`, waardoor GitOps-tools het manifest niet meer als Kubernetes-object herkennen.

## Controle achteraf

- `kubectl -n productie get sealedsecret app-db-credentials` toont status `Synced: True`.
- `kubectl -n productie get secret app-db-credentials` bevestigt dat het echte `Secret` automatisch door de controller is aangemaakt.
- In de Git-repository staan geen platte wachtwoorden of onversleutelde `data:`-blokken meer.

---
id: virt-k8s-resourcequota-limitrange-namespaces
title: Multi-tenant namespaces begrenzen met ResourceQuota en LimitRange
category: virtualisatie
subcategory: Kubernetes
description: CPU-, geheugen- en objectverbruik per team of applicatie eerlijk afdwingen in multi-tenant Kubernetes-clusters met ResourceQuota en LimitRange.
kind: procedure
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, Resource Management]
tags: [kubernetes, resourcequota, limitrange, namespace, multi-tenancy, cpu, memory, governance]
wp: [B1-K2-W2, P2-K1-W1]
related: [kubernetes-resource-requests-limits, kubernetes-networkpolicy-pod-isolatie, virt-k8s-sealed-secrets-sops-beveiliging]
status: practice
errorcodes: []
source: Kubernetes Resource Quotas Documentation | https://kubernetes.io/docs/concepts/policy/resource-quotas/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat één foutief geconfigureerde applicatie of een enkel team alle CPU, RAM of opslag van een gedeeld Kubernetes-cluster opslokt (*noisy neighbor*-probleem). Met `ResourceQuota` leg je harde plafonds op per namespace, terwijl `LimitRange` standaardwaarden en min/max-grenzen per container afdwingt.

## Architectuur en kernbegrippen

Zowel `ResourceQuota` als `LimitRange` zijn namespace-gebonden objecten die door ingebouwde *Admission Controllers* van de Kubernetes API-server worden geëvalueerd zodra een pod of PVC wordt aangemaakt.

| Object | Scope | Wat het afdwingt | Voorbeeld |
| --- | --- | --- | --- |
| `ResourceQuota` | Gehele namespace | Totaal verbruik van requests, limits, opslag en objectaantallen | Max `8` CPU-limits, `16Gi` RAM, `20` pods, `5` PVC's |
| `LimitRange` | Individuele pod / container | Standaard `requests`/`limits` en toegestane min/max per container | Default `250m` CPU / `256Mi` RAM, max `2` CPU per container |

Zodra een `ResourceQuota` voor CPU of geheugen actief is in een namespace, **verplicht** Kubernetes dat elke nieuwe container expliciet `requests` en `limits` heeft. Een bijbehorende `LimitRange` zorgt ervoor dat containers zonder eigen opgegeven waarden automatisch veilige defaults krijgen en niet worden afgewezen.

## Configuratie en commando's

Maak een `ResourceQuota` (`team-alpha-quota.yaml`) aan voor namespace `team-alpha`:

```yaml
apiVersion: v1
kind: ResourceQuota
metadata:
  name: team-alpha-quota
  namespace: team-alpha
spec:
  hard:
    requests.cpu: "4"
    requests.memory: 8Gi
    limits.cpu: "8"
    limits.memory: 16Gi
    pods: "20"
    persistentvolumeclaims: "5"
    requests.storage: 200Gi
```

Voeg een bijbehorende `LimitRange` (`team-alpha-limits.yaml`) toe zodat containers zonder expliciete requests/limits veilige standaardwaarden krijgen:

```yaml
apiVersion: v1
kind: LimitRange
metadata:
  name: team-alpha-defaults
  namespace: team-alpha
spec:
  limits:
  - type: Container
    defaultRequest:
      cpu: 100m
      memory: 128Mi
    default:
      cpu: 500m
      memory: 512Mi
    max:
      cpu: "2"
      memory: 4Gi
    min:
      cpu: 50m
      memory: 64Mi
```

Pas het beleid toe en inspecteer het actuele verbruik tegenover het ingestelde quotum:

```bash change admin
kubectl create namespace team-alpha
kubectl apply -f team-alpha-quota.yaml
kubectl apply -f team-alpha-limits.yaml
```

```bash safe
kubectl -n team-alpha describe resourcequota team-alpha-quota
kubectl -n team-alpha describe limitrange team-alpha-defaults
```

## Voorbeeld

Uitvoer van `kubectl -n team-alpha describe resourcequota team-alpha-quota` nadat enkele pods zijn uitgerold:

```text output
Name:                   team-alpha-quota
Namespace:              team-alpha
Resource                Used    Hard
--------                ----    ----
limits.cpu              1500m   8
limits.memory           1536Mi  16Gi
persistentvolumeclaims  1       5
pods                    3       20
requests.cpu            300m    4
requests.memory         384Mi   8Gi
requests.storage        20Gi    200Gi
```

## Veelvoorkomende fouten

- **`ResourceQuota` instellen zonder `LimitRange`**: Deployments die geen `resources.requests` of `resources.limits` specificeren falen direct met `failed quota: must specify limits.cpu, limits.memory`. Voeg altijd een `LimitRange` met `default` en `defaultRequest` toe.
- **Rolling updates geblokkeerd door te krap quotum**: Tijdens een rolling update draaien oude en nieuwe pods tijdelijk naast elkaar. Als het quotum al op 95% staat, kan de nieuwe pod niet starten en blijft de deployment hangen. Houd altijd 20-25% headroom aan.
- **Bestaande pods worden niet automatisch aangepast**: Een nieuwe `LimitRange` of `ResourceQuota` geldt alleen voor nieuw aangemaakte pods; reeds draaiende pods worden niet gestopt of bijgewerkt totdat ze opnieuw worden ingepland.
- **Te lage `memory`-defaults in `LimitRange`**: Als `default.memory` te krap staat (bijvoorbeeld `64Mi`) voor Java- of Node.js-containers, eindigen pods direct in `OOMKilled` (exit code 137).

## Controle achteraf

- `kubectl -n team-alpha describe resourcequota` toont actuele `Used`- en `Hard`-waarden.
- Een testpod zonder expliciete `resources`-sectie krijgt automatisch de `defaultRequest` en `default` uit de `LimitRange` toegewezen (controleer met `kubectl -n team-alpha get pod <naam> -o yaml`).
- Een testpod die meer dan de toegestane `max` (`4Gi` RAM) aanvraagt wordt direct door de API-server geweigerd met een duidelijke foutmelding.

---
id: virt-k8s-ephemeral-debug-containers
title: Distroless containers debuggen met kubectl debug ephemeral containers
category: virtualisatie
subcategory: Kubernetes
description: Problemen oplossen in minimale of distroless containers zonder shell door tijdelijk een ephemeral debug-container aan een draaiende pod te koppelen met kubectl debug.
kind: troubleshooting
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, kubectl, Linux]
tags: [kubernetes, kubectl-debug, ephemeral-containers, distroless, troubleshooting, networking, security]
wp: [B1-K2-W2, P2-K2-W1]
related: [kubernetes-basisbegrippen-pods-services, kubernetes-networkpolicy-pod-isolatie, virt-k8s-service-mesh-istio-linkerd-mtls]
status: practice
errorcodes: []
source: Kubernetes Debugging Running Pods | https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Moderne productie-images (zoals *distroless* of `scratch`-containers) bevatten bewust geen `sh`, `bash`, `curl`, `dig` of `tcpdump` om het aanvalsoppervlak te verkleinen. Met `kubectl debug` voeg je tijdelijk een **ephemeral container** toe aan een draaiende pod om netwerk, DNS, processen en bestanden te inspecteren zonder de pod te herstarten of het productie-image aan te passen.

## Architectuur en kernbegrippen

Een *ephemeral container* is een speciaal containertype in de pod-specificatie dat tijdens runtime wordt geïnjecteerd. De container deelt standaard dezelfde **netwerk-namespace** (IP-adres, poorten, routingtabel) als de doelpod. Met de vlag `--target=<containernaam>` deelt de debug-container bovendien de **PID-namespace** van de doelcontainer, zodat je processen en `/proc/<pid>/root` (het bestandssysteem van de distroless container) kunt bekijken.

| `kubectl debug`-patroon | Gebruik | Impact op draaiende pod |
| --- | --- | --- |
| `kubectl debug -it <pod> --image=...` | Ephemeral container injecteren in draaiende pod | Geen herstart; deelt netwerk-namespace |
| `kubectl debug -it <pod> --target=<ctr>` | Zelfde als boven + gedeelde PID-namespace | Geen herstart; processen en `/proc/1/root` zichtbaar |
| `kubectl debug <pod> --copy-to=<kopie>` | Maakt een kopie-pod voor wijziging van command/env | Originele pod blijft volledig onaangeroerd |
| `kubectl debug node/<node> -it --image=...` | Host-level debugpod op een worker-node starten | Geen SSH nodig; host-FS gemount op `/host` |

## Configuratie en commando's

Injecteer een tijdelijke netwerk-debugcontainer (`nicolaka/netshoot` of `busybox`) in een draaiende distroless pod `api-backend-6d9f8b7c4-x2k9p`:

```bash change admin
kubectl -n productie debug -it api-backend-6d9f8b7c4-x2k9p \
  --image=nicolaka/netshoot:v0.13 \
  --target=api-backend
```

Inspecteer vanuit de gestarte debug-shell direct DNS-resolutie, open poorten, processen en configuratiebestanden van de doelcontainer:

```bash safe
ps aux
ss -tulpn
dig +short postgres.database.svc.cluster.local
curl -sv http://127.0.0.1:8080/healthz
ls -la /proc/1/root/etc/
```

Wanneer een pod direct crasht (`CrashLoopBackOff`) en je een interactieve container nodig hebt, maak je een kopie van de pod met overschreven entrypoint:

```bash change admin
kubectl -n productie debug api-backend-6d9f8b7c4-x2k9p \
  -it --copy-to=api-debug-copy \
  --container=api-backend \
  -- sh
```

## Voorbeeld

Uitvoer tijdens het koppelen van een ephemeral container aan een distroless pod en het controleren van de luisterende poort:

```text output
Targeting container "api-backend". If you don't see processes from this container it may be because the container runtime doesn't support this feature.
Defaulting debug container name to debugger-7m4kq.
If you don't see a command prompt, try pressing enter.

api-backend-6d9f8b7c4-x2k9p:~# ss -tulpn
Netid  State   Recv-Q  Send-Q  Local Address:Port   Peer Address:Port
tcp    LISTEN  0       4096    *:8080               *:*
api-backend-6d9f8b7c4-x2k9p:~# curl -s http://127.0.0.1:8080/healthz
{"status":"ok","db":"connected"}
```

## Veelvoorkomende fouten

- **Ephemeral containers kunnen niet verwijderd worden uit een pod-spec**: Zodra je de shell afsluit stopt de ephemeral container, maar de definitie blijft zichtbaar in `kubectl describe pod` totdat de pod zelf opnieuw wordt aangemaakt.
- **Geblokkeerd door Pod Security Standards (`restricted`)**: In streng beveiligde namespaces mag een debug-container niet als `root` draaien. Gebruik `--profile=restricted` of `--profile=general` (of een non-root debug-image) om aan het beveiligingsbeleid te voldoen.
- **Kopie-pod (`--copy-to`) vergeten op te ruimen**: Een debug-kopie blijft draaien en verbruikt CPU/RAM (en krijgt mogelijk verkeer via labels als `--same-node` of labels behouden blijven). Verwijder debug-kopieën direct na de diagnose met `kubectl delete pod`.
- **RBAC-rechten ontbreken voor subresource `pods/ephemeralcontainers`**: Gebruikers die wel `pods/exec` mogen uitvoeren hebben soms geen `update`-rechten op `pods/ephemeralcontainers`. Ken deze RBAC-permissie gericht toe aan beheerders.

## Controle achteraf

- De oorzaak van het netwerk- of applicatieprobleem is vastgesteld zonder de productie-container te herstarten.
- Eventuele kopie-pods (`--copy-to`) of node-debugpods zijn netjes verwijderd met `kubectl delete pod`.
- `kubectl -n productie get pods` toont de oorspronkelijke pod nog steeds op `Running` met `0` extra herstarts.

---
id: virt-k8s-service-mesh-istio-linkerd-mtls
title: Service Mesh met Linkerd en Istio voor automatische mTLS en observability
category: virtualisatie
subcategory: Kubernetes
description: Vergelijking van Linkerd en Istio als Kubernetes Service Mesh voor automatische wederzijdse TLS (mTLS), retries, traffic splitting en L7-telemetrie tussen pods.
kind: concept
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, Linkerd, Istio]
tags: [kubernetes, service-mesh, linkerd, istio, mtls, envoy, observability, zero-trust, traffic-splitting]
wp: [B1-K2-W1, P2-K1-W1]
related: [kubernetes-networkpolicy-pod-isolatie, virt-k8s-cni-cilium-calico-flannel-keuze, virtualisatie-kubernetes-ingress-nginx-routing-basis, virt-k8s-ephemeral-debug-containers]
status: practice
errorcodes: []
source: Linkerd Documentation | https://linkerd.io/2-edge/overview/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beoordelen wanneer een **Service Mesh** (Linkerd of Istio) meerwaarde biedt boven standaard Kubernetes Services en `NetworkPolicy`, en begrijpen hoe je zonder applicatiecode aan te passen automatische mTLS-encryptie, L7-metrics en gecontroleerde traffic-routing tussen microservices activeert.

## Architectuur en kernbegrippen

Een Service Mesh scheidt het **control plane** (beheer van certificaten, configuratie en identiteit) van het **data plane** (lichte proxies die al het netwerkverkeer van pods onderscheppen). Traditioneel draait per pod een *sidecar*-proxy (bij Linkerd de in Rust geschreven `linkerd2-proxy`, bij Istio `Envoy`); Istio biedt daarnaast de sidecar-loze *Ambient Mode* met node-level `ztunnel`.

Elke pod krijgt een cryptografische SPIFFE-identiteit gekoppeld aan zijn Kubernetes `ServiceAccount`. Verkeer tussen twee gemeshte pods wordt automatisch versleuteld en wederzijds geauthenticeerd (mTLS), inclusief automatische certificaatrotatie (standaard elke 24 uur).

| Eigenschap | Linkerd | Istio |
| --- | --- | --- |
| Proxy-engine | `linkerd2-proxy` (Rust, zeer lichtgewicht) | Envoy (C++, zeer uitgebreid) / Ambient `ztunnel` |
| Resource-overhead | Laag (weinig CPU/RAM per pod) | Hoger bij sidecars, lager in Ambient Mode |
| Leercurve en complexiteit | Laag tot gemiddeld ("batteries included") | Hoog (veel CRD's en configuratie-opties) |
| Standaard mTLS | Altijd automatisch aan voor gemeshte pods | Instelbaar via `PeerAuthentication` (`PERMISSIVE`/`STRICT`) |
| Geavanceerde traffic-regels | Gateway API / HTTPRoute, retries, timeouts | Zeer rijk: fault injection, mirroring, egress gateway, WASM |
| Ideale toepassing | Snelle, stabiele mTLS en golden metrics | Complexe enterprise-routing en multi-cluster meshes |

## Configuratie en commando's

Activeer automatische sidecar-injectie voor een namespace in **Linkerd** en herstart de workloads zodat de proxy wordt toegevoegd:

```bash change admin
kubectl annotate namespace productie linkerd.io/inject=enabled
kubectl -n productie rollout restart deployment
```

Controleer met de Linkerd CLI of alle pods gezond in de mesh draaien en live mTLS-statistieken rapporteren:

```bash safe
linkerd check
linkerd viz stat deployment -n productie
```

Dwing bij **Istio** strikte mTLS af voor alle workloads in namespace `productie` zodat onversleuteld HTTP-verkeer wordt geweigerd:

```yaml
apiVersion: security.istio.io/v1
kind: PeerAuthentication
metadata:
  name: default-strict-mtls
  namespace: productie
spec:
  mtls:
    mode: STRICT
```

## Voorbeeld

Uitvoer van `linkerd viz stat deployment -n productie` met live success-rate, latentie (p95/p99) en mTLS-dekking:

```text output
NAME           MESHED   SUCCESS      RPS   LATENCY_P50   LATENCY_P95   LATENCY_P99   TCP_CONN
api-gateway       2/2   100.00%   42.5rps          4ms          11ms          18ms          8
order-service     3/3    99.85%   18.2rps          9ms          24ms          41ms         12
payment-worker    2/2   100.00%    6.4rps         14ms          32ms          55ms          4
```

## Veelvoorkomende fouten

- **Een Service Mesh uitrollen terwijl basisbeheer nog niet op orde is**: Een mesh voegt extra complexiteit, proxies en latency toe. Overweeg eerst of CNI-encryptie (zoals Cilium WireGuard) en standaard `NetworkPolicy` al voldoende zijn.
- **Direct `STRICT` mTLS activeren tijdens een gefaseerde migratie**: Pods die nog geen sidecar hebben (of externe healthchecks) kunnen de service niet meer bereiken. Begin met `PERMISSIVE` en schakel pas over naar `STRICT` zodra alle clients gemesht zijn.
- **Server-first protocollen zonder poortnaamgeving**: Protocollen zoals MySQL, SMTP of PostgreSQL waarbij de server als eerste spreekt kunnen vertraging geven als de proxy het protocol moet raden. Geef service-poorten altijd een expliciet prefix (zoals `tcp-postgres` of `http-api`).
- **Vergeten de Trust Anchor CA tijdig te roteren**: Hoewel workload-certificaten automatisch roteren, heeft het root- of issuer-certificaat van de mesh een einddatum. Beheer het issuer-certificaat bij voorkeur geautomatiseerd via `cert-manager`.

## Controle achteraf

- `linkerd check` (of `istioctl analyze -n productie`) meldt geen fouten of waarschuwingen.
- Alle verwachte deployments tonen `2/2` (applicatie + proxy) in `kubectl -n productie get pods`.
- Traffic-inspectie (`linkerd viz tap` of Kiali bij Istio) bevestigt dat verkeer tussen pods daadwerkelijk versleuteld (`tls=true`) verloopt.
