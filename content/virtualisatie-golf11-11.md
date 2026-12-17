---
id: virt-esxi-pktcap-uw-capture
title: Netwerkverkeer vastleggen op een ESXi-host met pktcap-uw
category: virtualisatie
subcategory: VMware vSphere
description: Leg verkeer vast op vmnic-, vmk- en VM-poorten met pktcap-uw en open het resultaat in Wireshark.
kind: command
platform: VMware ESXi 7.x en 8.x
difficulty: gevorderd
tech: [VMware ESXi, pktcap-uw, Wireshark]
tags: [esxi, pktcap-uw, packet-capture, netwerk, wireshark, troubleshooting]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: Broadcom ESXi-documentatie | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met `pktcap-uw` leg je pakketten vast op de virtuele switch van een ESXi-host. Je ziet daarmee wat een fysieke poort, een VMkernel-adapter of een VM-poort echt verstuurt en ontvangt, zonder iets in de VM zelf te installeren.

## Opdrachten

Open een SSH-sessie naar de host. Schrijf het bestand naar een datastore of naar `/tmp`, niet naar een vol ramdisk.

| Doel | Opdracht |
| --- | --- |
| Uplink vmnic0 | `pktcap-uw --uplink vmnic0 -o /tmp/vmnic0.pcap` |
| VMkernel-adapter vmk0 | `pktcap-uw --vmk vmk0 -o /tmp/vmk0.pcap` |
| Poort van een VM | `pktcap-uw --switchport <poort-id> -o /tmp/vm.pcap` |
| Alleen inkomend verkeer | `--dir 0` toevoegen |
| Alleen uitgaand verkeer | `--dir 1` toevoegen |
| Aantal pakketten beperken | `--count 1000` toevoegen |

Het poort-ID van een VM vind je met:

```bash
net-stats -l
```

De kolom `PortNum` hoort bij de VM-naam. Een voorbeeld met beperking:

```bash
pktcap-uw --switchport 67108876 --dir 0 --count 500 -o /tmp/web01-in.pcap
```

## Stoppen en ophalen

Stop de capture met Ctrl+C. Blijft het proces hangen, zoek het dan op en beëindig het:

```bash
ps | grep pktcap-uw
kill <pid>
```

Haal het bestand op met SCP of de datastore browser en open het in Wireshark.

## Aandachtspunten

- Een capture op een uplink toont verkeer met VLAN-tags; op een VM-poort zie je het verkeer zoals de VM het ziet.
- Zet altijd een tijdslimiet of `--count`, anders loopt de schijf vol.
- Voor alleen een VMkernel-adapter kan ook `tcpdump-uw -i vmk0 -w /tmp/vmk0.pcap` volstaan.
- Capturen kost CPU. Doe dat niet langer dan nodig op een drukke productiehost.
- Verwijder het pcap-bestand na afloop; het kan wachtwoorden en andere gevoelige gegevens bevatten.

## Controle achteraf

1. Controleer met `ls -lh /tmp/*.pcap` dat het bestand een redelijke grootte heeft.
2. Open het bestand in Wireshark en controleer dat de verwachte bron- en doeladressen voorkomen.
3. Controleer met `ps | grep pktcap-uw` dat er geen capture-proces meer draait.
4. Verwijder het bestand met `rm /tmp/vmnic0.pcap` zodra de analyse klaar is.

---
id: virt-vmware-compatibility-guide-hcl
title: De Broadcom Compatibility Guide gebruiken: hardware, drivers en firmware voor ESXi controleren
category: virtualisatie
subcategory: VMware vSphere
description: Zoek op of server, NIC en controller met de juiste driver- en firmwareversie ondersteund zijn voor jouw ESXi-versie.
kind: procedure
platform: VMware ESXi 7.x en 8.x
difficulty: gemiddeld
tech: [VMware ESXi, Broadcom Compatibility Guide]
tags: [hcl, compatibiliteit, firmware, driver, esxi, upgrade]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Broadcom Compatibility Guide | https://compatibilityguide.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor een installatie of upgrade van ESXi controleer je in de Broadcom Compatibility Guide (de voormalige VMware HCL) of je hardware ondersteund is. Een apparaat staat pas goed in de lijst als model, ESXi-versie, driver en firmware alle vier kloppen.

## Gegevens verzamelen op de host

Verzamel eerst wat de host nu draait.

```bash
esxcli hardware platform get
esxcli network nic list
esxcli network nic get -n vmnic0
vmkchdev -l | grep vmnic0
esxcli storage core adapter list
```

| Gegeven | Waar je het vindt |
| --- | --- |
| Servermodel en BIOS | `esxcli hardware platform get` en de BIOS-versie in de beheerinterface |
| NIC-driver en firmwareversie | `esxcli network nic get -n vmnic0` |
| PCI-ID's (VID:DID:SVID:SSID) | `vmkchdev -l` |
| Opslagcontroller en driver | `esxcli storage core adapter list` |

## Opzoeken in de guide

1. Open de Compatibility Guide en kies de categorie: **Systems/Servers** voor het servermodel, **IO Devices** voor NIC's en HBA's.
2. Zoek op het exacte model of op de PCI-ID's uit `vmkchdev`.
3. Kies de doelversie van ESXi.
4. Open de details van het resultaat en lees de kolommen voor de ondersteunde driver en firmware.
5. Vergelijk die waarden met wat de host nu heeft.

## Wat je vergelijkt

- Staat de ESXi-versie die je wilt installeren in de lijst?
- Komt de huidige driver overeen met de vermelde driver, of is een nieuwere driver-VIB nodig?
- Is de firmware gelijk aan of nieuwer dan de vermelde versie? Firmware werk je meestal bij via de serverleverancier.
- Staat er een voetnoot of beperking bij, zoals een vereist leveranciersimage?

## Aandachtspunten

Een server kan ondersteund zijn terwijl een ingebouwde NIC of controller dat niet is. Controleer daarom elk onderdeel apart. Een niet-ondersteund onderdeel kan nog werken, maar je krijgt er geen ondersteuning voor.

## Controle achteraf

1. Leg per host de uitkomst vast: model, ESXi-versie, driver, firmware en status.
2. Controleer na een update of `esxcli network nic get -n vmnic0` de verwachte driver- en firmwareversie toont.
3. Controleer in vSphere Lifecycle Manager of de hardwarecompatibiliteit geen waarschuwingen meer geeft.

---
id: virt-vcsa-service-control-diensten
title: vCenter Server Appliance-diensten controleren en herstarten met service-control
category: virtualisatie
subcategory: VMware vSphere
description: Vraag de status van vCenter-diensten op en herstart losse of alle diensten via de appliance-shell.
kind: command
platform: vCenter Server Appliance 7.x en 8.x
difficulty: gemiddeld
tech: [vCenter Server Appliance, service-control]
tags: [vcsa, vcenter, service-control, vpxd, diensten, troubleshooting]
wp: [B1-K2-W2, B1-K3-W2]
status: general
source: Broadcom vCenter-documentatie | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Als de vSphere Client niet laadt of een functie ontbreekt, is vaak één dienst van vCenter gestopt. Met `service-control` op de appliance bekijk je de status en herstart je alleen wat nodig is.

## Inloggen

Log via SSH of de console in als `root`. Staat de shell op de appliance-shell (`Command>`), start dan een bash-shell:

```bash
shell
```

## Status bekijken

```bash
service-control --status --all
service-control --status vmware-vpxd
```

De uitvoer deelt de diensten in onder `Running` en `Stopped`.

## Diensten starten en stoppen

| Doel | Opdracht |
| --- | --- |
| Eén dienst stoppen | `service-control --stop vmware-vpxd` |
| Eén dienst starten | `service-control --start vmware-vpxd` |
| Alle diensten stoppen | `service-control --stop --all` |
| Alle diensten starten | `service-control --start --all` |

Bekende diensten:

- `vmware-vpxd`: de kern van vCenter.
- `vmware-vpxd-svcs`: ondersteunende vCenter-services.
- `vsphere-ui`: de webinterface van de vSphere Client.
- `vmware-stsd`: de Security Token Service voor aanmelden.

## Werkwijze bij een storing

1. Controleer eerst met `df -h` of een partitie vol is; een volle schijf laat diensten stoppen.
2. Bekijk met `--status --all` welke dienst gestopt is.
3. Start alleen die dienst met `--start`.
4. Lukt dat niet, herstart dan alle diensten met `--stop --all` en daarna `--start --all`.
5. Bekijk de logs onder `/var/log/vmware/` van de betreffende dienst.

> [!WAARSCHUWING] Tijdens het stoppen van vmware-vpxd is beheer via vCenter niet mogelijk. Draaiende VM's blijven doorlopen, maar vMotion en DRS werken niet. Plan een herstart buiten piekuren en maak eerst een back-up of snapshot van de appliance.

## Controle achteraf

1. Draai `service-control --status --all` en controleer dat de verwachte diensten onder `Running` staan.
2. Log in op de vSphere Client en controleer of de inventory en recente taken zichtbaar zijn.
3. Controleer dat alle hosts de status Connected hebben.

---
id: virt-vcsa-partitie-vol-storage-log
title: Volle partities in de vCenter Server Appliance oplossen (/storage/log en /storage/seat)
category: virtualisatie
subcategory: VMware vSphere
description: Diagnose met df en VAMI, en veilige manieren om ruimte vrij te maken of een VCSA-schijf te vergroten.
kind: troubleshooting
platform: vCenter Server Appliance 7.x en 8.x
difficulty: gevorderd
tech: [vCenter Server Appliance, VAMI]
tags: [vcsa, storage-log, seat, schijfruimte, vami, troubleshooting]
wp: [B1-K2-W2, B1-K3-W2]
status: general
source: Broadcom vCenter-documentatie | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De VCSA gebruikt aparte partities voor logs, database en statistieken. Loopt er één vol, dan stoppen diensten of gaat vCenter onbereikbaar. Dit artikel helpt je de volle partitie te vinden en ruimte terug te krijgen.

## Diagnose

Log in als `root`, start `shell` en kijk welke partitie vol zit.

```bash
df -h
du -xsh /storage/log/* 2>/dev/null
```

| Partitie | Inhoud |
| --- | --- |
| `/storage/log` | Logbestanden van alle vCenter-diensten |
| `/storage/seat` | Statistieken, events, alarmen en taken (Stats, Events, Alarms, Tasks) in de database |
| `/storage/db` | De vCenter-database |

Je ziet het gebruik ook in de VAMI op `https://<vcsa>:5480` onder het onderdeel Monitor.

## Ruimte vrijmaken

1. Maak eerst een back-up of snapshot van de appliance.
2. Zoek de grootste logmappen met het `du`-commando hierboven. Een dienst die in een lus fouten wegschrijft, vraagt eerst om een oplossing van de oorzaak.
3. Verlaag voor `/storage/seat` de bewaartermijn. In de vSphere Client open je de vCenter-instellingen en pas je de database retention policy voor taken en events aan.
4. Controleer of er een oude back-up of tijdelijk bestand op de partitie staat.

> [!WAARSCHUWING] Verwijder geen bestanden handmatig uit /storage/db of /storage/seat. Dat kan de database beschadigen. Voor logs onder /storage/log geldt: verwijder alleen oude, gearchiveerde bestanden en nooit actieve logbestanden van draaiende diensten.

## De schijf vergroten

Is opschonen onvoldoende, vergroot dan de virtuele schijf.

1. Verwijder alle snapshots van de VCSA; met snapshot is vergroten niet mogelijk.
2. Pas in de vSphere Client de VM-instellingen aan en vergroot de schijf die bij de partitie hoort.
3. Laat de appliance de ruimte oppakken:

```bash
/usr/lib/applmgmt/support/scripts/autogrow.sh
```

4. Start daarna de diensten met `service-control --start --all` als ze gestopt waren.

## Controle achteraf

1. Draai `df -h` en controleer dat de partitie onder ongeveer 80 procent gebruik zit.
2. Controleer met `service-control --status --all` dat alle diensten draaien.
3. Controleer in de VAMI dat er geen schijfwaarschuwingen meer staan.
4. Plan een alarm op schijfgebruik zodat je het eerder merkt.

---
id: virt-vmware-cloud-foundation-concept
title: VMware Cloud Foundation (VCF): het softwaregedefinieerde datacenter in het kort
category: virtualisatie
subcategory: VMware vSphere
description: Welke componenten VCF bundelt en wat management- en workloaddomeinen zijn.
kind: concept
platform: VMware Cloud Foundation 5.x en 9.x
difficulty: gemiddeld
tech: [VMware Cloud Foundation, vSphere, vSAN, NSX]
tags: [vcf, sddc, sddc-manager, nsx, vsan, workload-domein]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Broadcom VMware Cloud Foundation | https://www.vmware.com/products/cloud-infrastructure/vmware-cloud-foundation | unverified | niet live gecontroleerd (2026-12)
---

## Doel

VMware Cloud Foundation (VCF) is een pakket waarmee je een volledig softwaregedefinieerd datacenter (SDDC) uitrolt en onderhoudt. In plaats van losse producten krijg je één platform met vaste versiecombinaties en gezamenlijke lifecycle.

## Onderdelen

| Onderdeel | Taak |
| --- | --- |
| vSphere (ESXi en vCenter) | Virtualisatie van rekenkracht |
| vSAN | Opslag op de lokale schijven van de hosts |
| NSX | Virtueel netwerk, microsegmentatie en routing |
| SDDC Manager | Uitrol, configuratie en lifecycle van alle onderdelen |
| Operations- en automatiseringstools | Monitoring en zelfbediening; de naam verschilt per versie |

## Domeinen

Een VCF-omgeving is opgedeeld in domeinen.

- **Management domain**: bevat de beheercomponenten, zoals vCenter, NSX Manager en SDDC Manager. Dit domein maak je als eerste en je gebruikt het alleen voor beheer.
- **VI workload domain**: een apart cluster of meerdere clusters voor bedrijfsworkloads, met een eigen vCenter en NSX.

Door te scheiden blijven beheerders en productie los van elkaar en kun je domeinen onafhankelijk bijwerken.

## Lifecycle

SDDC Manager bepaalt welke versies van vSphere, vSAN en NSX samen getest zijn en past updates in een vaste volgorde toe, per domein. Je werkt dus niet meer los met patches per product.

## Wanneer past VCF

- Je wilt een standaard, herhaalbare private cloud met minder handwerk.
- Je hebt genoeg hosts voor een management domain en minstens één workload domain.
- Je accepteert de vaste architectuur en het licentiemodel van de leverancier.

Voor een kleine omgeving met een paar hosts is losse vSphere vaak eenvoudiger. Controleer de actuele minimumeisen en licentievoorwaarden bij Broadcom, want die veranderen per release.

## Controle achteraf

1. Kun je de vier kernonderdelen (vSphere, vSAN, NSX, SDDC Manager) en hun taak benoemen?
2. Kun je uitleggen waarom het management domain apart van workload domains staat?
3. Weet je dat SDDC Manager de updatevolgorde bepaalt?
4. Heb je de actuele hardware- en licentie-eisen bij Broadcom nagelopen voor jouw situatie?

---
id: virt-vsphere-vaai-storage-offload
title: VAAI: storage-offload voor klonen, zeroing en ATS-locking in vSphere
category: virtualisatie
subcategory: VMware vSphere
description: Welke VAAI-primitieven bestaan, wat ze versnellen en hoe je de status per datastore controleert.
kind: reference
platform: VMware ESXi 7.x en 8.x
difficulty: gevorderd
tech: [VMware ESXi, VAAI, VMFS]
tags: [vaai, storage, offload, ats, xcopy, unmap]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Broadcom ESXi-documentatie | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

vStorage APIs for Array Integration (VAAI) laten ESXi zware opslagtaken door de storagearray uitvoeren. De host stuurt een opdracht in plaats van alle data zelf te lezen en te schrijven. Dat bespaart CPU, SAN-verkeer en tijd.

## De primitieven

| Primitief | SCSI-techniek | Effect |
| --- | --- | --- |
| Full copy | XCOPY | Klonen en Storage vMotion gebeuren in de array |
| Block zeroing | WRITE SAME | Snel nullen schrijven bij eager zeroed thick-schijven |
| Hardware assisted locking | ATS | Lock per blok in plaats van per LUN; minder conflicten op drukke datastores |
| Thin provisioning | UNMAP | Vrijgekomen ruimte teruggeven aan de array |

Voor NFS gebruikt ESXi een apart VAAI-NAS-plugin van de leverancier van de storage.

## Status controleren

Per apparaat:

```bash
esxcli storage core device list
esxcli storage core device vaai status get -d <naa-id>
```

Bij `VAAI Status` staat `supported`, `unsupported` of `unknown`. Het tweede commando toont per primitief of ze aan staan (`ATS Status`, `Clone Status`, `Zero Status`, `Delete Status`).

## Algemene instellingen op de host

```bash
esxcli system settings advanced list -o /DataMover/HardwareAcceleratedMove
esxcli system settings advanced list -o /DataMover/HardwareAcceleratedInit
esxcli system settings advanced list -o /VMFS3/HardwareAcceleratedLocking
```

De waarde `1` betekent ingeschakeld. Zet ze alleen uit op advies van de leverancier, bijvoorbeeld tijdens het oplossen van een probleem:

```bash
esxcli system settings advanced set -o /DataMover/HardwareAcceleratedMove -i 0
```

## Aandachtspunten

- Controleer in de Broadcom Compatibility Guide of de array VAAI ondersteunt voor jouw ESXi-versie.
- Een kloon tussen arrays of tussen verschillende blokgroottes valt terug op software-kopiëren.
- Een traag klonen is vaak een teken dat XCOPY niet werkt; kijk eerst naar de status.

## Controle achteraf

1. Controleer met `vaai status get` dat ATS, Clone en Zero op `supported` staan.
2. Controleer dat de drie advanced settings op `1` staan, tenzij je ze bewust uitzette.
3. Kloon een testVM en vergelijk de tijd met een eerdere kloon.

---
id: virt-esxi-vmkfstools-schijfbeheer
title: Virtuele schijven op ESXi beheren met vmkfstools
category: virtualisatie
subcategory: VMware vSphere
description: Maak, kloon, vergroot en converteer VMDK's vanaf de ESXi-shell.
kind: command
platform: VMware ESXi 7.x en 8.x
difficulty: gevorderd
tech: [VMware ESXi, vmkfstools, VMFS]
tags: [vmkfstools, vmdk, thin, thick, esxi, schijf]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: Broadcom ESXi-documentatie | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

`vmkfstools` beheert VMDK-bestanden direct op de ESXi-host. Je gebruikt het als de vSphere Client niet beschikbaar is of voor handelingen die je daar niet vindt, zoals het klonen met een ander schijftype.

## Opdrachten

De paden hieronder zijn voorbeelden. Vervang `ds1` en `vm01` door je eigen datastore en map.

| Doel | Opdracht |
| --- | --- |
| Thin schijf maken | `vmkfstools -c 20G -d thin /vmfs/volumes/ds1/vm01/data.vmdk` |
| Eager zeroed thick maken | `vmkfstools -c 20G -d eagerzeroedthick /vmfs/volumes/ds1/vm01/data.vmdk` |
| Schijf vergroten naar 100 GB | `vmkfstools -X 100G /vmfs/volumes/ds1/vm01/data.vmdk` |
| Thin omzetten naar thick | `vmkfstools -j /vmfs/volumes/ds1/vm01/data.vmdk` |
| Klonen als thin | `vmkfstools -i bron.vmdk doel.vmdk -d thin` |

Bij `-X` geef je de nieuwe totale grootte op, niet de toename.

## Thin naar thick of andersom

Voor een thin schijf die thick moet worden gebruik je `-j` (inflate). Om te veranderen van type kun je ook klonen: met `-i` en een ander `-d` krijgt de kopie het gewenste type. Zo maak je van thick eenvoudig een thin kopie.

```bash
vmkfstools -i /vmfs/volumes/ds1/vm01/vm01.vmdk /vmfs/volumes/ds1/vm01/vm01-thin.vmdk -d thin
```

Hang daarna de nieuwe schijf aan de VM in plaats van de oude.

## Voorwaarden

- Zet de VM uit voordat je een schijf vergroot of omzet.
- Een VM met snapshots kun je niet vergroten; consolideer eerst.
- Controleer eerst of er genoeg ruimte op de datastore is. Een thick-conversie reserveert de volledige grootte.
- Vergroot je een schijf, dan moet je daarna in het gastbesturingssysteem de partitie en het bestandssysteem vergroten.

> [!WAARSCHUWING] Met vmkfstools -U verwijder je een virtuele schijf definitief. Maak vooraf een back-up en controleer het pad nauwkeurig.

## Controle achteraf

1. Controleer de grootte met `ls -lh /vmfs/volumes/ds1/vm01/` en `du -h`.
2. Start de VM en controleer in het gastbesturingssysteem de nieuwe schijfgrootte.
3. Controleer in de vSphere Client dat de schijf het gewenste type heeft (thin of thick).
4. Verwijder de oude schijf pas als de VM goed werkt.

---
id: virt-esxi-tcpip-stacks-vmkernel
title: TCP/IP-stacks op ESXi: default, vMotion en provisioning
category: virtualisatie
subcategory: VMware vSphere
description: Waarom ESXi aparte netwerkstacks heeft en hoe je een eigen gateway per stack instelt.
kind: concept
platform: VMware ESXi 7.x en 8.x
difficulty: gevorderd
tech: [VMware ESXi, VMkernel, esxcli]
tags: [tcpip-stack, vmkernel, gateway, vmotion, provisioning, netstack]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Broadcom ESXi-documentatie | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Elke TCP/IP-stack op ESXi heeft een eigen routingtabel, DNS-configuratie en standaardgateway. Daardoor kan vMotion- of provisioningverkeer over een ander gateway lopen dan beheerverkeer, zonder dat de routes elkaar storen.

## De stacks

| Stack | Gebruik |
| --- | --- |
| `defaultTcpipStack` | Beheer, vSAN, iSCSI, NFS en andere VMkernel-diensten |
| `vmotion` | Alleen vMotion-verkeer |
| `vSphereProvisioning` | Koude migratie, klonen en NFC-verkeer |

Met een eigen stack hoeft een routed vMotion-netwerk geen statische route op de default stack meer te hebben.

## Stacks bekijken en route instellen

```bash
esxcli network ip netstack list
esxcli network ip route ipv4 list -N vmotion
esxcli network ip route ipv4 add -n default -g 10.20.0.1 -N vmotion
```

Hierbij is `-N` de stacknaam en `-g` de gateway. Het netwerk `default` staat voor de standaardroute. Het adres is een voorbeeld; gebruik het gateway van je eigen vMotion-VLAN.

## VMkernel-adapter aan een stack koppelen

De stack kies je bij het aanmaken van de VMkernel-adapter. Achteraf wijzigen kan niet.

```bash
esxcli network ip interface add -i vmk2 -p vMotion-PG -N vmotion
esxcli network ip interface ipv4 set -i vmk2 -I 10.20.0.11 -N 255.255.255.0 -t static
```

Moet een bestaande adapter van stack wisselen, verwijder hem dan en maak hem opnieuw aan. Doe dat nooit op de adapter waarmee je zelf verbonden bent.

## Aandachtspunten

- Diensten zoals beheer of vSAN kun je niet op de vMotion-stack zetten; ze hoort bij de default stack.
- Zet je een adapter op de vMotion-stack, dan staat vMotion voor die adapter automatisch aan en kunnen er geen andere diensten bij.
- Testen doe je met `vmkping -I vmk2 -S vmotion <doeladres>`.

## Controle achteraf

1. Controleer met `esxcli network ip interface list` dat vmk2 de juiste stack (`Netstack Instance`) heeft.
2. Controleer met de routelijst dat de standaardroute van de stack bestaat.
3. Voer `vmkping` uit richting de andere host en een host in een ander subnet.
4. Test een vMotion tussen twee hosts.

---
id: virt-vds-port-binding-static-ephemeral
title: Port binding op distributed port groups: static en ephemeral
category: virtualisatie
subcategory: VMware vSphere
description: Verschil tussen de binding-typen en wanneer ephemeral binding helpt bij herstel zonder vCenter.
kind: concept
platform: vSphere Distributed Switch 7.x en 8.x
difficulty: gevorderd
tech: [vSphere Distributed Switch, vCenter]
tags: [vds, port-binding, static, ephemeral, portgroup, herstel]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Broadcom vSphere-documentatie | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een distributed port group heeft een port binding-instelling die bepaalt wanneer een VM een poort krijgt op de distributed switch. Die keuze bepaalt of je een VM zonder vCenter nog op het netwerk kunt zetten.

## De twee typen

| Eigenschap | Static binding | Ephemeral binding |
| --- | --- | --- |
| Poort wordt toegewezen | Zodra de VM aan de port group wordt gekoppeld | Zodra de VM aanzet of verbindt |
| Beheer zonder vCenter | Niet mogelijk | Mogelijk, rechtstreeks op de ESXi-host |
| Poortstatistieken | Blijven behouden | Gaan verloren bij uitzetten |
| Standaard | Ja | Nee |

Een derde type, dynamic binding, is verouderd en niet meer te gebruiken in recente versies.

## Waarom ephemeral nuttig is

Met static binding kan alleen vCenter een VM aan een port group koppelen. Valt vCenter uit, en draait vCenter zelf op de distributed switch, dan kun je de vCenter-VM niet meer op het netwerk krijgen. Een ephemeral port group lost dit op: je verbindt de VM via de Host Client van de ESXi-host met die port group.

## Aanpak voor herstel

1. Maak vooraf een aparte port group voor beheer, met binding type **Ephemeral - no binding**.
2. Zet de vCenter-VM en eventueel andere beheer-VM's bij voorkeur op die port group, of zorg dat je er in een noodgeval naartoe kunt.
3. Bij een storing: log in op de Host Client van de host waar vCenter draait en wijs de VM-netwerkadapter toe aan de ephemeral port group.
4. Herstel vCenter en zet daarna de VM terug naar de normale port group.

## Aandachtspunten

- Gebruik ephemeral binding spaarzaam; het is bedoeld voor beheer en herstel, niet voor alle workloads.
- Er is geen vaste poortreservering, dus de statistieken zijn beperkt.
- Wijzig de binding alleen in de port group-instellingen; bij bestaande VM's kan dat een korte onderbreking geven.

## Controle achteraf

1. Controleer in de port group-instellingen dat het binding type op ephemeral staat.
2. Test in de Host Client dat je een VM aan de port group kunt koppelen terwijl vCenter uit staat (in een testomgeving).
3. Documenteer waar de ephemeral port group voor dient en wie hem mag gebruiken.

---
id: virt-esxi-vm-registreren-datastore-browser
title: Een VM registreren en uit de inventory halen via de datastore browser
category: virtualisatie
subcategory: VMware vSphere
description: Voeg een bestaande .vmx-map opnieuw toe aan de inventory en begrijp het verschil tussen unregister en delete.
kind: procedure
platform: VMware ESXi en vCenter 7.x en 8.x
difficulty: gemiddeld
tech: [VMware ESXi, vCenter, vim-cmd]
tags: [register, unregister, vmx, datastore, inventory, vm]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: Broadcom vSphere-documentatie | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een VM bestaat op de datastore als een map met onder meer een `.vmx`-bestand en `.vmdk`-schijven. De inventory is alleen de lijst die vCenter of de host bijhoudt. Je kunt een VM dus uit de inventory halen zonder bestanden te verwijderen, en een bestaande map opnieuw registreren.

## Registreren in de vSphere Client

1. Open **Storage**, kies de datastore en open **Files**.
2. Blader naar de VM-map en selecteer het `.vmx`-bestand.
3. Kies **Register VM** en volg de wizard: naam, locatie in de inventory en host of cluster.
4. Start de VM. Bij de vraag of je de VM hebt verplaatst of gekopieerd kies je:
   - **I moved it**: dezelfde VM, dezelfde UUID en MAC-adres.
   - **I copied it**: een nieuwe VM met nieuw UUID en nieuw MAC-adres.

## Registreren vanaf de ESXi-shell

```bash
vim-cmd vmsvc/getallvms
vim-cmd solo/registervm /vmfs/volumes/ds1/vm01/vm01.vmx
```

Het eerste commando toont alle geregistreerde VM's met hun ID. Het tweede registreert de map die je opgeeft.

## Unregister of delete

| Actie in de client | Wat gebeurt er |
| --- | --- |
| Remove from Inventory | De VM verdwijnt uit de inventory; de bestanden blijven op de datastore |
| Delete from Disk | De VM en alle bestanden worden van de datastore verwijderd |

Vanaf de shell haal je een VM uit de inventory met:

```bash
vim-cmd vmsvc/unregister <vmid>
```

> [!WAARSCHUWING] Delete from Disk is niet terug te draaien. Kies bij twijfel Remove from Inventory en controleer eerst de naam van de VM.

## Wanneer gebruik je dit

- Na het herstellen van VM-bestanden uit een back-up.
- Wanneer een VM als inaccessible of orphaned staat.
- Na het verplaatsen van VM's naar een andere host, bijvoorbeeld bij een host zonder vCenter.

## Controle achteraf

1. Controleer in de inventory dat de VM met de juiste naam en host verschijnt.
2. Controleer met `vim-cmd vmsvc/getallvms` dat de VM geregistreerd is.
3. Controleer na het starten dat het netwerk en de schijven verbonden zijn en het MAC-adres klopt.
4. Controleer bij Remove from Inventory dat de bestanden nog op de datastore staan.
