---
id: virt-windows-365
title: Windows 365 Cloud PC: concept, edities en beheer via Intune
category: virtualisatie
subcategory: VDI
description: Verklaart wat een Cloud PC is, hoe licenties werken en hoe het verschilt van een zelfbeheerde VDI.
kind: concept
platform: Windows 365, Microsoft Intune, Microsoft Entra ID, Azure
difficulty: gemiddeld
tech: [Windows 365, Cloud PC, Intune, Entra ID]
tags: [windows 365, cloud pc, vdi, intune, provisioning policy, daas]
wp: [B1-K1-W1, B1-K3-W1]
status: general
source: Microsoft | https://www.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows 365 levert een persoonlijke Windows-desktop als dienst: de Cloud PC. Je leert wat er anders is dan bij een zelfgebouwde VDI en hoe je Cloud PC's beheert.

## Cloud PC of zelfbeheerde VDI

| Eigenschap | Windows 365 Cloud PC | Zelfbeheerde VDI (bijvoorbeeld Azure Virtual Desktop) |
| --- | --- | --- |
| Vorm | Vaste, persoonlijke desktop per gebruiker | Pool of persoonlijke sessiehosts |
| Kosten | Vast bedrag per gebruiker per maand, afhankelijk van de grootte | Verbruik van VM's, opslag en netwerk |
| Beheer | Weinig: Microsoft regelt de infrastructuur | Jij beheert hosts, schaling en images |
| Beheerportaal | Intune-beheercentrum | Azure Portal |

## Edities

- **Enterprise**: voor organisaties met Intune en Entra ID. Je kiest zelf een netwerk en een image.
- **Business**: eenvoudiger opzet voor kleinere organisaties, zonder eigen Azure-abonnement.
- **Frontline**: bedoeld voor medewerkers die de desktop in ploegendienst delen.

Controleer de actuele grenzen en prijzen op de site van Microsoft.

## Cloud PC's inrichten

1. Wijs een Windows 365-licentie toe aan de gebruiker.
2. Maak in het Intune-beheercentrum een provisioning policy: kies het image, de regio en het netwerk.
3. Kies tussen een door Microsoft gehost netwerk of een eigen Azure-netwerkverbinding naar je on-premises omgeving.
4. Wijs de policy toe aan een groep. Het aanmaken van een Cloud PC duurt enige tijd.
5. De gebruiker meldt zich aan via de Windows App of een browser.

## Beheer

Een Cloud PC is een gewoon Intune-apparaat. Beleid, apps en updates werk je dus met dezelfde configuratieprofielen bij als op fysieke pc's. Acties zoals opnieuw opstarten, herstellen naar een eerder tijdstip of de Cloud PC opnieuw inrichten staan bij het apparaat.

## Veelgemaakte fouten

- **Geen netwerkcontrole bij een eigen netwerk.** Zonder werkende DNS en toegang tot de domeincontroller mislukt de provisioning.
- **Licentie weghalen.** Daarmee start een verwijderperiode; de Cloud PC verdwijnt daarna.

## Controle achteraf

1. De gebruiker kan zich aanmelden en ziet een eigen Windows-desktop.
2. De Cloud PC staat als apparaat in Intune met een beleid dat is toegepast.
3. Je kunt uitleggen waarom Windows 365 een vast bedrag kost en AVD verbruiksgebonden is.

---
id: virt-azure-vmware-solution
title: Azure VMware Solution en VMware Cloud on AWS: vSphere als clouddienst
category: virtualisatie
subcategory: Cloud
description: Beschrijft hoe je een vSphere-omgeving in de publieke cloud afneemt en wanneer dat zinvol is.
kind: concept
platform: Azure VMware Solution, VMware Cloud on AWS, vSphere, HCX
difficulty: gevorderd
tech: [Azure VMware Solution, VMware Cloud on AWS, vSphere, NSX, vSAN, HCX]
tags: [avs, vmware cloud on aws, vsphere, hcx, lift and shift, cloud]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Microsoft | https://azure.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Azure VMware Solution (AVS) of VMware Cloud on AWS draait je vSphere-omgeving op dedicated hardware in de cloud. Je leert hoe dat in elkaar zit en wanneer het past.

## Hoe het werkt

Het is geen nagebouwde omgeving: de leverancier plaatst dedicated hosts met vSphere, vSAN en NSX in een cloudregio. Jij beheert de VM's met vCenter. De cloudpartij beheert hardware en hypervisor.

| Onderdeel | Taak |
| --- | --- |
| Private cloud | Cluster van minimaal enkele dedicated hosts |
| vCenter en NSX | Beheer van VM's en netwerk, zoals je gewend bent |
| vSAN | Opslag in de hosts |
| HCX | Verhuizen van VM's vanuit je eigen datacenter |
| Koppeling met de cloud | Verbinding naar eigen cloudnetwerken en -diensten |

## Wanneer is het zinvol?

- Een datacenter moet snel leeg, maar herbouwen naar cloud-native past niet in de planning.
- Je wilt dezelfde tooling, dezelfde IP-adressen en dezelfde beveiligingsregels behouden.
- Je hebt tijdelijk extra capaciteit nodig, bijvoorbeeld voor herstel na een calamiteit.

Het is niet zinvol als je toch al moet moderniseren: je betaalt voor hele hosts, ook bij lage belasting. Licentie- en afnamevoorwaarden van VMware veranderen regelmatig; vraag actuele voorwaarden na.

## Migratie met HCX

1. Koppel de HCX-omgeving thuis aan die in de cloud.
2. Maak een netwerkextensie zodat VM's hun IP-adres behouden.
3. Verplaats VM's met vMotion of in bulk per golf.
4. Schakel de netwerkextensie uit nadat de laatste VM is verhuisd.

Bekijk bestaande private clouds in Azure, mits je de Azure CLI met de extensie voor VMware hebt:

```bash safe
az vmware private-cloud list --resource-group <resourcegroep>
```

## Controle achteraf

1. Je kunt uitleggen wie de hardware beheert en wie de VM's.
2. Je weet waarom HCX de IP-adressen kan behouden.
3. Je noemt een situatie waarin AVS wel en een waarin het niet past.

---
id: virt-cloud-vm-schijftypen
title: Schijftypen voor cloud-VM's: Azure Managed Disks en AWS EBS-volumes
category: virtualisatie
subcategory: Cloud
description: Vergelijkt de schijfklassen in Azure en AWS op IOPS, doorvoer en kosten.
kind: reference
platform: Azure, AWS
difficulty: gemiddeld
tech: [Azure Managed Disks, AWS EBS, Azure CLI, AWS CLI]
tags: [managed disks, ebs, gp3, premium ssd, iops, doorvoer, cloud opslag]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: Microsoft Azure | https://azure.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Cloud-VM's gebruiken netwerkschijven, geen lokale schijven. Je leert welk type bij welke belasting past, zodat je niet te veel betaalt of te weinig prestaties krijgt.

## Overzicht

| Klasse | Azure | AWS | Past bij |
| --- | --- | --- | --- |
| Goedkoop, magnetisch | Standard HDD | st1, sc1 | Back-ups, weinig gebruikte data |
| Algemeen SSD | Standard SSD | gp3 (gp2 is ouder) | Webservers, ontwikkel- en testomgevingen |
| Hoge prestaties | Premium SSD, Premium SSD v2 | io2 en io1 | Databases en productiesystemen |
| Zeer hoge prestaties | Ultra Disk | io2 Block Express | Zware transactiedatabases |

## Waar je op let

- **Prestaties zijn gekoppeld aan grootte of aan instellingen.** Bij Azure Premium SSD hangt het aantal IOPS af van de gekozen schijfgrootte. Bij AWS gp3 stel je IOPS en doorvoer los van de grootte in.
- **De VM begrenst ook.** Elke VM-grootte heeft een maximum aan IOPS en doorvoer voor alle schijven samen. Een snelle schijf onder een kleine VM haalt dat maximum niet.
- **Redundantie.** Azure kent lokaal (LRS) en zonegebonden (ZRS) opslag; een EBS-volume leeft in één beschikbaarheidszone.
- **Kosten.** Je betaalt voor de gereserveerde grootte en bij sommige typen voor extra IOPS en doorvoer, niet alleen voor gebruikte ruimte.

## Voorbeelden

Maak een Premium SSD in Azure:

```bash change
az disk create --resource-group <resourcegroep> --name datadisk01 --size-gb 256 --sku Premium_LRS
```

Maak een gp3-volume met eigen prestatiewaarden in AWS:

```bash change
aws ec2 create-volume --volume-type gp3 --size 256 --iops 4000 --throughput 250 --availability-zone eu-west-1a
```

## Veelgemaakte fouten

- Een databaseschijf op Standard HDD zetten omdat het goedkoop is.
- Een grote VM kopen om IOPS te krijgen, terwijl de schijf zelf de grens vormt.

## Controle achteraf

1. Je kunt per type zeggen of de prestaties aan grootte hangen of apart instelbaar zijn.
2. Je controleert in de documentatie van de leverancier de limieten van de VM-grootte.
3. Je meet de prestaties met fio of DiskSpd voordat je live gaat.

---
id: virt-serverless-containers
title: Containers zonder eigen cluster: Azure Container Instances, Container Apps en AWS Fargate
category: virtualisatie
subcategory: Cloud
description: Beschrijft hoe je containers in de cloud draait zonder zelf hosts of Kubernetes te beheren.
kind: concept
platform: Azure, AWS
difficulty: gemiddeld
tech: [Azure Container Instances, Azure Container Apps, AWS Fargate, ECS]
tags: [aci, container apps, fargate, serverless containers, ecs, cloud]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Microsoft Azure | https://azure.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Soms wil je een container draaien zonder een VM of Kubernetes-cluster te onderhouden. De drie diensten hieronder nemen het beheer van de hosts over.

## Vergelijking

| Dienst | Aanbieder | Geschikt voor |
| --- | --- | --- |
| Azure Container Instances (ACI) | Azure | Losse containers, snelle taken, tests |
| Azure Container Apps | Azure | Webapps en API's met schaling en ingress, op Kubernetes-basis maar zonder clusterbeheer |
| AWS Fargate | AWS | Taken en services onder Amazon ECS (of EKS) zonder EC2-hosts |

Je betaalt voor de gevraagde CPU en het geheugen zolang de container loopt. Voor permanente workloads met stabiele belasting kan een VM of cluster goedkoper zijn.

## Voorbeelden

Start een container in ACI met een publieke naam:

```bash change
az container create --resource-group <resourcegroep> --name demo --image mcr.microsoft.com/azuredocs/aci-helloworld --dns-name-label <unieke-naam> --ports 80
```

Maak een container-app met extern bereikbaar adres (de omgeving bestaat al):

```bash change
az containerapp create --name demo --resource-group <resourcegroep> --environment <omgeving> --image mcr.microsoft.com/azuredocs/aci-helloworld --target-port 80 --ingress external
```

Start een taak op Fargate (taakdefinitie, cluster en netwerk bestaan al):

```bash change
aws ecs run-task --cluster <cluster> --launch-type FARGATE --task-definition <taakdefinitie> --network-configuration "awsvpcConfiguration={subnets=[<subnet-id>],securityGroups=[<sg-id>],assignPublicIp=ENABLED}"
```

## Let op

- Opslag in de container is tijdelijk; gebruik een gekoppelde share of externe opslag voor data.
- Je hebt geen toegang tot de host, dus geen eigen agents of kernelinstellingen.
- Open geen poort naar het internet die je niet nodig hebt.

## Controle achteraf

1. De container draait; controleer met `az container show` of `aws ecs describe-tasks`.
2. Je kunt uitleggen wat Microsoft of Amazon beheert en wat jij beheert.
3. Je ruimt testcontainers op zodat er geen kosten blijven doorlopen.

---
id: virt-vdi-mcs-pvs
title: Desktops uitrollen in Citrix: Machine Creation Services versus Provisioning Services
category: virtualisatie
subcategory: VDI
description: Vergelijkt de twee uitrolmethoden van Citrix op werking, opslag en beheer.
kind: concept
platform: Citrix Virtual Apps and Desktops, Citrix DaaS
difficulty: gevorderd
tech: [Citrix, MCS, PVS, vDisk, master image]
tags: [citrix, mcs, pvs, machine creation services, provisioning services, vdi, master image]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Citrix | https://www.citrix.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Citrix kan veel gelijke desktops maken uit één master image. Je leert hoe Machine Creation Services (MCS) en Provisioning Services (PVS) dat doen en wanneer je welke kiest.

## Werking

| Eigenschap | MCS | PVS |
| --- | --- | --- |
| Basis | Kopie van een snapshot van de master-VM op de opslag van de hypervisor | vDisk die over het netwerk naar de doelapparaten wordt gestreamd |
| Opstarten | Normaal vanaf de schijf van de VM | Via netwerkboot (PXE of een boot-ISO) |
| Extra servers | Geen | PVS-servers en een vDisk-opslag |
| Schrijfgedrag | Verschil-schijf per VM | Write cache op de VM, in RAM of op schijf |
| Doelapparaten | VM's op een hypervisor of in de cloud | VM's en ook fysieke apparaten |

## Beheer van een nieuwe versie

- **MCS:** werk de master-VM bij, maak een nieuwe snapshot en werk de machinecatalogus bij. De VM's krijgen bij een herstart de nieuwe versie.
- **PVS:** maak een versie van de vDisk, test die en promoot hem naar productie. Terugdraaien is snel: je kiest weer de vorige versie.

## Keuze

1. Wil je weinig infrastructuur en werk je in de cloud of op een standaard hypervisor, dan is MCS het eenvoudigst.
2. Zijn er honderden of duizenden identieke apparaten, of fysieke thin clients, dan is PVS interessant.
3. Let bij PVS op de netwerkprestaties en een goed ontworpen write cache.

## Welke methode gebruikt een catalogus?

Dit werkt op een Delivery Controller of een machine met de Citrix-modules:

```powershell safe
Add-PSSnapin Citrix*
Get-BrokerCatalog | Select-Object Name, ProvisioningType, AllocationType
```

De kolom ProvisioningType toont of een catalogus met MCS, PVS of handmatig is gemaakt.

## Veelgemaakte fouten

- Geen write cache-ruimte inplannen, waardoor desktops vastlopen als die vol raakt.
- De master image niet generaliseren of niet opschonen voordat je de snapshot maakt.

## Controle achteraf

1. Je kunt zeggen waar de wijzigingen van een gebruiker per methode staan.
2. De catalogus toont de verwachte ProvisioningType.
3. Een nieuwe imageversie is op een testdesktop gecontroleerd voordat je alle desktops bijwerkt.

---
id: virt-windows-gast-spooknics
title: Verborgen oude netwerkadapters opruimen in een Windows-gast na migratie
category: virtualisatie
subcategory: Gastbesturingssystemen
description: Laat zien hoe je spookadapters met een vast IP-adres vindt en verwijdert na een V2V- of P2V-migratie.
kind: troubleshooting
platform: Windows Server, Windows 11
difficulty: gemiddeld
tech: [Device Manager, PnPUtil, PowerShell, V2V, P2V]
tags: [spookadapter, ghost nic, v2v, p2v, migratie, ip-adres, devmgmt]
wp: [B1-K3-W1, B1-K3-W2]
status: general
source: Microsoft | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een migratie naar een andere hypervisor krijgt de VM een nieuwe virtuele netwerkkaart. De oude kaart blijft als verborgen apparaat in Windows staan en houdt het oude IP-adres vast. Je ruimt dit op.

## Herkennen

- Bij het instellen van het IP-adres meldt Windows dat het adres al aan een andere adapter is toegewezen.
- De nieuwe adapter heet bijvoorbeeld Ethernet 2 en heeft niet de oude instellingen.
- In Apparaatbeheer staat de oude adapter pas zichtbaar als je verborgen apparaten toont.

## Stappen

1. Noteer de huidige IP-instellingen (IP, masker, gateway, DNS) en neem een snapshot of back-up.

```powershell safe
Get-NetIPConfiguration
ipconfig /all
```

2. Zoek de niet aanwezige netwerkapparaten. Status Unknown betekent dat het apparaat niet meer is gekoppeld.

```powershell safe
Get-PnpDevice -Class Net | Select-Object Status, FriendlyName, InstanceId
```

3. Verwijder de oude adapter, bijvoorbeeld via Apparaatbeheer: zet eerst de omgevingsvariabele en open het programma.

```text
set devmgr_show_nonpresent_devices=1
devmgmt.msc
```

Kies in Apparaatbeheer Beeld, Verborgen apparaten weergeven. Verwijder dan de grijs weergegeven adapter onder Netwerkadapters. Beide commando's voer je in dezelfde opdrachtprompt uit.

4. Wil je het met een opdracht doen, gebruik dan PnPUtil met de InstanceId van de oude adapter.

```powershell danger
pnputil /remove-device "<InstanceId>"
```

Controleer de InstanceId vooraf: verwijder nooit de actieve adapter, anders val je van het netwerk. Doe dit liever via de hypervisor-console.

5. Stel het IP-adres opnieuw in op de nieuwe adapter.

```powershell change
New-NetIPAddress -InterfaceAlias "Ethernet 2" -IPAddress <ip-adres> -PrefixLength 24 -DefaultGateway <gateway>
Set-DnsClientServerAddress -InterfaceAlias "Ethernet 2" -ServerAddresses <dns-server>
```

## Controle achteraf

1. Het IP-adres staat op de nieuwe adapter zonder foutmelding.
2. `Get-PnpDevice -Class Net` toont geen overbodige adapters met status Unknown meer.
3. De VM is bereikbaar en de DNS-registratie klopt.

---
id: virt-linux-gast-interfacenaam
title: Gewijzigde netwerkinterfacenaam in een Linux-gast na migratie herstellen
category: virtualisatie
subcategory: Gastbesturingssystemen
description: Verklaart waarom ens192 bijvoorbeeld ens18 wordt en hoe je netplan of NetworkManager aanpast.
kind: troubleshooting
platform: Ubuntu, Debian, RHEL, Rocky Linux
difficulty: gemiddeld
tech: [netplan, NetworkManager, systemd, ip, nmcli]
tags: [interfacenaam, ens192, ens18, netplan, nmcli, migratie, v2v]
wp: [B1-K3-W1, B1-K3-W2]
status: general
source: Ubuntu | https://ubuntu.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een migratie naar een andere hypervisor heeft de Linux-VM geen netwerk meer, omdat de interface een andere naam heeft gekregen. Je herstelt dat.

## Oorzaak

Moderne Linux-distributies geven netwerkkaarten voorspelbare namen op basis van de plek op de virtuele PCI-bus. Een andere hypervisor of een ander type kaart plaatst de kaart op een andere positie.

| Situatie | Typische naam |
| --- | --- |
| VMware met vmxnet3 | ens192 |
| KVM of Proxmox met virtio | ens18 |

De configuratie verwijst nog naar de oude naam, dus de nieuwe interface blijft zonder IP-adres.

## Stappen

1. Bekijk de namen die nu bestaan, via de console van de hypervisor.

```bash safe
ip -br link
ip -br address
```

2. Op Ubuntu met netplan: pas de naam in het configuratiebestand aan.

```bash safe
ls /etc/netplan/
```

```yaml change
network:
  version: 2
  ethernets:
    ens18:
      dhcp4: true
```

Test en pas daarna pas toe. Bij `netplan try` draait de wijziging automatisch terug als je niet bevestigt:

```bash change
sudo netplan try
```

3. Op RHEL, Rocky of AlmaLinux met NetworkManager: koppel het bestaande profiel aan de nieuwe interface.

```bash safe
nmcli -f NAME,DEVICE,TYPE connection show
```

```bash change
sudo nmcli connection modify "<profielnaam>" connection.interface-name ens18
sudo nmcli connection up "<profielnaam>"
```

## Alternatief

Koppel de configuratie aan het MAC-adres in plaats van aan de naam. In netplan doe je dat met een `match`-blok met `macaddress`. Let op: het MAC-adres verandert vaak ook bij een migratie, dus controleer het eerst.

## Controle achteraf

1. `ip -br address` toont het juiste IP-adres op de nieuwe interface.
2. Je kunt de gateway en een andere server pingen.
3. Na een herstart is de configuratie nog steeds correct.

---
id: virt-mbr2gpt-uefi
title: Een Windows-VM van BIOS naar UEFI omzetten met MBR2GPT
category: virtualisatie
subcategory: Gastbesturingssystemen
description: Beschrijft hoe je de schijf converteert en de VM-firmware omzet, bijvoorbeeld als voorbereiding op Secure Boot.
kind: procedure
platform: Windows 10, Windows 11, Windows Server, VMware, Hyper-V, Proxmox VE
difficulty: gevorderd
tech: [MBR2GPT, UEFI, GPT, Secure Boot]
tags: [mbr2gpt, uefi, bios, gpt, secure boot, firmware, windows]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Microsoft | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een VM die met BIOS en een MBR-schijf is gebouwd, kan niet met Secure Boot of vTPM starten. Je converteert de schijf naar GPT en zet de VM-firmware om naar UEFI, zonder Windows opnieuw te installeren.

## Voorbereiding

1. Neem een back-up en een snapshot van de VM. Een fout bij deze stap kan de VM onbruikbaar maken.
2. Controleer of de systeemschijf maximaal drie primaire partities heeft en of er ruimte is voor een EFI-partitie.
3. Controleer de huidige modus.

```powershell safe
msinfo32
Get-Disk | Select-Object Number, PartitionStyle
```

Bij BIOS-modus staat in msinfo32 Legacy. PartitionStyle MBR betekent dat de schijf nog wordt omgezet.

## Stappen

1. Valideer de schijf. Dit wijzigt niets.

```text
mbr2gpt /validate /disk:0 /allowFullOS
```

2. Converteer de schijf. Pas dit alleen toe als de validatie slaagt en de back-up klaarstaat.

```text
mbr2gpt /convert /disk:0 /allowFullOS
```

3. Sluit de VM af. Zet de firmware om voordat je opnieuw start, anders start Windows niet.

| Platform | Wijziging |
| --- | --- |
| VMware | VM-opties, opstartopties, firmware op EFI |
| Proxmox VE | BIOS op OVMF (UEFI) en voeg een EFI-schijf toe |
| Hyper-V | Generatie 1 kan niet worden omgezet: maak een generatie 2-VM en koppel de VHDX |

4. Start de VM en controleer of Windows opstart. Schakel daarna zo nodig Secure Boot in.

## Als het misgaat

Zet de firmware terug naar BIOS en herstel de snapshot. Zonder snapshot is de VM mogelijk niet meer op te starten, zodat de back-up essentieel is.

## Controle achteraf

1. msinfo32 toont BIOS-modus UEFI.
2. `Get-Disk` toont PartitionStyle GPT.
3. `Confirm-SecureBootUEFI` geeft True als Secure Boot actief is.

---
id: virt-fio-diskspd-vm
title: Schijfprestaties in een VM meten met fio en DiskSpd
category: virtualisatie
subcategory: Prestaties
description: Laat zien hoe je reproduceerbare IOPS-, doorvoer- en latencytests uitvoert en de resultaten leest.
kind: procedure
platform: Linux, Windows Server
difficulty: gemiddeld
tech: [fio, DiskSpd, IOPS, latency]
tags: [fio, diskspd, iops, doorvoer, latency, benchmark, opslag]
wp: [B1-K3-W1, B1-K3-W2]
status: general
source: Microsoft | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een schijf voelt traag, maar is dat ook zo? Met fio (Linux) en DiskSpd (Windows) voer je dezelfde test steeds op dezelfde manier uit, zodat je kunt vergelijken.

## Wat je meet

| Waarde | Betekenis |
| --- | --- |
| IOPS | Aantal lees- en schrijfacties per seconde, belangrijk bij kleine blokken |
| Doorvoer | MB per seconde, belangrijk bij grote blokken |
| Latency | Wachttijd per actie; let op het gemiddelde en de hoge percentielen |

## Testen met fio

Test alleen op een bestand op het volume, nooit op een schijf met data. Maak een testmap, bijvoorbeeld op de data-schijf.

```bash change
fio --name=willekeurig-lezen --filename=/data/fio.test --size=4G --rw=randread --bs=4k --iodepth=32 --numjobs=4 --direct=1 --ioengine=libaio --runtime=60 --time_based --group_reporting
```

Voor schrijven wijzig je `--rw=randread` in `--rw=randwrite`. Voor sequentieel gebruik je `--rw=read` met `--bs=1M`.

## Testen met DiskSpd

DiskSpd is een downloadbaar hulpprogramma van Microsoft. Dit voorbeeld doet willekeurig lezen met blokken van 4 KiB:

```text
diskspd.exe -b4K -d60 -o32 -t4 -r -w0 -Sh -L -c4G D:\test\diskspd.dat
```

Opties: `-b` blokgrootte, `-d` duur in seconden, `-o` openstaande verzoeken, `-t` aantal threads, `-r` willekeurig, `-w0` geen schrijfacties, `-Sh` uitgeschakelde cache, `-L` latencystatistiek, `-c` grootte van het testbestand.

## Resultaten lezen

1. Vergelijk IOPS met de limiet van het schijftype en de VM-grootte.
2. Een lage doorvoer bij hoge latency wijst op de opslag of het netwerk; een hoge CPU in de VM wijst op de gast.
3. Voer de test meerdere keren uit en gebruik dezelfde parameters.

## Opruimen

Verwijder het testbestand daarna, anders blijft de ruimte bezet.

```bash change
rm /data/fio.test
```

## Controle achteraf

1. Je hebt IOPS, doorvoer en latency genoteerd met de gebruikte parameters.
2. De resultaten liggen binnen de bekende limieten van de schijf.
3. Het testbestand is verwijderd.

---
id: virt-databaseservers-virtualiseren
title: Databaseservers zoals SQL Server virtualiseren: CPU, geheugenreservering en schijfindeling
category: virtualisatie
subcategory: Ontwerp en praktijk
description: Geeft de belangrijkste aandachtspunten om een databaseserver als VM goed te laten presteren.
kind: reference
platform: VMware vSphere, Hyper-V, SQL Server, Windows Server
difficulty: gevorderd
tech: [SQL Server, vNUMA, PVSCSI, NTFS]
tags: [sql server, database, cpu, numa, geheugenreservering, schijfindeling, tempdb]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: Microsoft | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Databases zijn gevoelig voor wachttijd op CPU, geheugen en schijf. Met een paar vaste keuzes draait een databaseserver als VM bijna even goed als op fysieke hardware.

## Aandachtspunten

| Onderdeel | Advies |
| --- | --- |
| CPU | Geef niet meer vCPU's dan nodig. Vermijd overcommit op hosts met databases en houd de VM binnen een NUMA-node als dat kan |
| Geheugen | Reserveer het volledige geheugen. Schakel ballooning en dynamisch geheugen uit |
| SQL Server | Stel Max Server Memory in zodat het besturingssysteem ruimte houdt |
| Schijven | Verdeel data, log en tempdb over aparte virtuele schijven en bij voorkeur aparte controllers |
| Controller | Gebruik de paravirtuele variant (bij VMware PVSCSI) |
| Bestandssysteem | NTFS met een clustergrootte van 64 KiB voor datavolumes |

## Controleren

Bekijk hoeveel CPU's en NUMA-structuur SQL Server ziet:

```sql
SELECT cpu_count, hyperthread_ratio, softnuma_configuration_desc FROM sys.dm_os_sys_info;
```

Stel Max Server Memory in, bijvoorbeeld voor een VM met 32 GB:

```sql
EXEC sp_configure 'show advanced options', 1; RECONFIGURE;
EXEC sp_configure 'max server memory (MB)', 28672; RECONFIGURE;
```

## Een nieuw datavolume formatteren

Dit wist alle gegevens op het volume. Controleer eerst de stationsletter.

```powershell danger
Format-Volume -DriveLetter E -FileSystem NTFS -AllocationUnitSize 65536 -NewFileSystemLabel SQLData
```

## Veelgemaakte fouten

- Geheugen niet reserveren: de host moet dan bij schaarste geheugen terugvorderen.
- Alle bestanden op één virtuele schijf plaatsen, zodat log en data om dezelfde wachtrij strijden.
- Back-ups op de snapshot van de hypervisor laten steunen zonder applicatiebewuste back-up.

## Controle achteraf

1. De VM heeft een volledige geheugenreservering.
2. Data, log en tempdb staan op eigen schijven met 64 KiB clusters.
3. Een test met fio of DiskSpd haalt de IOPS en latency die de toepassing nodig heeft.
