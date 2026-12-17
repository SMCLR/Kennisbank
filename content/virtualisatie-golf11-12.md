---
id: virt-esxi-usb-passthrough-vm
title: USB-apparaten en licentiedongles aan een VM op ESXi koppelen
category: virtualisatie
subcategory: VMware vSphere
description: Een USB-controller en een host-USB-apparaat aan een VM toevoegen, met de gevolgen voor vMotion en alternatieven zoals USB-over-IP.
kind: procedure
platform: VMware vSphere 8
difficulty: gemiddeld
tech: [VMware vSphere, ESXi, USB]
tags: [usb passthrough, licentiedongle, usb controller, xhci, usb-over-ip]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Broadcom VMware vSphere-documentatie | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Sommige software werkt alleen met een fysieke USB-dongle, of een VM heeft een USB-opslagapparaat of kaartlezer nodig. Met USB-passthrough via de ESXi-host geef je zo'n apparaat aan één VM. Dit artikel laat de stappen zien en wat het kost aan flexibiliteit.

## Wat je moet weten

- Het apparaat zit in de USB-poort van de ESXi-host waarop de VM draait.
- De VM heeft eerst een USB-controller nodig. Kies xHCI voor USB 3.x, anders USB 2.0 (EHCI+UHCI).
- Een apparaat is op elk moment van één VM tegelijk.
- Een VM met een host-USB-apparaat is gebonden aan die host. Gaat de host uit of verhuist de VM, dan verdwijnt de dongle uit beeld. Controleer in de documentatie van jouw vSphere-versie onder welke voorwaarden vMotion nog mogelijk is, en reken er in een productieomgeving niet op.

## Stappen

1. Steek het apparaat in de host en controleer of ESXi het ziet.

```bash safe
lsusb
```

2. Zet de VM uit als je een controller moet toevoegen. Kies in de vSphere Client bij de VM: Edit Settings, Add New Device, USB Controller.
3. Kies Add New Device, USB Device en selecteer het apparaat van de host.
4. Sla op en controleer in het gastbesturingssysteem of het apparaat verschijnt.

```powershell safe
Get-PnpDevice -PresentOnly | Where-Object { $_.InstanceId -like "USB*" } | Select-Object FriendlyName, Status
```

> [!WAARSCHUWING] Haal een USB-opslagapparaat nooit los terwijl de VM ernaar schrijft. Verwijder het eerst veilig in het gastbesturingssysteem.

## Alternatieven

| Optie | Voordeel | Nadeel |
| --- | --- | --- |
| USB-over-IP-hub (netwerkapparaat) | VM blijft vrij verplaatsbaar | Extra apparaat en driver in de VM |
| DirectPath I/O van de USB-controller | Hele controller voor één VM | VM raakt gebonden aan de host |
| Licentieserver of softwarelicentie | Geen hardware nodig | Leverancier moet dit aanbieden |

Bespreek bij een dongle altijd met de softwareleverancier of een netwerklicentie mogelijk is.

## Controle achteraf

- Het apparaat staat in Edit Settings van de VM en werkt in het gastbesturingssysteem.
- De VM staat in DRS op handmatig of is uitgesloten van automatische migratie.
- Je hebt vastgelegd op welke host de dongle zit, zodat een onderhoudsbeurt niet verrast.

---
id: virt-vcenter-geplande-taken
title: Geplande taken in vCenter: snapshots, power-acties en wijzigingen inplannen
category: virtualisatie
subcategory: VMware vSphere
description: Scheduled tasks aanmaken en bewaken in de vSphere Client, met aandachtspunten voor snapshots.
kind: procedure
platform: VMware vSphere 8
difficulty: beginner
tech: [VMware vSphere, vCenter]
tags: [scheduled tasks, geplande taak, snapshot, power-on, onderhoudsvenster]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Broadcom VMware vSphere-documentatie | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vaste handelingen buiten kantooruren, zoals een snapshot voor een patchavond of het uitzetten van testmachines, hoef je niet met de hand te doen. vCenter kan veel acties zelf op een ingesteld moment uitvoeren.

## Taak aanmaken

1. Selecteer in de vSphere Client het object, bijvoorbeeld een VM, host of cluster.
2. Open Configure, Scheduled Tasks en kies Schedule New Task.
3. Kies de actie. Wat je ziet hangt af van het objecttype. Voor een VM zijn dat onder meer power-acties, een snapshot maken, migreren en klonen.
4. Stel het tijdstip en de herhaling in (eenmalig, dagelijks, wekelijks).
5. Vul eventueel een e-mailadres in voor melding. Dat werkt alleen als de mailserver (SMTP) in vCenter is ingesteld.

Het tijdstip volgt de tijdzone van vCenter, niet die van jouw laptop. Controleer dat vooraf.

## Voorbeelden

| Taak | Object | Opmerking |
| --- | --- | --- |
| VM afsluiten (Shut Down Guest OS) | Testmachines | Liever dan Power Off, zodat het gastsysteem netjes stopt |
| Snapshot maken | Applicatieserver | Zonder geheugen en zonder quiesce is het snelst |
| VM starten | Testmachines | Na het onderhoudsvenster |

Een snapshot via PowerCLI, bijvoorbeeld in een eigen geplande taak buiten vCenter:

```powershell change
Get-VM -Name "app01" | New-Snapshot -Name "voor-patch" -Description "Voor patchavond" -Memory:$false -Quiesce:$false
```

> [!WAARSCHUWING] Een ingeplande snapshot ruimt zichzelf niet op. Snapshots die blijven staan laten de deltabestanden groeien en vertragen de VM. Plan een vast moment om ze te verwijderen en na te lopen.

## Bewaken

- Open bij het object Monitor, Tasks and Events om te zien of de taak is gestart en geslaagd.
- Een taak die faalt krijgt in de Tasks-lijst de status Failed met een foutmelding.
- Een taak die niet kan draaien omdat een VM bezet is, wordt niet vanzelf herhaald.

## Controle achteraf

- De taak staat in Scheduled Tasks met de juiste volgende uitvoertijd.
- Na de eerste uitvoering staat het resultaat in Tasks and Events.
- Er is een afspraak wie snapshots opruimt en wanneer.

---
id: virt-vsphere-spbm-tag-opslagbeleid
title: Tag-gebaseerd VM-opslagbeleid (SPBM) voor VMFS- en NFS-datastores
category: virtualisatie
subcategory: VMware vSphere
description: Datastores taggen en via storage policies VM's automatisch op de juiste opslagklasse plaatsen.
kind: procedure
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, SPBM, PowerCLI]
tags: [spbm, storage policy, tag-based placement, datastore, opslagklasse]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Broadcom VMware vSphere-documentatie | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Datastores van VMFS of NFS kennen zelf geen eigenschappen zoals snel of goedkoop. Met tags geef je ze die eigenschap, en met een VM-opslagbeleid (Storage Policy Based Management, SPBM) laat je vCenter alleen datastores voorstellen die bij de wens van de VM passen.

## Opzet

| Onderdeel | Voorbeeld |
| --- | --- |
| Tagcategorie | Opslagklasse (één tag per datastore, geldt voor Datastore) |
| Tags | Snel, Standaard, Archief |
| Beleid | Beleid-Snel eist de tag Snel |

## Stappen met PowerCLI

```powershell change
New-TagCategory -Name "Opslagklasse" -Cardinality Single -EntityType Datastore
New-Tag -Name "Snel" -Category "Opslagklasse"
Get-Datastore -Name "ds-ssd01" | New-TagAssignment -Tag (Get-Tag -Name "Snel" -Category "Opslagklasse")
```

Controleer de toewijzing.

```powershell safe
Get-Datastore | Get-TagAssignment | Select-Object Entity, Tag
```

## Beleid maken in de vSphere Client

1. Ga naar Policies and Profiles, VM Storage Policies en kies Create.
2. Geef het beleid een naam, bijvoorbeeld Beleid-Snel.
3. Kies onder Datastore specific rules de optie Enable tag based placement rules.
4. Kies de categorie Opslagklasse en de tag Snel.
5. Controleer de lijst met compatibele datastores en rond af.

## Beleid toepassen

Kies bij een VM Edit Settings en kies het beleid bij de schijf, of gebruik VM Policies, Edit VM Storage Policies. Bij het aanmaken van een nieuwe VM kies je het beleid in de wizard; vCenter toont alleen datastores die voldoen.

```powershell safe
Get-SpbmStoragePolicy | Select-Object Name, Description
```

> [!WAARSCHUWING] Een tag is een label, geen garantie. Als je een tag op een traag datastore plakt, gelooft vCenter dat. Houd de tags in lijn met de werkelijke hardware.

## Controle achteraf

- De VM staat op de status Compliant bij haar beleid. Zo niet, dan kies je Check VM Storage Policy Compliance.
- Een VM op een niet-passende datastore krijgt de status Non-compliant. Verplaats haar met Storage vMotion naar een datastore met de juiste tag.
- Nieuwe datastores krijgen direct een tag, zodat ze niet buiten de beleidsplaatsing blijven.

---
id: virt-vds-health-check-vlan-mtu
title: vSphere Distributed Switch Health Check: VLAN-, MTU- en teamingfouten opsporen
category: virtualisatie
subcategory: VMware vSphere
description: Inschakelen en interpreteren van de vDS-health check om mismatches met de fysieke switch te vinden.
kind: troubleshooting
platform: VMware vSphere 8
difficulty: gemiddeld
tech: [VMware vSphere, vDS, VLAN]
tags: [health check, distributed switch, mtu, vlan trunk, teaming]
wp: [B1-K2-W2, B1-K3-W2]
status: general
source: Broadcom VMware vSphere-documentatie | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een VM zonder netwerk heeft vaak een simpele oorzaak aan de kant van de fysieke switch: een VLAN dat niet op de trunk staat, een andere MTU of een teaminginstelling die niet overeenkomt. De health check van een vSphere Distributed Switch (vDS) test dit actief en meldt waar het misgaat.

## Wat wordt gecontroleerd

| Controle | Vergelijkt | Vereiste |
| --- | --- | --- |
| VLAN en MTU | VLAN-instellingen en MTU van de vDS met de fysieke switchpoort | Minimaal twee actieve uplinks in de vDS |
| Teaming en failover | Teamingbeleid met de configuratie van de fysieke switch, bijvoorbeeld een port channel bij IP-hash | Minimaal twee uplinks en minimaal twee hosts per vDS |

De check stuurt testframes over de uplinks en kijkt of ze aan de andere kant aankomen.

## Inschakelen

1. Kies in de vSphere Client de distributed switch.
2. Open Configure, Settings, Health check en kies Edit.
3. Zet VLAN and MTU en Teaming and failover op Enabled.
4. Bevestig. De controle herhaalt zich met een vast interval.

## Resultaat lezen

Open Monitor, Health bij de switch en kijk per host en per uplink.

| Status | Betekenis | Vervolgstap |
| --- | --- | --- |
| Pass | Instellingen komen overeen | Geen |
| Warning | Gedeeltelijke afwijking | Vergelijk met de poortconfiguratie op de switch |
| Fail met VLAN | Een VLAN van een port group staat niet op de fysieke trunk | Voeg het VLAN toe op de switchpoort |
| Fail met MTU | De MTU wijkt af | Zet beide kanten op dezelfde waarde, bijvoorbeeld 9000 |

Controleer de fysieke kant. Op een Cisco-switch:

```text safe
show interfaces trunk
show interfaces GigabitEthernet1/0/10 switchport
```

> [!WAARSCHUWING] De health check stuurt extra frames door het netwerk. Sommige beheerders zetten hem alleen aan tijdens een onderzoek. Leg de keuze vast en bespreek het met de netwerkbeheerders.

## Controle achteraf

- Alle uplinks van alle hosts staan op Pass voor VLAN en MTU.
- De teamingcontrole staat op Pass, of de afwijking is bewust vastgelegd.
- Na een wijziging op de switch is de check opnieuw bekeken, niet alleen de VM.

---
id: virt-vds-netflow-ipfix
title: NetFlow (IPFIX) inschakelen op een vSphere Distributed Switch
category: virtualisatie
subcategory: VMware vSphere
description: Een collector instellen en per port group flowdata van VM-verkeer exporteren.
kind: procedure
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, vDS, NetFlow]
tags: [netflow, ipfix, collector, port group, flowdata]
wp: [B1-K2-W1, B1-K3-W2]
status: general
source: Broadcom VMware vSphere-documentatie | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

NetFlow geeft per gesprek (bron, bestemming, poort, hoeveelheid) inzicht in het verkeer van VM's. Zo vind je grote verbruikers of onverwacht verkeer, ook tussen VM's op dezelfde host. Dit artikel richt zich op de instelling en op wat de collector moet kunnen.

## Collector voorbereiden

Je hebt een server nodig die flowdata ontvangt, via UDP. Een voorbeeld met het open-sourcepakket nfdump op Linux:

```bash change admin
mkdir -p /var/nfdump
nfcapd -w -D -l /var/nfdump -p 2055
```

Open de UDP-poort op de firewall van de collector, alleen vanaf het beheerportaal van de vDS of de hosts.

## Instellen op de vDS

1. Kies de distributed switch en ga naar Configure, Settings, NetFlow, Edit.
2. Vul in:

| Veld | Betekenis |
| --- | --- |
| Collector IP address en Port | Adres en UDP-poort, bijvoorbeeld 2055 |
| Switch IP address | Eigen IP-adres voor de vDS zodat de collector hem als één apparaat ziet |
| Active flow export timeout | Hoe lang een lopend gesprek duurt voor een tussenrapport |
| Idle flow export timeout | Wanneer een stil gesprek wordt afgesloten |
| Sampling rate | 0 betekent alle pakketten; hogere waarden meten een deel |
| Process internal flows only | Alleen verkeer tussen VM's op dezelfde host |

3. Bevestig de wijziging.

## Per port group aanzetten

Kies de port group, ga naar Edit Settings, Monitoring en zet NetFlow op Enabled. Alleen verkeer van die port group wordt dan geëxporteerd.

> [!WAARSCHUWING] Flowdata onthult wie met wie praat. Beperk wie de collector kan lezen en bepaal hoe lang je gegevens bewaart.

## Lezen

```bash safe
nfdump -R /var/nfdump -s srcip/bytes -n 10
```

Dit toont de tien bronadressen met het meeste verkeer.

## Controle achteraf

- De collector ontvangt bestanden in /var/nfdump.
- Er is verkeer te zien van VM's op de ingeschakelde port group.
- De sampling rate is bewust gekozen: alles meten belast de host meer dan een deel.
- NetFlow staat uit op port groups waar je geen data nodig hebt.

---
id: virt-vsphere-dpu-distributed-services-engine
title: DPU's in vSphere: Distributed Services Engine in het kort
category: virtualisatie
subcategory: VMware vSphere
description: Wat een DPU of SmartNIC is en welke netwerktaken vSphere ernaar kan verplaatsen.
kind: concept
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, DPU, NSX]
tags: [dpu, smartnic, distributed services engine, offload, nsx]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Broadcom VMware vSphere-documentatie | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Netwerken en beveiliging in een virtuele omgeving kosten CPU-tijd op de host. Een DPU (data processing unit, ook wel SmartNIC) is een netwerkkaart met een eigen processor en geheugen. vSphere Distributed Services Engine gebruikt zo'n kaart om netwerktaken van de hostprocessor over te nemen.

## Hoe het werkt

- De DPU draait een eigen ESXi-instantie, naast de ESXi op de server zelf.
- De netwerkfuncties (de datapath van de virtuele switch) draaien op de DPU in plaats van op de hostprocessor.
- De fysieke poorten van de DPU zijn de uplinks van de host.
- Beheer blijft via vCenter, waar de DPU als onderdeel van de host verschijnt.

## Wat je ermee wint

| Voordeel | Toelichting |
| --- | --- |
| Meer CPU voor VM's | De host besteedt minder tijd aan pakketverwerking |
| Voorspelbaarder netwerkgedrag | Netwerk- en beveiligingstaken lopen op eigen hardware |
| Isolatie | Beheerfuncties staan los van de workload |

## Eisen en beperkingen

- Alleen door VMware gecertificeerde combinaties van server en DPU-kaart. Controleer de compatibiliteitslijst van de leverancier voor jouw serverfabrikant en kaart.
- Je gebruikt een vSphere Distributed Switch. Een standard switch is hiervoor niet geschikt.
- Voor het verplaatsen van netwerk- en beveiligingsfuncties heb je NSX nodig; controleer in de documentatie welke functies in jouw versie worden ondersteund.
- Extra kosten voor kaarten en licenties, en een lastiger onderhoud omdat de DPU een eigen firmware en een eigen ESXi-versie heeft.

## Wanneer is het zinvol?

- Veel verkeer tussen VM's met NSX-beveiliging, waarbij de hostprocessor merkbaar belast wordt.
- Nieuwe hardware, omdat bestaande servers vaak niet te upgraden zijn.
- Niet voor kleine omgevingen: de winst weegt dan zelden op tegen de kosten en complexiteit.

## Controle achteraf

- De serverfabrikant en VMware-compatibiliteitslijst bevestigen de combinatie van server, kaart en firmware.
- In vCenter staat de DPU bij de host en is de status gezond.
- De host gebruikt een vDS, en de firmwareversies van kaart en ESXi staan in je beheerdocumentatie.

---
id: virt-esxi-snmp-agent
title: SNMP-agent configureren op een ESXi-host met esxcli
category: virtualisatie
subcategory: VMware vSphere
description: SNMP v2c of v3 inschakelen, communities of gebruikers instellen en traps naar een monitoringserver sturen.
kind: command
platform: VMware vSphere 8
difficulty: gemiddeld
tech: [VMware vSphere, ESXi, SNMP]
tags: [snmp, esxcli, monitoring, community, traps]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Broadcom VMware vSphere-documentatie | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een monitoringsysteem zoals Zabbix of LibreNMS kan hardware- en hostgegevens van een ESXi-host uitlezen via SNMP. Op ESXi stel je de agent in met esxcli. Meld je aan via SSH of de ESXi Shell.

## Status bekijken

```bash safe
esxcli system snmp get
```

Standaard staat de agent uit.

## SNMP v2c instellen

Een community is in feite een wachtwoord in leesbare tekst. Kies er een die niet raadbaar is.

```bash change admin
esxcli system snmp set --communities <community>
esxcli system snmp set --enable true
```

Traps naar een monitoringserver sturen (poort 162):

```bash change admin
esxcli system snmp set --targets 192.0.2.10@162/<community>
```

Test of de agent een trap verstuurt.

```bash safe
esxcli system snmp test
```

## Firewall

Staat de SNMP-regel niet open, dan komt er geen antwoord.

```bash change admin
esxcli network firewall ruleset set --ruleset-id snmp --enabled true
esxcli network firewall ruleset allowedip add --ruleset-id snmp --ip-address 192.0.2.10
```

Zo kan alleen de monitoringserver vragen stellen. Controleer dat de regel ook echt beperkt met `esxcli network firewall ruleset allowedip list --ruleset-id snmp`.

## SNMP v3

v3 gebruikt gebruikers met authenticatie en versleuteling in plaats van een community. De instelling vraagt om extra parameters (authenticatie, privacy, gebruikers en hashes). Gebruik de officiële Broadcom-documentatie van jouw ESXi-versie voor de exacte opbouw, en geef wachtwoorden nooit leesbaar door in scripts.

## Testen vanaf de monitoringserver

```bash safe
snmpwalk -v2c -c <community> esxi01.lab.local
```

## Controle achteraf

- `esxcli system snmp get` meldt de agent als ingeschakeld en toont de juiste communities of doelen.
- Alleen het IP-adres van de monitoringserver mag op poort 161 verbinden.
- De monitoringserver krijgt waarden binnen en een testtrap komt aan.
- Een community als public of private is niet in gebruik.

---
id: virt-hypervisorhost-energiebeheer-bios-power-policy
title: Energiebeheer op hypervisorhosts: BIOS-profielen, C-states en ESXi-power policy
category: virtualisatie
subcategory: VMware vSphere
description: Afweging tussen prestaties en stroomverbruik met BIOS-instellingen en het ESXi-energiebeleid.
kind: reference
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, ESXi, BIOS]
tags: [power policy, c-states, p-states, bios, energiebeheer]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Broadcom VMware vSphere-documentatie | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een host kan op volle snelheid draaien of stroom besparen door de processor te laten terugschakelen. Die keuze beïnvloedt de vertraging van VM's en je energiekosten. Dit artikel legt uit waar je welke knop vindt.

## Twee lagen

| Laag | Wat het regelt | Waar |
| --- | --- | --- |
| BIOS of UEFI | Of de hardware zelf of het besturingssysteem de energiestanden bepaalt | Serverfirmware |
| ESXi | Het energiebeleid van de hypervisor | vSphere Client of esxcli |

Staat de firmware op een vast prestatieprofiel of op zelfsturing, dan kan ESXi het energiebeleid niet meer beïnvloeden. Kies voor ESXi-sturing de instelling waarmee het besturingssysteem de energiestanden regelt; de naam verschilt per fabrikant (bijvoorbeeld OS Control).

## Begrippen

- P-states: combinaties van kloksnelheid en spanning; lager betekent zuiniger.
- C-states: slaapstanden van een kern. Diepere standen besparen meer, maar het wakker worden kost tijd.
- Turbo: tijdelijk hogere kloksnelheid als er thermische ruimte is.

## ESXi-beleid

| Beleid | Gedrag |
| --- | --- |
| High Performance | Weinig energiebesparing, laagste vertraging |
| Balanced | Standaard; bespaart zonder merkbare prestatiedaling in de meeste gevallen |
| Low Power | Meer besparing, kans op extra vertraging bij pieken |
| Custom | Eigen parameters |

Instellen in de vSphere Client bij de host: Configure, Hardware, Power Management, Edit. Of met esxcli:

```bash safe
esxcli system settings advanced list -o /Power/CpuPolicy
```

```bash change admin
esxcli system settings advanced set -o /Power/CpuPolicy -s "High Performance"
```

## Aanbeveling

- Algemene serverworkloads: Balanced.
- Latencygevoelige workloads (VoIP, trading, database met strakke eisen): High Performance en diepe C-states beperken in de BIOS.
- Testomgevingen en lage belasting: Balanced of Low Power.

Meet voor je iets wijzigt, bijvoorbeeld met esxtop in de energieweergave (toets p).

## Controle achteraf

- Het beleid in de vSphere Client komt overeen met je keuze en de optie is niet grijs.
- Na een wijziging meet je CPU-ready en reactietijd van de gevoelige VM's.
- De keuze staat in je beheerdocument, samen met de BIOS-instelling per servermodel.

---
id: virt-vsphere-instant-clone
title: Instant Clones in vSphere: werking en toepassing
category: virtualisatie
subcategory: VMware vSphere
description: Hoe instant clones geheugen en schijf delen met een bron-VM en waarvoor je ze inzet.
kind: concept
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, vCenter, PowerCLI]
tags: [instant clone, klonen, copy-on-write, vm, snelle uitrol]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Broadcom VMware vSphere-documentatie | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gewone kloon kopieert alle schijven en start daarna een nieuwe VM op. Dat duurt even. Een instant clone maakt vanuit een draaiende VM binnen seconden een nieuwe VM die al in een werkende toestand verkeert.

## Werking

1. De bronmachine (de parent) draait en wordt kort bevroren op een bepaald punt.
2. De nieuwe VM (de child) deelt het geheugen van de parent met copy-on-write: alleen gewijzigde pagina's krijgen eigen geheugen.
3. Voor schijven maakt de child een eigen deltabestand; de basisschijf blijft gedeeld.
4. De child hervat daar waar de parent was. Het gastbesturingssysteem hoeft dus niet te booten.

## Vergelijking

| Eigenschap | Volledige kloon | Instant clone |
| --- | --- | --- |
| Aanmaaktijd | Minuten | Seconden |
| Schijfruimte | Volledig | Alleen wijzigingen |
| Geheugen | Eigen | Gedeeld totdat het wijzigt |
| Onderlinge afhankelijkheid | Geen | Child hangt af van de parent |

## Toepassing

- Virtuele desktops of testmachines die in grote aantallen en kort bestaan, bijvoorbeeld in VDI-omgevingen.
- Snelle testomgevingen waarbij je vooraf een voorbereide, draaiende machine hebt.
- Omgevingen die automatisch worden opgezet door een script of platform.

Het maken gebeurt meestal via de API of via software die dit gebruikt. Met PowerCLI kun je de vSphere-API aanroepen:

```powershell change
$bron = Get-VM -Name "basis-draaiend"
$spec = New-Object VMware.Vim.VirtualMachineInstantCloneSpec
$spec.Name = "kloon-01"
$spec.Location = New-Object VMware.Vim.VirtualMachineRelocateSpec
$bron.ExtensionData.InstantClone_Task($spec)
```

Controleer de vereisten en beperkte apparaten in de documentatie van jouw vSphere-versie voor je dit in productie gebruikt.

## Beperkingen en risico's

- De parent moet blijven draaien en bereikbaar zijn tijdens het aanmaken.
- Child-VM's krijgen dezelfde netwerkidentiteit als de parent tenzij je dit aanpast. Zorg voor een eigen hostnaam en IP-adres om dubbele adressen te voorkomen.
- Sommige apparaten, zoals passthrough, zijn niet geschikt.
- Verwijder een parent niet zolang er children van afhangen.

## Controle achteraf

- De child staat in vCenter, draait en heeft een unieke naam en netwerkidentiteit.
- Het gebruik van schijfruimte per child blijft klein.
- Er staat vast wie de parent beheert en wanneer die opnieuw wordt gemaakt.

---
id: virt-vsphere-memory-tiering-nvme
title: Memory Tiering in vSphere: NVMe als extra geheugenlaag
category: virtualisatie
subcategory: VMware vSphere
description: Concept, eisen en beperkingen van het gebruik van NVMe-apparaten als tweede geheugenlaag op ESXi.
kind: concept
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, ESXi, NVMe]
tags: [memory tiering, nvme, dram, geheugenlaag, capaciteitsplanning]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Broadcom VMware vSphere-documentatie | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Werkgeheugen (DRAM) is duur en zit vol in veel hosts. Memory Tiering laat ESXi een deel van het geheugen op een snel NVMe-apparaat plaatsen. Zo stijgt het beschikbare geheugen per host zonder meer DRAM-modules, en kunnen meer VM's op dezelfde server draaien.

## Concept

| Laag | Medium | Inhoud |
| --- | --- | --- |
| Laag 0 | DRAM | Actief gebruikte pagina's |
| Laag 1 | NVMe-apparaat | Pagina's die zelden worden gebruikt |

ESXi houdt per geheugenpagina bij hoe vaak die wordt gebruikt en verplaatst koude pagina's naar de tragere laag en warme pagina's terug. De VM merkt dit niet en ziet gewoon één grote hoeveelheid geheugen. Dit is iets anders dan swappen, dat een noodmaatregel is bij geheugentekort.

## Eisen

- Een ondersteunde ESXi-versie. Op onderdelen was dit in eerdere versies een preview; controleer de status voor jouw versie.
- Een NVMe-apparaat dat bedoeld is voor veel schrijfacties en dat op de compatibiliteitslijst staat. Een gewone consumenten-SSD is minder geschikt.
- Het apparaat is exclusief voor geheugen en geen datastore.
- De instelling vraagt om een herstart van de host; de exacte stappen staan in de officiële documentatie van jouw versie.

## Afwegingen

| Voordeel | Nadeel |
| --- | --- |
| Meer VM's per host | Hogere vertraging als veel pagina's op NVMe staan |
| Goedkoper dan extra DRAM | NVMe slijt door veel schrijfacties |
| Eenvoudig voor de VM | Niet geschikt voor ieder type workload |

> [!WAARSCHUWING] Gebruik het niet voor geheugengevoelige workloads, zoals in-memory databases of toepassingen met strakke latentie-eisen. Test eerst met een representatieve belasting.

## Capaciteitsplanning

Reken niet door alsof de NVMe-laag even snel is als DRAM. Houd voldoende DRAM over om de werkset van je VM's te dragen, en houd ruimte voor pieken en voor het uitvallen van een host.

## Controle achteraf

- De host meldt dat het NVMe-apparaat als geheugenlaag in gebruik is.
- Het geheugengebruik per VM blijft laag in de actieve werkset; kijk in de prestatiegrafieken van de VM.
- Er is een proef gedaan met de echte workload voordat je de instelling breed uitrolt.
- De slijtage van het NVMe-apparaat staat in je monitoring.
