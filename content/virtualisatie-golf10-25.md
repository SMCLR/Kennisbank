---
id: virt-k8s-kubelet-journalctl-node-notready
title: Kubernetes Node in status NotReady diagnosticeren via kubelet, containerd en journalctl
category: virtualisatie
subcategory: Kubernetes
description: Stapsgewijze diagnose van een Kubernetes-node in status NotReady door kubelet, containerd, schijfruimte en systemd-logs gericht te onderzoeken.
kind: troubleshooting
platform: Kubernetes / Linux
difficulty: gevorderd
tech: [Kubernetes, Linux, containerd]
tags: [kubernetes, kubelet, containerd, notready, journalctl, troubleshooting, crictl, node-status]
wp: [B1-K2-W2, P2-K2-W1]
related: [kubernetes-node-drain-onderhoud, virt-k8s-certificaten-kubeadm-certs-renew, virt-k8s-kube-proxy-iptables-ipvs-nftables]
status: practice
errorcodes: []
source: Kubernetes Documentation | https://kubernetes.io/docs/tasks/debug/debug-cluster/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Kubernetes-worker of control-plane node die naar status `NotReady` springt snel en systematisch diagnosticeren. Je gebruikt dit stappenplan zodra een node geen heartbeats meer stuurt naar de API-server, pods niet meer ingepland worden of bestaande workloads geëvacueerd dreigen te worden.

## Architectuur en kernbegrippen

De status `Ready` van een node wordt bewaakt door de `kubelet`-daemon op de node zelf. Deze controleert periodiek de gezondheid van de container runtime (`containerd`), de beschikbare schijfruimte, het geheugen en de CNI-netwerkplug-in, en stuurt elke 10 seconden een Lease-object naar de API-server. Als de API-server binnen `node-monitor-grace-period` (standaard 40 seconden) geen update ontvangt, markeert de `kube-controller-manager` de node als `NotReady` met `Reason: NodeStatusUnknown`.

| Node Condition / Laag | Veelvoorkomende oorzaak | Primaire bron voor diagnose |
| --- | --- | --- |
| `Ready = Unknown` | `kubelet` gestopt, netwerkbreuk of verlopen clientcertificaat | `systemctl status kubelet`, `journalctl -u kubelet` |
| `Ready = False` (`PLEG is not healthy`) | `containerd` vastgelopen of hoge I/O-wait op opslag | `systemctl status containerd`, `crictl ps` |
| `DiskPressure = True` | Root- of `/var/lib/containerd`-partitie boven drempelwaarde | `df -h`, `df -i`, `crictl images` |
| `MemoryPressure = True` | Geheugentekort of OOM-killer actief op de node | `free -m`, `dmesg -T` |
| `NetworkUnavailable = True` | CNI-daemon (Calico, Cilium, Flannel) niet gestart | `kubectl get pods -n kube-system -o wide` |

## Stappenplan en diagnosecommando's

Controleer eerst vanaf een beheerwerkstation de exacte condities en events van de getroffen node:

```bash safe
kubectl get nodes -o wide
kubectl describe node worker-02
kubectl get events --field-selector involvedObject.name=worker-02 --sort-by=.lastTimestamp
```

Log daarna via SSH in op de getroffen node en controleer de status en recente logregels van `kubelet` en `containerd`, plus schijf- en geheugengebruik:

```bash safe
systemctl status kubelet containerd --no-pager
journalctl -u kubelet -n 100 --no-pager
journalctl -u containerd -n 50 --no-pager
df -h
df -i
crictl info
```

Als `containerd` of `kubelet` vastgelopen is of na het vrijmaken van schijfruimte opnieuw gestart moet worden, herstart je de services gericht:

```bash change admin
sudo crictl rmi --prune
sudo systemctl restart containerd
sudo systemctl restart kubelet
```

## Voorbeeld

Uitvoer van `kubectl describe node worker-02` en `journalctl -u kubelet` bij een verbroken runtime-koppeling en verlopen certificaat:

```text output
Conditions:
  Type             Status  LastHeartbeatTime                 Reason                       Message
  ----             ------  -----------------                 ------                       -------
  MemoryPressure   False   Thu, 10 Dec 2026 09:12:04 +0000   KubeletHasSufficientMemory   kubelet has sufficient memory available
  DiskPressure     False   Thu, 10 Dec 2026 09:12:04 +0000   KubeletHasNoDiskPressure     kubelet has no disk pressure
  PIDPressure      False   Thu, 10 Dec 2026 09:12:04 +0000   KubeletHasSufficientPID      kubelet has sufficient PID available
  Ready            False   Thu, 10 Dec 2026 09:12:04 +0000   KubeletNotReady              container runtime status check may not have completed yet

Dec 10 09:11:58 worker-02 kubelet[1428]: E1210 09:11:58.214102 1428 remote_runtime.go:193] "RunPodSandbox from runtime service failed" err="rpc error: code = Unavailable desc = connection error: desc = \"transport: Error while dialing: dial unix /run/containerd/containerd.sock: connect: connection refused\""
```

## Veelvoorkomende fouten

- **Direct een reboot uitvoeren zonder logs te lezen**: Hiermee verlies je vluchtige context uit `dmesg` en tijdelijke foutmeldingen, waardoor een terugkerend probleem (zoals OOM of volle `/var/lib/kubelet`) onopgelost blijft.
- **Swap per ongeluk weer ingeschakeld na OS-onderhoud**: Standaard weigert `kubelet` te starten wanneer swap actief is (`failSwapOn: true`), wat zichtbaar is in `journalctl -u kubelet`. Controleer met `swapon --show` en `/etc/fstab`.
- **Verlopen kubelet-clientcertificaat negeren**: Als `journalctl -u kubelet` `x509: certificate has expired` toont, helpt een herstart van `kubelet` niet; het certificaat moet vernieuwd of opnieuw gebootstrapt worden.
- **Alleen `df -h` controleren bij `DiskPressure`**: Ook uitgeputte inodes (`df -i`) op `/var/lib/containerd` of `/var/log` veroorzaken schrijfproblemen voor pods en kubelet.

## Controle achteraf

- `kubectl get node worker-02` toont weer status `Ready` zonder `SchedulingDisabled` (tenzij de node bewust is gecordond).
- `systemctl is-active kubelet containerd` geeft twee keer `active` terug.
- `kubectl describe node worker-02` toont `MemoryPressure=False`, `DiskPressure=False`, `PIDPressure=False` en `Ready=True`.
- Bestaande en nieuwe pods op de node bereiken de status `Running`.

---
id: virt-k8s-kube-proxy-iptables-ipvs-nftables
title: Kubernetes Service-routing begrijpen: iptables, IPVS, nftables en eBPF vergeleken
category: virtualisatie
subcategory: Kubernetes
description: Vergelijking van de dataplane-modi voor Kubernetes Services (iptables, IPVS, nftables en eBPF/Cilium) inclusief inspectiecommando's.
kind: concept
platform: Kubernetes / Linux
difficulty: gevorderd
tech: [Kubernetes, Linux, Netwerk]
tags: [kubernetes, kube-proxy, iptables, ipvs, nftables, ebpf, cilium, clusterip, service-routing]
wp: [B1-K2-W1, P2-K1-W1]
related: [kubernetes-basisbegrippen-pods-services, kubernetes-networkpolicy-pod-isolatie, virt-k8s-dns-debugging-dnsutils-nslookup]
status: practice
errorcodes: []
source: Kubernetes Documentation | https://kubernetes.io/docs/reference/networking/virtual-ips/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe Kubernetes een virtueel `ClusterIP` of `NodePort` vertaalt naar echte Pod-IP's en waarom de keuze tussen `iptables`, `IPVS`, `nftables` en `eBPF` directe impact heeft op schaalbaarheid, latency en CPU-gebruik op grote clusters.

## Architectuur en kernbegrippen

Een Kubernetes `Service` heeft geen eigen netwerkinterface; het `ClusterIP` bestaat uitsluitend als routing- en DNAT-regels op elke node. Traditioneel synchroniseert `kube-proxy` de `EndpointSlice`-objecten vanuit de API-server naar kernelregels. Bij een eBPF-gebaseerde CNI zoals Cilium vervangt eBPF `kube-proxy` volledig en vindt de vertaling direct in de Linux-kernel plaats via hash-maps.

| Modus | Mechanisme | Complexiteit lookup | Loadbalancing-algoritme | Praktisch toepassingsgebied |
| --- | --- | --- | --- | --- |
| `iptables` | Lineaire NAT-regels per Service | O(n) | Kansgebaseerd (random) | Kleine tot middelgrote clusters (< 1.000 Services) |
| `IPVS` | Linux-kernel hash-tabellen | O(1) | Round-robin, least-conn, source-hash | Grote clusters met duizenden Services |
| `nftables` | Moderne Netfilter-vervanger van iptables | O(1) via maps/sets | Kansgebaseerd (random) | Nieuwe Kubernetes-clusters (1.31+ GA-pad) |
| `eBPF` (zonder kube-proxy) | Kernel-hooks (`sock_ops`, `tc`/XDP) | O(1) | Hash-maps, Maglev, DSR | High-performance productieclusters (bijv. Cilium) |

## Configuratie en inspectiecommando's

Controleer welke proxy-modus op het cluster actief is via de `kube-proxy`-ConfigMap en logs:

```bash safe
kubectl -n kube-system get cm kube-proxy -o yaml | grep -E "mode:|strictARP:"
kubectl -n kube-system logs -l k8s-app=kube-proxy --tail=30
```

Inspecteer op een Linux-node de gegenereerde kernelregels afhankelijk van de actieve modus (`iptables`, `ipvs` of `nftables`):

```bash safe
sudo iptables-save -t nat | grep KUBE-SVC | head -n 20
sudo ipvsadm -Ln
sudo nft list table ip kube-proxy
```

Bij een cluster met Cilium in `kube-proxy`-replacement-modus controleer je de Service-maps direct vanuit een Cilium-agent pod:

```bash safe
kubectl -n kube-system exec ds/cilium -- cilium-dbg service list
```

## Voorbeeld

Uitvoer van `sudo ipvsadm -Ln` op een node waar `kube-proxy` in IPVS-modus draait voor een `ClusterIP`-service op `10.96.45.12:80`:

```text output
IP Virtual Server version 1.2.1 (size=4096)
Prot LocalAddress:Port Scheduler Flags
  -> RemoteAddress:Port           Forward Weight ActiveConn InActConn
TCP  10.96.0.1:443 rr
  -> 192.168.10.11:6443           Masq    1      4          0
TCP  10.96.45.12:80 rr
  -> 10.244.1.18:8080             Masq    1      2          11
  -> 10.244.2.24:8080             Masq    1      1          14
```

## Veelvoorkomende fouten

- **IPVS inschakelen zonder kernelmodules te laden**: Als `ip_vs`, `ip_vs_rr`, `ip_vs_wrr`, `ip_vs_sh` en `nf_conntrack` niet geladen zijn, valt `kube-proxy` stilzwijgend terug op `iptables`.
- **`strictARP: false` laten staan bij MetalLB + IPVS**: In IPVS-modus bindt `kube-proxy` Service-IP's op een dummy-interface (`kube-ipvs0`). Zonder `strictARP: true` reageren alle nodes op ARP-verzoeken voor LoadBalancer-IP's, wat leidt tot instabiele verbindingen.
- **Tegelijk `kube-proxy` en Cilium eBPF kube-proxy-replacement draaien**: Dubbele DNAT-regels veroorzaken onvoorspelbare pakketverliezen en verbroken verbindingen naar `NodePort`-services.
- **Conntrack-tabel onderschatten bij veel korte verbindingen**: Ongeacht de modus leidt een volle `nf_conntrack`-tabel tot stilzwijgend droppen van pakketten; controleer `sysctl net.netfilter.nf_conntrack_count` tegen `nf_conntrack_max`.

## Controle achteraf

- `kubectl -n kube-system logs -l k8s-app=kube-proxy` bevestigt de gewenste modus (`Using ipvs Proxier` of `Using nftables Proxier`) zonder fallback-waarschuwingen.
- Een test-`ClusterIP` is bereikbaar vanaf meerdere nodes en verdeelt verkeer over alle gezonde `EndpointSlice`-backends.
- `sysctl net.netfilter.nf_conntrack_count` blijft ruim onder `net.netfilter.nf_conntrack_max`.

---
id: virt-k8s-local-path-nfs-subdir-provisioner
title: Dynamische opslag op kleine/homelab Kubernetes-clusters met local-path-provisioner en NFS CSI
category: virtualisatie
subcategory: Kubernetes
description: Dynamische PersistentVolume-provisioning opzetten in kleine Kubernetes-clusters met Rancher local-path-provisioner en de officiële NFS CSI-driver.
kind: procedure
platform: Kubernetes / Linux
difficulty: gemiddeld
tech: [Kubernetes, NFS, Opslag]
tags: [kubernetes, storageclass, local-path-provisioner, nfs-csi, pvc, pv, dynamische-opslag, homelab]
wp: [B1-K2-W1, P2-K1-W2]
related: [kubernetes-pvc-storageclass-diagnose, virtualisatie-kubernetes-persistentvolume-pvc-opslag, virt-k8s-finalizers-terminating-namespace]
status: practice
errorcodes: []
source: Kubernetes CSI NFS Driver | https://github.com/kubernetes-csi/csi-driver-nfs | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Automatisch `PersistentVolume`-objecten (PV's) laten aanmaken zodra een applicatie een `PersistentVolumeClaim` (PVC) aanvraagt, zonder zware gedistribueerde opslag zoals Ceph of Longhorn te hoeven draaien. Ideaal voor kleine clusters, edge-locaties en homelabs.

## Architectuur en kernbegrippen

Zonder dynamische provisioner moet een beheerder elk PV handmatig vooraf aanmaken. Met een `StorageClass` en een provisioner-controller maakt Kubernetes automatisch een directory op een lokale schijf of op een centrale NFS-share aan en koppelt deze direct aan de PVC.

| Eigenschap | Rancher `local-path-provisioner` | Kubernetes `csi-driver-nfs` |
| --- | --- | --- |
| Opslaglocatie | Lokale map op de worker-node (`/opt/local-path-provisioner`) | Centrale NFSv3/v4-server op het netwerk |
| AccessModes | `ReadWriteOnce` (RWO) | `ReadWriteOnce` (RWO) en `ReadWriteMany` (RWX) |
| Pod-verplaatsing tussen nodes | Beperkt: Pod blijft gebonden aan de node met de data | Vrij: elke node kan dezelfde NFS-share mounten |
| VolumeBindingMode | `WaitForFirstConsumer` (aanbevolen) | `Immediate` of `WaitForFirstConsumer` |
| Beste gebruik | Databases met eigen replicatie, caches, single-node | Gedeelde content, statische assets, verplaatsbare pods |

## Configuratie en stappenplan

Installeer de `local-path-provisioner` of de officiële `csi-driver-nfs` via Helm (zorg dat op elke Linux-node `nfs-common` of `nfs-utils` is geïnstalleerd voor NFS):

```bash change admin
kubectl apply -f https://raw.githubusercontent.com/rancher/local-path-provisioner/v0.0.30/deploy/local-path-storage.yaml

helm repo add csi-driver-nfs https://raw.githubusercontent.com/kubernetes-csi/csi-driver-nfs/master/charts
helm repo update
helm install csi-driver-nfs csi-driver-nfs/csi-driver-nfs --namespace kube-system
```

Maak daarna een `StorageClass` voor de NFS CSI-driver aan en stel desgewenst één standaard `StorageClass` in:

```yaml
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: nfs-csi
  annotations:
    storageclass.kubernetes.io/is-default-class: "true"
provisioner: nfs.csi.k8s.io
parameters:
  server: 192.168.20.50
  share: /export/k8s-volumes
reclaimPolicy: Delete
volumeBindingMode: Immediate
mountOptions:
  - nfsvers=4.1
```

Pas het manifest toe en test direct met een kleine PVC:

```bash change admin
kubectl apply -f storageclass-nfs-csi.yaml
```

```bash safe
kubectl get storageclass
kubectl -n kube-system get pods -l app=csi-nfs-controller
```

## Voorbeeld

Uitvoer van `kubectl get sc,pvc,pv` nadat een test-PVC dynamisch door de NFS CSI-driver is aangemaakt en gebonden:

```text output
NAME                                         PROVISIONER             RECLAIMPOLICY   VOLUMEBINDINGMODE      ALLOWVOLUMEEXPANSION   AGE
storageclass.storage.k8s.io/local-path       rancher.io/local-path   Delete          WaitForFirstConsumer   false                  12m
storageclass.storage.k8s.io/nfs-csi (default) nfs.csi.k8s.io         Delete          Immediate              false                  4m

NAME                             STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS   AGE
persistentvolumeclaim/data-pvc   Bound    pvc-9b24e8a1-3c7d-4e11-9a14-0c812f3b5a10   5Gi        RWX            nfs-csi        18s

NAME                                                        CAPACITY   ACCESS MODES   RECLAIM POLICY   STATUS   CLAIM              STORAGECLASS   AGE
persistentvolume/pvc-9b24e8a1-3c7d-4e11-9a14-0c812f3b5a10   5Gi        RWX            Delete           Bound    default/data-pvc   nfs-csi        18s
```

## Veelvoorkomende fouten

- **Geen NFS-clientpakket op de worker-nodes**: Zonder `nfs-common` (Debian/Ubuntu) of `nfs-utils` (RHEL/Rocky) blijft de pod hangen in `ContainerCreating` met `mount failed: bad option`.
- **`root_squash` actief op de NFS-export**: Wanneer de NFS-server `root_squash` afdwingt, kan de provisioner of init-container geen submap aanmaken of `chown` uitvoeren. Gebruik `no_root_squash` (of een vaste UID/GID-mapping) binnen een afgeschermd VLAN.
- **Twee StorageClasses als `default` markeren**: Als zowel `local-path` als `nfs-csi` de annotatie `is-default-class: "true"` heeft, weigert Kubernetes nieuwe PVC's zonder expliciete `storageClassName` te binden.
- **Databasebestanden op NFS plaatsen zonder goede locking**: SQLite en zware relationele databases ervaren corruptie of trage I/O over NFS; gebruik hiervoor liever `local-path` met applicatie-backups of block-storage.

## Controle achteraf

- `kubectl get storageclass` toont exact één `(default)` StorageClass.
- Een test-PVC gaat binnen enkele seconden naar `Bound` en een test-pod kan bestanden lezen en schrijven in het gekoppelde pad.
- Bij het verwijderen van de test-PVC ruimt de provisioner het onderliggende PV en de submap op wanneer `reclaimPolicy: Delete` actief is.

---
id: virt-k8s-certificaten-kubeadm-certs-renew
title: Kubernetes control-plane certificaten controleren en vernieuwen met kubeadm certs check-expiration
category: virtualisatie
subcategory: Kubernetes
description: Geldigheid van kubeadm control-plane certificaten controleren en veilig vernieuwen voordat het cluster onbereikbaar wordt.
kind: procedure
platform: Kubernetes / Linux
difficulty: gevorderd
tech: [Kubernetes, kubeadm, Linux]
tags: [kubernetes, kubeadm, certificaten, pki, tls, control-plane, check-expiration, renew]
wp: [B1-K2-W2, P2-K2-W1]
related: [virt-k8s-kubelet-journalctl-node-notready, kubernetes-node-drain-onderhoud, virt-k8s-k9s-lens-clusterbeheer-cli]
status: practice
errorcodes: []
source: Kubernetes Documentation | https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-certs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Control-plane certificaten in een met `kubeadm` uitgerold Kubernetes-cluster tijdig inspecteren en vernieuwen. Standaard zijn door `kubeadm` uitgegeven client- en servercertificaten één jaar geldig; als deze verlopen, weigert de API-server alle verbindingen en valt het clusterbeheer stil.

## Architectuur en kernbegrippen

De PKI-bestanden staan op elke control-plane node onder `/etc/kubernetes/pki/`. De eigen Certificate Authorities (`ca.crt`, `etcd/ca.crt`, `front-proxy-ca.crt`) zijn standaard 10 jaar geldig, maar de ondertekende bladcertificaten voor de API-server, scheduler, controller-manager, etcd en `admin.conf` verlopen na 1 jaar. Tijdens een reguliere `kubeadm upgrade` worden certificaten automatisch vernieuwd, maar op clusters die minder vaak geüpgraded worden is handmatige vernieuwing noodzakelijk.

| Certificaat / Kubeconfig | Locatie | Functie | Standaard geldigheid |
| --- | --- | --- | --- |
| `apiserver` | `/etc/kubernetes/pki/apiserver.crt` | TLS-servercertificaat van `kube-apiserver` | 1 jaar |
| `apiserver-kubelet-client` | `/etc/kubernetes/pki/apiserver-kubelet-client.crt` | Authenticatie van API-server naar kubelets | 1 jaar |
| `etcd-server` / `etcd-peer` | `/etc/kubernetes/pki/etcd/` | Versleuteling en peer-authenticatie binnen etcd | 1 jaar |
| `admin.conf` | `/etc/kubernetes/admin.conf` | Cluster-admin kubeconfig voor beheerders | 1 jaar |
| `ca` / `etcd-ca` | `/etc/kubernetes/pki/ca.crt` | Root-CA's van het cluster | 10 jaar |

## Stappenplan en commando's

Controleer op elke control-plane node eerst de resterende looptijd van alle certificaten:

```bash safe
sudo kubeadm certs check-expiration
```

Maak vóór het vernieuwen een back-up van de volledige PKI-map en kubeconfigs, vernieuw daarna alle certificaten en herstart de static pods van de control plane (en `kubelet`):

```bash change admin
sudo cp -a /etc/kubernetes /root/backup-k8s-pki-$(date +%F)
sudo kubeadm certs renew all
sudo cp /etc/kubernetes/admin.conf "$HOME/.kube/config"
sudo chown "$(id -u):$(id -g)" "$HOME/.kube/config"
```

Static pods laden nieuwe certificaten niet altijd direct opnieuw in. Herstart ze door de manifesten tijdelijk te verplaatsen of de containers via `crictl` te stoppen (kubelet start ze direct opnieuw op):

```bash change admin
sudo crictl pods --name 'kube-apiserver|kube-controller-manager|kube-scheduler|etcd' -q | xargs -r sudo crictl stopp
sudo systemctl restart kubelet
```

## Voorbeeld

Uitvoer van `sudo kubeadm certs check-expiration` na het vernieuwen van de certificaten:

```text output
CERTIFICATE                EXPIRES                  RESIDUAL TIME   CERTIFICATE AUTHORITY   EXTERNALLY MANAGED
admin.conf                 Dec 10, 2027 09:42 UTC   364d            ca                      no
apiserver                  Dec 10, 2027 09:42 UTC   364d            ca                      no
apiserver-etcd-client      Dec 10, 2027 09:42 UTC   364d            etcd-ca                 no
apiserver-kubelet-client   Dec 10, 2027 09:42 UTC   364d            ca                      no
controller-manager.conf    Dec 10, 2027 09:42 UTC   364d            ca                      no
etcd-healthcheck-client    Dec 10, 2027 09:42 UTC   364d            etcd-ca                 no
etcd-peer                  Dec 10, 2027 09:42 UTC   364d            etcd-ca                 no
etcd-server                Dec 10, 2027 09:42 UTC   364d            etcd-ca                 no
front-proxy-client         Dec 10, 2027 09:42 UTC   364d            front-proxy-ca          no
scheduler.conf             Dec 10, 2027 09:42 UTC   364d            ca                      no

CERTIFICATE AUTHORITY      EXPIRES                  RESIDUAL TIME   EXTERNALLY MANAGED
ca                         Dec 08, 2035 14:10 UTC   8y              ca                      no
etcd-ca                    Dec 08, 2035 14:10 UTC   8y              etcd-ca                 no
front-proxy-ca             Dec 08, 2035 14:10 UTC   8y              front-proxy-ca          no
```

## Veelvoorkomende fouten

- **Alleen één control-plane node vernieuwen in een HA-cluster**: In een 3-node HA-cluster moet `kubeadm certs renew all` op elke control-plane node afzonderlijk worden uitgevoerd, anders verlopen de overige twee nodes alsnog.
- **Vergeten `~/.kube/config` bij te werken**: `kubeadm certs renew all` vernieuwt `/etc/kubernetes/admin.conf`, maar kopieert dit niet automatisch naar gebruikersprofielen of externe CI/CD-runners, wat leidt tot `You must be logged in to the server (Unauthorized)`.
- **Control-plane static pods niet herstarten**: Zonder herstart blijven `kube-apiserver` en `etcd` het oude certificaat uit het geheugen serveren, ondanks dat de bestanden op schijf vernieuwd zijn.
- **Geen monitoring instellen op verloopdatum**: Zonder een Prometheus-alert (bijv. via `x509-certificate-exporter`) of geplande check merk je een bijna verlopen certificaat pas op wanneer het cluster al uitgevallen is.

## Controle achteraf

- `sudo kubeadm certs check-expiration` toont `364d` (of ~1 jaar) voor alle control-plane certificaten op elke master-node.
- `kubectl get nodes` en `kubectl get pods -n kube-system` reageren foutloos met het vernieuwde `~/.kube/config`.
- `openssl s_client -connect 127.0.0.1:6443 </dev/null 2>/dev/null | openssl x509 -noout -dates` bevestigt dat de actieve `kube-apiserver` daadwerkelijk het nieuwe certificaat presenteert.

---
id: virt-k8s-helm-upgrade-rollback-history
title: Helm-releases veilig upgraden, diffs bekijken en terugdraaien met helm history en helm rollback
category: virtualisatie
subcategory: Kubernetes
description: Helm-releases gecontroleerd upgraden met dry-run, diff-analyse, atomic rollback en versiegeschiedenis via helm history en helm rollback.
kind: procedure
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, Helm, GitOps]
tags: [kubernetes, helm, upgrade, rollback, history, helm-diff, releases, atomic]
wp: [P2-K1-W2, P2-K2-W1]
related: [kubernetes-deployment-rollout-rollback, kubernetes-configmap-secret-updatebeheer, virt-k8s-k9s-lens-clusterbeheer-cli]
status: practice
errorcodes: []
source: Helm Documentation | https://helm.sh/docs/helm/helm_upgrade/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Applicaties die met Helm zijn uitgerold veilig bijwerken naar nieuwe chart-versies of configuratiewaarden, wijzigingen vooraf zichtbaar maken en bij verstoring direct terugkeren naar een bewezen gezonde revisie.

## Architectuur en kernbegrippen

Helm bewaart elke uitgerolde revisie van een release standaard als een Kubernetes `Secret` (met label `owner=helm`) in dezelfde namespace als de release. Hierdoor kent Helm altijd de exacte gerenderde manifesten en gebruikte `values` van eerdere revisies. Een `helm rollback` past de manifesten van de gekozen revisie opnieuw toe en maakt daar een nieuw revisienummer van aan.

| Commando / Vlag | Functie | Wanneer gebruiken |
| --- | --- | --- |
| `helm diff upgrade` (plug-in) | Toont exacte YAML-verschillen t.o.v. de live release | Altijd vóór elke productie-upgrade |
| `helm upgrade --dry-run --debug` | Valideert templates en API-schema zonder te wijzigen | Bij aanpassing van eigen charts of complexe values |
| `--atomic` | Draait automatisch terug als de upgrade faalt of time-out | Voor kritieke releases met `ReadinessProbe` |
| `--timeout 5m` | Maximale wachttijd voordat `--atomic` of `--wait` faalt | Voorkomt eindeloos hangen bij `ImagePullBackOff` |
| `helm history <release>` | Toont alle revisies, statussen en chart-versies | Voor audit en het kiezen van een rollback-doel |
| `helm rollback <release> <rev>` | Herstelt een eerdere revisie als nieuwe revisie | Direct herstel na een mislukte wijziging |

## Configuratie en stappenplan

Inspecteer eerst de huidige release, de gebruikte waarden en de verwachte wijzigingen zonder iets aan het cluster te veranderen:

```bash safe
helm list -n ingress-nginx
helm history ingress-nginx -n ingress-nginx
helm get values ingress-nginx -n ingress-nginx
helm diff upgrade ingress-nginx ingress-nginx/ingress-nginx -n ingress-nginx -f values-prod.yaml --version 4.11.3
```

Voer daarna de upgrade uit met `--atomic` en `--timeout`, zodat Helm bij een niet-gezonde rollout automatisch terugdraait:

```bash change admin
helm upgrade ingress-nginx ingress-nginx/ingress-nginx \
  --namespace ingress-nginx \
  --version 4.11.3 \
  --values values-prod.yaml \
  --atomic \
  --timeout 5m
```

Mocht na de upgrade toch functionele regressie optreden (terwijl de pods wel `Ready` zijn), draai dan handmatig terug naar de vorige gezonde revisie (bijvoorbeeld revisie `4`):

```bash change admin
helm rollback ingress-nginx 4 --namespace ingress-nginx --wait --timeout 5m
```

## Voorbeeld

Uitvoer van `helm history ingress-nginx -n ingress-nginx` na een mislukte upgrade en een geslaagde rollback:

```text output
REVISION	UPDATED                 	STATUS    	CHART                	APP VERSION	DESCRIPTION
3       	Mon Nov 09 10:15:22 2026	superseded	ingress-nginx-4.10.1 	1.10.1     	Upgrade complete
4       	Thu Dec 03 14:02:11 2026	superseded	ingress-nginx-4.11.2 	1.11.2     	Upgrade complete
5       	Thu Dec 10 09:20:04 2026	superseded	ingress-nginx-4.11.3 	1.11.3     	Upgrade complete
6       	Thu Dec 10 09:28:41 2026	deployed  	ingress-nginx-4.11.2 	1.11.2     	Rollback to 4
```

## Veelvoorkomende fouten

- **`--reuse-values` combineren met een nieuwe chart-versie**: Hierdoor worden oude standaardwaarden van een vorige chart-versie meegenomen, wat nieuwe vereiste velden kan overschrijven. Beheer liever een expliciet `values-prod.yaml`-bestand in Git.
- **Vergeten dat Helm CRD's niet automatisch upgradet**: CustomResourceDefinitions in de `crds/`-map van een chart worden bij `helm install` aangebracht, maar door `helm upgrade` overgeslagen. Controleer altijd de release notes op vereiste CRD-updates.
- **Release vastgelopen in status `pending-upgrade`**: Als een terminalverbinding tijdens een upgrade wegvalt, blokkeert Helm volgende acties met `another operation (install/upgrade/rollback) is in progress`. Los dit op met `helm rollback <release> <laatste-goede-revisie>`.
- **Database-migraties vergeten bij rollback**: `helm rollback` herstelt Kubernetes-manifesten, maar draait geen destructieve SQL-schemamigraties terug.

## Controle achteraf

- `helm status <release> -n <namespace>` meldt `STATUS: deployed` met het verwachte revisienummer.
- `kubectl get pods -n <namespace>` toont alle pods in `Running` en `READY` zonder stijgende herstarts.
- `helm history <release> -n <namespace>` registreert de upgrade of rollback overzichtelijk voor auditdoeleinden.

---
id: virt-k8s-dns-debugging-dnsutils-nslookup
title: DNS-problemen in Kubernetes-pods stap voor stap onderzoeken met een tijdelijke debug-pod
category: virtualisatie
subcategory: Kubernetes
description: Interne en externe DNS-resolutie in Kubernetes troubleshooten met een tijdelijke debug-pod, nslookup, /etc/resolv.conf en CoreDNS-logs.
kind: troubleshooting
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, CoreDNS, Netwerk]
tags: [kubernetes, coredns, dns, nslookup, dig, ndots, troubleshooting, resolv-conf]
wp: [B1-K2-W2, P2-K2-W1]
related: [kubernetes-basisbegrippen-pods-services, kubernetes-networkpolicy-pod-isolatie, virt-k8s-kube-proxy-iptables-ipvs-nftables]
status: practice
errorcodes: []
source: Kubernetes Documentation | https://kubernetes.io/docs/tasks/administer-cluster/dns-debugging-resolution/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vaststellen waarom een applicatiepod interne Kubernetes Services of externe domeinnamen niet kan opzoeken. Met een tijdelijke debug-pod isoleer je of de oorzaak zit in de pod-configuratie, CoreDNS, een `NetworkPolicy` of de upstream DNS-server van het netwerk.

## Architectuur en kernbegrippen

Elke pod krijgt van `kubelet` een eigen `/etc/resolv.conf` toegewezen met als `nameserver` het `ClusterIP` van de `kube-dns`-service (afgehandeld door CoreDNS in `kube-system`), een `search`-lijst voor de eigen namespace en standaard `options ndots:5`. Namen met minder dan vijf punten worden dus eerst tegen alle search-domeinen geprobeerd voordat ze als externe FQDN worden opgevraagd.

| Onderdeel | Controlepunt | Typisch symptoom bij fout |
| --- | --- | --- |
| `/etc/resolv.conf` in pod | `nameserver`, `search`, `ndots:5` | Verkeerde nameserver of hoge latency door search-expansie |
| `kube-dns` Service & Endpoints | `kubectl -n kube-system get svc,ep kube-dns` | `connection timed out; no servers could be reached` |
| CoreDNS-pods & Corefile | `kubectl -n kube-system get cm coredns` | `SERVFAIL`, `REFUSED` of crashloop bij forward-lus |
| `NetworkPolicy` | Uitgaand UDP/TCP poort 53 naar `kube-system` | Timeout vanuit één specifieke namespace |

## Stappenplan en diagnosecommando's

Start een tijdelijke, interactieve debug-pod in exact dezelfde namespace als de getroffen applicatie (zodat dezelfde `NetworkPolicy` en `search`-domeinen gelden):

```bash change admin
kubectl run dns-debug --rm -it --restart=Never --namespace app-prod --image=registry.k8s.io/e2e-test-images/jessie-dnsutils:1.3 -- sh
```

Voer binnen de debug-pod de volgende controles uit op resolv-configuratie, interne service-resolutie en externe resolutie:

```bash safe
cat /etc/resolv.conf
nslookup kubernetes.default.svc.cluster.local
nslookup api-backend
dig +search api-backend
nslookup deb.debian.org
```

Controleer vanaf het beheerwerkstation de CoreDNS-pods, de `kube-dns`-endpoints en de CoreDNS-configuratie:

```bash safe
kubectl -n kube-system get pods -l k8s-app=kube-dns -o wide
kubectl -n kube-system get endpoints kube-dns
kubectl -n kube-system get configmap coredns -o yaml
kubectl -n kube-system logs -l k8s-app=kube-dns --tail=50
```

## Voorbeeld

Uitvoer in de debug-pod waarin een interne service slaagt maar externe resolutie een `SERVFAIL` teruggeeft door een onbereikbare upstream-forwarder:

```text output
/ # cat /etc/resolv.conf
search app-prod.svc.cluster.local svc.cluster.local cluster.local
nameserver 10.96.0.10
options ndots:5

/ # nslookup kubernetes.default.svc.cluster.local
Server:		10.96.0.10
Address:	10.96.0.10#53

Name:	kubernetes.default.svc.cluster.local
Address: 10.96.0.1

/ # nslookup deb.debian.org
Server:		10.96.0.10
Address:	10.96.0.10#53

** server can't find deb.debian.org: SERVFAIL
```

## Veelvoorkomende fouten

- **Uitgaand poort 53 blokkeren in een default-deny `NetworkPolicy`**: Zodra je een `egress`-beleid toepast op een namespace zonder expliciet UDP en TCP poort 53 naar `kube-system` toe te staan, faalt elke DNS-query stilzwijgend met een timeout.
- **CoreDNS-forwardinglus (`Loop detected`)**: Wanneer de host-node `127.0.0.53` (systemd-resolved) in `/etc/resolv.conf` heeft staan, kan CoreDNS zichzelf blijven aanroepen en in `CrashLoopBackOff` belanden. Configureer `kubelet` met `--resolv-conf=/run/systemd/resolve/resolv.conf` of zet expliciete upstream DNS-servers in de Corefile.
- **Onnodige DNS-belasting door `ndots:5`**: Een externe naam als `api.extern.nl` heeft slechts 2 punten, waardoor pods eerst vier mislukte interne lookups doen. Sluit veelgebruikte externe namen af met een punt (`api.extern.nl.`) of verlaag `ndots` via `pod.spec.dnsConfig`.
- **Debuggen vanuit de `default`-namespace**: DNS-problemen door korte servicenamen of namespace-gebonden `NetworkPolicy`-regels zijn alleen betrouwbaar te reproduceren vanuit dezelfde namespace als de applicatie.

## Controle achteraf

- Zowel `nslookup kubernetes.default.svc.cluster.local` als een externe domeinnaam geven binnen enkele milliseconden een geldig IP-adres terug.
- `kubectl -n kube-system logs -l k8s-app=kube-dns` bevat geen `i/o timeout`, `SERVFAIL` of `Loop detected` fouten.
- De tijdelijke debug-pod is na het afsluiten automatisch verwijderd dankzij `--rm`.

---
id: virt-k8s-vertical-pod-autoscaler-rightsizing
title: Pod CPU- en geheugenaanvragen optimaliseren met VerticalPodAutoscaler (VPA) in aanbevelingsmodus
category: virtualisatie
subcategory: Kubernetes
description: CPU- en geheugen-requests van workloads datagedreven afstemmen met VerticalPodAutoscaler (VPA) in updateMode Off zonder ongewenste herstarts.
kind: procedure
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, VPA, Metrics Server]
tags: [kubernetes, vpa, vertical-pod-autoscaler, rightsizing, requests, limits, cpu, geheugen]
wp: [P2-K1-W1, P2-K2-W1]
related: [kubernetes-resource-requests-limits, kubernetes-deployment-rollout-rollback, virt-k8s-k9s-lens-clusterbeheer-cli]
status: practice
errorcodes: []
source: Kubernetes Autoscaler (VPA) | https://github.com/kubernetes/autoscaler/tree/master/vertical-pod-autoscaler | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Realistische CPU- en geheugen-`requests` bepalen op basis van daadwerkelijk historisch verbruik in plaats van nattevingerwerk. Door VerticalPodAutoscaler (VPA) in modus `Off` te draaien verzamel je veilige rightsizing-aanbevelingen zonder dat VPA zelfstandig pods herstart of botst met GitOps-beheer.

## Architectuur en kernbegrippen

VPA bestaat uit drie componenten: de `vpa-recommender` (leest actueel verbruik uit `metrics-server` en optioneel Prometheus en berekent aanbevelingen), de `vpa-updater` (evicteert pods als hun requests te ver afwijken) en de `vpa-admission-controller` (past requests aan bij het starten van nieuwe pods). In `updateMode: "Off"` doet alleen de recommender zijn werk.

| VPA-aanbevelingsveld | Betekenis | Praktische toepassing |
| --- | --- | --- |
| `lowerBound` | Ondergrens van normaal verbruik | Indicatie voor minimale baseline |
| `target` | Aanbevolen `requests` voor stabiel draaien | Direct bruikbaar als nieuwe `resources.requests` |
| `uncappedTarget` | Aanbeveling zonder `minAllowed`/`maxAllowed` begrenzing | Toont echte piekbehoefte buiten je beleid |
| `upperBound` | Bovengrens inclusief waargenomen pieken | Richtlijn voor `limits` (met name geheugen) |

## Configuratie en stappenplan

Controleer eerst of `metrics-server` en de VPA-CRD's aanwezig zijn in het cluster:

```bash safe
kubectl top nodes
kubectl get crd verticalpodautoscalers.autoscaling.k8s.io
kubectl -n kube-system get pods -l app.kubernetes.io/name=vpa
```

Maak daarna een `VerticalPodAutoscaler`-manifest aan in `updateMode: "Off"` voor een bestaand `Deployment`:

```yaml
apiVersion: autoscaling.k8s.io/v1
kind: VerticalPodAutoscaler
metadata:
  name: web-api-vpa
  namespace: app-prod
spec:
  targetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: web-api
  updatePolicy:
    updateMode: "Off"
  resourcePolicy:
    containerPolicies:
      - containerName: web-api
        minAllowed:
          cpu: 50m
          memory: 128Mi
        maxAllowed:
          cpu: 2
          memory: 2Gi
```

Pas het manifest toe en vraag na voldoende meettijd (bij voorkeur 24 uur tot een week representatief verkeer) de berekende aanbevelingen op:

```bash change admin
kubectl apply -f web-api-vpa.yaml
```

```bash safe
kubectl describe vpa web-api-vpa -n app-prod
kubectl get vpa web-api-vpa -n app-prod -o jsonpath='{.status.recommendation.containerRecommendations}'
```

## Voorbeeld

Uitvoer van `kubectl describe vpa web-api-vpa -n app-prod` na enkele dagen belasting:

```text output
Name:         web-api-vpa
Namespace:    app-prod
Spec:
  Target Ref:
    API Version:  apps/v1
    Kind:         Deployment
    Name:         web-api
  Update Policy:
    Update Mode:  Off
Status:
  Conditions:
    Status:  True
    Type:    RecommendationProvided
  Recommendation:
    Container Recommendations:
      Container Name:  web-api
      Lower Bound:
        Cpu:     65m
        Memory:  262144k
      Target:
        Cpu:     180m
        Memory:  384Mi
      Uncapped Target:
        Cpu:     180m
        Memory:  384Mi
      Upper Bound:
        Cpu:     420m
        Memory:  512Mi
```

## Veelvoorkomende fouten

- **VPA in `Auto`-modus combineren met HPA op CPU/geheugen**: Beide controllers sturen dan tegelijk op dezelfde metrische waarden, wat schommelend schaalgedrag veroorzaakt. Gebruik VPA in `Off`-modus of laat HPA alleen op aangepaste metrics (zoals requests per seconde) schalen.
- **Te snel aanbevelingen overnemen na 15 minuten**: Korte metingen missen nachtelijke batchjobs of piekuren. Wacht minimaal één volledige business-cyclus voordat je `requests` verlaagt.
- **VPA gebruiken zonder `metrics-server`**: Zonder werkende Metrics API blijft de status steken zonder `RecommendationProvided`.
- **Single-replica Deployment op `updateMode: "Auto"` zetten**: Omdat VPA pods moet evicten om nieuwe requests toe te passen, veroorzaakt `Auto` korte downtime op workloads met slechts één replica.

## Controle achteraf

- `kubectl get vpa -A` toont voor elk VPA-object ingevulde waarden onder `CPU` en `MEM` en `PROVIDED: True`.
- De overgenomen `target`-waarden in Git/Deployment verlagen verspilde clusterreservering zonder toename van `OOMKilled`-events of CPU-throttling.

---
id: virt-k8s-imagepullsecrets-private-registry
title: Private container-registries veilig koppelen aan Kubernetes-pods met imagePullSecrets
category: virtualisatie
subcategory: Kubernetes
description: Authenticatie voor private container-registries zoals Harbor, GHCR of Azure ACR inrichten met kubernetes.io/dockerconfigjson Secrets en ServiceAccounts.
kind: procedure
platform: Kubernetes
difficulty: beginner
tech: [Kubernetes, Container Registry, Beveiliging]
tags: [kubernetes, imagepullsecrets, secret, docker-registry, harbor, imagepullbackoff, serviceaccount]
wp: [B1-K2-W1, P2-K1-W2]
related: [kubernetes-configmap-secret-updatebeheer, kubernetes-basisbegrippen-pods-services, virt-k8s-helm-upgrade-rollback-history]
status: practice
errorcodes: []
source: Kubernetes Documentation | https://kubernetes.io/docs/tasks/configure-pod-container/pull-image-private-registry/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Kubernetes-nodes toegang geven tot container-images in een beveiligde private registry (zoals Harbor, GitHub Container Registry, GitLab Registry of Azure ACR) zonder credentials op elke worker-node handmatig te hoeven beheren.

## Architectuur en kernbegrippen

Wanneer `kubelet` een image uit een private registry ophaalt, stuurt het de inloggegevens mee die in een `Secret` van type `kubernetes.io/dockerconfigjson` staan. Je kunt dit Secret direct koppelen in `spec.imagePullSecrets` van een Pod of Deployment, of eenmalig koppelen aan een `ServiceAccount` zodat elke pod met dat account automatisch toegang krijgt.

| Methode | Bereik | Voordeel | Aandachtspunt |
| --- | --- | --- | --- |
| `spec.imagePullSecrets` in Pod/Deployment | Per workload | Expliciet zichtbaar in het manifest | Meer herhaling bij veel deployments |
| Koppeling op `ServiceAccount` | Alle pods met dit ServiceAccount | Centraal beheer per namespace/team | Nieuwe pods erven het automatisch |
| Read-only robot/deploy-token | Registry-zijde | Minimale rechten (*least privilege*) | Periodiek roteren en nooit persoonlijke accounts gebruiken |

## Configuratie en stappenplan

Maak in de doelnamespace een `docker-registry`-Secret aan met een read-only robotaccount of deploy-token (vervang de placeholders door waarden uit je kluis):

```bash change admin
kubectl create secret docker-registry harbor-pull-secret \
  --namespace app-prod \
  --docker-server=registry.intern.voorbeeld.nl \
  --docker-username='robot$k8s-puller' \
  --docker-password='<DEPLOY_TOKEN_UIT_KLUIS>'
```

Koppel het Secret aan een eigen `ServiceAccount` (of direct aan een Deployment):

```bash change admin
kubectl create serviceaccount app-runner --namespace app-prod
kubectl patch serviceaccount app-runner \
  --namespace app-prod \
  --patch '{"imagePullSecrets": [{"name": "harbor-pull-secret"}]}'
```

Verwijs vervolgens in het Deployment-manifest naar het `ServiceAccount` (of gebruik `imagePullSecrets` direct onder `spec.template.spec`):

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: order-service
  namespace: app-prod
spec:
  replicas: 2
  selector:
    matchLabels:
      app: order-service
  template:
    metadata:
      labels:
        app: order-service
    spec:
      serviceAccountName: app-runner
      containers:
        - name: order-service
          image: registry.intern.voorbeeld.nl/team-a/order-service:1.4.2
          ports:
            - containerPort: 8080
```

Controleer het aangemaakte Secret en de uitrol van de pods:

```bash safe
kubectl get secret harbor-pull-secret -n app-prod
kubectl get sa app-runner -n app-prod -o yaml
kubectl describe pod -n app-prod -l app=order-service
```

## Voorbeeld

Uitvoer van `kubectl describe pod` wanneer een pod het image succesvol via `harbor-pull-secret` ophaalt:

```text output
Events:
  Type    Reason     Age   From               Message
  ----    ------     ----  ----               -------
  Normal  Scheduled  14s   default-scheduler  Successfully assigned app-prod/order-service-6c9d4f7b8-k2m9p to worker-01
  Normal  Pulling    13s   kubelet            Pulling image "registry.intern.voorbeeld.nl/team-a/order-service:1.4.2"
  Normal  Pulled     7s    kubelet            Successfully pulled image "registry.intern.voorbeeld.nl/team-a/order-service:1.4.2" in 5.842s
  Normal  Created    7s    kubelet            Created container order-service
  Normal  Started    7s    kubelet            Started container order-service
```

## Veelvoorkomende fouten

- **Secret in een andere namespace aanmaken**: Een `imagePullSecret` werkt uitsluitend binnen dezelfde namespace als de pod. Voor meerdere namespaces moet het Secret (bijv. via External Secrets Operator of Reflector) per namespace bestaan.
- **Verkeerde `--docker-server`-notatie**: Een extra slash of pad toevoegen (of `https://` vergeten/foutief opgeven bij Docker Hub `https://index.docker.io/v1/`) veroorzaakt `401 Unauthorized` en `ImagePullBackOff`.
- **Single quotes vergeten rond `$` in de gebruikersnaam**: Robotaccounts in Harbor bevatten vaak een `$`-teken (`robot$k8s-puller`). Zonder enkele aanhalingstekens interpreteert Bash `$k8s` als een lege variabele.
- **Zelfondertekend TLS-certificaat op een interne registry**: Als `containerd` de interne CA niet vertrouwt, mislukt de pull met `x509: certificate signed by unknown authority`, zelfs als het `imagePullSecret` volledig klopt.

## Controle achteraf

- `kubectl get pods -n app-prod -l app=order-service` toont status `Running` zonder `ErrImagePull` of `ImagePullBackOff`.
- `kubectl describe pod` toont het event `Successfully pulled image`.
- Het gebruikte registry-account heeft uitsluitend pull-rechten (geen push- of delete-rechten).

---
id: virt-k8s-finalizers-terminating-namespace
title: Vastgelopen Kubernetes-namespace of PVC in status Terminating veilig analyseren en oplossen
category: virtualisatie
subcategory: Kubernetes
description: Oorzaak van een in Terminating hangende namespace of PersistentVolumeClaim achterhalen via finalizers en API-resources, en gecontroleerd oplossen.
kind: troubleshooting
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, API Server, Opslag]
tags: [kubernetes, finalizers, terminating, namespace, pvc, troubleshooting, api-resources, cleanup]
wp: [B1-K2-W2, P2-K2-W1]
related: [kubernetes-pvc-storageclass-diagnose, virtualisatie-kubernetes-persistentvolume-pvc-opslag, virt-k8s-local-path-nfs-subdir-provisioner]
status: practice
errorcodes: []
source: Kubernetes Documentation | https://kubernetes.io/docs/concepts/overview/working-with-objects/finalizers/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Kubernetes-namespace of `PersistentVolumeClaim` (PVC) die na `kubectl delete` blijvend in status `Terminating` blijft hangen veilig diagnosticeren en opruimen, zonder blindelings achterliggende opslag of cloud-resources als weesobject achter te laten.

## Architectuur en kernbegrippen

Kubernetes gebruikt `metadata.finalizers` als beveiligingsmechanisme. Zodra een object een `deletionTimestamp` krijgt, verwijdert de API-server het object pas definitief nadat elke verantwoordelijke controller zijn eigen finalizer uit de lijst heeft gehaald. Blijft een object hangen in `Terminating`, dan wacht Kubernetes op een niet-verwijderd onderliggend object, een gestopte operator/controller of een onbereikbare `APIService`.

| Vastgelopen object | Typische finalizer | Meest voorkomende oorzaak |
| --- | --- | --- |
| `Namespace` | `kubernetes` (in `spec.finalizers`) | Resterend Custom Resource (CR) of onbereikbare webhook/`APIService` |
| `PersistentVolumeClaim` | `kubernetes.io/pvc-protection` | Nog gekoppeld aan een actieve of niet-verwijderde Pod |
| `PersistentVolume` | `kubernetes.io/pv-protection` | Nog gebonden aan een bestaande PVC |
| Custom Resource (bijv. ArgoCD/Cert-Manager) | Operator-specifieke finalizer | Operator is verwijderd voordat de bijbehorende CR's zijn opgeruimd |

## Stappenplan en diagnosecommando's

Onderzoek bij een hangende namespace altijd eerst de statuscondities en welke resources er nog in de namespace bestaan (inclusief Custom Resources):

```bash safe
kubectl get namespace old-staging -o yaml
kubectl api-resources --verbs=list --namespaced -o name | xargs -n 1 kubectl get --show-kind --ignore-not-found -n old-staging
kubectl get apiservice | grep -v True
```

Controleer bij een hangende PVC welke pods het volume nog gebruiken:

```bash safe
kubectl get pvc data-pvc -n old-staging -o yaml
kubectl get pods -n old-staging -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{.spec.volumes[*].persistentVolumeClaim.claimName}{"\n"}{end}'
```

Ruim eerst de blokkerende pod of operator-resource op. Pas wanneer je zeker weet dat de bijbehorende controller definitief weg is en er geen externe opslag/loadbalancer meer aan hangt, verwijder je de finalizer handmatig:

```bash change admin
kubectl patch pvc data-pvc -n old-staging -p '{"metadata":{"finalizers":null}}' --type=merge
```

Voor een namespace waarvan de oorzaak een verdwenen controller is, leeg je `spec.finalizers` via het `/finalize`-subresource van de API-server:

```bash change admin
kubectl get namespace old-staging -o json | jq '.spec.finalizers = []' | kubectl replace --raw "/api/v1/namespaces/old-staging/finalize" -f -
```

## Voorbeeld

Uitvoer van `kubectl get namespace old-staging -o yaml` waaruit direct blijkt waarom de namespace niet kan worden afgerond:

```text output
status:
  conditions:
  - lastTransitionTime: "2026-12-10T08:14:22Z"
    message: 'Discovery failed for some groups, 1 failing: unable to retrieve the complete list of server APIs: metrics.k8s.io/v1beta1: stale GroupVersion discovery'
    reason: DiscoveryFailed
    status: "True"
    type: NamespaceDeletionDiscoveryFailure
  - lastTransitionTime: "2026-12-10T08:14:22Z"
    message: 'Some resources are remaining: certificates.cert-manager.io has 1 resource instances'
    reason: SomeResourcesRemain
    status: "True"
    type: NamespaceContentRemaining
  phase: Terminating
```

## Veelvoorkomende fouten

- **Blindelings direct de finalizer van een namespace strippen**: Hiermee forceer je de verwijdering van het namespace-object, terwijl cloud-loadbalancers, externe DNS-records of SAN-volumes mogelijk blijven bestaan als onbeheerde weesresources.
- **Een defecte `APIService` over het hoofd zien**: Als bijvoorbeeld `metrics-server` of een custom API-server onbereikbaar is, kan de namespace-controller geen volledige resource-discovery uitvoeren en blijft elke verwijderde namespace hangen.
- **`kubectl delete --force --grace-period=0` proberen op een namespace of PVC**: Deze vlaggen verwijderen geen finalizers; ze werken alleen voor het forceren van pod-verwijdering en lossen een hangende namespace niet op.
- **Operator verwijderen vóór de Custom Resources**: Verwijder bij het opruimen van een stack altijd eerst de CR's (zoals `Application`, `Certificate` of `PostgresCluster`) en pas daarna de operator-deployment zelf.

## Controle achteraf

- `kubectl get namespace old-staging` geeft `Error from server (NotFound)` terug.
- `kubectl get pv` toont geen achtergebleven `Released`-volumes die onbedoeld schijfruimte bezet houden.
- `kubectl get apiservice` toont `AVAILABLE: True` voor alle actieve API-groepen.

---
id: virt-k8s-k9s-lens-clusterbeheer-cli
title: Efficiënt Kubernetes-clusters beheren en troubleshooten vanaf de terminal met k9s
category: virtualisatie
subcategory: Kubernetes
description: Sneller navigeren, logs inspecteren, resources filteren en veilig schakelen tussen clusters met de terminal-interface k9s.
kind: reference
platform: Kubernetes / Linux
difficulty: beginner
tech: [Kubernetes, k9s, CLI]
tags: [kubernetes, k9s, tui, cli, kubeconfig, troubleshooting, logs, clusterbeheer]
wp: [B1-K2-W2, P2-K1-W2]
related: [kubernetes-basisbegrippen-pods-services, virt-k8s-helm-upgrade-rollback-history, virt-k8s-kubelet-journalctl-node-notready]
status: practice
errorcodes: []
source: k9s Documentation | https://k9scli.io/topics/commands/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Dagelijkse inspectie en troubleshooting in Kubernetes aanzienlijk versnellen zonder tientallen lange `kubectl`-commando's te hoeven typen. `k9s` is een lichtgewicht terminal-UI (TUI) die direct gebruikmaakt van je bestaande `~/.kube/config` en real-time wijzigingen toont, ook over SSH zonder grafische desktop.

## Architectuur en kernbegrippen

`k9s` draait lokaal als enkele binary en gebruikt dezelfde RBAC-rechten en contexten als `kubectl`. Waar grafische tools zoals Lens of Headlamp veel lokaal geheugen gebruiken en een GUI vereisen, werkt `k9s` direct op beheerhosts en jumpboxes. Met de `--readonly`-vlag voorkom je bovendien dat je op een productiecluster per ongeluk een pod verwijdert of manifest aanpast.

| Sneltoets / Commando in `k9s` | Actie | Praktisch nut |
| --- | --- | --- |
| `:pod`, `:deploy`, `:svc`, `:pvc`, `:ev` | Schakelen naar resourcetype | Direct overzicht van pods, deployments, services, opslag of events |
| `:ctx` | Wisselen van kubeconfig-context | Snel schakelen tussen dev, acceptatie en productie |
| `:ns` of `0` | Namespace kiezen of alle namespaces tonen | Overzicht per applicatieteam of clusterbreed |
| `/` gevolgd door tekst (of `/-f` voor fuzzy) | Live filteren op naam of label | Snel één pod vinden tussen honderden workloads |
| `d` / `y` | `describe` of ruwe `YAML` bekijken | Direct condities, events en manifesten inspecteren |
| `l` / `p` | Actuele logs of logs van vorige gecrashte container | Onmisbaar bij `CrashLoopBackOff` |
| `s` | Interactieve shell openen in geselecteerde pod | Snel testen zonder pod-naam te kopiëren |
| `:xray deploy` / `:pulses` | Afhankelijkheden of clustergezondheid tonen | In één oogopslag relaties en fouten zien |

## Configuratie en startcommando's

Start `k9s` veilig in alleen-lezen modus voor productiebeheer, of gericht op een specifieke context en namespace:

```bash safe
k9s --readonly
k9s --context prod-eu-01 --namespace app-prod --readonly
k9s info
```

Met het `k9s`-configuratiebestand (`~/.config/k9s/config.yaml`) kun je standaardgedrag zoals verversingsinterval en alleen-lezen modus per voorkeur vastleggen:

```yaml
k9s:
  liveViewAutoRefresh: true
  refreshRate: 2
  readOnly: false
  ui:
    enableMouse: false
    headless: false
    logoless: true
  logger:
    tail: 200
    buffer: 5000
    sinceSeconds: 300
```

Wil je snel de actuele contexten en versie controleren voordat je `k9s` start, gebruik dan:

```bash safe
kubectl config get-contexts
k9s version
```

## Voorbeeld

Uitvoer van `k9s info` waarmee je direct ziet welke kubeconfig, configuratiebestanden en skin actief zijn:

```text output
 ____  __.________
|    |/ _/   __   \______
|      < \____    /  ___/
|    |  \   /    /\___ \
|____|__ \ /____//____  >
        \/            \/

Version:           v0.32.7
Config:            /home/beheerder/.config/k9s/config.yaml
Custom Views:      /home/beheerder/.config/k9s/views.yaml
Plugins:           /home/beheerder/.config/k9s/plugins.yaml
Hotkeys:           /home/beheerder/.config/k9s/hotkeys.yaml
Aliases:           /home/beheerder/.config/k9s/aliases.yaml
Skins:             /home/beheerder/.config/k9s/skins
Context Logs:      /home/beheerder/.local/state/k9s/k9s.log
```

## Veelvoorkomende fouten

- **Zonder `--readonly` op productie werken**: Een onbedoelde druk op `Ctrl-d` op een geselecteerde pod of deployment kan een verwijdering starten. Gebruik op productiecontexten bij voorkeur `--readonly` of een read-only kubeconfig-gebruiker.
- **Manifesten live editen met `e` in een GitOps-cluster**: Handmatige aanpassingen via `k9s` worden direct teruggedraaid door ArgoCD of Flux (of veroorzaken drift). Gebruik `k9s` voor inspectie en pas wijzigingen toe via Git.
- **Verkeerde context actief hebben**: Controleer altijd linksboven in de header van `k9s` welke `Context` actief is; configureer eventueel een rode skin voor productieclusters om vergissingen te voorkomen.
- **Oude `k9s`-versie gebruiken op een nieuw Kubernetes-cluster**: Bij grote Kubernetes-upgrades veranderen API-groepen en metrics-paden; houd `k9s` actueel zodat `:pulses` en `:xray` foutloos blijven werken.

## Controle achteraf

- `k9s --readonly` opent zonder foutmeldingen en toont actuele pods en events in de gekozen context.
- Met `:ev` zie je direct recente cluster-events gesorteerd op tijdstip, en met `l` open je zonder vertraging live containerlogs.
- Gevoelige productiecontexten zijn visueel herkenbaar of standaard afgeschermd met `--readonly`.
