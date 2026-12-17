---
id: virt-microk8s
title: MicroK8s: Kubernetes via snap met ingebouwde addons
category: virtualisatie
subcategory: Kubernetes
description: Laat zien hoe je MicroK8s installeert, addons inschakelt en nodes aan een cluster toevoegt.
kind: procedure
platform: Linux, Ubuntu, MicroK8s
difficulty: gemiddeld
tech: [MicroK8s, Kubernetes, snap]
tags: [microk8s, kubernetes, snap, addons, cluster, ingress, metallb, lab]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: MicroK8s | https://microk8s.io/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

MicroK8s is een compacte Kubernetes-distributie die als snap-pakket komt. Je installeert een werkend cluster in enkele minuten, schakelt functies in met addons en breidt het uit met extra nodes. Handig voor een lab of een kleine omgeving.

## Installeren

```bash change admin
sudo snap install microk8s --classic
sudo usermod -a -G microk8s $USER
mkdir -p ~/.kube
sudo chown -R $USER ~/.kube
newgrp microk8s
```

Wacht daarna tot het cluster klaar is.

```bash safe
microk8s status --wait-ready
microk8s kubectl get nodes
```

## Addons

Functies zoals DNS, ingress en opslag zitten als addon in het pakket.

| Addon | Doel |
| --- | --- |
| dns | Naamresolutie binnen het cluster |
| hostpath-storage | Standaard opslagklasse op de lokale schijf |
| ingress | Verkeer van buiten naar services |
| metallb | LoadBalancer-adressen in een eigen netwerk |
| dashboard | Webinterface voor het cluster |

```bash change admin
microk8s enable dns
microk8s enable hostpath-storage
microk8s enable ingress
microk8s enable metallb:10.0.0.240-10.0.0.250
```

Met `microk8s disable <addon>` zet je een addon weer uit. De IP-reeks bij metallb is een voorbeeld; kies vrije adressen in je eigen netwerk.

## Een node toevoegen

Voer op de bestaande node uit:

```bash change admin
microk8s add-node
```

Het commando toont een regel `microk8s join <ip>:25000/<token>`. Voer die regel uit op de nieuwe machine, waar MicroK8s al is geïnstalleerd. Het token is eenmalig geldig. Heb je drie of meer nodes, dan wordt het cluster automatisch hoogbeschikbaar.

Een node verwijder je op de nieuwe machine met `microk8s leave`, en daarna op de hoofdnode met `microk8s remove-node <naam>`.

## Eigen kubectl gebruiken

```bash safe
microk8s config > ~/.kube/config
```

Let op: dit overschrijft een bestaande kubeconfig. Bewaar die eerst als je al andere clusters beheert.

## Controle achteraf

- `microk8s status` meldt dat het cluster draait en toont de ingeschakelde addons.
- `microk8s kubectl get nodes` toont elke node met status Ready.
- `microk8s kubectl get pods -A` toont geen pods in een foutstatus.
- Je gebruiker zit in de groep `microk8s` en hoeft geen sudo voor de commando's.

---
id: virt-k8s-downward-api
title: Downward API in Kubernetes: podinformatie beschikbaar maken in de container
category: virtualisatie
subcategory: Kubernetes
description: Beschrijft hoe je podnaam, namespace, labels en resourcelimieten als omgevingsvariabelen of bestanden doorgeeft.
kind: reference
platform: Kubernetes
difficulty: gemiddeld
tech: [Kubernetes, kubectl, YAML]
tags: [downward api, fieldref, resourcefieldref, pod, omgevingsvariabelen, labels, metadata]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Kubernetes | https://kubernetes.io/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Met de Downward API geef je een container informatie over zijn eigen pod, zonder dat de applicatie de Kubernetes-API hoeft aan te roepen. Je gebruikt dit voor logregels met de podnaam, of om een programma af te stemmen op zijn geheugenlimiet.

## Twee manieren

| Manier | Geschikt voor | Wordt bijgewerkt? |
| --- | --- | --- |
| Omgevingsvariabele | Naam, namespace, IP, node, limieten | Nee, vast bij het starten |
| Volume met bestanden | Alle labels en annotaties | Ja, bij wijziging van labels of annotaties |

## Voorbeeld met omgevingsvariabelen

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: demo
  labels:
    app: demo
spec:
  containers:
    - name: app
      image: busybox
      command: ["sh", "-c", "env | grep -E 'POD_|LIMIT_'; sleep 3600"]
      resources:
        limits:
          memory: 128Mi
      env:
        - name: POD_NAME
          valueFrom:
            fieldRef:
              fieldPath: metadata.name
        - name: POD_NAMESPACE
          valueFrom:
            fieldRef:
              fieldPath: metadata.namespace
        - name: POD_IP
          valueFrom:
            fieldRef:
              fieldPath: status.podIP
        - name: LIMIT_MEMORY
          valueFrom:
            resourceFieldRef:
              containerName: app
              resource: limits.memory
```

Voor één label gebruik je `metadata.labels['app']` als fieldPath. Andere bruikbare velden zijn `spec.nodeName` en `spec.serviceAccountName`.

## Voorbeeld met een volume

```yaml
  volumes:
    - name: podinfo
      downwardAPI:
        items:
          - path: labels
            fieldRef:
              fieldPath: metadata.labels
```

Mount het volume in de container, dan staat het bestand `labels` onder het mountpad met alle labels, een per regel.

## Beperkingen

- Een resourcelimiet die je niet hebt ingesteld, levert de waarde van de node op, zoals het beschikbare geheugen of het aantal CPU's.
- Omgevingsvariabelen veranderen niet meer nadat de container is gestart.
- Je kunt alleen informatie over de eigen pod opvragen, niet over andere pods.

## Controle achteraf

```bash safe
kubectl apply -f demo.yaml
kubectl logs demo
```

- De uitvoer toont de juiste podnaam, namespace en het pod-IP.
- `LIMIT_MEMORY` toont de ingestelde geheugenlimiet in bytes.
- Een gemount bestand `labels` bevat de labels van de pod.

---
id: virt-k8s-node-notready
title: Een Kubernetes-node in NotReady diagnosticeren: kubelet, containerd en CNI
category: virtualisatie
subcategory: Kubernetes
description: Geeft een diagnosepad met node-conditions, kubelet-logs en runtimecontroles.
kind: troubleshooting
platform: Kubernetes, Linux
difficulty: gevorderd
tech: [Kubernetes, kubelet, containerd, CNI, crictl]
tags: [notready, node, kubelet, containerd, cni, crictl, conditions, troubleshooting]
wp: [B1-K3-W1, B1-K3-W2]
status: general
source: Kubernetes | https://kubernetes.io/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een node met status NotReady krijgt geen nieuwe pods meer. Je werkt van boven naar beneden: eerst wat het cluster meldt, dan de kubelet, dan de containerruntime en het netwerk.

## Stap 1: wat meldt het cluster

```bash safe
kubectl get nodes -o wide
kubectl describe node <node>
```

Kijk in `describe` naar het blok Conditions en de Events onderaan.

| Condition | Betekenis bij True |
| --- | --- |
| Ready | Node is gezond (False of Unknown is het probleem) |
| MemoryPressure | Geheugen op de node is bijna op |
| DiskPressure | Schijfruimte of inodes zijn bijna op |
| PIDPressure | Te veel processen |
| NetworkUnavailable | Netwerkplug-in is niet ingesteld |

Status Unknown betekent meestal dat de kubelet geen berichten meer stuurt.

## Stap 2: kubelet

Log in op de node.

```bash safe
systemctl status kubelet
journalctl -u kubelet -n 100 --no-pager
```

Veelvoorkomende oorzaken zijn actieve swap, verlopen certificaten en een verkeerde klok.

```bash safe
swapon --show
timedatectl
sudo kubeadm certs check-expiration
```

Het laatste commando werkt alleen op kubeadm-clusters.

## Stap 3: containerruntime

```bash safe
systemctl status containerd
sudo crictl ps
sudo crictl info
```

Gaat `crictl` fout met een socketmelding, controleer dan of containerd draait en of het pad naar de socket klopt.

## Stap 4: netwerk-plug-in

```bash safe
ls /etc/cni/net.d/
ls /opt/cni/bin/
kubectl get pods -n kube-system -o wide
```

Een lege map `/etc/cni/net.d` of een pod van de netwerkplug-in in CrashLoopBackOff geeft vaak de melding dat het netwerk niet gereed is.

## Stap 5: schijf en geheugen

```bash safe
df -h
df -i
free -m
```

## Herstel

Herstart de diensten pas nadat je de oorzaak hebt gevonden. Dit onderbreekt kort het beheer van pods op deze node.

```bash change admin
sudo systemctl restart containerd
sudo systemctl restart kubelet
```

## Controle achteraf

- `kubectl get nodes` toont de node als Ready.
- De Conditions in `describe node` tonen geen druk meer.
- Pods van DaemonSets draaien weer op de node.
- De oorzaak staat in je logboek, zodat je herhaling kunt voorkomen.

---
id: virt-virtualbox-autostart
title: VirtualBox-VM's automatisch starten bij het opstarten van de host
category: virtualisatie
subcategory: Desktopvirtualisatie
description: Beschrijft de autostart-service van VirtualBox op Linux en Windows en het headless draaien van VM's.
kind: procedure
platform: VirtualBox, Linux, Windows
difficulty: gevorderd
tech: [VirtualBox, VBoxManage, systemd, Taakplanner]
tags: [virtualbox, autostart, headless, vboxmanage, systemd, taakplanner, vm]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: VirtualBox | https://www.virtualbox.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

VirtualBox is bedoeld voor een bureaublad, maar je kunt VM's ook zonder venster (headless) laten starten zodra de host opstart. Zo draait een labserver of testomgeving na een herstart vanzelf weer.

## Headless starten

```bash safe
VBoxManage list vms
VBoxManage startvm "Lab01" --type headless
```

De VM draait dan zonder console. Stoppen doe je met `VBoxManage controlvm "Lab01" acpipowerbutton`.

## Linux: autostart-service

De configuratie bestaat uit een map, een bestand met beleid en per-VM-instellingen. Dit voorbeeld gebruikt de gebruiker `labuser`.

```bash change admin
sudo mkdir -p /etc/vbox
sudo chgrp vboxusers /etc/vbox
sudo chmod 1775 /etc/vbox
echo 'VBOXAUTOSTART_DB=/etc/vbox' | sudo tee -a /etc/default/virtualbox
echo 'VBOXAUTOSTART_CONFIG=/etc/vbox/autostart.cfg' | sudo tee -a /etc/default/virtualbox
```

Maak `/etc/vbox/autostart.cfg` met de inhoud:

```text
default_policy = deny
labuser = {
  allow = true
  startup_delay = 10
}
```

Voer daarna als `labuser` uit:

```bash change
VBoxManage setproperty autostartdbpath /etc/vbox
VBoxManage modifyvm "Lab01" --autostart-enabled on
VBoxManage modifyvm "Lab01" --autostop-type acpishutdown
```

Schakel tot slot de service in. De naam verschilt per pakket en versie; zoek hem eerst op.

```bash safe
systemctl list-unit-files | grep -i vbox
```

Gebruik `sudo systemctl enable --now <servicenaam>` voor de autostart-service uit die lijst.

## Windows: geplande taak

Op Windows is een taak bij het inloggen een eenvoudige aanpak. Voer dit uit in PowerShell als de gebruiker die de VM heeft geregistreerd.

```powershell change
$actie = New-ScheduledTaskAction -Execute "C:\Program Files\Oracle\VirtualBox\VBoxManage.exe" -Argument 'startvm "Lab01" --type headless'
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
Register-ScheduledTask -TaskName "Start Lab01" -Action $actie -Trigger $trigger
```

Een taak bij het opstarten van de machine werkt alleen als hij onder het account draait dat de VM beheert.

## Controle achteraf

- Na een herstart van de host staat de VM in `VBoxManage list runningvms`.
- De VM antwoordt op het netwerk, bijvoorbeeld via ping of SSH.
- De instelling `--autostop-type` zorgt voor een nette afsluiting bij het uitzetten van de host.
- Op Linux meldt `systemctl status <servicenaam>` dat de service actief is.

---
id: virt-kubectl-krew
title: kubectl uitbreiden met plugins via krew
category: virtualisatie
subcategory: Kubernetes
description: Laat zien hoe je de pluginmanager krew installeert en nuttige plugins voor dagelijks beheer gebruikt.
kind: procedure
platform: Linux, macOS, Kubernetes
difficulty: gemiddeld
tech: [kubectl, krew, Kubernetes]
tags: [kubectl, krew, plugins, ctx, ns, neat, who-can, beheer]
wp: [B1-K1-W2, B1-K2-W2]
status: general
source: Krew | https://krew.sigs.k8s.io/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Krew is een pluginmanager voor kubectl. Je zoekt, installeert en werkt plugins bij met een enkel commando, zodat je dagelijkse handelingen korter worden. Voorwaarde is een werkende kubectl en `git`.

## Krew installeren

```bash change
(
  set -x; cd "$(mktemp -d)" &&
  OS="$(uname | tr '[:upper:]' '[:lower:]')" &&
  ARCH="$(uname -m | sed -e 's/x86_64/amd64/' -e 's/\(arm\)\(64\)\?.*/\1\2/' -e 's/aarch64$/arm64/')" &&
  KREW="krew-${OS}_${ARCH}" &&
  curl -fsSLO "https://github.com/kubernetes-sigs/krew/releases/latest/download/${KREW}.tar.gz" &&
  tar zxvf "${KREW}.tar.gz" &&
  ./"${KREW}" install krew
)
```

Zet daarna de map met plugins in je zoekpad, bijvoorbeeld in `~/.bashrc`.

```bash
export PATH="${KREW_ROOT:-$HOME/.krew}/bin:$PATH"
```

Open een nieuwe shell en controleer met `kubectl krew version`.

## Basiscommando's

| Commando | Wat het doet |
| --- | --- |
| `kubectl krew update` | Haalt de lijst met beschikbare plugins op |
| `kubectl krew search <term>` | Zoekt in de lijst |
| `kubectl krew info <plugin>` | Toont beschrijving en versie |
| `kubectl krew install <plugin>` | Installeert een plugin |
| `kubectl krew list` | Toont geïnstalleerde plugins |
| `kubectl krew upgrade` | Werkt alle plugins bij |
| `kubectl krew uninstall <plugin>` | Verwijdert een plugin |

## Nuttige plugins

```bash change
kubectl krew install ctx ns neat tree who-can
```

- `ctx` wisselt snel van cluster-context: `kubectl ctx`.
- `ns` wisselt van namespace: `kubectl ns kube-system`.
- `neat` haalt rommel uit YAML-uitvoer: `kubectl get pod <naam> -o yaml | kubectl neat`.
- `tree` toont de eigenaarsrelaties van een object: `kubectl tree deployment <naam>`.
- `who-can` toont wie een bepaalde actie mag uitvoeren: `kubectl who-can delete pods`.

## Veiligheid

Plugins draaien met jouw rechten en jouw kubeconfig. Installeer alleen plugins van de index die je vertrouwt, en lees bij onbekende plugins eerst de beschrijving met `kubectl krew info`.

## Controle achteraf

- `kubectl krew list` toont krew zelf en de gekozen plugins.
- `kubectl ns` en `kubectl ctx` werken zonder foutmelding.
- Het pad `~/.krew/bin` staat in `echo $PATH`.
- Na `kubectl krew upgrade` meldt krew dat alles actueel is.

---
id: virt-aws-vm-import
title: Een on-premises VM naar AWS overzetten met VM Import/Export
category: virtualisatie
subcategory: Cloud
description: Beschrijft hoe je een VMDK of OVA uploadt naar S3 en er een AMI van maakt.
kind: procedure
platform: AWS, VMware, Hyper-V
difficulty: gevorderd
tech: [AWS, VM Import/Export, S3, AWS CLI]
tags: [aws, vm import, ami, vmdk, ova, s3, migratie, cloud]
wp: [B1-K1-W3, B1-K2-W1]
status: general
source: AWS VM Import/Export | https://aws.amazon.com/ec2/vm-import/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Met VM Import/Export maak je van een bestaande virtuele machine een Amazon Machine Image (AMI). Daarmee start je een EC2-instance met dezelfde inhoud, zonder de machine opnieuw op te bouwen.

## Voorbereiding op de VM

1. Verwijder of schakel hypervisor-specifieke software uit die niet in AWS werkt, en maak een back-up van de VM.
2. Zorg dat de VM een ondersteund besturingssysteem draait en een enkele schijf met opstartbaar systeem heeft.
3. Zet het netwerk op DHCP en schakel een eventuele firewall op de gast niet zo in dat externe toegang onmogelijk wordt.
4. Exporteer de VM als `VMDK`, `OVA`, `VHD`, `VHDX` of `RAW`.

## Uploaden naar S3

De bucket moet in dezelfde regio liggen als waar je het image wilt maken.

```bash change
aws s3 cp web01.vmdk s3://mijn-importbucket/vm/web01.vmdk
```

## Rol voor de service

De service werkt met een IAM-rol met de naam `vmimport`. Die rol moet de service `vmie.amazonaws.com` vertrouwen en leesrechten op je bucket hebben. De exacte beleidsteksten staan in de AWS-documentatie; kopieer ze daar vandaan en pas alleen de bucketnaam aan.

## Import starten

Maak `containers.json`:

```json
[
  {
    "Description": "web01 schijf",
    "Format": "vmdk",
    "UserBucket": {
      "S3Bucket": "mijn-importbucket",
      "S3Key": "vm/web01.vmdk"
    }
  }
]
```

```bash change
aws ec2 import-image --description "web01" --disk-containers file://containers.json
```

De uitvoer bevat een taak-id zoals `import-ami-...`.

## Voortgang volgen

```bash safe
aws ec2 describe-import-image-tasks --import-task-ids <taak-id>
```

De status gaat van `active` naar `completed`. Bij `completed` staat het AMI-id in de uitvoer. Een mislukte import toont een `StatusMessage` met de oorzaak, zoals een niet-ondersteund besturingssysteem.

## Opruimen

Het bronbestand in S3 kost opslag. Verwijder het pas als de import is gelukt en je het niet meer nodig hebt.

```bash change
aws s3 rm s3://mijn-importbucket/vm/web01.vmdk
```

## Controle achteraf

- Het AMI staat in de lijst bij EC2 in de gekozen regio.
- Een testinstance uit het AMI start en is bereikbaar via het netwerk.
- Services en gegevens in de gast zijn zoals op de oorspronkelijke VM.
- Het bronbestand in S3 en tijdelijke rechten zijn opgeruimd.

---
id: virt-azure-vhd-upload
title: Een eigen VHD uploaden als schijf of image in Azure
category: virtualisatie
subcategory: Cloud
description: Legt de eisen uit, zoals een vaste VHD met de juiste grootte, en hoe je de upload en image-aanmaak uitvoert.
kind: procedure
platform: Azure, Hyper-V
difficulty: gevorderd
tech: [Azure, Azure CLI, AzCopy, PowerShell, Hyper-V]
tags: [azure, vhd, upload, azcopy, managed disk, image, fixed, migratie]
wp: [B1-K1-W3, B1-K2-W1]
status: general
source: Microsoft Azure | https://azure.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je neemt een eigen virtuele schijf mee naar Azure en maakt er een managed disk of image van. Dat is nuttig bij een migratie van Hyper-V of een ander platform.

## Eisen aan het bestand

| Eis | Toelichting |
| --- | --- |
| Formaat VHD | Een VHDX moet je eerst omzetten |
| Type fixed | Dynamische schijven worden niet geaccepteerd |
| Grootte | De virtuele grootte moet een veelvoud van 1 MiB zijn |
| Gast | Bereid de VM voor met de Azure-agent en DHCP |

## Omzetten en afstemmen

Voer dit uit op de Hyper-V-host. De VM moet uit staan.

```powershell change
Resize-VHD -Path D:\vhd\web01.vhdx -SizeBytes 127GB
Convert-VHD -Path D:\vhd\web01.vhdx -DestinationPath D:\vhd\web01.vhd -VHDType Fixed
```

Met `Resize-VHD` zet je de grootte op een veelvoud van 1 MiB, bijvoorbeeld een rond aantal GB. Kies een waarde die niet kleiner is dan de gebruikte ruimte. De conversie maakt een nieuw bestand; het originele VHDX blijft staan.

## Een lege schijf voor upload maken

```bash change
SIZE=$(stat -c %s web01.vhd)
az disk create -n web01-disk -g rg-migratie -l westeurope --upload-type Upload --upload-size-bytes $SIZE --sku Standard_LRS
az disk grant-access -n web01-disk -g rg-migratie --access-level Write --duration-in-seconds 86400
```

Het tweede commando geeft een SAS-adres terug. Behandel dat als een wachtwoord: deel het niet en plak het niet in tickets.

## Uploaden

```bash change
azcopy copy "web01.vhd" "<sas-adres>" --blob-type PageBlob
az disk revoke-access -n web01-disk -g rg-migratie
```

Zonder `revoke-access` blijft de schijf in de uploadstatus en kun je hem niet gebruiken.

## Image of VM maken

Wil je meerdere VM's uit deze schijf maken, bouw dan een image.

```bash change
az image create -g rg-migratie -n web01-image --os-type Windows --source web01-disk
```

Gebruik `--os-type Linux` voor een Linux-schijf. Een enkele VM maak je direct met `az vm create --attach-os-disk`.

## Controle achteraf

- `az disk show -n web01-disk -g rg-migratie` toont de status Unattached en de juiste grootte.
- Een testmachine uit de schijf of het image start in de portal zonder foutmelding.
- Je kunt via het netwerk inloggen op de gast.
- Het SAS-adres is ingetrokken en het lokale VHD-bestand is bewaard of bewust verwijderd.

---
id: virt-tuned-profielen
title: Linux afstemmen op virtualisatie met tuned-profielen virtual-host en virtual-guest
category: virtualisatie
subcategory: Prestaties
description: Beschrijft wat deze tuned-profielen aanpassen en hoe je ze op hosts en gasten toepast.
kind: command
platform: RHEL, Rocky Linux, AlmaLinux, Fedora, Ubuntu
difficulty: gemiddeld
tech: [tuned, tuned-adm, systemd, KVM]
tags: [tuned, virtual-host, virtual-guest, prestaties, kvm, sysctl, profiel]
wp: [B1-K2-W2, B1-K3-W2]
status: general
source: tuned | https://tuned-project.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Tuned past kernelinstellingen aan op basis van het soort machine. Voor virtualisatie zijn er twee profielen: een voor de hypervisorhost en een voor de gast. Je past ze toe met een enkel commando en kunt het effect terugdraaien.

## Welk profiel waar

| Profiel | Draai je op | Doel |
| --- | --- | --- |
| virtual-host | Hypervisor, bijvoorbeeld KVM | Schrijft vuil geheugen eerder weg, zodat VM-schijfverkeer gelijkmatiger verloopt |
| virtual-guest | Gast-VM | Past geheugen- en swapgedrag aan voor een machine die haar schijf deelt |

Beide profielen bouwen voort op throughput-performance. De exacte waarden verschillen per versie; bekijk ze op je eigen systeem.

```bash safe
tuned-adm profile_info virtual-host
tuned-adm profile_info virtual-guest
```

## Installeren

Op Red Hat-achtige systemen is tuned vaak al aanwezig.

```bash change admin
sudo dnf install tuned
sudo systemctl enable --now tuned
```

Op Debian en Ubuntu gebruik je `sudo apt install tuned`.

## Profiel kiezen

Laat tuned eerst een advies geven. In een VM kiest `tuned-adm recommend` doorgaans virtual-guest.

```bash safe
tuned-adm list
tuned-adm active
tuned-adm recommend
```

Pas het profiel toe.

```bash change admin
sudo tuned-adm profile virtual-host
sudo tuned-adm profile virtual-guest
```

Voer op een host alleen het eerste commando uit en in een gast alleen het tweede.

## Controleren

```bash safe
tuned-adm active
sudo tuned-adm verify
sysctl vm.dirty_background_ratio vm.swappiness
```

`verify` meldt of de systeeminstellingen nog overeenkomen met het profiel.

## Terugdraaien

```bash change admin
sudo tuned-adm off
```

Hiermee stopt tuned met afstemmen. Een herstart zet de standaardwaarden van de kernel weer terug.

## Controle achteraf

- `tuned-adm active` toont het gekozen profiel.
- `tuned-adm verify` meldt dat de verificatie is geslaagd.
- Meet de prestaties voor en na de wijziging, bijvoorbeeld met `iostat` of een eigen test, en leg de uitkomst vast.
- De tuned-service staat ingeschakeld en start na een herstart vanzelf.
