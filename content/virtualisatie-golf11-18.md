---
id: virt-k8s-eviction-node-pressure
title: Node-pressure eviction in Kubernetes: geheugen- en schijfdruk op nodes
category: virtualisatie
subcategory: kubernetes
description: Legt uit wanneer de kubelet pods verwijdert, welke drempels gelden en hoe QoS-klassen de volgorde bepalen.
kind: concept
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, kubelet, QoS]
tags: [eviction, kubelet, memorypressure, diskpressure, qos, requests, limits]
wp: [B1-K2-W1]
status: general
source: Kubernetes | https://kubernetes.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Als een node bijna geen geheugen, schijfruimte of proces-ID's meer heeft, beschermt de kubelet de node door pods te stoppen. Dit heet node-pressure eviction. Je leert welke signalen en drempels er zijn en welke pods als eerste verdwijnen.

## Signalen en standaarddrempels

| Signaal | Betekenis | Standaard harde drempel (Linux) |
| --- | --- | --- |
| memory.available | Vrij geheugen | minder dan 100Mi |
| nodefs.available | Vrije ruimte op de schijf met pod-gegevens en logs | minder dan 10% |
| imagefs.available | Vrije ruimte voor containerimages | minder dan 15% |
| nodefs.inodesFree | Vrije inodes | minder dan 5% |
| pid.available | Vrije proces-ID's | niet standaard ingesteld |

Bij een harde drempel grijpt de kubelet direct in. Bij een zachte drempel (`evictionSoft`) moet de overschrijding eerst een `evictionSoftGracePeriod` duren. De node krijgt dan de conditie MemoryPressure, DiskPressure of PIDPressure en een taint, zodat de scheduler er geen nieuwe pods meer plaatst.

## Welke pod gaat eerst?

1. Pods die meer gebruiken dan hun requests, dus vooral BestEffort en Burstable.
2. Binnen die groep de pods met de laagste priority.
3. Daarna de pods die het meest boven hun request zitten.

Guaranteed-pods (requests gelijk aan limits) worden pas als laatste geraakt. Een pod zonder requests is dus het eerste slachtoffer.

## Controleren

```bash safe
kubectl describe node <nodenaam>
kubectl get pod <podnaam> -o jsonpath='{.status.qosClass}'
kubectl get events -A --field-selector reason=Evicted
```

Zoek in de uitvoer van `describe node` naar het blok Conditions en naar de regel Taints.

## Aanpassen

Drempels staan in de kubelet-configuratie.

```yaml
evictionHard:
  memory.available: "200Mi"
evictionSoft:
  memory.available: "500Mi"
evictionSoftGracePeriod:
  memory.available: "1m30s"
```

## Veelgemaakte fouten

- **Geen requests instellen.** Alle pods zijn dan BestEffort en worden bij druk willekeurig geraakt.
- **Eviction verwarren met OOM-kill.** Bij een OOM-kill stopt de kernel een proces dat zijn limit overschrijdt. Bij eviction beëindigt de kubelet een hele pod.
- **Evicted pods laten staan.** Ze blijven met status Failed zichtbaar tot je ze opruimt.

## Controle achteraf

1. `kubectl describe node` toont geen MemoryPressure of DiskPressure meer als True.
2. Belangrijke workloads hebben requests gelijk aan limits en zijn Guaranteed.
3. Je kunt uitleggen waarom een bepaalde pod als eerste werd verwijderd.

---
id: virt-k8s-priorityclass-preemption
title: PriorityClass en preemption: belangrijke pods voorrang geven in Kubernetes
category: virtualisatie
subcategory: kubernetes
description: Stelt prioriteiten in zodat kritieke workloads minder belangrijke pods kunnen verdringen.
kind: procedure
platform: Kubernetes
difficulty: gevorderd
tech: [Kubernetes, PriorityClass, scheduler]
tags: [priorityclass, preemption, scheduler, prioriteit, pending, workloads]
wp: [B1-K2-W2]
status: general
source: Kubernetes | https://kubernetes.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Als een cluster vol zit, blijven nieuwe pods op Pending staan. Met een PriorityClass bepaal je welke pods voorrang krijgen. De scheduler kan dan pods met een lagere prioriteit verwijderen (preemption) om plaats te maken.

## Een PriorityClass maken

```yaml
apiVersion: scheduling.k8s.io/v1
kind: PriorityClass
metadata:
  name: bedrijfskritisch
value: 100000
globalDefault: false
preemptionPolicy: PreemptLowerPriority
description: Voor productie-workloads die altijd moeten draaien.
```

```bash change
kubectl apply -f priorityclass.yaml
kubectl get priorityclass
```

## De klasse gebruiken

Verwijs in de pod-template naar de naam.

```yaml
spec:
  priorityClassName: bedrijfskritisch
  containers:
    - name: app
      image: nginx
```

## Belangrijke velden

| Veld | Uitleg |
| --- | --- |
| value | Een geheel getal; hoger betekent belangrijker. Eigen klassen gaan tot 1 miljard |
| globalDefault | Maximaal één klasse mag dit true hebben; pods zonder klasse krijgen dan deze waarde |
| preemptionPolicy | PreemptLowerPriority (standaard) of Never |

Met `Never` krijgt een pod wel een plek vooraan in de wachtrij, maar verdringt hij niemand. Dat past bij batchwerk dat mag wachten.

## Ingebouwde klassen

Kubernetes levert `system-cluster-critical` en `system-node-critical` mee. Gebruik die niet voor eigen applicaties, ze zijn bedoeld voor componenten zoals CoreDNS en kube-proxy.

## Gedrag controleren

```bash safe
kubectl get pod <podnaam> -o jsonpath='{.spec.priority}'
kubectl get events -A --field-selector reason=Preempted
```

## Veelgemaakte fouten

- **Te veel klassen.** Houd er een handvol, bijvoorbeeld kritiek, normaal en laag.
- **Alles hoog zetten.** Dan is niets meer belangrijker dan iets anders.
- **Verwachten dat een lopende pod zijn klasse wijzigt.** De prioriteit wordt bij het aanmaken van de pod vastgelegd; pas de template aan en laat de pods opnieuw uitrollen.
- **Preemption zonder PodDisruptionBudget.** Een PDB wordt bij preemption op best-effort-basis gerespecteerd, niet gegarandeerd.

## Controle achteraf

1. `kubectl get priorityclass` toont je eigen klassen naast de systeemklassen.
2. De kritieke deployment heeft `.spec.priority` met de verwachte waarde.
3. Bij een vol cluster wordt een lage-prioriteitspod verdrongen en niet de kritieke pod.

---
id: virt-k8s-kubeadm-certificaten-vernieuwen
title: Verlopen Kubernetes-certificaten controleren en vernieuwen met kubeadm certs
category: virtualisatie
subcategory: kubernetes
description: Vraagt vervaldata van clustercertificaten op en vernieuwt ze tijdig om uitval te voorkomen.
kind: procedure
platform: Kubernetes, kubeadm
difficulty: gevorderd
tech: [Kubernetes, kubeadm, PKI]
tags: [kubeadm, certificaten, expiration, renew, control plane, admin.conf]
wp: [B1-K3-W1]
status: general
source: Kubernetes | https://kubernetes.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een met kubeadm opgezet cluster gebruikt certificaten die standaard één jaar geldig zijn. Verlopen ze, dan weigert de API-server verbindingen en werkt `kubectl` niet meer. Je controleert de vervaldata en vernieuwt de certificaten voordat het zover is.

## Vervaldata controleren

Voer dit uit op een control-plane-node.

```bash safe
sudo kubeadm certs check-expiration
```

De uitvoer toont per certificaat (zoals apiserver, etcd-server en het admin.conf-bestand) de vervaldatum en de resterende tijd. De CA-certificaten zijn standaard tien jaar geldig en horen niet in korte tijd te verlopen.

## Certificaten vernieuwen

Maak eerst een back-up van de PKI-map.

```bash change
sudo cp -a /etc/kubernetes/pki /etc/kubernetes/pki.bak
sudo kubeadm certs renew all
```

Je kunt ook één certificaat vernieuwen, bijvoorbeeld `sudo kubeadm certs renew apiserver`.

## Componenten opnieuw starten

De control-plane-pods lezen hun certificaten bij het opstarten. Na het vernieuwen moeten kube-apiserver, kube-controller-manager, kube-scheduler en etcd dus opnieuw starten. Het eenvoudigst is de static pod-manifesten kort uit `/etc/kubernetes/manifests` te halen en weer terug te zetten, waarna de kubelet de pods opnieuw aanmaakt. Dit onderbreekt de control plane kort.

Werk daarna je beheerconfiguratie bij, omdat `admin.conf` een vernieuwd certificaat bevat.

```bash change
sudo cp /etc/kubernetes/admin.conf $HOME/.kube/config
```

## Goed om te weten

- Bij elke `kubeadm upgrade apply` of `kubeadm upgrade node` worden de certificaten automatisch vernieuwd. Regelmatig upgraden voorkomt dus verlopen certificaten.
- De kubelet vraagt zijn eigen clientcertificaat zelf opnieuw aan als rotatie aanstaat.
- Heb je meerdere control-plane-nodes, voer de stappen dan op elke node uit.

## Veelgemaakte fouten

- **Alleen een node vernieuwen.** De andere control-plane-nodes verlopen dan alsnog.
- **De pods niet herstarten.** De oude certificaten blijven dan in gebruik tot ze verlopen.
- **Oud admin.conf blijven gebruiken.** `kubectl` geeft dan een certificaatfout.

## Controle achteraf

1. `sudo kubeadm certs check-expiration` toont nieuwe vervaldata ongeveer een jaar vooruit.
2. `kubectl get nodes` werkt met de bijgewerkte kubeconfig.
3. `kubectl -n kube-system get pods` toont alle control-plane-pods als Running.

---
id: virt-k8s-minikube-lokaal-leren
title: Lokaal Kubernetes leren met minikube: installeren, addons en dashboard
category: virtualisatie
subcategory: kubernetes
description: Start een cluster met één node op je eigen pc en schakelt addons zoals ingress en metrics in.
kind: procedure
platform: Windows, Linux, macOS, minikube
difficulty: beginner
tech: [minikube, Kubernetes, kubectl]
tags: [minikube, lokaal, addons, dashboard, ingress, metrics-server, lab]
wp: [B1-K1-W2]
status: general
source: minikube | https://minikube.sigs.k8s.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met minikube draai je een Kubernetes-cluster met één node op je laptop. Zo oefen je met kubectl zonder aparte servers. Je installeert minikube, start het cluster en zet nuttige addons aan.

## Voorbereiding

Je hebt een container- of VM-driver nodig, zoals Docker, Hyper-V of VirtualBox. Download minikube en kubectl via de officiële sites (minikube.sigs.k8s.io en kubernetes.io). Reken op minimaal 2 CPU's en 2 GB vrij geheugen voor het cluster.

## Cluster starten

```bash change
minikube start --driver=docker --cpus=2 --memory=4096
minikube status
```

Op Windows werkt `--driver=hyperv` of `--driver=virtualbox` ook. Hyper-V vraagt een PowerShell-venster met beheerdersrechten.

Gebruik kubectl via minikube, zodat de versie bij het cluster past.

```bash safe
minikube kubectl -- get nodes
minikube kubectl -- get pods -A
```

## Addons

```bash safe
minikube addons list
```

```bash change
minikube addons enable metrics-server
minikube addons enable ingress
```

| Addon | Wat je ermee kunt |
| --- | --- |
| metrics-server | `kubectl top nodes` en `kubectl top pods` gebruiken |
| ingress | Een ingress-controller testen met host- en padregels |
| dashboard | Een webinterface voor het cluster |

## Dashboard openen

```bash safe
minikube dashboard
```

Dit opent de webinterface in je browser. Voeg `--url` toe om alleen het adres te tonen.

## Een service bereiken

```bash safe
minikube service <servicenaam> --url
```

Voor een service van het type LoadBalancer start je in een apart venster `minikube tunnel`.

## Opruimen

Waarschuwing: `minikube delete` verwijdert het hele cluster met alle workloads en opgeslagen gegevens. Gebruik `minikube stop` als je het cluster alleen wilt pauzeren.

```bash change
minikube stop
minikube delete
```

## Controle achteraf

1. `minikube status` toont host, kubelet en apiserver als Running.
2. `minikube addons list` toont metrics-server en ingress als enabled.
3. `kubectl top nodes` geeft cijfers terug nadat metrics-server een minuut heeft gedraaid.

---
id: virt-k8s-kube-proxy-modi
title: kube-proxy uitgelegd: iptables-, IPVS- en nftables-modus
category: virtualisatie
subcategory: kubernetes
description: Beschrijft hoe kube-proxy Service-verkeer naar pods stuurt en waarin de modi verschillen.
kind: concept
platform: Kubernetes, Linux
difficulty: gevorderd
tech: [kube-proxy, iptables, IPVS, nftables]
tags: [kube-proxy, service, iptables, ipvs, nftables, clusterip, netwerk]
wp: [B1-K2-W1]
status: general
source: Kubernetes | https://kubernetes.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Service in Kubernetes heeft een virtueel IP-adres dat op geen enkele netwerkkaart bestaat. kube-proxy draait op elke node en zorgt dat verkeer naar dat adres bij een van de pods uitkomt. Je leert welke modi er zijn en hoe je ziet welke actief is.

## De modi

| Modus | Werking | Kenmerken |
| --- | --- | --- |
| iptables | Per Service en pod een set iptables-regels met kansverdeling | Standaard op Linux; bij zeer veel Services lopen de regelsets lang |
| ipvs | Gebruikt de kernel-loadbalancer IPVS met een hashtabel | Schaalt beter en kent meerdere algoritmen, zoals round robin |
| nftables | Zelfde idee met nftables als backend | Nieuwere modus; beschikbaarheid hangt af van je Kubernetes-versie |

Voor IPVS moeten de kernelmodules `ip_vs`, `ip_vs_rr` en verwante modules beschikbaar zijn. Sommige netwerkplugins, zoals Cilium, kunnen kube-proxy volledig vervangen.

## Actieve modus opvragen

```bash safe
kubectl -n kube-system get configmap kube-proxy -o yaml | grep "mode:"
curl http://localhost:10249/proxyMode
```

De tweede opdracht voer je uit op een node. Een lege waarde bij `mode:` betekent dat de standaardmodus geldt.

## Regels bekijken op een node

```bash safe
sudo iptables-save | grep KUBE-SVC
sudo ipvsadm -Ln
sudo nft list ruleset
```

Gebruik het commando dat bij je modus past. `ipvsadm` is een apart pakket.

## Modus wijzigen

Pas in de ConfigMap `kube-proxy` de regel `mode` aan in de KubeProxyConfiguration, bijvoorbeeld `mode: "ipvs"`. Start daarna de DaemonSet opnieuw.

```bash change
kubectl -n kube-system edit configmap kube-proxy
kubectl -n kube-system rollout restart daemonset kube-proxy
```

Dit gaat anders bij clusters die met een andere tool zijn gebouwd; raadpleeg dan de documentatie van die tool.

## Veelgemaakte fouten

- **IPVS kiezen zonder kernelmodules.** kube-proxy valt dan terug op iptables of start niet goed; controleer de logs met `kubectl -n kube-system logs <kube-proxy-pod>`.
- **Handmatig iptables-regels wijzigen.** kube-proxy overschrijft ze bij de volgende synchronisatie.

## Controle achteraf

1. `proxyMode` geeft de modus terug die je bedoelde.
2. De kube-proxy-pods staan allemaal op Running.
3. Een Service is vanuit een pod bereikbaar via zijn ClusterIP.

---
id: virt-k8s-control-plane-ha
title: Een hoog beschikbare Kubernetes-control plane: stacked versus external etcd
category: virtualisatie
subcategory: kubernetes
description: Beschrijft de opbouw met meerdere control-plane-nodes, een loadbalancer voor de API-server en de etcd-varianten.
kind: concept
platform: Kubernetes, kubeadm
difficulty: gevorderd
tech: [Kubernetes, kubeadm, etcd]
tags: [hoge beschikbaarheid, control plane, etcd, quorum, loadbalancer, kubeadm]
wp: [B1-K2-W2]
status: general
source: Kubernetes | https://kubernetes.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met één control-plane-node valt het cluster uit beheer als die node uitvalt. Draaiende pods blijven doorwerken, maar je kunt niets meer wijzigen. Een hoog beschikbare opzet gebruikt meerdere control-plane-nodes. Je leert de twee varianten kennen en hoe je ze met kubeadm opzet.

## De twee varianten

| Eigenschap | Stacked etcd | External etcd |
| --- | --- | --- |
| etcd draait | Op dezelfde nodes als de control plane | Op aparte nodes |
| Aantal servers | Minimaal 3 | Minimaal 3 control plane plus 3 etcd |
| Beheer | Eenvoudiger | Meer machines en meer werk |
| Risico | Uitval van een node raakt etcd en API-server tegelijk | Beter gescheiden |

## Quorum

etcd werkt met een meerderheid. Drie leden verdragen het verlies van één lid, vijf leden van twee. Een even aantal levert geen extra tolerantie op, dus gebruik een oneven aantal.

## Loadbalancer voor de API-server

Clients en nodes spreken één vast adres aan. Dat is een loadbalancer (bijvoorbeeld HAProxy met keepalived, of kube-vip) die poort 6443 verdeelt over de control-plane-nodes.

## Opzetten met kubeadm

Initialiseer de eerste node met het adres van de loadbalancer.

```bash change
sudo kubeadm init --control-plane-endpoint "k8s-api.example.local:6443" --upload-certs
```

De uitvoer bevat twee join-opdrachten: een voor control-plane-nodes (met `--control-plane` en `--certificate-key`) en een voor workers. Voer de eerste uit op de andere control-plane-nodes. De certificate key is tijdelijk, ongeveer twee uur geldig.

## Controleren

```bash safe
kubectl get nodes
kubectl -n kube-system get pods -l component=etcd
```

## Veelgemaakte fouten

- **Geen control-plane-endpoint instellen bij `kubeadm init`.** Achteraf omschakelen naar een loadbalancer is lastig.
- **De loadbalancer zelf een single point of failure laten zijn.** Maak ook die redundant.
- **Twee control-plane-nodes plaatsen.** Bij uitval van één node ontbreekt het quorum.
- **Geen etcd-back-up maken.** Hoge beschikbaarheid vervangt geen back-up.

## Controle achteraf

1. `kubectl get nodes` toont drie control-plane-nodes als Ready.
2. Na het uitschakelen van één control-plane-node blijft `kubectl` werken.
3. De drie etcd-pods draaien op drie verschillende nodes.

---
id: virt-virtualbox-extension-pack
title: VirtualBox Extension Pack: USB 2.0/3.0, VRDE en licentievoorwaarden
category: virtualisatie
subcategory: desktopvirtualisatie
description: Beschrijft wat het Extension Pack toevoegt, hoe je het installeert en waarom de licentie zakelijk gebruik raakt.
kind: procedure
platform: VirtualBox
difficulty: gemiddeld
tech: [VirtualBox, VBoxManage, VRDE]
tags: [virtualbox, extension pack, usb, vrde, rdp, licentie, vbox-extpack]
wp: [B1-K1-W2]
status: general
source: Oracle VirtualBox | https://www.virtualbox.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

VirtualBox zelf is open source. Een aantal functies zit in een apart onderdeel, het Extension Pack. Je leert wat erin zit, hoe je het installeert en waar je op moet letten bij de licentie.

## Wat zit erin

- USB 2.0 (EHCI) en USB 3.0 (xHCI) voor VM's; zonder het pakket is alleen USB 1.1 beschikbaar.
- VRDE, de ingebouwde RDP-server waarmee je het scherm van een VM extern bekijkt.
- Versleuteling van schijfimages.
- Opstarten via het netwerk (PXE) voor bepaalde netwerkkaarten.
- Doorgifte van de webcam van de host.

## Licentie

Het Extension Pack valt onder een andere licentie dan VirtualBox zelf (de Personal Use and Evaluation License). Persoonlijk gebruik en evaluatie zijn gratis. Gebruik in een bedrijf of organisatie vereist doorgaans een betaalde licentie. Lees de actuele voorwaarden op de site van de leverancier voordat je het pakket op werkcomputers installeert.

## Installeren

Download het `.vbox-extpack`-bestand van virtualbox.org. De versie moet exact bij je geïnstalleerde VirtualBox passen.

```powershell change
VBoxManage extpack install C:\Downloads\<bestandsnaam>.vbox-extpack
VBoxManage list extpacks
```

Een dubbelklik op het bestand opent ook de installatiedialoog in VirtualBox. Het commando vraagt om akkoord met de licentie; lees die eerst.

## Gebruiken

1. Zet de VM uit en open de instellingen, onderdeel USB.
2. Kies de gewenste USB-controller (2.0 of 3.0) en voeg een apparaat toe aan het filter.
3. Schakel VRDE in met het volgende commando en maak verbinding met een RDP-client op het adres van de host.

```powershell change
VBoxManage modifyvm "<vmnaam>" --vrde on
```

Zorg dat de VRDE-poort alleen op een vertrouwd netwerk bereikbaar is en gebruik authenticatie.

## Verwijderen

```powershell change
VBoxManage extpack uninstall "Oracle VM VirtualBox Extension Pack"
```

## Veelgemaakte fouten

- **Een pakket met een andere versie installeren.** Werk VirtualBox en het pakket samen bij.
- **Aannemen dat het pakket gratis is voor bedrijven.** Controleer de licentie.
- **VRDE zonder wachtwoord of firewall openzetten.**

## Controle achteraf

1. `VBoxManage list extpacks` toont het pakket met "Usable: true".
2. De VM toont de gekozen USB 2.0- of 3.0-controller en ziet het USB-apparaat.
3. Je weet of jouw gebruik onder de gratis licentie valt.

---
id: virt-vm-mac-adressen-beheer
title: MAC-adressen van VM's: automatische toekenning, statisch instellen en conflicten
category: virtualisatie
subcategory: algemeen
description: Legt uit hoe hypervisors MAC-adressen uitdelen en hoe je dubbele adressen na kopiëren of migreren voorkomt.
kind: troubleshooting
platform: VMware, Hyper-V, KVM, VirtualBox
difficulty: gemiddeld
tech: [MAC-adres, Hyper-V, KVM, VirtualBox]
tags: [mac-adres, vm, oui, duplicaat, clone, statisch, netwerk]
wp: [B1-K2-W1]
status: general
source: Microsoft Hyper-V | https://learn.microsoft.com/windows-server/virtualization/hyper-v/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Elke virtuele netwerkkaart heeft een MAC-adres. Twee VM's met hetzelfde adres in één netwerk geven haperende verbindingen. Je leert hoe adressen worden toegekend en hoe je conflicten oplost.

## Herkenbare voorvoegsels

| Hypervisor | Typisch voorvoegsel |
| --- | --- |
| VMware | 00:50:56 (ESXi en vCenter), 00:0C:29 (Workstation) |
| Hyper-V | 00-15-5D |
| KVM/QEMU | 52:54:00 |
| VirtualBox | 08:00:27 |

Een hypervisor kiest een adres uit zijn eigen bereik. Dat voorkomt dat het adres in conflict komt met fysieke netwerkkaarten, maar niet met dezelfde hypervisor op een andere host.

## Adressen opvragen

```powershell safe
Get-VMNetworkAdapter -VMName * | Select-Object VMName, MacAddress
Get-VMHost | Select-Object MacAddressMinimum, MacAddressMaximum
```

```bash safe
virsh domiflist <vmnaam>
ip link show
```

## Statisch instellen

Gebruik een vast adres als een licentie of DHCP-reservering eraan gekoppeld is. De VM moet voor het wijzigen uit staan.

```powershell change
Set-VMNetworkAdapter -VMName "<vmnaam>" -StaticMacAddress "00155D010203"
```

```bash change
VBoxManage modifyvm "<vmnaam>" --macaddress1 080027AABBCC
```

## Conflicten voorkomen

- Kies bij het kopiëren van een VM-map in VMware "I copied it", zodat een nieuw adres wordt aangemaakt.
- Gebruik bij KVM `virt-clone`, dat een nieuw MAC-adres toekent.
- Bij een VirtualBox-kloon kies je de optie om nieuwe MAC-adressen te genereren.
- Zet bij Hyper-V-hosts met een gedeeld netwerk het MAC-bereik per host uniek, anders kunnen twee hosts dezelfde adressen uitdelen.

## Een conflict herkennen

Symptomen zijn pakketverlies, wisselende ARP-antwoorden en een IP-adres dat steeds van uiteinde lijkt te wisselen. Vergelijk de MAC-adressen van de betrokken VM's en kijk in de ARP-tabel.

```bash safe
arp -a
```

## Veelgemaakte fouten

- **Een gekloonde VM met hetzelfde MAC-adres starten.**
- **Een Linux-VM met vastgelegde netwerkconfiguratie.** Bij een nieuw adres kan de interface een andere naam krijgen; controleer de netwerkconfiguratie.

## Controle achteraf

1. Elke VM in het netwerk heeft een uniek MAC-adres.
2. De VM krijgt via DHCP het verwachte IP-adres.
3. `arp -a` toont per IP-adres maar één MAC-adres.

---
id: virt-confidential-computing-sev-tdx
title: Confidential computing: AMD SEV-SNP en Intel TDX voor versleutelde VM's
category: virtualisatie
subcategory: security
description: Beschrijft hoe hardwarematige geheugenversleuteling een VM afschermt van de hypervisor en de beheerder.
kind: concept
platform: KVM, Azure, Linux
difficulty: gevorderd
tech: [AMD SEV-SNP, Intel TDX, KVM]
tags: [confidential computing, sev-snp, tdx, geheugenversleuteling, attestation, hypervisor]
wp: [P2-K2-W1]
status: general
source: Confidential Computing Consortium | https://confidentialcomputing.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Normaal kan een hypervisor het geheugen van elke VM lezen. Dat betekent dat een beheerder of een aanvaller met toegang tot de host gevoelige gegevens kan inzien. Confidential computing versleutelt het VM-geheugen met sleutels die in de processor zitten, zodat de hypervisor alleen versleutelde gegevens ziet.

## De twee technieken

| Eigenschap | AMD SEV-SNP | Intel TDX |
| --- | --- | --- |
| Processor | AMD EPYC | Intel Xeon met TDX |
| Afgeschermde eenheid | Beveiligde VM | Trust Domain |
| Geheugen versleuteld | Ja, per VM een eigen sleutel | Ja, per Trust Domain een eigen sleutel |
| Integriteit | SNP voegt bescherming toe tegen manipulatie en terugspelen van geheugen | Integriteitsbescherming ingebouwd |

SEV bestond eerst alleen als versleuteling, SEV-ES voegde de CPU-registers toe en SEV-SNP voegt integriteitsbescherming toe.

## Attestation

Een confidential VM kan met een door de hardware ondertekend rapport bewijzen dat hij echt in een beveiligde omgeving draait, met welke firmware en welke opstartwaarden. Een sleutelbeheerdienst geeft pas geheimen vrij nadat dit rapport klopt.

## Controleren in een gast

```bash safe
sudo dmesg | grep -i -E "sev|tdx|memory encryption"
ls /dev/sev-guest
```

Een regel over "Memory Encryption Features active" met SEV of TDX toont dat de bescherming actief is. Het apparaat `/dev/sev-guest` bestaat alleen bij SEV-SNP.

## Beperkingen

- Beschermt niet tegen fouten in de applicatie of het besturingssysteem in de VM.
- De hypervisor beheert nog steeds beschikbaarheid: hij kan de VM stoppen of vertragen.
- Deling van geheugen en I/O verloopt via niet-versleutelde buffers; data die de VM verlaat moet je zelf versleutelen.
- Sommige functies, zoals live migratie en snapshots, zijn beperkt of vragen aangepaste ondersteuning.
- Zijkanaalaanvallen blijven een aandachtspunt.

## Wanneer toepassen

Overweeg het voor gevoelige gegevens in een publieke cloud, voor gereguleerde sectoren of wanneer je de beheerder van de host niet volledig vertrouwt.

## Controle achteraf

1. Je kunt in één zin uitleggen wat de hypervisor wel en niet meer kan zien.
2. Je weet het verschil tussen SEV, SEV-ES en SEV-SNP.
3. In een testgast bevestigt `dmesg` de actieve geheugenversleuteling.

---
id: virt-vm-escape-hypervisorisolatie
title: VM escape en hypervisorisolatie: risico's en beschermende maatregelen
category: virtualisatie
subcategory: security
description: Legt uit wat een VM-escape is, noemt bekende voorbeelden en toont hoe patchen, minimale virtuele hardware en scheiding het risico verkleinen.
kind: concept
platform: VMware, KVM, Hyper-V
difficulty: gevorderd
tech: [KVM, QEMU, VMware, SELinux]
tags: [vm escape, isolatie, hypervisor, venom, svirt, patchen, hardening]
wp: [P2-K2-W2]
status: general
source: Red Hat | https://www.redhat.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De scheiding tussen VM's berust op de hypervisor. Een VM-escape is een aanval waarbij code in een gast uitbreekt naar de hypervisor of de host en zo andere VM's bereikt. Zeldzaam, maar de gevolgen zijn groot. Je leert hoe je het risico beperkt.

## Hoe een escape ontstaat

De aanvaller misbruikt een kwetsbaarheid in de code die virtuele hardware nabootst of gastcommunicatie afhandelt. Bekend voorbeeld is VENOM (CVE-2015-3456), een fout in de virtuele floppy-controller van QEMU. Ook VMware, Xen en Hyper-V kregen patches voor escape-kwetsbaarheden. Dit soort apparaten werd vaak niet eens gebruikt maar stond wel aan.

## Maatregelen

| Maatregel | Effect |
| --- | --- |
| Hypervisor en firmware tijdig patchen | Sluit bekende escape-fouten |
| Ongebruikte virtuele hardware verwijderen | Minder code die aangevallen kan worden |
| Klembord en slepen tussen host en gast uitschakelen | Minder kanalen tussen gast en host |
| Mandatory access control (SELinux met sVirt) | Beperkt wat een uitgebroken QEMU-proces mag |
| Gevoelige en onbetrouwbare VM's op aparte hosts | Beperkt de schade bij een escape |
| Beheernetwerk apart houden | De hypervisor is niet via het VM-netwerk bereikbaar |

## Controleren op KVM

```bash safe
virsh dumpxml <vmnaam> | grep -E "floppy|serial|usb|sound"
ps -eZ | grep qemu
```

Zie je in de tweede opdracht labels zoals `svirt_t`, dan draait elke VM in een afgeschermd SELinux-domein.

## Toepassen in VMware

Zet de volgende regels in het `.vmx`-bestand van een uitgeschakelde VM, of via de geavanceerde instellingen.

```text change
isolation.tools.copy.disable = "TRUE"
isolation.tools.paste.disable = "TRUE"
isolation.tools.dnd.disable = "TRUE"
```

## Veelgemaakte fouten

- **Denken dat een VM even veilig is als een aparte server.** De hypervisor is een extra aanvalslaag.
- **Wel patchen in gasten maar niet op de host.**
- **Alle virtuele hardware laten staan.** Een standaardsjabloon bevat vaak apparaten die niemand gebruikt.

## Controle achteraf

1. De host en hypervisor draaien de laatste beveiligingsupdates.
2. Ongebruikte apparaten zoals diskette, seriële poort en USB zijn uit de VM-definities verwijderd.
3. Gevoelige VM's zitten niet op dezelfde host als VM's met een hoger risico.
