---
id: oefen-virt-hyperv-vm-aanmaken
title: Oefenopdracht: Een VM aanmaken in Hyper-V
category: oefenopdrachten
subcategory: Hypervisor en VM's
description: Oefen het aanmaken van een generatie 2 virtuele machine met vaste geheugeninstellingen, een virtuele schijf en een virtuele switch.
kind: template
platform: Hyper-V
difficulty: beginner
tech: [Hyper-V, PowerShell]
tags: [oefenopdracht, oefening, Hyper-V, virtuele machine, generatie 2, virtuele schijf, virtuele switch, sjabloon]
labs: [Hyper-V host, PowerShell als beheerder, Bestaande virtuele switch]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je oefent het aanmaken van een generatie 2 virtuele machine met de juiste instellingen. Het doel is een VM die later goed te beheren en te back-uppen is.

## De opdracht
1. Open PowerShell als beheerder en maak een map aan voor de virtuele harde schijven, bijvoorbeeld D:\VM\oefen.
2. Maak een VM aan met de naam oefen-vm01, generatie 2, 4 GB startgeheugen en een virtuele schijf van 60 GB.
3. Koppel de netwerkadapter aan een bestaande virtuele switch. Zet de VM nog niet aan.
4. Start de VM en controleer de status met het commando hieronder.

Vlag: safe

```powershell
Get-VM | Select-Object Name, State, Generation, MemoryAssigned
```

## Beoordelingscriteria
- De VM is van generatie 2 en heeft de gevraagde startgeheugen-grootte.
- De virtuele schijf staat in de gekozen map en heeft de juiste capaciteit.
- De netwerkadapter is verbonden met de juiste virtuele switch.

## Verwachte uitkomst
De VM draait en het commando toont de naam, de status Running en generatie 2. Je weet ook waar de virtuele schijf is opgeslagen.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-virt-vmware-host-inventaris
title: Oefenopdracht: Inventaris van ESXi-hosts in vSphere
category: oefenopdrachten
subcategory: Hypervisor en VM's
description: Oefen het in kaart brengen van alle ESXi-hosts in een vSphere-omgeving met verbindingsstatus en versie.
kind: template
platform: VMware vSphere
difficulty: beginner
tech: [VMware vSphere, PowerCLI]
tags: [oefenopdracht, oefening, ESXi, vSphere, PowerCLI, inventaris, versiebeheer, sjabloon]
labs: [VMware vCenter Server, VMware ESXi host, PowerCLI]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een actueel overzicht maken van de hosts in een vSphere-omgeving. Zo'n overzicht is nodig voor onderhoud en het plannen van updates.

## De opdracht
1. Verbind PowerCLI met de vCenter-server van de oefenomgeving via Connect-VIServer.
2. Maak een lijst van alle ESXi-hosts met naam, verbindingsstatus en versie.
3. Noteer welke hosts niet verbonden zijn en zoek op of dat komt door onderhoud of door een netwerkfout.
4. Vergelijk de versies en bepaal welke host als eerste bijgewerkt moet worden.

Vlag: safe

```powershell
Get-VMHost | Select-Object Name, ConnectionState, Version
```

## Beoordelingscriteria
- De lijst bevat alle hosts uit de oefenomgeving.
- De verbindingsstatus per host is juist genoteerd.
- De volgorde van updates is onderbouwd met de versieverschillen.

## Verwachte uitkomst
Je hebt een overzicht van alle hosts met status en versie. Dit overzicht is de basis voor een veilige onderhoudsplanning.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-virt-kvm-vm-status-virsh
title: Oefenopdracht: VM-status op een KVM-host controleren met virsh
category: oefenopdrachten
subcategory: Hypervisor en VM's
description: Oefen het bekijken van alle virtuele machines op een Linux KVM-host, inclusief uitgeschakelde domeinen en hun resources.
kind: template
platform: Linux KVM
difficulty: beginner
tech: [Linux KVM, virsh]
tags: [oefenopdracht, oefening, KVM, libvirt, virsh, domein, status, sjabloon]
labs: [Linux KVM host, Libvirt-VM oefen-vm01, virsh]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert snel zien welke virtuele machines op een KVM-host draaien en welke zijn uitgeschakeld. Dit is de eerste stap bij elke controle van een KVM-omgeving.

## De opdracht
1. Log in op de KVM-host met een account dat lid is van de groep libvirt of gebruik sudo.
2. Haal de lijst van alle domeinen op, inclusief de uitgeschakelde domeinen.
3. Kies één VM, bijvoorbeeld oefen-vm01, en bekijk de details met virsh dominfo.
4. Noteer het aantal vCPU's, het toegewezen geheugen en de status van die VM.

Vlag: safe

```bash
virsh list --all
```

## Beoordelingscriteria
- Actieve en uitgeschakelde domeinen zijn duidelijk van elkaar onderscheiden.
- De details van de gekozen VM zijn met dominfo opgehaald.
- De waarden voor vCPU en geheugen staan correct in je notitie.

## Verwachte uitkomst
Je ziet welke VM's draaien en welke uitstaan. Je weet ook welke resources de gekozen VM gebruikt.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-virt-hyperv-processoren-aanpassen
title: Oefenopdracht: Virtuele processoren van een Hyper-V-VM aanpassen
category: oefenopdrachten
subcategory: Hypervisor en VM's
description: Oefen het controleren en aanpassen van het aantal virtuele processoren van een Hyper-V-VM, met aandacht voor wanneer dat mag.
kind: template
platform: Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, PowerShell]
tags: [oefenopdracht, oefening, Hyper-V, virtuele processor, CPU, Set-VMProcessor, capaciteit, sjabloon]
labs: [Hyper-V host, Hyper-V-VM oefen-vm01, PowerShell als beheerder]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je oefent het aanpassen van het aantal virtuele processoren van een bestaande VM. Je leert ook wanneer zo'n wijziging veilig kan worden uitgevoerd.

## De opdracht
1. Controleer met het commando hieronder het huidige aantal processoren van oefen-vm01.
2. Zet de VM uit, omdat het aantal processoren bij een draaiende VM vaak niet wijzigt.
3. Stel het aantal virtuele processoren in op 2 met Set-VMProcessor en controleer het resultaat.
4. Zet de VM weer aan en noteer of de nieuwe instelling direct werkt.

Vlag: safe

```powershell
Get-VMProcessor -VMName "oefen-vm01" | Select-Object VMName, Count
```

## Beoordelingscriteria
- De VM stond uit voordat het aantal processoren werd gewijzigd.
- Het nieuwe aantal processoren staat correct in de VM-instelling.
- Het resultaat na het opstarten is genoteerd, inclusief eventuele afwijkingen.

## Verwachte uitkomst
De VM heeft twee virtuele processoren en je weet wanneer een wijziging veilig is. Je kunt ook uitleggen waarom een uitgeschakelde VM de voorkeur heeft.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-virt-vmware-snapshot-maken
title: Oefenopdracht: Een snapshot maken en controleren in vSphere
category: oefenopdrachten
subcategory: Opslag en snapshots
description: Oefen het maken van een benoemde snapshot van een VMware-VM en het controleren van bestaande snapshots.
kind: template
platform: VMware vSphere
difficulty: beginner
tech: [VMware vSphere, PowerCLI]
tags: [oefenopdracht, oefening, snapshot, vSphere, PowerCLI, herstelpunt, opslag, sjabloon]
labs: [VMware vCenter Server, VMware ESXi VM oefen-vm01, PowerCLI]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een snapshot maken als herstelpunt voor een wijziging, zoals een update. Je leert ook dat een snapshot geen vervanging is voor een back-up.

## De opdracht
1. Controleer met PowerCLI welke snapshots al bestaan op oefen-vm01.
2. Maak een snapshot met de naam voor-update en een duidelijke beschrijving.
3. Controleer of de snapshot in de lijst staat en noteer de datum en grootte.
4. Verwijder de snapshot niet. Schrijf in een zin op waarom een snapshot geen back-up is.

Vlag: safe

```powershell
Get-Snapshot -VM "oefen-vm01" | Select-Object Name, Created, SizeGB
```

## Beoordelingscriteria
- De snapshot heeft een duidelijke naam en beschrijving.
- Bestaande snapshots zijn gecontroleerd voordat er een nieuwe is gemaakt.
- De uitleg over het verschil met een back-up is correct en kort.

## Verwachte uitkomst
Je snapshot staat in de lijst met naam, datum en grootte. Je kunt uitleggen waarom snapshots niet lang bewaard moeten worden.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-virt-hyperv-checkpoint-terugzetten
title: Oefenopdracht: Een Hyper-V-checkpoint terugzetten en controleren
category: oefenopdrachten
subcategory: Opslag en snapshots
description: Oefen het maken van een checkpoint en het terugzetten daarvan in een testomgeving, gevolgd door een controle van de VM.
kind: template
platform: Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, PowerShell]
tags: [oefenopdracht, oefening, Hyper-V, checkpoint, herstel, Get-VMSnapshot, testomgeving, sjabloon]
labs: [Hyper-V host, Hyper-V-VM oefen-vm01, Testomgeving]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je oefent het terugzetten van een Hyper-V-checkpoint. Het doel is zowel het herstel zelf als de controle daarna.

## De opdracht
1. Controleer welke checkpoints op oefen-vm01 staan met het commando hieronder.
2. Maak een nieuw checkpoint met een duidelijke naam voordat je het herstel uitvoert.
3. Zet de VM terug naar het checkpoint van de vorige stap, in een testomgeving die je zelf beheert.
4. Controleer na het herstel de status van de VM en of de verwachte gegevens aanwezig zijn.

Vlag: safe

```powershell
Get-VMSnapshot -VMName "oefen-vm01" | Select-Object Name, CreationTime
```

## Beoordelingscriteria
- Het checkpoint heeft een duidelijke naam en een juist tijdstip.
- Het herstel is uitgevoerd in een testomgeving en niet op een productie-VM.
- De controle na het herstel is gedocumenteerd met status en gegevens.

## Verwachte uitkomst
De VM staat weer in de situatie van het gekozen checkpoint. Je kunt het herstel en de controle daarna beschrijven.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-virt-kvm-snapshot-beheren
title: Oefenopdracht: Snapshots van een KVM-VM beheren met virsh
category: oefenopdrachten
subcategory: Opslag en snapshots
description: Oefen het maken en bekijken van een snapshot van een Linux KVM-virtuele machine met virsh.
kind: template
platform: Linux KVM
difficulty: gemiddeld
tech: [Linux KVM, virsh]
tags: [oefenopdracht, oefening, KVM, virsh, snapshot, libvirt, herstelpunt, sjabloon]
labs: [Linux KVM host, Libvirt-VM oefen-vm01, virsh]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert snapshots maken en bekijken op een KVM-host met libvirt. Je leert ook wanneer je een snapshot terugzet en wanneer niet.

## De opdracht
1. Controleer met virsh welke snapshots al bestaan voor oefen-vm01.
2. Maak een snapshot met virsh snapshot-create-as en geef die een duidelijke naam, zoals voor-kernelupdate.
3. Haal de lijst opnieuw op en noteer de naam en het tijdstip van de nieuwe snapshot.
4. Beschrijf in een zin wanneer je deze snapshot zou terugzetten en wanneer niet.

Vlag: safe

```bash
virsh snapshot-list oefen-vm01
```

## Beoordelingscriteria
- De snapshot heeft een duidelijke naam die het doel beschrijft.
- De lijst is na het maken opnieuw gecontroleerd.
- Het verschil tussen een snapshot en een back-up staat correct in de uitleg.

## Verwachte uitkomst
De nieuwe snapshot staat in de lijst van oefen-vm01. Je kunt onderbouwen wanneer een herstelpunt nuttig is.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-virt-vmware-thin-thick-schijven
title: Oefenopdracht: Thin en thick virtuele schijven vergelijken in vSphere
category: oefenopdrachten
subcategory: Opslag en snapshots
description: Oefen het bepalen van het type virtuele schijf per VM en het beoordelen van het opslagverbruik ten opzichte van de toegewezen capaciteit.
kind: template
platform: VMware vSphere
difficulty: gevorderd
tech: [VMware vSphere, PowerCLI]
tags: [oefenopdracht, oefening, thin provisioning, thick provisioning, vSphere, PowerCLI, opslag, sjabloon]
labs: [VMware vCenter Server, VMware ESXi VM oefen-vm01, PowerCLI]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert het verschil tussen thin en thick provisioning herkennen in een vSphere-omgeving. Je leert ook hoe het gekozen type invloed heeft op het beschikbare opslagvermogen.

## De opdracht
1. Lees met PowerCLI de virtuele schijven van oefen-vm01 uit.
2. Noteer per schijf de toegewezen capaciteit en het formaat.
3. Bepaal welke schijven thin of thick zijn en wat dat betekent voor de vrije ruimte op de datastore.
4. Schrijf een kort advies over welke schijven je zou converteren en waarom.

Vlag: safe

```powershell
Get-HardDisk -VM "oefen-vm01" | Select-Object Name, CapacityGB, StorageFormat
```

## Beoordelingscriteria
- Elke schijf is juist benoemd met capaciteit en formaat.
- Het verschil tussen thin en thick is correct uitgelegd.
- Het advies is onderbouwd met de gemeten capaciteit.

## Verwachte uitkomst
Je hebt een overzicht van de schijven met formaat en capaciteit. Je kunt een keuze voor thin of thick motiveren.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-virt-hyperv-virtuele-switch
title: Oefenopdracht: Een interne virtuele switch maken in Hyper-V
category: oefenopdrachten
subcategory: Virtuele netwerken
description: Oefen het aanmaken van een interne virtuele switch in Hyper-V en het koppelen van een VM daaraan.
kind: template
platform: Hyper-V
difficulty: beginner
tech: [Hyper-V, PowerShell]
tags: [oefenopdracht, oefening, Hyper-V, virtuele switch, intern netwerk, netwerkadapter, Get-VMSwitch, sjabloon]
labs: [Hyper-V host, Hyper-V-VM oefen-vm01, PowerShell als beheerder]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je oefent het maken van een virtuele switch van het type intern. Zo'n switch verbindt VM's met elkaar en met de host, zonder fysiek netwerk.

## De opdracht
1. Maak eerst een lijst van de bestaande virtuele switches op de host.
2. Maak een interne virtuele switch aan met de naam oefen-intern.
3. Controleer of de nieuwe switch het type Internal heeft.
4. Koppel de netwerkadapter van oefen-vm01 aan oefen-intern en noteer de wijziging.

Vlag: safe

```powershell
Get-VMSwitch | Select-Object Name, SwitchType
```

## Beoordelingscriteria
- De switch heeft het juiste type en de juiste naam.
- De VM is gekoppeld aan de nieuwe switch en niet aan een andere switch.
- Bestaande switches zijn niet gewijzigd.

## Verwachte uitkomst
De switch oefen-intern staat in de lijst en oefen-vm01 is eraan gekoppeld. Je kunt het verschil tussen interne en externe switches uitleggen.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-virt-vmware-portgroep-vlan
title: Oefenopdracht: Portgroepen en VLAN-id's controleren in vSphere
category: oefenopdrachten
subcategory: Virtuele netwerken
description: Oefen het bekijken van de VLAN-id's per portgroep en het aanmaken van een nieuwe portgroep met een afgesproken VLAN.
kind: template
platform: VMware vSphere
difficulty: gemiddeld
tech: [VMware vSphere, PowerCLI]
tags: [oefenopdracht, oefening, portgroep, VLAN, vSphere, PowerCLI, virtueel netwerk, sjabloon]
labs: [VMware vCenter Server, VMware ESXi host, PowerCLI]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert welke VLAN-id bij welke portgroep hoort. Zo voorkom je dat VM's per ongeluk op het verkeerde netwerk terechtkomen.

## De opdracht
1. Maak een lijst van alle portgroepen op de standaardswitch van de oefenhost.
2. Noteer per portgroep de VLAN-id en controleer of die overeenkomt met de documentatie.
3. Maak een nieuwe portgroep aan voor VLAN 20 en geef die een naam die het VLAN duidelijk aangeeft.
4. Controleer met het commando hieronder dat de nieuwe portgroep in de lijst staat.

Vlag: safe

```powershell
Get-VirtualPortGroup | Select-Object Name, VLanId
```

## Beoordelingscriteria
- Alle VLAN-id's van de bestaande portgroepen zijn genoteerd.
- De nieuwe portgroep heeft VLAN 20 en een naam die het VLAN bevat.
- Eventuele afwijkingen met de documentatie zijn benoemd.

## Verwachte uitkomst
Je ziet per portgroep welk VLAN hoort en de nieuwe portgroep met VLAN 20 staat in de lijst. Je kunt uitleggen waarom de naamgeving van portgroepen belangrijk is.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-virt-kvm-virtueel-netwerk
title: Oefenopdracht: Virtuele netwerken op een KVM-host controleren
category: oefenopdrachten
subcategory: Virtuele netwerken
description: Oefen het bekijken van de virtuele netwerken van een Linux KVM-host, inclusief actieve status, autostart en de gebruikte bridge.
kind: template
platform: Linux KVM
difficulty: beginner
tech: [Linux KVM, virsh]
tags: [oefenopdracht, oefening, KVM, libvirt, virtueel netwerk, bridge, virsh, sjabloon]
labs: [Linux KVM host, Libvirt-netwerk, virsh]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert welke virtuele netwerken op een KVM-host bestaan en welke daarvan actief zijn. Dit helpt bij het oplossen van verbindingsproblemen van VM's.

## De opdracht
1. Haal de lijst op van alle virtuele netwerken op de host, ook de inactieve.
2. Controleer welke netwerken actief zijn en welke autostart hebben ingesteld.
3. Bekijk met virsh net-dumpxml welke bridge en welk IP-bereik een netwerk gebruikt.
4. Noteer welke VM's aan welk netwerk hangen en of dat klopt met de opzet.

Vlag: safe

```bash
virsh net-list --all
```

## Beoordelingscriteria
- Actieve en inactieve netwerken zijn duidelijk onderscheiden.
- De bridge en het IP-bereik per netwerk zijn genoteerd.
- De koppeling tussen VM's en netwerken is gecontroleerd.

## Verwachte uitkomst
Je weet welke netwerken actief zijn en welke bridge de VM's gebruiken. Bij een verbindingsprobleem weet je waar je eerst moet kijken.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-virt-hyperv-vlan-adapter
title: Oefenopdracht: VLAN-instelling van een Hyper-V-netwerkadapter wijzigen
category: oefenopdrachten
subcategory: Virtuele netwerken
description: Oefen het instellen van een VLAN op de netwerkadapter van een Hyper-V-VM en het controleren van de instelling na het opstarten.
kind: template
platform: Hyper-V
difficulty: gevorderd
tech: [Hyper-V, PowerShell]
tags: [oefenopdracht, oefening, Hyper-V, VLAN, netwerkadapter, toegangsmodus, Get-VMNetworkAdapterVlan, sjabloon]
labs: [Hyper-V host, Hyper-V-VM oefen-vm01, Virtuele switch met VLAN-ondersteuning]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je oefent het instellen van een VLAN op de netwerkadapter van een VM. Je leert ook hoe de instelling op VM-niveau samenhangt met de switch op hostniveau.

## De opdracht
1. Controleer de huidige VLAN-instelling van de netwerkadapter van oefen-vm01 met het commando hieronder.
2. Zet de VM uit en stel de adapter in op de toegangsmodus met VLAN 30.
3. Zet de VM weer aan en controleer dat de instelling nog steeds op VLAN 30 staat.
4. Beschrijf in een paar zinnen waarom het VLAN op de switch en op de VM met elkaar moeten kloppen.

Vlag: safe

```powershell
Get-VMNetworkAdapterVlan -VMName "oefen-vm01"
```

## Beoordelingscriteria
- De instelling is gecontroleerd voor en na de wijziging.
- De VM stond uit tijdens het wijzigen van de VLAN-instelling.
- De uitleg over de samenhang tussen switch en VM is correct.

## Verwachte uitkomst
De netwerkadapter van oefen-vm01 staat op VLAN 30 en de instelling blijft na het opstarten staan. Je kunt de samenhang tussen switch en VM uitleggen.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-virt-vmware-vcpu-overcommit
title: Oefenopdracht: vCPU-overcommit berekenen in een vSphere-cluster
category: oefenopdrachten
subcategory: Capaciteit en prestaties
description: Oefen het berekenen van de vCPU-overcommit-ratio van een cluster door het totaal aan vCPU's af te zetten tegen de fysieke cores.
kind: template
platform: VMware vSphere
difficulty: gemiddeld
tech: [VMware vSphere, PowerCLI]
tags: [oefenopdracht, oefening, vCPU, overcommit, capaciteit, vSphere, PowerCLI, sjabloon]
labs: [VMware vCenter Server, VMware ESXi cluster, PowerCLI]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de vCPU-overcommit-ratio berekenen. Die ratio laat zien hoeveel virtuele processoren op de fysieke cores zijn gepland.

## De opdracht
1. Maak een lijst van alle VM's met het aantal vCPU's, het geheugen en de energiestatus.
2. Tel het totaal aantal vCPU's op van de aangezette VM's.
3. Vergelijk dat totaal met het aantal fysieke cores van de hosts in het cluster en bereken de ratio.
4. Stel een advies op voor de host of het cluster met de hoogste ratio.

Vlag: safe

```powershell
Get-VM | Select-Object Name, NumCpu, MemoryGB, PowerState
```

## Beoordelingscriteria
- Het totaal aantal vCPU's is juist opgeteld.
- De ratio is berekend met het juiste aantal fysieke cores.
- Het advies is onderbouwd met de berekende ratio.

## Verwachte uitkomst
Je kent de overcommit-ratio van het cluster en weet waar het prestatierisico zit. Je kunt een advies geven dat je met cijfers onderbouwt.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-virt-hyperv-dynamisch-geheugen
title: Oefenopdracht: Dynamisch geheugen instellen voor een Hyper-V-VM
category: oefenopdrachten
subcategory: Capaciteit en prestaties
description: Oefen het lezen en beoordelen van de geheugeninstellingen van een Hyper-V-VM met startgeheugen, minimum en maximum.
kind: template
platform: Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, PowerShell]
tags: [oefenopdracht, oefening, Hyper-V, dynamisch geheugen, geheugen, capaciteit, Get-VMMemory, sjabloon]
labs: [Hyper-V host, Hyper-V-VM oefen-vm01, PowerShell als beheerder]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de geheugeninstellingen van een Hyper-V-VM lezen en beoordelen. Je leert ook wat er gebeurt als een VM meer geheugen nodig heeft dan het ingestelde maximum.

## De opdracht
1. Lees de geheugeninstelling van oefen-vm01 uit met het commando hieronder.
2. Noteer het startgeheugen, het minimum en het maximum voor dynamisch geheugen.
3. Bepaal of een minimum van 512 MB realistisch is voor een VM met deze rol en schrijf je reden op.
4. Beschrijf wat er gebeurt als de VM meer geheugen vraagt dan het ingestelde maximum.

Vlag: safe

```powershell
Get-VMMemory -VMName "oefen-vm01"
```

## Beoordelingscriteria
- Startgeheugen, minimum en maximum zijn alle drie genoteerd.
- De keuze voor het minimum is onderbouwd met de rol van de VM.
- Het gedrag bij het maximum is correct beschreven.

## Verwachte uitkomst
Je kent de drie geheugeninstellingen van oefen-vm01 en kunt er een realistisch minimum voor kiezen. Je begrijpt de risico's van een te laag maximum.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-virt-kvm-vm-resources
title: Oefenopdracht: Resourcegebruik van een KVM-VM vergelijken met de host
category: oefenopdrachten
subcategory: Capaciteit en prestaties
description: Oefen het uitlezen van CPU- en geheugeninstellingen van een KVM-VM en het vergelijken daarvan met de capaciteit van de host.
kind: template
platform: Linux KVM
difficulty: beginner
tech: [Linux KVM, virsh]
tags: [oefenopdracht, oefening, KVM, virsh, resources, geheugen, CPU, capaciteit, sjabloon]
labs: [Linux KVM host, Libvirt-VM oefen-vm01, virsh]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de resource-instellingen van een KVM-VM uitlezen en vergelijken met de host. Zo zie je of de VM ruimte heeft om te groeien.

## De opdracht
1. Kies oefen-vm01 en lees de details uit met het commando hieronder.
2. Noteer het aantal CPU's, het gebruikte geheugen en het maximale geheugen.
3. Vergelijk die waarden met het totale geheugen en het aantal processoren van de host.
4. Schrijf op of de VM ruimte heeft om extra geheugen te krijgen, en waarom wel of niet.

Vlag: safe

```bash
virsh dominfo oefen-vm01
```

## Beoordelingscriteria
- De waarden voor CPU en geheugen zijn juist overgenomen uit de uitvoer.
- De vergelijking met de host is in een tabel of lijst gemaakt.
- De conclusie over groeiruimte is onderbouwd met cijfers.

## Verwachte uitkomst
Je weet hoeveel resources oefen-vm01 gebruikt en hoeveel de host nog over heeft. Je kunt een korte conclusie over de groeiruimte geven.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-virt-linux-host-vmstat
title: Oefenopdracht: Prestaties van een KVM-host meten met vmstat
category: oefenopdrachten
subcategory: Capaciteit en prestaties
description: Oefen het lezen van vmstat-uitvoer op een Linux KVM-host terwijl een VM werkt, met aandacht voor geheugen, swap en CPU-wachttijd.
kind: template
platform: Linux KVM
difficulty: gemiddeld
tech: [Linux KVM, vmstat]
tags: [oefenopdracht, oefening, vmstat, Linux, KVM, prestaties, swap, CPU, sjabloon]
labs: [Linux KVM host, Libvirt-VM met zware taak, vmstat]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de belangrijkste kolommen van vmstat lezen op een KVM-host. Zo herken je snel of de host onder druk staat.

## De opdracht
1. Start op de KVM-host een zware taak in een VM, zoals een compressie of een grote kopie, in een testomgeving.
2. Meet met het commando hieronder vijf regels met een interval van één seconde.
3. Let op de kolommen voor vrij geheugen, swap, CPU-gebruik en wachttijd op input-output.
4. Noteer het moment met de hoogste belasting en wat dat voor de VM's betekent.

Vlag: safe

```bash
vmstat 1 5
```

## Beoordelingscriteria
- Er zijn vijf meetregels gelezen en genoteerd.
- De kolommen voor geheugen, swap en CPU zijn juist geïnterpreteerd.
- Het piekmoment en de mogelijke oorzaak zijn beschreven.

## Verwachte uitkomst
Je kunt een prestatiemeting op een KVM-host lezen en de uitkomst duiden. Je weet welke kolom je als eerste moet bekijken bij trage VM's.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-virt-hyperv-vm-export
title: Oefenopdracht: Een Hyper-V-VM exporteren als back-up
category: oefenopdrachten
subcategory: Back-up van VM's
description: Oefen het controleren van VM-status, het exporteren van een VM naar een map en het beoordelen van de duur van de export.
kind: template
platform: Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, PowerShell]
tags: [oefenopdracht, oefening, Hyper-V, export, back-up, Export-VM, exportmap, sjabloon]
labs: [Hyper-V host, Hyper-V-VM oefen-vm01, Exportmap op aparte schijf]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je oefent een eenvoudige back-up door een Hyper-V-VM te exporteren. Je leert ook dat een export de VM in een consistente staat moet vastleggen.

## De opdracht
1. Controleer met het commando hieronder welke VM's aanwezig zijn en of oefen-vm01 uitstaat.
2. Stop de VM op een afgesproken moment en exporteer hem met Export-VM naar een aparte map.
3. Controleer dat de exportmap de configuratie en de virtuele schijven bevat.
4. Start de VM weer en noteer de duur van de export.

Vlag: safe

```powershell
Get-VM | Select-Object Name, State
```

## Beoordelingscriteria
- De VM was uitgeschakeld voordat de export begon.
- De exportmap bevat de configuratie en de schijven.
- De VM is na de export weer gestart en de duur staat genoteerd.

## Verwachte uitkomst
Er staat een volledige export van oefen-vm01 in de exportmap. Je kunt uitleggen waarom de VM voor de export stil moet liggen.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-virt-vmware-back-up-capaciteit
title: Oefenopdracht: Benodigde back-upcapaciteit schatten in vSphere
category: oefenopdrachten
subcategory: Back-up van VM's
description: Oefen het berekenen van de ruimte die een volledige back-up van alle VM's vraagt, inclusief een retentieperiode van zeven dagen.
kind: template
platform: VMware vSphere
difficulty: beginner
tech: [VMware vSphere, PowerCLI]
tags: [oefenopdracht, oefening, back-up, capaciteit, retentie, vSphere, PowerCLI, datastore, sjabloon]
labs: [VMware vCenter Server, VMware ESXi datastore, PowerCLI]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert hoeveel opslag een back-up van de VM's nodig heeft. Een goede schatting voorkomt dat de back-upopslag vol loopt.

## De opdracht
1. Maak met het commando hieronder een lijst van alle VM's met toegewezen en gebruikte schijfruimte.
2. Tel het gebruikte schijfgebruik van alle VM's op als basis voor een volledige back-up.
3. Vergelijk het totaal met de vrije ruimte op de back-up-datastore.
4. Bereken de ruimte die nodig is bij een retentie van zeven dagen, met een marge van tien procent.

Vlag: safe

```powershell
Get-VM | Select-Object Name, ProvisionedSpaceGB, UsedSpaceGB
```

## Beoordelingscriteria
- Het totale gebruik is juist opgeteld.
- De vergelijking met de back-upopslag is gemaakt.
- De retentie van zeven dagen en de marge zijn meegenomen in de berekening.

## Verwachte uitkomst
Je hebt een onderbouwde schatting van de benodigde back-upruimte. Je kunt aangeven of de huidige datastore voldoende is.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-virt-kvm-schijfkopie
title: Oefenopdracht: Een consistente kopie van een KVM-schijf maken
category: oefenopdrachten
subcategory: Back-up van VM's
description: Oefen het vinden van het schijfbestand van een KVM-VM, het maken van een gedateerde kopie en het controleren daarvan met een checksum.
kind: template
platform: Linux KVM
difficulty: gemiddeld
tech: [Linux KVM, virsh]
tags: [oefenopdracht, oefening, KVM, schijfkopie, checksum, back-up, virsh, sjabloon]
labs: [Linux KVM host, Libvirt-VM oefen-vm01, Back-upmap]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je oefent het maken van een kopie van een KVM-schijfbestand. Je leert ook hoe je met een checksum controleert of de kopie gelijk is aan de bron.

## De opdracht
1. Zoek met het commando hieronder welke schijfbestanden aan oefen-vm01 gekoppeld zijn.
2. Stop de VM netjes of kies een moment zonder schrijfbelasting, zodat het bestand niet verandert tijdens het kopiëren.
3. Kopieer het schijfbestand naar een back-upmap en voeg de datum toe aan de bestandsnaam.
4. Bereken de checksum van bron en kopie, vergelijk die en noteer het resultaat.

Vlag: safe

```bash
virsh domblklist oefen-vm01
```

## Beoordelingscriteria
- Het juiste schijfbestand is gevonden met het commando.
- De kopie heeft een datum in de bestandsnaam en staat in de back-upmap.
- De checksums van bron en kopie zijn gelijk en genoteerd.

## Verwachte uitkomst
Je hebt een gecontroleerde kopie van de schijf van oefen-vm01. Je weet waarom een checksum nodig is na elke kopie.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-virt-hyperv-restore-test
title: Oefenopdracht: Een restoretest uitvoeren voor een Hyper-V-VM
category: oefenopdrachten
subcategory: Back-up van VM's
description: Oefen het herstellen van een VM-back-up naar een nieuwe naam op een geïsoleerd netwerk, zodat de productie-VM niet wordt overschreven.
kind: template
platform: Hyper-V
difficulty: gevorderd
tech: [Hyper-V, PowerShell]
tags: [oefenopdracht, oefening, Hyper-V, restore, herstel, back-up, geïsoleerd netwerk, sjabloon]
labs: [Hyper-V host, Back-upbestand van oefen-vm01, Geïsoleerd virtueel netwerk]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je oefent een restoretest, zodat je zeker weet dat een back-up echt terug te zetten is. Een back-up die niet getest is, geeft geen zekerheid.

## De opdracht
1. Zoek het back-upbestand van oefen-vm01 op in de back-upmap van je testomgeving.
2. Herstel de VM onder een nieuwe naam, zodat de productie-VM niet wordt overschreven.
3. Koppel de herstelde VM aan een geïsoleerd netwerk en start hem op om de opstart te controleren.
4. Noteer de herstelduur en het resultaat van de opstart. Ruim daarna de testkopie op.

Vlag: safe

```powershell
Get-VMHardDiskDrive -VMName "oefen-vm01" | Select-Object Path
```

## Beoordelingscriteria
- De VM is hersteld onder een nieuwe naam en de productie-VM is ongewijzigd.
- De herstelde VM is op een geïsoleerd netwerk gestart.
- De herstelduur en de uitkomst van de opstart zijn genoteerd.

## Verwachte uitkomst
Je hebt aangetoond dat de back-up terug te zetten is en hoe lang dat duurt. Je weet ook waarom een restoretest regelmatig moet worden herhaald.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.
