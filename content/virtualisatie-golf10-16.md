---
id: virt-cloud-azure-vm-series-disk-tiers
title: Azure VM-series (B, D, E, F) en Managed Disks kiezen
category: virtualisatie
subcategory: Cloud-Virtualisatie
description: Overzicht van Azure VM-series en Managed Disk-tiers om cloud-VM's technisch en kostenefficiënt te dimensioneren.
kind: reference
platform: Microsoft Azure
difficulty: gemiddeld
tech: [Microsoft Azure, Azure CLI, Cloud-VM]
tags: [azure, vm-series, managed-disks, premium-ssd-v2, ultra-disk, sizing, iops, cloud-virtualisatie]
wp: [B1-K2-W1, P2-K1-W1]
related: [virt-cloud-aws-ec2-ebs-gp3-io2-keuze, virt-cloud-vmware-avs-vmc-migratie, virtualisatie-capaciteit-overprovisioning-vuistregels-cpu-ram]
status: practice
errorcodes: []
source: Microsoft Learn Azure Virtual Machines | https://learn.microsoft.com/en-us/azure/virtual-machines/sizes | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De juiste combinatie kiezen tussen Azure VM-series en Azure Managed Disk-tiers bij het ontwerpen of migreren van workloads naar Microsoft Azure. Een verkeerde VM-familie of opslaglaag leidt al snel tot CPU-throttling, IOPS-knelpunten of onnodig hoge maandkosten.

## Architectuur en kernbegrippen

In Microsoft Azure zijn rekenkracht (VM-serie) en opslag (Managed Disks) ontkoppeld, maar de gekozen VM-grootte bepaalt wél de maximale doorvoer (*uncached disk IOPS/MBps*) die de VM richting opslag kan verwerken. Let daarnaast op de letter `s` in de SKU-naam (zoals `Standard_D4s_v5`): alleen `s`-varianten ondersteunen Premium SSD, Premium SSD v2 en Ultra Disk.

| VM-serie | Ratio vCPU:RAM | Typisch gebruiksdoel | Aandachtspunt |
| --- | --- | --- | --- |
| `B`-serie (Burstable) | Variabel (1:2 tot 1:4) | Testomgevingen, domeincontrollers, lage basisbelasting | Werkt met CPU-credits; bij lege credits zakt prestatie naar basispercentage |
| `D`-serie (General Purpose) | 1:4 | Webservers, applicatieservers, kleine databases | Meest gebruikte standaardkeuze (`Dv5` / `Dsv5`) |
| `E`-serie (Memory Optimized) | 1:8 | SQL Server, SAP, in-memory caches (Redis) | Voorkomt overprovisioning van dure database-vCPU-licenties |
| `F`-serie (Compute Optimized) | 1:2 | Batchverwerking, CI/CD-runners, game- en rekentaken | Hogere kloksnelheid per vCPU, minder RAM per core |

Voor opslag biedt Azure vijf Managed Disk-tiers:

| Disk-tier | Mediatype | Schaalbaarheid IOPS/doorvoer | Beste toepassing |
| --- | --- | --- | --- |
| `Standard HDD` | Magnetisch | Vast per schijfgrootte, lage IOPS | Back-ups, archief, nauwelijks gebruikte test-VM's |
| `Standard SSD` | SSD | Consistente lage latency, instap-IOPS | Webservers, dev/test, lichte OS-schijven |
| `Premium SSD` | SSD | Gekoppeld aan schijfgrootte (P4–P80) | Productie-OS-schijven en standaard applicaties |
| `Premium SSD v2` | NVMe/SSD | IOPS en MB/s onafhankelijk instelbaar | Databases en IO-intensieve data-disks (niet als OS-disk) |
| `Ultra Disk` | NVMe | Sub-milliseconde latency, extreem hoge IOPS | Zware enterprise-databases (SAP HANA, zware SQL) |

## Configuratie en commando's

Met de Azure CLI controleer je beschikbare VM-SKU's in een regio en bekijk je bestaande Managed Disks zonder wijzigingen door te voeren:

```bash safe
az vm list-skus --location westeurope --size Standard_D4s_v5 --output table
az disk list --resource-group rg-prod-vms --query "[].{Name:name,SKU:sku.name,SizeGB:diskSizeGb,IOPS:diskIopsReadWrite}" --output table
```

Een productie-VM uitrollen in de `Dsv5`-serie en een aparte `Premium SSD v2`-dataschijf met aangepaste IOPS en doorvoer koppelen:

```bash change admin
az vm create \
  --resource-group rg-prod-vms \
  --name vm-app01 \
  --location westeurope \
  --zone 1 \
  --image Ubuntu2204 \
  --size Standard_D4s_v5 \
  --storage-sku Premium_LRS \
  --os-disk-size-gb 64 \
  --admin-username azureadmin \
  --generate-ssh-keys

az disk create \
  --resource-group rg-prod-vms \
  --name disk-app01-data \
  --location westeurope \
  --zone 1 \
  --size-gb 512 \
  --sku PremiumV2_LRS \
  --disk-iops-read-write 6000 \
  --disk-mbps-read-write 250

az vm disk attach \
  --resource-group rg-prod-vms \
  --vm-name vm-app01 \
  --name disk-app01-data
```

## Voorbeeld

Uitvoer van `az disk list` na het aanmaken en koppelen van de OS- en dataschijf:

```text output
Name              SKU            SizeGB    IOPS
----------------  -------------  --------  ------
vm-app01_OsDisk   Premium_LRS    64        240
disk-app01-data   PremiumV2_LRS  512       6000
```

## Veelvoorkomende fouten

- **VM-grootte zonder `s`-suffix kiezen voor Premium-opslag**: Een `Standard_D4_v5` accepteert geen `Premium_LRS` of `PremiumV2_LRS`. Kies altijd een `s`-variant zoals `Standard_D4s_v5`.
- **Premium SSD v2 als OS-disk willen inzetten**: `PremiumV2_LRS` ondersteunt alleen dataschijven en vereist een Availability Zone (`--zone`). Gebruik `Premium_LRS` of `StandardSSD_LRS` voor de OS-disk.
- **VM-brede IOPS-limiet negeren**: Een dataschijf met 20.000 IOPS op een kleine `Standard_D2s_v5` wordt afgeknepen door de VM-limiet (ca. 3.200 uncached IOPS). Stem VM-grootte en disk-IOPS op elkaar af.
- **B-serie gebruiken voor constante belasting**: Zodra de CPU-credits op zijn, zakt een B-serie VM terug naar bijvoorbeeld 20% CPU-capaciteit, wat onverklaarbare traagheid veroorzaakt.

## Controle achteraf

- Controleer met `az vm show -g rg-prod-vms -n vm-app01 --query "storageProfile.dataDisks"` of de dataschijf correct is gekoppeld met de gewenste LUN en caching (`None` voor Premium SSD v2).
- Bevestig in Azure Monitor dat de metrieken *OS Disk IOPS Consumed Percentage* en *VM Uncached IOPS Consumed Percentage* tijdens belasting ruim onder de 85% blijven.

---
id: virt-cloud-aws-ec2-ebs-gp3-io2-keuze
title: AWS EC2 instance-families en EBS-volumetypen (gp3 vs io2) kiezen
category: virtualisatie
subcategory: Cloud-Virtualisatie
description: Praktische richtlijn voor het dimensioneren van AWS EC2 instance-families en het kiezen en optimaliseren van EBS gp3- en io2-volumes.
kind: reference
platform: Amazon Web Services (AWS)
difficulty: gemiddeld
tech: [AWS EC2, AWS EBS, AWS CLI]
tags: [aws, ec2, ebs, gp3, io2, iops, throughput, cloud-opslag]
wp: [B1-K2-W1, P2-K1-W1]
related: [virt-cloud-azure-vm-series-disk-tiers, virt-cloud-gcp-compute-engine-live-migration, virtualisatie-capaciteit-overprovisioning-vuistregels-cpu-ram]
status: practice
errorcodes: []
source: AWS Documentation EC2 & EBS | https://docs.aws.amazon.com/ebs/latest/userguide/ebs-volume-types.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bewust kiezen tussen AWS EC2 instance-families en EBS-opslagtypen (`gp3` versus `io2`) zodat applicaties voorspelbare prestaties leveren zonder te betalen voor ongebruikte capaciteit of dure provisioned IOPS.

## Architectuur en kernbegrippen

AWS EC2-instances worden ingedeeld in families op basis van de verhouding tussen vCPU, geheugen en netwerk/EBS-bandbreedte. Moderne Nitro-gebaseerde generaties (zoals `m7i`, `c7i`, `r7i` en Arm-gebaseerde `m7g`) leveren hogere EBS-bandbreedte en betere prijs-prestatieverhouding dan oudere generaties zoals `m5` of `t2`.

| EC2-familie | Profiel | Ratio vCPU:RAM | Typische workload |
| --- | --- | --- | --- |
| `t3` / `t3a` | Burstable | Variabel | Ontwikkelservers, bastions, lichte microservices |
| `m7i` / `m7g` | General Purpose | 1:4 | Applicatieservers, containers, middelgrote databases |
| `c7i` / `c7g` | Compute Optimized | 1:2 | High-throughput API's, media-encoding, batchjobs |
| `r7i` / `r7g` | Memory Optimized | 1:8 | Relationele databases, Elasticsearch, in-memory analytics |

Voor block storage is `gp3` de standaardkeuze die het oudere `gp2` vervangt. Waar `gp2` IOPS lineair koppelt aan schijfgrootte (3 IOPS/GB), biedt `gp3` altijd een basis van 3.000 IOPS en 125 MB/s en laat het IOPS en doorvoer onafhankelijk schalen. `io2` kies je alleen wanneer extreem hoge duurzaamheid (`99.999%`), zeer lage latency of meer dan 16.000 IOPS per volume nodig is.

| EBS-type | Basis IOPS | Max IOPS | Max doorvoer | Duurzaamheid | Kostenprofiel |
| --- | --- | --- | --- | --- | --- |
| `gp2` (legacy) | 3 IOPS/GB (min 100) | 16.000 | 250 MB/s | 99.8% – 99.9% | Duurder dan `gp3`, onflexibel |
| `gp3` (standaard) | 3.000 altijd | 16.000 | 1.000 MB/s | 99.8% – 99.9% | ~20% goedkoper per GB dan `gp2` |
| `io2` (Provisioned) | Instelbaar | 64.000 (256k Block Express) | 4.000 MB/s | 99.999% | Hoog; apart tarief per geprovisioneerde IOPS |

## Configuratie en commando's

Inspecteer beschikbare EC2-types en controleer welke EBS-volumes in een regio nog op het verouderde `gp2`-type draaien:

```bash safe
aws ec2 describe-instance-types \
  --instance-types t3.medium m7i.large c7i.xlarge r7i.xlarge \
  --query "InstanceTypes[*].{Type:InstanceType,vCPU:VCpuInfo.DefaultVCpus,RAM_MiB:MemoryInfo.SizeInMiB}" \
  --output table

aws ec2 describe-volumes \
  --filters Name=volume-type,Values=gp2 \
  --query "Volumes[*].{ID:VolumeId,SizeGB:Size,IOPS:Iops,State:State}" \
  --output table
```

Een bestaand `gp2`-volume online en zonder downtime omzetten naar `gp3` met hogere IOPS en doorvoer, of een nieuw versleuteld `io2`-volume aanmaken voor een database:

```bash change admin
aws ec2 modify-volume \
  --volume-id vol-0123456789abcdef0 \
  --volume-type gp3 \
  --iops 6000 \
  --throughput 250

aws ec2 create-volume \
  --availability-zone eu-central-1a \
  --volume-type io2 \
  --size 500 \
  --iops 16000 \
  --encrypted
```

## Voorbeeld

Uitvoer van `aws ec2 describe-instance-types` voor vier gangbare instance-families:

```text output
---------------------------------------
|        DescribeInstanceTypes        |
+------------+----------+-------------+
|   RAM_MiB  |   Type   |    vCPU     |
+------------+----------+-------------+
|  4096      |  t3.medium  |  2       |
|  8192      |  m7i.large  |  2       |
|  8192      |  c7i.xlarge |  4       |
|  32768     |  r7i.xlarge |  4       |
+------------+----------+-------------+
```

## Veelvoorkomende fouten

- **Oude `gp2`-volumes laten staan**: Migratie van `gp2` naar `gp3` is online mogelijk via `modify-volume` zonder herstart en levert vrijwel altijd direct lagere kosten én hogere basisprestaties (3.000 IOPS).
- **Te snel naar `io2` grijpen**: Veel teams kiezen `io2` voor 5.000–10.000 IOPS terwijl `gp3` tot 16.000 IOPS ondersteunt tegen een fractie van de prijs.
- **EBS-bandbreedte van de EC2-instance overschatten**: Kleine instances zoals `m7i.large` hebben een burst-limiet voor EBS-verkeer. Als die op is, helpt een snellere EBS-disk niet.
- **T3-instances in `unlimited`-modus zonder monitoring**: Bij aanhoudende CPU-belasting rekent AWS extra kosten voor CPU-surplus-credits, waardoor een `m7i`-instance vaak goedkoper is.

## Controle achteraf

- Controleer de voortgang van de conversie met `aws ec2 describe-volumes-modifications --volume-ids vol-0123456789abcdef0`; de status doorloopt `modifying`, `optimizing` en eindigt op `completed`.
- Verifieer in CloudWatch dat `VolumeQueueLength` laag blijft en dat `EBSByteBalance%` op de EC2-instance niet naar 0% daalt.

---
id: virt-cloud-gcp-compute-engine-live-migration
title: Google Compute Engine VM's, Persistent Disks en live migration
category: virtualisatie
subcategory: Cloud-Virtualisatie
description: Werking van Google Compute Engine machine-types, Persistent Disks en transparante live migration tijdens host-onderhoud.
kind: concept
platform: Google Cloud Platform (GCP)
difficulty: gemiddeld
tech: [Google Cloud, Compute Engine, gcloud CLI]
tags: [gcp, compute-engine, live-migration, persistent-disk, hyperdisk, host-maintenance, cloud-virtualisatie]
wp: [B1-K2-W1, P2-K1-W2]
related: [virt-cloud-azure-vm-series-disk-tiers, virt-cloud-aws-ec2-ebs-gp3-io2-keuze, ha-dr-p2v-v2v-concept]
status: practice
errorcodes: []
source: Google Cloud Compute Engine Docs | https://cloud.google.com/compute/docs/instances/live-migration-process | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe Google Compute Engine (GCE) machine-families, opslagtypen en transparante *live migration* inzet om VM's zonder geplande downtime door te laten draaien tijdens hypervisor- en hardware-onderhoud.

## Architectuur en kernbegrippen

Google Compute Engine draait op een op KVM gebaseerde hypervisorlaag. Een belangrijk onderscheidend kenmerk is het standaard onderhoudsbeleid (`onHostMaintenance: MIGRATE`): wanneer een fysieke host een kernel-patch, BIOS-update of hardwarevervanging nodig heeft, verplaatst Google het volledige geheugen en de CPU-status van de draaiende VM live naar een andere host in dezelfde zone.

| Machine-familie | Kenmerk | Ondersteuning Custom Machine Types | Typisch gebruik |
| --- | --- | --- | --- |
| `E2` | Kostenoptimaal, dynamische CPU-platformkeuze | Ja | Webapplicaties, testomgevingen, microservices |
| `N2` / `N2D` | Gebalanceerde general purpose (Intel / AMD) | Ja | Enterprise-applicaties, middelgrote databases |
| `C3` / `C3D` | Hoge prestaties, Titanium IPU-offload | Beperkt | Latency-gevoelige workloads, zware netwerk/IO |
| `M3` | Ultra-high memory | Nee | SAP HANA, grote in-memory databases |

Ook voor opslag biedt GCP zowel *Persistent Disks* (netwerkgekoppelde block storage) als het nieuwere *Hyperdisk*:

| Disk-type | Kenmerk | IOPS / doorvoer | Gebruik |
| --- | --- | --- | --- |
| `pd-standard` | Magnetisch | Laag, gekoppeld aan capaciteit | Batchverwerking, goedkope opslag |
| `pd-balanced` | SSD | Goede prijs/prestatie, standaard bootdisk | Merendeel van productie-VM's |
| `pd-ssd` | Hoge snelheid SSD | Hoge IOPS per GB, lage latency | Databases en caching |
| `hyperdisk-balanced` | Next-gen opslag (C3/N4) | IOPS en MB/s onafhankelijk instelbaar | Moderne productie-workloads |

Niet elke VM kan live migreren: VM's met aangekoppelde GPU's, lokale NVMe-scratchdisks (`local-ssd`) op bepaalde configuraties of Spot VM's gebruiken verplicht `TERMINATE` als onderhoudsbeleid.

## Configuratie en commando's

Bekijk beschikbare machine-types in een Europese zone en inspecteer het onderhoudsbeleid van een bestaande VM:

```bash safe
gcloud compute machine-types list \
  --filter="zone:europe-west4-a AND name~'^(e2|n2|c3)-standard-4$'"

gcloud compute instances describe vm-web-01 \
  --zone europe-west4-a \
  --format="yaml(machineType,scheduling,disks)"
```

Een VM aanmaken met `pd-balanced` en expliciet live-migration-beleid, en daarna een onderhoudsmigratie simuleren om de impact op de applicatie te testen:

```bash change admin
gcloud compute instances create vm-web-01 \
  --zone europe-west4-a \
  --machine-type n2-standard-4 \
  --image-family debian-12 \
  --image-project debian-cloud \
  --boot-disk-type pd-balanced \
  --boot-disk-size 50GB \
  --maintenance-policy MIGRATE \
  --restart-on-failure

gcloud compute instances simulate-maintenance-event vm-web-01 \
  --zone europe-west4-a
```

## Voorbeeld

Uitvoer van `gcloud compute instances describe` voor het scheduling- en schijfprofiel van `vm-web-01`:

```text output
disks:
- boot: true
  deviceName: vm-web-01
  diskSizeGb: '50'
  type: PERSISTENT
machineType: https://www.googleapis.com/compute/v1/projects/prod-infra/zones/europe-west4-a/machineTypes/n2-standard-4
scheduling:
  automaticRestart: true
  onHostMaintenance: MIGRATE
  preemptible: false
```

## Veelvoorkomende fouten

- **Verwachten dat GPU- of Spot-VM's live migreren**: Deze typen ondersteunen geen `MIGRATE`. Zorg voor applicatie-level failover of *Managed Instance Groups* (MIG) om herstarts op te vangen.
- **Kleine Persistent Disk kiezen en hoge IOPS verwachten**: Bij `pd-balanced` en `pd-ssd` schalen IOPS met de schijfgrootte. Een 20 GB disk heeft dus aanzienlijk minder IOPS dan een 500 GB disk.
- **Nooit een onderhoudsevent simuleren**: Tijdens de korte *brownout* (enkele tientallen milliseconden tot seconden bij zware RAM-schrijfacties) kunnen strakke cluster-timeouts afgaan. Test dit vooraf met `simulate-maintenance-event`.
- **Single-zone deployment zonder backup of replicatie**: Live migration beschermt tegen host-onderhoud, niet tegen een volledige zone-uitval. Gebruik *Regional Persistent Disks* of multi-zone clusters voor hoge beschikbaarheid.

## Controle achteraf

- Controleer in Cloud Logging met filter `protoPayload.methodName="compute.instances.migrateOnHostMaintenance"` of de gesimuleerde migratie foutloos is voltooid.
- Bevestig op de VM zelf met `uptime` dat de machine niet is herstart tijdens de onderhoudssimulatie.

---
id: virt-cloud-vmware-avs-vmc-migratie
title: VMware-workloads naar de cloud met AVS of herplatforming
category: virtualisatie
subcategory: Cloud-Virtualisatie
description: Keuzekader en aanpak om VMware vSphere-omgevingen via Azure VMware Solution (AVS) naar de cloud te tillen of te herplatformen naar native cloud-VM's.
kind: concept
platform: Azure VMware Solution / VMware vSphere
difficulty: gevorderd
tech: [Azure VMware Solution, VMware HCX, VMware vSphere, Azure CLI]
tags: [avs, vmware-cloud, hcx, rehost, replatform, cloud-migratie, hybride-cloud, vsphere]
wp: [P2-K1-W1, P2-K1-W2]
related: [virt-cloud-azure-vm-series-disk-tiers, virt-migratie-vmware-naar-proxmox-stappenplan, ha-dr-p2v-v2v-concept]
status: practice
errorcodes: []
source: Microsoft Learn Azure VMware Solution | https://learn.microsoft.com/en-us/azure/azure-vmware/introduction | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een onderbouwde architectuurkeuze maken tussen het direct verplaatsen van een VMware vSphere-omgeving naar een beheerde cloud-SDDC zoals Azure VMware Solution (AVS) versus het herplatformen (V2V) naar native cloud-VM's (Azure VM's of AWS EC2).

## Architectuur en kernbegrippen

Bij een datacenter-exit of snelle cloudmigratie staan organisaties voor twee hoofdroutes:

1. **VMware-as-a-Service (AVS / Google Cloud VMware Engine)**: Je huurt dedicated bare-metal ESXi-hosts met vCenter, vSAN en NSX in de cloud. Via **VMware HCX** breid je Layer 2-netwerken uit (*Network Extension*) en migreer je VM's live met vMotion zonder IP-adressen of guest-OS-configuratie te wijzigen.
2. **Herplatformen naar native IaaS-VM's**: Je converteert VM's naar Azure Managed Disks (bijvoorbeeld via *Azure Migrate*) of AWS EBS (*AWS Application Migration Service*). Dit vereist aanpassing van netwerk, back-up, monitoring en soms drivers, maar verlaagt op termijn de infrastructuur- en licentiekosten.

| Criterium | Azure VMware Solution (AVS) | Native Azure VM's (IaaS) |
| --- | --- | --- |
| Migratiesnelheid | Zeer hoog (bulk / vMotion via HCX) | Gemiddeld (conversie + netwerkaanpassing) |
| IP-adresbehoud | Ja (via HCX L2 Stretch) | Meestal hernummering naar Azure VNet |
| Minimale schaal | Minimaal 3 bare-metal nodes (hoge instapkosten) | Per enkele VM schaalbaar |
| Beheertools | Bestaande vCenter, PowerCLI en vSphere-kennis | Azure Portal, ARM/Bicep, Terraform |
| Licentiekosten | Dedicated hosts + VCF/VMware-licenties (BYOL/portability) | Pay-as-you-go of Reserved Instances |

## Configuratie en commando's

Inventariseer eerst de on-premises VMware-omgeving met PowerCLI om het aantal VM's, vCPU's, RAM en gebruikte opslag in kaart te brengen:

```powershell safe
Get-VM | Select-Object Name, PowerState, NumCpu, MemoryGB,
  @{Name='UsedGB';Expression={[math]::Round($_.UsedSpaceGB,1)}} |
  Export-Csv -Path .\vmware-inventory.csv -NoTypeInformation
```

Controleer in Azure de status van een bestaande AVS Private Cloud en registreer een HCX-sitekoppeling via de Azure CLI:

```bash safe
az vmware private-cloud list --output table
az vmware private-cloud show \
  --resource-group rg-avs-prod \
  --name avs-weu-01 \
  --query "{Name:name,State:provisioningState,SKU:sku.name,Nodes:managementCluster.clusterSize}" \
  --output table
```

Een nieuwe HCX Enterprise-site activeren binnen de AVS Private Cloud (vereist beheerrechten op de resourcegroep):

```bash change admin
az vmware hcx-enterprise-site create \
  --resource-group rg-avs-prod \
  --private-cloud avs-weu-01 \
  --name hcx-site-onprem
```

## Voorbeeld

Uitvoer van `az vmware private-cloud show` op een actieve 3-node AVS-omgeving:

```text output
Name        State      SKU    Nodes
----------  ---------  -----  -------
avs-weu-01  Succeeded  av36p  3
```

## Veelvoorkomende fouten

- **AVS inzetten voor minder dan 25–30 VM's**: Door het minimum van drie bare-metal nodes zijn de maandkosten bij kleine omgevingen veel hoger dan bij native Azure VM's.
- **HCX Layer 2 Stretch permanent laten bestaan**: L2-extensie veroorzaakt asymmetrische routering (*hairpinning*) via de on-premises gateway. Plan direct een definitieve cutover van subnets naar NSX/Azure.
- **ExpressRoute-bandbreedte onderschatten**: Bulk-migraties over een krappe VPN of 1 Gbps-lijn duren dagen en verzadigen productieverkeer. Gebruik bij voorkeur ExpressRoute Global Reach met QoS.
- **VMware-licentieportabiliteit niet vooraf verifiëren**: Controleer onder het huidige Broadcom/VMware Cloud Foundation-model vooraf of bestaande abonnementen overdraagbaar zijn naar AVS.

## Controle achteraf

- Controleer in de HCX Manager dat de *Service Mesh* status `UP` is en dat *Interconnect* en *WAN Optimization* tunnels actief zijn.
- Verifieer na een proefmigratie van een test-VM dat netwerklatency richting on-premises en Azure-native services (via ExpressRoute) binnen de applicatienorm blijft.

---
id: virt-migratie-vmware-naar-proxmox-stappenplan
title: Migratiedraaiboek van VMware ESXi naar Proxmox VE
category: virtualisatie
subcategory: Migratie
description: Stapsgewijs draaiboek voor het migreren van VM's van VMware ESXi/vSphere naar Proxmox VE inclusief opslag, netwerk en VirtIO-drivers.
kind: procedure
platform: Proxmox VE 8 / VMware vSphere
difficulty: gevorderd
tech: [Proxmox VE, VMware ESXi, QEMU/KVM]
tags: [migratie, vmware, proxmox, esxi, v2v, vmdk, virtio, stappenplan]
wp: [B1-K2-W2, P2-K1-W2]
related: [vmware-migratie-naar-hyperv-proxmox-checklist, virt-migratie-windows-virtio-bsod-inaccessible, virt-migratie-linux-initramfs-dracut-netwerk, ha-dr-p2v-v2v-concept]
status: practice
errorcodes: []
source: Proxmox VE Wiki Migrate to Proxmox VE | https://pve.proxmox.com/wiki/Migrate_to_Proxmox_VE | unverified | niet live gecontroleerd (2026-12)
---

## Doel

VM's gestructureerd en met minimale downtime migreren van VMware ESXi/vSphere naar Proxmox VE 8. Dit draaiboek dekt voorbereiding, schijfconversie of directe ESXi-import, netwerkmapping en het omschakelen naar paravirtualiseerde VirtIO-drivers.

## Architectuur en kernbegrippen

Proxmox VE 8.2 en hoger beschikt over een ingebouwde **ESXi Import Wizard** (`pvesm add esxi`), waarmee Proxmox via de ESXi-API schijven direct over het netwerk kan inlezen en converteren terwijl de VM wordt aangemaakt. Voor oudere versies of offline exports gebruik je `ovftool` gevolgd door `qm importovf` of `qm importdisk`.

| Migratiefase | Actie op VMware (bron) | Actie op Proxmox VE (doel) |
| --- | --- | --- |
| 1. Voorbereiding | Snapshots samenvoegen, ISO's afkoppelen, IP/MAC documenteren | VLAN-bridges (`vmbr0`), opslagpools en `virtio-win.iso` klaarzetten |
| 2. Guest-OS | VirtIO-drivers voorinstalleren (Windows) of `initramfs` updaten (Linux) | Controleren of EFI (`ovmf`) of BIOS (`seabios`) overeenkomt |
| 3. Data-overdracht | VM netjes uitschakelen (*Shutdown Guest*) | Directe ESXi-import of `qm importdisk` naar `local-lvm` / Ceph / ZFS |
| 4. Omschakeling | Bron-VM uitgeschakeld laten als terugvaloptie | Schijf op `virtio-scsi-single`, NIC op `virtio`, VMware Tools verwijderen |

## Stappenplan

Controleer eerst op de Proxmox-node de beschikbare opslagpools en netwerkbridges:

```bash safe
pvesm status
ip -br link show | grep vmbr
```

Koppel een ESXi-host als importbron (wachtwoord via prompt of web-UI invoeren), of importeer een geëxporteerde VMDK rechtstreeks in een nieuwe VM (ID `210`):

```bash change admin
qm create 210 \
  --name srv-app01 \
  --memory 8192 \
  --cores 4 \
  --cpu x86-64-v2-AES \
  --ostype l26 \
  --bios ovmf \
  --efidisk0 local-lvm:1,efitype=4m,pre-enrolled-keys=1 \
  --scsihw virtio-scsi-single \
  --net0 virtio,bridge=vmbr0,tag=20

qm importdisk 210 /mnt/pve/nfs-migratie/srv-app01.vmdk local-lvm --format raw

qm set 210 \
  --scsi0 local-lvm:vm-210-disk-0,iothread=1,discard=on \
  --boot order=scsi0

qm start 210
```

Voor Windows-VM's zonder vooraf geïnstalleerde VirtIO-drivers koppel je de schijf de eerste keer via `--sata0` (in plaats van `--scsi0`), installeer je de VirtIO-drivers en QEMU Guest Agent vanuit `virtio-win.iso`, en schakel je daarna pas over naar `scsi0`.

## Voorbeeld

Uitvoer van `qm config 210` na een geslaagde import en configuratie op Proxmox VE:

```text output
bios: ovmf
boot: order=scsi0
cores: 4
cpu: x86-64-v2-AES
efidisk0: local-lvm:vm-210-disk-1,efitype=4m,pre-enrolled-keys=1,size=4M
memory: 8192
name: srv-app01
net0: virtio=BC:24:11:4A:9E:12,bridge=vmbr0,tag=20
ostype: l26
scsi0: local-lvm:vm-210-disk-0,discard=on,iothread=1,size=80G
scsihw: virtio-scsi-single
```

## Veelvoorkomende fouten

- **BIOS en UEFI door elkaar halen**: Een Windows- of Linux-VM die op ESXi met UEFI draaide, start niet op SeaBIOS in Proxmox. Controleer de firmware-instelling op ESXi en gebruik `--bios ovmf` met een `efidisk0`.
- **Snapshots vergeten samen te voegen voor de export**: Het importeren van een losse delta-VMDK resulteert in corrupte of verouderde data. Verwijder of consolideer alle snapshots vóór de migratie.
- **VMware Tools laten draaien naast QEMU Guest Agent**: Oude VMware-services kunnen netwerkadapters of tijdsynchronisatie verstoren. Verwijder VMware Tools direct na de eerste geslaagde boot.
- **Statisch IP-adres kwijtraken door nieuwe NIC**: Omdat de virtuele netwerkkaart verandert van `vmxnet3` naar `virtio`, ziet Windows of Linux een nieuwe interface. Noteer het IP-configuratieblok vooraf en herstel dit via de Proxmox-console.

## Controle achteraf

- Controleer met `qm guest cmd 210 network-get-interfaces` of de QEMU Guest Agent actief is en het juiste IP-adres rapporteert.
- Bevestig dat de VM pingbaar is binnen het juiste VLAN, dat applicatieservices draaien en dat een eerste back-up in Proxmox Backup Server (PBS) slaagt.

---
id: virt-migratie-vmware-naar-hyperv-stappenplan
title: VM's migreren van VMware vSphere naar Windows Server Hyper-V
category: virtualisatie
subcategory: Migratie
description: Praktische aanpak voor het migreren van VMware vSphere-VM's naar Windows Server Hyper-V met StarWind V2V, SCVMM of Veeam.
kind: procedure
platform: Windows Server / Hyper-V
difficulty: gevorderd
tech: [Hyper-V, VMware vSphere, PowerShell, VHDX]
tags: [migratie, vmware, hyper-v, v2v, vhdx, scvmm, starwind, veeam]
wp: [B1-K2-W2, P2-K1-W2]
related: [vmware-migratie-naar-hyperv-proxmox-checklist, vsphere-vs-hyper-v-vergelijking, ha-dr-p2v-v2v-concept]
status: practice
errorcodes: []
source: Microsoft Learn Hyper-V Virtual Machines | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/hyper-v-overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

VM's betrouwbaar overzetten van VMware vSphere (ESXi) naar Windows Server Hyper-V met keuze uit de juiste migratietool, correcte generatiekeuze (Generation 1 vs Generation 2) en vlotte herconfiguratie van netwerk en Integration Services.

## Architectuur en kernbegrippen

VMware gebruikt VMDK-schijven en VMware Tools, terwijl Hyper-V werkt met **VHDX**-schijven en ingebouwde **Hyper-V Integration Services**. De keuze voor het migratiehulpmiddel hangt af van het aantal VM's en de beschikbare licenties:

| Methode / Tool | Beste scenario | Voordeel | Aandachtspunt |
| --- | --- | --- | --- |
| **StarWind V2V Converter** | 1 tot ~30 VM's, gratis tool | Directe VMDK-naar-VHDX conversie vanaf ESXi/vCenter, Windows Repair Mode | Handmatig per VM uitvoeren |
| **SCVMM (System Center VMM)** | Enterprise-omgevingen (>50 VM's) | Geautomatiseerde bulk-V2V vanuit vCenter | Vereist System Center-licentie en infrastructuur |
| **Veeam Backup & Replication** | Bestaande Veeam-omgeving | *Instant Recovery* of *Restore to Hyper-V* vanuit back-up | Minimale downtime, vereist Veeam-licentie |
| **qemu-img + PowerShell** | Scriptbare offline conversie | Geen GUI nodig, volledig automatiseerbaar | Vereist handmatig aanmaken van VM-configuratie |

Kies voor moderne besturingssystemen (Windows Server 2016/2019/2022/2025 en recente Linux-distro's) altijd **Generation 2** (UEFI, SCSI-boot, Secure Boot) als de bron-VM op UEFI draaide. Draaide de bron-VM op legacy BIOS met MBR-partitietabel, kies dan **Generation 1** of converteer eerst met `mbr2gpt` naar GPT/UEFI.

## Stappenplan

Controleer op de Hyper-V-host eerst de beschikbare rekencapaciteit en virtuele switches:

```powershell safe
Get-VMHost | Select-Object Name, LogicalProcessorCount, MemoryCapacity
Get-VMSwitch | Select-Object Name, SwitchType, NetAdapterInterfaceDescription
```

Converteer een geëxporteerde VMDK naar dynamisch VHDX (bijvoorbeeld met `qemu-img`) en richt de nieuwe Generation 2-VM in via PowerShell:

```powershell change admin
qemu-img convert -f vmdk -O vhdx -o subformat=dynamic C:\Migratie\app01.vmdk D:\HyperV\VirtualHardDisks\app01.vhdx

New-VM -Name "VM-APP01" `
  -MemoryStartupBytes 8GB `
  -Generation 2 `
  -VHDPath "D:\HyperV\VirtualHardDisks\app01.vhdx" `
  -SwitchName "vSwitch-Prod"

Set-VMProcessor -VMName "VM-APP01" -Count 4
Set-VMNetworkAdapterVlan -VMName "VM-APP01" -Access -VlanId 20
Set-VMFirmware -VMName "VM-APP01" -EnableSecureBoot On -SecureBootTemplate "MicrosoftWindows"
Start-VM -Name "VM-APP01"
```

Verwijder na het opstarten in Windows direct VMware Tools (indien nog aanwezig), controleer in Apparaatbeheer of de *Microsoft Hyper-V Network Adapter* actief is en stel het gedocumenteerde statische IP-adres opnieuw in.

## Voorbeeld

Uitvoer van `Get-VM` en `Get-VMNetworkAdapter` op de Hyper-V-host na het starten van de gemigreerde VM:

```text output
Name     State   CPUUsage(%) MemoryAssigned(M) Uptime           Status
----     -----   ----------- ----------------- ------           ------
VM-APP01 Running 3           8192              00:04:18.4120000 Operating normally
```

## Veelvoorkomende fouten

- **MBR-schijf starten in een Generation 2-VM**: Generation 2 ondersteunt uitsluitend UEFI/GPT. De VM meldt dan `No operating system was loaded`. Gebruik Generation 1 of voer vooraf `mbr2gpt /convert /allowFullOS` uit.
- **Linux-VM op Generation 2 met Windows Secure Boot-template**: Linux weigert te booten met de template `MicrosoftWindows`. Stel `-SecureBootTemplate "MicrosoftUEFICertificateAuthority"` in.
- **Ghost-netwerkadapters in Windows**: De oude `vmxnet3`-adapter blijft verborgen aanwezig en houdt het statische IP-adres vast, wat een IP-conflictmelding geeft. Toon verborgen apparaten in Apparaatbeheer en verwijder de oude NIC.
- **Dynamic Memory zonder minimumgrens voor databases**: SQL Server kan geheugen niet netjes afstaan. Gebruik vast geheugen (`-StaticMemory`) voor database-VM's.

## Controle achteraf

- Verifieer met `Get-VMIntegrationService -VMName "VM-APP01"` dat `Heartbeat`, `Time Synchronization`, `Shutdown` en `Key-Value Pair Exchange` ingeschakeld zijn en de status `OK` tonen.
- Controleer in de Windows Event Viewer van de gast-VM dat er geen schijf- of netwerkfouten optreden na het verwijderen van VMware Tools.

---
id: virt-migratie-windows-virtio-bsod-inaccessible
title: BSOD INACCESSIBLE_BOOT_DEVICE na V2V-migratie naar KVM/Proxmox oplossen
category: virtualisatie
subcategory: Troubleshooting
description: Hoe je de foutmelding INACCESSIBLE_BOOT_DEVICE (0x0000007B) op Windows-VM's na migratie naar KVM of Proxmox VE voorkomt en herstelt.
kind: troubleshooting
platform: Proxmox VE 8 / Windows Server
difficulty: gemiddeld
tech: [Proxmox VE, KVM, Windows Server, VirtIO]
tags: [bsod, inaccessible-boot-device, virtio, vioscsi, windows-migratie, proxmox, kvm, troubleshooting]
wp: [B1-K2-W2, P2-K2-W1]
related: [virtualisatie-virtio-drivers-windows-vms-proxmox-kvm, virt-migratie-vmware-naar-proxmox-stappenplan, vm-troubleshooting]
status: practice
errorcodes: []
source: Proxmox VE Wiki Windows VirtIO Drivers | https://pve.proxmox.com/wiki/Windows_VirtIO_Drivers | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Windows-VM die na een V2V-migratie naar Proxmox VE of KVM vastloopt met het blauwe scherm `INACCESSIBLE_BOOT_DEVICE` (stopcode `0x0000007B`) snel herstellen en vervolgens veilig overschakelen op de snelle `VirtIO SCSI`-controller.

## Architectuur en kernbegrippen

Windows bevat standaard geen drivers voor paravirtualiseerde KVM-controllers (`vioscsi` of `viostor`). Wanneer een gemigreerde Windows-schijf direct aan een `scsi0` (VirtIO SCSI) of `virtio0` (VirtIO Block) bus wordt gekoppeld, kan de Windows-bootmanager de systeempartitie niet lezen en crasht met `INACCESSIBLE_BOOT_DEVICE`.

| Bus-type in Proxmox/KVM | Driver in Windows | Standaard aanwezig in Windows? | Aanbevolen gebruik |
| --- | --- | --- | --- |
| `IDE` / `SATA` | `atapi` / `storahci` | Ja (inbox driver) | Tijdelijk opstarten na V2V-migratie |
| `VirtIO SCSI` (`scsi0`) | `vioscsi.sys` | Nee (via `virtio-win.iso`) | Productiestandaard (ondersteunt TRIM/discard en iothread) |
| `VirtIO Block` (`virtio0`) | `viostor.sys` | Nee (via `virtio-win.iso`) | Legacy alternatief, geen SCSI-commando's |

Er zijn twee betrouwbare herstelmethoden:
1. **SATA-omschakelmethode (snelst)**: Schijf tijdelijk op `SATA` zetten, Windows booten, `virtio-win-guest-tools.exe` installeren, een kleine dummy-disk op `VirtIO SCSI` toevoegen (of Safe Mode activeren), en daarna de bootdisk omzetten naar `VirtIO SCSI`.
2. **Offline driver-injectie via WinRE**: Handig wanneer de VM niet eens op SATA wil starten; je injecteert `vioscsi` direct in de offline Windows-installatie met `dism`.

## Stappenplan

Controleer op de Proxmox-host eerst de huidige schijfconfiguratie van de falende VM (bijvoorbeeld ID `215`):

```bash safe
qm config 215 | grep -E '^(scsi|sata|ide|virtio|boot)'
```

Koppel de systeemdisk los van `scsi0` (deze wordt dan `unused0`), koppel hem tijdelijk aan `sata0` en mount de VirtIO-driver-ISO:

```bash change admin
qm stop 215
qm set 215 --delete scsi0
qm set 215 --sata0 local-lvm:vm-215-disk-0 --boot order=sata0
qm set 215 --ide2 local:iso/virtio-win.iso,media=cdrom
qm start 215
```

Start Windows op, installeer vanaf de VirtIO-ISO het volledige pakket (`virtio-win-guest-tools.exe`), of installeer de driver expliciet en schakel eenmalig *Safe Mode* in zodat Windows de nieuwe boot-driver tijdens het opstarten activeert:

```powershell change admin
pnputil /add-driver D:\vioscsi\2k22\amd64\vioscsi.inf /install
bcdedit /set "{current}" safeboot minimal
shutdown /s /t 0
```

Zet de schijf op de Proxmox-host daarna terug op `VirtIO SCSI` en start de VM opnieuw:

```bash change admin
qm set 215 --delete sata0
qm set 215 --scsi0 local-lvm:vm-215-disk-0,iothread=1,discard=on --boot order=scsi0
qm start 215
```

Schakel in Windows (in Veilige Modus) `safeboot` weer uit en herstart normaal:

```powershell change admin
bcdedit /deletevalue "{current}" safeboot
shutdown /r /t 0
```

## Voorbeeld

Uitvoer van `pnputil` wanneer de `vioscsi`-driver succesvol aan de Windows Driver Store is toegevoegd:

```text output
Microsoft PnP Utility

Processing inf :            vioscsi.inf
Driver package added successfully.
Published Name :            oem14.inf

Total driver packages:      1
Added driver packages:      1
```

## Veelvoorkomende fouten

- **Alleen driver installeren zonder Safe Mode of dummy-disk**: Windows laadt een nieuw geïnstalleerde storage-driver niet automatisch tijdens de vroege bootfase tenzij het apparaat al een keer is gedetecteerd of Safe Mode de boot-start-vlag forceert.
- **Verkeerde Windows-versiemap op `virtio-win.iso` kiezen**: Gebruik `2k22` voor Windows Server 2022 en `w11` voor Windows 11. Een te oude driver kan een handtekeningfout geven bij Secure Boot.
- **Schijf verwijderen in plaats van loskoppelen**: Gebruik `qm set 215 --delete scsi0` één keer (maakt `unused0`). Voer `--delete unused0` NIET uit, want dat verwijdert de virtuele schijf definitief van opslag.
- **VM permanent op SATA laten draaien**: SATA werkt als noodoplossing, maar levert aanzienlijk hogere CPU-overhead en lagere IOPS dan `virtio-scsi-single`.

## Controle achteraf

- Controleer in Windows Apparaatbeheer onder *Storage controllers* dat *Red Hat VirtIO SCSI pass-through controller* zonder waarschuwing actief is.
- Verifieer met `qm config 215` dat de bootdisk op `scsi0` staat met `discard=on` en `iothread=1`, en dat er geen `unused0`-schijven meer achterblijven.

---
id: virt-migratie-linux-initramfs-dracut-netwerk
title: Linux VM-migratie: initramfs/dracut en veranderde NIC-namen herstellen
category: virtualisatie
subcategory: Troubleshooting
description: Voorkomen en oplossen van bootfouten (ontbrekende VirtIO-modules in initramfs/dracut) en verloren netwerkconnectiviteit na Linux V2V-migratie.
kind: troubleshooting
platform: Linux / KVM / Proxmox VE
difficulty: gemiddeld
tech: [Linux, dracut, Netplan, NetworkManager]
tags: [linux-migratie, initramfs, dracut, virtio, ens18, netplan, nmcli, troubleshooting]
wp: [B1-K2-W2, P2-K2-W1]
related: [virt-migratie-vmware-naar-proxmox-stappenplan, virt-migratie-windows-virtio-bsod-inaccessible, vm-troubleshooting]
status: practice
errorcodes: []
source: Red Hat Enterprise Linux Storage & Boot Docs | https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/managing_monitoring_and_updating_the_kernel/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat een Linux-VM na migratie tussen hypervisors (bijvoorbeeld van VMware ESXi naar Proxmox VE/KVM) in de `dracut` emergency shell belandt of zonder netwerkverbinding opstart doordat de voorspelbare interfacenaam verandert (zoals `ens192` naar `ens18`).

## Architectuur en kernbegrippen

RHEL-gebaseerde distributies (RHEL, Rocky Linux, AlmaLinux) bouwen standaard een *host-only* `initramfs` met `dracut`. Daarin zitten alleen de kernelmodules die tijdens installatie op de bron-hypervisor aanwezig waren (zoals `vmw_pvscsi`). Verhuist de VM naar KVM/Proxmox, dan ontbreken `virtio_blk` en `virtio_scsi` in de initramfs en kan de kernel het root-bestandssysteem niet vinden.

Daarnaast gebruikt `systemd-udevd` *Predictable Network Interface Names* op basis van het PCI-slot. Omdat de PCI-topologie van ESXi verschilt van KVM/QEMU, wijzigt de interfacenaam vrijwel altijd:

| Hypervisor | Virtuele NIC-driver | Typische interfacenaam | Gevolg bij vaste naam in config |
| --- | --- | --- | --- |
| VMware ESXi | `vmxnet3` | `ens192` of `ens33` | Netwerkprofiel koppelt niet na migratie |
| Proxmox VE / KVM | `virtio_net` | `ens18` of `enp6s18` | Interface blijft `DOWN` zonder IP-adres |
| Hyper-V | `hv_netvsc` | `eth0` | Profiel met `ens192` wordt genegeerd |

## Stappenplan

Controleer **vóór** de migratie op de bron-VM (RHEL/Rocky/Alma) of de VirtIO-modules al in de huidige initramfs zitten:

```bash safe
lsinitrd /boot/initramfs-$(uname -r).img | grep -E 'virtio_(blk|scsi|net)'
```

Ontbreken deze modules, bouw de initramfs dan opnieuw op met expliciete toevoeging van de VirtIO-drivers (op RHEL-familie met `dracut`, op Debian/Ubuntu via `/etc/initramfs-tools/modules` en `update-initramfs`):

```bash change admin
dracut --force --add-drivers "virtio_blk virtio_scsi virtio_pci virtio_net" \
  /boot/initramfs-$(uname -r).img $(uname -r)
```

Start na de migratie de VM op via de hypervisor-console en controleer de nieuwe interfacenaam:

```bash safe
ip -br link show
nmcli connection show
```

Herstel het netwerkprofiel op RHEL/Rocky/Alma via NetworkManager (`nmcli`):

```bash change admin
nmcli connection modify "ens192" connection.interface-name ens18
nmcli connection up "ens192"
```

Op Ubuntu Server met Netplan pas je de interfacenaam aan in `/etc/netplan/*.yaml` (van `ens192` naar `ens18`) en activeer je de wijziging:

```bash change admin
netplan try
netplan apply
```

## Voorbeeld

Uitvoer van `ip -br link show` direct na migratie naar Proxmox VE voordat het profiel is aangepast:

```text output
lo               UNKNOWN        00:00:00:00:00:00 <LOOPBACK,UP,LOWER_UP>
ens18            DOWN           bc:24:11:4a:9e:12 <BROADCAST,MULTICAST>
```

## Veelvoorkomende fouten

- **Vergeten de initramfs opnieuw te bouwen vóór uitschakelen**: Belandt de VM toch in de `dracut` emergency shell, start dan vanaf het `rescue`-kernelitem in GRUB (dat bevat een generieke initramfs) en voer daar `dracut --force --regenerate-all` uit.
- **Foutieve MAC-adreskoppeling in NetworkManager of Netplan**: Als `802-3-ethernet.mac-address` of `match: macaddress` hard in de configuratie staat, negeert het OS de nieuwe virtuele NIC. Verwijder het oude MAC-adres uit het profiel of neem het oude MAC-adres over in de hypervisor.
- **UUID-verandering van schijven bij kloon-acties**: Gebruik in `/etc/fstab` bij voorkeur `UUID=` of `LABEL=` in plaats van `/dev/sda1`, omdat `/dev/sda` onder VirtIO Block kan veranderen naar `/dev/vda`.
- **Firewall-zone kwijt op de nieuwe interface**: Controleer bij `firewalld` met `firewall-cmd --get-active-zones` of `ens18` in de juiste zone staat.

## Controle achteraf

- Controleer met `ip -br addr show` en `ip route show` dat `ens18` de status `UP` heeft met het verwachte IP-adres en de juiste default gateway.
- Voer een volledige herstart (`reboot`) uit om te bevestigen dat de normale kernel (niet de rescue-kernel) direct zonder tussenkomst opstart met werkend netwerk.

---
id: virt-lab-homelab-server-energiezuinig-ontwerp
title: Energiezuinige virtualisatie-testserver (Mini-PC / Proxmox) ontwerpen
category: virtualisatie
subcategory: Proxmox VE
description: Praktische blauwdruk voor een stille, energiezuinige virtualisatie-homelab met Mini-PC's en Proxmox VE voor IT-studie en praktijktesten.
kind: reference
platform: Proxmox VE 8
difficulty: beginner
tech: [Proxmox VE, Linux, PowerTOP, VLAN]
tags: [homelab, energiezuinig, mini-pc, proxmox, powertop, c-states, it-studie, testlab]
wp: [B1-K2-W1, P2-K1-W1]
related: [virt-migratie-vmware-naar-proxmox-stappenplan, virtualisatie-capaciteit-overprovisioning-vuistregels-cpu-ram, virt-beheer-virtualisatie-audit-capaciteit]
status: practice
errorcodes: []
source: Proxmox VE Administration Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een betaalbare, stille en energiezuinige virtualisatie-testserver (of 3-node mini-cluster) opzetten waarmee je Windows Server, Active Directory, Linux, Docker en netwerksegmentatie kunt oefenen zonder het hoge stroomverbruik (150–300 W) en geluid van tweedehands rackservers.

## Architectuur en kernbegrippen

Moderne Mini-PC's en zakelijke USFF-desktops (zoals Lenovo ThinkCentre Tiny, Dell OptiPlex Micro of Intel N100/Core i5-systemen) verbruiken in rust slechts 6 tot 18 watt — dat scheelt op jaarbasis honderden euro's aan stroomkosten ten opzichte van een oude rackserver. Voor een effectieve studielab is **RAM** belangrijker dan het hoogste aantal CPU-cores, omdat domeincontrollers, firewalls (OPNsense/pfSense) en Linux-VM's vooral geheugen verbruiken en weinig CPU-tijd vragen.

| Profiel | Hardware-indicatie | Idle-verbruik | Geschikt voor |
| --- | --- | --- | --- |
| Instap (Single-node) | Intel N100/N305, 16–32 GB RAM, 1 TB NVMe | 6 – 10 W | Linux-lab, Docker, 1x Windows Server + client, OPNsense |
| Allround Studie-node | Core i5-12400T / Ryzen 5, 64 GB RAM, 2x NVMe | 12 – 20 W | Volledig AD-lab (2x DC, Member, SQL), Kubernetes, Ansible |
| Mini HA-Cluster | 3x USFF (32 GB RAM elk) + managed 2.5 GbE switch | 35 – 55 W totaal | Proxmox HA, live migration, Ceph/ZFS-replicatie, VLAN's |

Belangrijke ontwerpkeuzes voor energiezuinigheid en stabiliteit:
- **Linux Bridge met VLAN-aware**: Eén 2.5 GbE NIC volstaat om met VLAN-tagging (`vmbr0`) gescheiden netwerken (Management, LAN, DMZ, Storage) te simuleren in combinatie met een kleine managed switch.
- **CPU-governor en C-states**: Zet de Linux CPU-governor op `powersave` of `schedutil` en activeer ASPM in de BIOS zodat de CPU diepe slaapstanden (C6/C8) bereikt zodra VM's idle zijn.
- **Opslag zonder onnodige schrijfacties**: Gebruik op een enkele NVMe liever `LVM-Thin` of `ext4` dan ZFS als je een consumenten-SSD hebt; ZFS schrijft relatief veel metadata en voorkomt soms diepere PCIe-slaapstanden.

## Configuratie en commando's

Controleer op een Proxmox VE-node de huidige CPU-governor, temperaturen en het energieprofiel:

```bash safe
cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_governor
lscpu | grep -E 'Model name|CPU\(s\)|MHz'
pvesh get /nodes/$(hostname)/status --output-format yaml
```

Installeer `powertop` en `lm-sensors`, genereer een analyserapport en activeer energiebesparing op de host:

```bash change admin
apt update && apt install -y powertop lm-sensors
powertop --html=/tmp/powertop-report.html
powertop --auto-tune
echo powersave | tee /sys/devices/system/cpu/cpu*/cpufreq/scaling_governor
```

## Voorbeeld

Uitvoer van `sensors` op een energiezuinige Intel Mini-PC onder lichte Proxmox-belasting (4 actieve VM's):

```text output
coretemp-isa-0000
Adapter: ISA adapter
Package id 0:  +41.0°C  (high = +80.0°C, crit = +100.0°C)
Core 0:        +38.0°C  (high = +80.0°C, crit = +100.0°C)
Core 1:        +39.0°C  (high = +80.0°C, crit = +100.0°C)
nvme-pci-0100
Adapter: PCI adapter
Composite:     +43.9°C  (low  = -273.1°C, high = +84.8°C)
```

## Veelvoorkomende fouten

- **Realtek USB-NIC's gebruiken voor clusterverkeer**: USB-netwerkadapters vallen soms kort weg onder belasting, wat Corosync-quorumverlies veroorzaakt. Gebruik bij voorkeur ingebouwde Intel-NIC's (`i225-V`/`i226-V`).
- **`powertop --auto-tune` zonder uitzondering op USB/NIC**: Automatische USB-suspend kan een aangesloten UPS of USB-toetsenbord uitschakelen. Controleer na `--auto-tune` of alle randapparatuur bereikbaar blijft.
- **Geen back-up buiten de Mini-PC**: Een defecte NVMe in een single-node lab kost je alle opgebouwde lab-VM's. Plan wekelijkse `vzdump`-back-ups naar een NAS of externe USB-schijf.
- **Te weinig RAM kopen (8 of 16 GB)**: Een Windows Server AD-lab met twee servers, een client en een firewall zit al snel boven 16 GB. Kies direct minimaal 32 GB (liefst 64 GB) uitbreidbaar geheugen.

## Controle achteraf

- Meet het werkelijke stopcontactverbruik met een energiemeter en vergelijk idle-verbruik vóór en ná het instellen van `powersave` en BIOS C-states.
- Controleer met `systemctl status pve-cluster` en `qm list` dat alle lab-VM's stabiel draaien en dat de CPU-temperatuur onder belasting onder de 75 °C blijft.

---
id: virt-beheer-virtualisatie-audit-capaciteit
title: Kwartaal-audit op een virtualisatieplatform uitvoeren
category: virtualisatie
subcategory: Beheer en Capaciteit
description: Gestructureerde kwartaal-audit voor VMware vSphere en Proxmox VE om zombie-VM's, oude snapshots, over-allocatie en verouderde firmware op te sporen.
kind: procedure
platform: VMware vSphere 8 / Proxmox VE 8
difficulty: gemiddeld
tech: [VMware PowerCLI, Proxmox VE, vSphere, Bash]
tags: [audit, capaciteitsbeheer, snapshots, zombie-vms, rightsizing, firmware, beheer, lifecycle]
wp: [P2-K1-W2, P2-K2-W1]
related: [virtualisatie-vm-sprawl-opruimen-lifecycle-beheer, virtualisatie-capaciteit-overprovisioning-vuistregels-cpu-ram, vsphere-capaciteitsrapportage]
status: practice
errorcodes: []
source: VMware vSphere Monitoring and Performance | https://docs.vmware.com/en/VMware-vSphere/8.0/vsphere-monitoring-performance/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Periodiek (elk kwartaal) een gestructureerde gezondheids- en capaciteitsaudit uitvoeren op een virtualisatieplatform. Hiermee ruim je *VM sprawl* op, voorkom je opslagproblemen door vergeten snapshots, herwin je ongebruikte CPU/RAM-capaciteit en houd je hypervisor- en BIOS-firmware actueel.

## Architectuur en kernbegrippen

Zonder periodieke opschoning vervuilt elk virtualisatiecluster: project-VM's blijven uitgeschakeld staan, back-up- of updatesnapshots worden vergeten en applicatie-eigenaren vragen ruimere vCPU/RAM-toewijzingen aan dan daadwerkelijk nodig is (*over-allocation*).

| Auditonderdeel | Risico bij verwaarlozing | Streefwaarde / Drempel |
| --- | --- | --- |
| **Oude snapshots** | Groeiende delta-bestanden, trage disk-IO, volle datastore | Geen snapshots ouder dan 72 uur (maximaal 7 dagen bij testen) |
| **Zombie-VM's** | Verspilde opslag, vergeten licenties, onbeheerd aanvalsoppervlak | Uitgeschakeld > 60 dagen -> eigenaar bevestigen of archiveren |
| **Over-allocated VM's** | Hoge CPU Ready Time (`%RDY`), verspilde RAM-reserveringen | Rightsizen als piekgebruik over 30 dagen < 25% blijft |
| **Host-versie en firmware** | Kwetsbaarheden (CVE's), ontbrekende bugfixes, driver-incompatibiliteit | Hypervisor op ondersteunde patchset; BIOS/BMC/NIC binnen N-1 |
| **N+1 capaciteit** | Cluster kan uitval van één host niet meer opvangen | Beschikbare headroom >= capaciteit van de grootste host |

## Stappenplan

Voer op een **VMware vSphere**-omgeving deze alleen-lezen PowerCLI-auditcommando's uit om oude snapshots, uitgeschakelde VM's en host-firmware te inventariseren:

```powershell safe
Get-VM | Get-Snapshot | Where-Object { $_.Created -lt (Get-Date).AddDays(-7) } |
  Select-Object VM, Name, Created, @{Name='SizeGB';Expression={[math]::Round($_.SizeGB,2)}} |
  Format-Table -AutoSize

Get-VM | Where-Object { $_.PowerState -eq 'PoweredOff' } |
  Select-Object Name, NumCpu, MemoryGB, @{Name='ProvGB';Expression={[math]::Round($_.ProvisionedSpaceGB,1)}} |
  Format-Table -AutoSize

Get-VMHost | Select-Object Name, Version, Build, Model,
  @{Name='BIOS';Expression={$_.ExtensionData.Hardware.BiosInfo.BiosVersion}} |
  Format-Table -AutoSize
```

Voer op een **Proxmox VE**-node de bijbehorende auditcontroles uit via de CLI:

```bash safe
pveversion -v
qm list
for id in $(qm list | awk 'NR>1 {print $1}'); do
  echo "=== VM $id ==="
  qm listsnapshot "$id"
done
```

Plan het samenvoegen van grote snapshots (> 50 GB) buiten kantooruren om IO-pieken te voorkomen, en leg een formele eigenaarscheck vast voordat uitgeschakelde VM's worden verwijderd.

## Voorbeeld

Uitvoer van de PowerCLI-snapshotcontrole op een vSphere-cluster:

```text output
VM           Name                Created               SizeGB
--           ----                -------               ------
SRV-ERP01    Voor-Patch-Q1       02-01-2026 21:14:08    84,32
SRV-TEST04   Tijdelijk-Backup    18-11-2025 14:05:41   142,10
```

## Veelvoorkomende fouten

- **Grote oude snapshot midden op de dag verwijderen**: Het samenvoegen (*consolidate*) van een delta-bestand van 100+ GB kan de VM minutenlang laten bevriezen (*stun*) en de hele datastore belasten. Voer dit in een onderhoudsvenster uit.
- **Uitgeschakelde VM direct verwijderen zonder eigenaarscheck**: Sommige VM's staan bewust uit voor kwartaal- of jaareinde-verwerking (bijvoorbeeld salaris- of archiefsoftware). Maak eerst een koude export of back-up met bewaartermijn.
- **Alleen naar gemiddelde CPU-belasting kijken bij rightsizing**: Een VM met 10% gemiddelde CPU kan tijdens nachtelijke batchjobs 100% pieken. Beoordeel altijd de 95e percentiel en piekbelasting over minimaal 30 dagen.
- **Alleen hypervisor patchen en BMC/NIC-firmware vergeten**: Verouderde NIC- of HBA-firmware veroorzaakt vaak onverklaarbare storage-drops na een ESXi- of kernel-upgrade.

## Controle achteraf

- Bevestig na het opschonen dat de snapshot-query 0 resultaten oplevert voor snapshots ouder dan 7 dagen.
- Documenteer de nieuwe vrije opslagruimte, vrijgekomen vCPU/RAM en de huidige N+1 failover-marge in het kwartaalrapport voor capaciteitsbeheer.
