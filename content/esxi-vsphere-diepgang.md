---
id: esxi-architectuur-vmkernel-hostd-vpxa
title: ESXi- en vCenter-architectuur: VMkernel, hostd, vpxa en vpxd
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Hoe ESXi, vCenter en hun agents samenwerken, zodat je bij een storing weet welk onderdeel je moet controleren of herstarten.
kind: concept
platform: VMware ESXi 7.0 en 8.0, vCenter Server 7.0 en 8.0
version: ESXi 7.0 en 8.0; vCenter Server Appliance 7.0 en 8.0 (Windows-vCenter bestaat vanaf 7.0 niet meer)
difficulty: gemiddeld
tech: [VMware, ESXi, vCenter, vSphere]
tags: [esxi, vcenter, vmkernel, hostd, vpxa, vpxd, fdm, vobd, vmx, vmm, hypervisor, architectuur, architecture, host agent, management agents, vcsa, vsphere, userworld, bare-metal, type 1]
wp: [B1-K2-W1, B1-K2-W2]
related: [vsphere-concepten-esxi-vcenter, esxi-cli-esxcli-vim-cmd, esxi-logbestanden-log-bundle-syslog]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je leert welke onderdelen een vSphere-omgeving vormen en welk logbestand of welke dienst bij welk symptoom hoort. Dat is de basis voor elk troubleshootingpad in deze reeks.

## Wanneer gebruik je dit?

- Een host staat in vCenter als "Not Responding" of "Disconnected", maar de VM's draaien nog.
- Je moet beslissen of je een beheer-agent herstart of de hele host.
- Je wilt in een gesprek met een collega of leverancier de juiste termen gebruiken.

## De lagen

ESXi is een bare-metal hypervisor: het draait direct op de hardware, zonder algemeen besturingssysteem eronder. ESXi bestaat uit de **VMkernel** en een aantal processen die erbovenop draaien (zogenaamde userworlds).

| Onderdeel | Waar | Taak |
|---|---|---|
| VMkernel | ESXi | Kernel: CPU-scheduler, geheugenbeheer, storage-stack, netwerkstack, drivers |
| hostd | ESXi | Host-agent: beheert VM-levenscyclus, inventaris en is het API-eindpunt van de host |
| vpxa | ESXi | vCenter-agent: tolk tussen vpxd (vCenter) en hostd |
| fdm | ESXi | vSphere HA-agent (Fault Domain Manager) |
| vobd | ESXi | Legt VMkernel-observaties (VOB) vast, zoals link-down of storagepaden |
| VMX-proces | ESXi | Een proces per draaiende VM; verzorgt devices en I/O richting de VMkernel |
| vpxd | vCenter | Hoofdservice van vCenter: inventaris, taken, DRS, rechten |
| vSphere Client | vCenter | Webinterface (HTML5) bovenop de vCenter-API |
| SSO (Security Token Service) | vCenter | Authenticatie en identiteitsbronnen |
| Database | vCenter | In de appliance is dit een ingebouwde PostgreSQL-database |

## Hoe een opdracht stroomt

1. Je start een VM in de vSphere Client.
2. De client stuurt de opdracht naar vpxd.
3. vpxd stuurt de opdracht naar vpxa op de doelhost.
4. vpxa geeft hem door aan hostd.
5. hostd start een VMX-proces; de VMkernel geeft CPU, geheugen en schijf.

Verbind je direct met de **ESXi Host Client** (`https://<host>/ui`), dan praat je alleen met hostd en is vCenter niet betrokken.

## Wat betekent een storing?

| Symptoom | Meest waarschijnlijke laag | Eerste controle |
|---|---|---|
| Host "Not Responding" in vCenter, VM's werken | vpxa, hostd of beheer-netwerk | Host Client bereikbaar? Zo ja: beheer-agents |
| Host Client ook onbereikbaar, VM's draaien | hostd of beheer-netwerk | DCUI: Test Management Network |
| Host en VM's weg | Hardware, PSOD of stroom | Console/iLO/iDRAC |
| Taak blijft hangen in vCenter | vpxd of hostd | Taakdetails, vpxd- en hostd-log |
| Alle hosts in vCenter weg, VM's werken | vCenter zelf | Status vCenter-appliance |

> [!INFO] VM's blijven draaien als hostd, vpxa of vCenter uitvalt. De VMX-processen en de VMkernel draaien zelfstandig. Wat je dan mist is beheer, niet de VM-werking.

## Controle op de host

```bash safe
esxcli system version get
```

```text output
   Product: VMware ESXi
   Version: 8.0.2
   Build: Releasebuild-<buildnummer>
   Update: 2
   Patch: 0
```

> [!INFO] De uitvoer hierboven is een illustratief voorbeeld; versie en buildnummer verschillen per host.

## Veelvoorkomende fouten

- **Beheer-agent herstarten terwijl het probleem in het netwerk zit.** Controleer eerst of de host pingbaar is.
- **Denken dat een herstart van hostd VM's stopt.** Dat gebeurt niet; wel kan de host kort uit vCenter verdwijnen.
- **vCenter verwarren met de hypervisor.** vCenter is een beheerlaag; zonder vCenter werkt ESXi gewoon door.

## Controle achteraf

- Host staat in vCenter weer op "Connected".
- `esxcli system version get` toont de verwachte versie.
- De logbestanden in `/var/log/hostd.log` en `/var/log/vpxa.log` tonen geen herhalende fouten meer (zie het artikel over logbestanden).

## Waarschuwingen

> [!WAARSCHUWING] Controleer productversies en ondersteunde combinaties altijd in de actuele Broadcom-documentatie. Deze tekst is niet live tegen die documentatie gecontroleerd.

---
id: esxi-installatie-systeemeisen-checklist
title: ESXi installeren: systeemeisen, BIOS-instellingen en installatiestappen
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Checklist voor een veilige ESXi-installatie: hardwarecompatibiliteit, BIOS, installatiemedia, schijfkeuze en eerste configuratie.
kind: procedure
platform: VMware ESXi 7.0 en 8.0
version: ESXi 7.0 en 8.0; exacte minimumeisen per versie en update controleren in de Broadcom-documentatie
difficulty: gemiddeld
tech: [VMware, ESXi, vSphere]
tags: [esxi, installatie, installation, systeemeisen, system requirements, bios, uefi, vt-x, amd-v, nx, hcl, compatibility guide, boot media, iso, root wachtwoord, install]
wp: [B1-K2-W1, B1-K1-W3]
related: [esxi-dcui-host-client-beheernetwerk, esxi-architectuur-vmkernel-hostd-vpxa, vsphere-upgrade-volgorde-patchplanning]
status: unverified
source: VMware ESXi Installation and Setup (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Een ESXi-host installeren zonder verrassingen: de hardware wordt ondersteund, de BIOS staat goed en je kiest bewust de installatieschijf.

## Wanneer gebruik je dit?

- Je bouwt een nieuwe host of een testserver.
- Je installeert ESXi opnieuw na een hardwarewissel.
- Je wilt controleren of oude hardware nog geschikt is voor ESXi 7.0 of 8.0.

## Voorbereiding

1. **Compatibiliteit.** Zoek je server, de storagecontroller en de netwerkkaarten op in de Broadcom Compatibility Guide. ESXi 7.0 en 8.0 ondersteunen minder oude CPU's en drivers dan eerdere versies.
2. **CPU en BIOS.** Zet virtualisatie-ondersteuning aan (Intel VT-x of AMD-V) en de NX/XD-bit. Kies bij voorkeur UEFI-boot.
3. **Firmware.** Werk BIOS, storagecontroller- en NIC-firmware bij naar een versie die de leverancier voor deze ESXi-release noemt.
4. **Installatiemedia.** Gebruik de ISO van de leverancier (bijvoorbeeld een OEM-image met extra drivers) als de hardware dat vereist. Controleer de checksum van de ISO.
5. **Boot- en OSData-schijf.** Gebruik een betrouwbare bootschijf. Bij ESXi 7.0 en 8.0 bestaat er naast de bootbank ook een OSData-partitie voor logs en configuratie; USB- en SD-kaarten als enige medium worden afgeraden en zijn in 8.0 sterk ontmoedigd.
6. **Netwerkplan.** Leg vooraf vast: hostnaam, IP-adres, subnet, gateway, DNS en eventueel VLAN-ID voor het beheer-netwerk.

> [!VERIFIEER] Minimale CPU-kernen, RAM (ESXi 7.0 en 8.0 verschillen) en minimale bootschijfgrootte staan in de systeemeisen van de betreffende release. Controleer die in de Broadcom-documentatie; hier zijn geen exacte getallen vastgelegd.

## Installatie in stappen

1. Boot van de ISO of het USB-medium en kies de standaard installer.
2. Accepteer de licentievoorwaarden (F11) en kies de doelschijf.
3. Bevat de schijf al een VMFS-datastore, dan vraagt de installer wat te doen: upgraden of installeren met behoud van VMFS, of installeren en VMFS overschrijven. Lees dit scherm zorgvuldig.
4. Kies het toetsenbordtype en stel het root-wachtwoord in.
5. Bevestig met F11. De schijf wordt daadwerkelijk overschreven.
6. Verwijder na afloop het installatiemedium en herstart. De host toont het DCUI-scherm.

> [!GEVAAR] De installer partitioneert de gekozen schijf. Kies je de verkeerde schijf (bijvoorbeeld een LUN met VM's), dan raak je data kwijt. Koppel bij twijfel SAN-LUN's los voor de installatie.

## Eerste configuratie

- Configureer het beheer-netwerk via de DCUI (zie het artikel over DCUI en Host Client).
- Zet NTP aan en controleer de tijd.
- Voeg de host toe aan vCenter of beheer hem via de Host Client.

## Controle achteraf

```bash safe
esxcli system version get
esxcli network nic list
esxcli storage core device list
```

- De versie komt overeen met de bedoelde release.
- Alle verwachte netwerkkaarten staan op "Up" met de juiste snelheid.
- De verwachte schijven en LUN's zijn zichtbaar.

## Veelvoorkomende fouten

- **Geen netwerkkaart gevonden:** de NIC-driver zit niet in de standaard-ISO; gebruik de OEM-ISO of een custom image.
- **Installer ziet de RAID-controller niet:** de controller wordt niet ondersteund of mist een driver.
- **Virtualisatie niet beschikbaar:** VT-x/AMD-V staat uit in de BIOS.
- **Verkeerde schijf gekozen:** zie de waarschuwing hierboven.

---
id: esxi-dcui-host-client-beheernetwerk
title: ESXi DCUI en Host Client: beheer-netwerk instellen en herstellen
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Werken met de Direct Console User Interface en de ESXi Host Client: beheer-netwerk configureren, testen en herstellen.
kind: procedure
platform: VMware ESXi 7.0 en 8.0
version: ESXi 7.0 en 8.0; menunamen kunnen per update licht verschillen
difficulty: gemiddeld
tech: [VMware, ESXi, DCUI]
tags: [esxi, dcui, host client, beheer-netwerk, management network, vmk0, vlan, dns, test management network, restart management agents, lockdown, console, ilo, idrac, reset system configuration]
wp: [B1-K2-W1, B1-K2-W2]
related: [esxi-installatie-systeemeisen-checklist, vsphere-vlan-modi-vmkernel-adapters-diensten, vsphere-troubleshoot-host-disconnected, esxi-ssh-shell-inschakelen-risicos]
status: unverified
source: VMware ESXi Installation and Setup (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

De **DCUI** is het tekstscherm op de console van de host. De **Host Client** is de webinterface van de host zelf. Samen zijn ze je vangnet als vCenter of het netwerk niet werkt.

## Wanneer gebruik je dit?

- Eerste netwerkinstelling na de installatie.
- De host is niet meer bereikbaar na een netwerkwijziging.
- vCenter is uitgevallen en je moet direct op een host werken.

## DCUI-menu (F2: Customize System/View Logs)

| Menu-item | Gebruik |
|---|---|
| Configure Password | Root-wachtwoord wijzigen |
| Configure Lockdown Mode | Lockdown-modus aan of uit |
| Configure Management Network | Netwerkkaart, VLAN, IPv4/IPv6, DNS, hostnaam |
| Restart Management Network | Beheer-netwerk opnieuw opstarten |
| Test Management Network | Ping naar gateway en DNS, naamsresolutie |
| Network Restore Options | Netwerkinstellingen terugzetten |
| Troubleshooting Options | ESXi Shell en SSH aan/uit, time-outs, Restart Management Agents |
| View System Logs | Logs bekijken |
| Reset System Configuration | Fabrieksinstellingen van de host |

## Beheer-netwerk instellen

1. Open de DCUI en druk op F2.
2. Kies **Configure Management Network** en daarna **Network Adapters**; selecteer de juiste fysieke poort (bij een tweede adapter krijg je failover).
3. Stel onder **VLAN (optional)** een VLAN-ID in als de switchpoort een trunk is. Laat leeg bij een access-poort.
4. Stel bij **IPv4 Configuration** een statisch adres, subnet en gateway in.
5. Stel bij **DNS Configuration** DNS-servers en de hostnaam in.
6. Bevestig, kies Restart Management Network en voer daarna **Test Management Network** uit.

> [!WAARSCHUWING] Een foute VLAN-ID of verkeerde adapter zet je buiten de host. Zorg dat je de console (iLO, iDRAC of vergelijkbaar) hebt voordat je het beheer-netwerk wijzigt.

## Host Client

- Adres: `https://<host-ip-of-fqdn>/ui`
- Aanmelden met `root` of een lokale beheerder.
- Hier beheer je VM's, datastores, netwerk en services van deze ene host, ook zonder vCenter.

## Controle vanuit de shell

```bash safe
esxcli network ip interface list
esxcli network nic list
```

```text output
vmk0
   Name: vmk0
   MAC Address: 00:50:56:xx:xx:xx
   Enabled: true
   Portset: vSwitch0
   Portgroup: Management Network
   ...
```

> [!INFO] Illustratieve uitvoer, ingekort. Het beheer-netwerk heeft standaard de vmkernel-adapter `vmk0` op de portgroup "Management Network".

## Beheer-agents herstarten

Via **Troubleshooting Options > Restart Management Agents** herstart je hostd en vpxa zonder de VM's te stoppen. Gebruik dit als een host in vCenter niet reageert maar de netwerkverbinding in orde is.

> [!GEVAAR] Gebruik **Reset System Configuration** alleen als laatste redmiddel. De configuratie van de host (netwerk, VM-registraties, wachtwoorden) wordt teruggezet. De datastores blijven bestaan, maar VM's moeten opnieuw worden geregistreerd.

## Veelvoorkomende fouten

- **Test Management Network mislukt op DNS:** DNS-server onjuist of firewall blokkeert.
- **Host onbereikbaar na VLAN-wijziging:** VLAN-ID komt niet overeen met de switchpoort; zet hem via de console terug.
- **Host Client geeft certificaatwaarschuwing:** de host gebruikt standaard een zelfondertekend certificaat; dit is normaal totdat je een eigen certificaat installeert.

## Controle achteraf

- `Test Management Network` geeft OK voor gateway en DNS.
- Host Client en (indien van toepassing) vCenter bereiken de host.

---
id: esxi-disk-provisioning-thin-thick-lazy-eager
title: Virtuele schijfformaten in vSphere: thin, thick lazy zeroed en thick eager zeroed
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Vergelijk de drie provisioning-formaten van een virtuele schijf op een VMFS-datastore en kies het juiste formaat per workload.
kind: concept
platform: VMware ESXi 7.0 en 8.0, vCenter Server 7.0 en 8.0
version: ESXi 7.0 en 8.0; gedrag op vSAN en NFS wijkt af en moet per versie worden gecontroleerd
difficulty: gemiddeld
tech: [VMware, ESXi, vSphere, VMFS]
tags: [thin provisioning, thick provisioning, lazy zeroed, eager zeroed, vmdk, vmfs, datastore, opslag, storage, schijfformaat, disk format, eagerzeroedthick, zeroedthick]
wp: [B1-K2-W1, P2-K1-W1]
related: [esxi-datastores-vmfs-nfs, vsphere-vmfs-capaciteit-thin-provisioning, vsphere-concepten-esxi-vcenter]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je leert wat het verschil is tussen de drie schijfformaten bij het maken van een virtuele schijf en welke gevolgen dat heeft voor ruimte, prestaties en risico.

## Wanneer gebruik je dit?

- Je maakt een nieuwe VM of extra schijf en moet het formaat kiezen.
- Een datastore loopt vol terwijl VM's weinig data bevatten.
- Een leverancier vraagt om eager zeroed thick, bijvoorbeeld voor clustering of Fault Tolerance.

## De drie formaten

| Formaat | Ruimte op datastore | Nullen schrijven | Typisch gebruik |
|---|---|---|---|
| Thin | Groeit mee met de gegevens | Bij eerste schrijfactie per blok | Algemene VM's, labs, ruimtebesparing |
| Thick provision lazy zeroed | Volledige grootte direct gereserveerd | Bij eerste schrijfactie per blok | Standaard thick-keuze |
| Thick provision eager zeroed | Volledige grootte direct gereserveerd | Alles nul gemaakt bij aanmaken | Workloads zonder eerste-schrijfvertraging; Fault Tolerance |

Thin gebruikt eerst weinig ruimte, maar de som van alle maximale schijfgroottes mag boven de datastore-capaciteit uitkomen. Dat heet overcommit van opslag.

> [!LET OP] Bij thin provisioning kan een datastore vollopen terwijl elke VM nog binnen zijn eigen grootte blijft. VM's kunnen dan pauzeren of schrijffouten krijgen. Bewaak de vrije ruimte met alarmen.

## Formaat controleren in PowerCLI

```powershell safe
Get-VM -Name "app01" | Get-HardDisk | Select-Object Name, CapacityGB, StorageFormat, Filename
```

```text output
Name         CapacityGB StorageFormat Filename
----         ---------- ------------- --------
Hard disk 1          60 Thin          [DS01] app01/app01.vmdk
```

> [!INFO] Illustratieve uitvoer met voorbeeldwaarden.

## Nieuwe schijf met bepaald formaat

```powershell change
New-HardDisk -VM "app01" -CapacityGB 100 -StorageFormat EagerZeroedThick -Datastore "DS01"
```

Parameters: `-StorageFormat` accepteert onder meer `Thin`, `Thick` en `EagerZeroedThick`. `-Datastore` bepaalt waar het bestand komt.

Een eager zeroed schijf van 100 GB schrijft 100 GB aan nullen vooraf. Op trage opslag duurt dat merkbaar langer dan een thin schijf maken.

## Formaat achteraf wijzigen

Bij Storage vMotion kun je in de vSphere Client een ander schijfformaat kiezen voor de doel-datastore (zie het artikel over vMotion en Storage vMotion).

> [!VERIFIEER] Welke formaatwijzigingen zonder migratie mogelijk zijn, verschilt per versie en datastoretype. Controleer dit in de Broadcom-documentatie.

## Veelvoorkomende fouten

- **Alles thin zetten zonder alarmen.** De datastore loopt onverwacht vol.
- **Alles eager zeroed zetten.** Verspilt ruimte en maakt het aanmaken traag.
- **Denken dat een thin schijf krimpt als je bestanden verwijdert.** Verwijderen in de gast geeft ruimte niet automatisch terug aan de datastore.

## Controle achteraf

- `StorageFormat` toont het bedoelde formaat.
- Vrije ruimte op de datastore past bij het gekozen formaat.
- Er staat een alarm op datastoregebruik.

## Waarschuwingen

> [!WAARSCHUWING] Productversies en ondersteunde functies wijzigen. Controleer in de actuele Broadcom-documentatie; deze tekst is niet live gecontroleerd.

---
id: esxi-nic-teaming-failover-beleid
title: NIC-teaming en failover-beleid op een vSphere standard switch
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Uitleg van de load-balancing-opties, failover-detectie en actieve/stand-by-uplinks, met controle via esxcli.
kind: concept
platform: VMware ESXi 7.0 en 8.0
version: ESXi 7.0 en 8.0; beleidsopties vergelijkbaar, controleer details per versie
difficulty: gevorderd
tech: [VMware, ESXi, vSphere, netwerk]
tags: [nic teaming, failover, uplink, vmnic, load balancing, route based on originating virtual port, ip hash, lacp, active standby, vswitch, portgroup, link status, beacon probing, netwerk beleid]
wp: [B1-K2-W1, B1-K1-W3]
related: [vsphere-netwerk-vswitch-portgroup, vsphere-vlan-modi-vmkernel-adapters-diensten, vsphere-distributed-switch-host-migratie]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je begrijpt hoe een vSwitch verkeer over meerdere fysieke netwerkkaarten (vmnic's) verdeelt en wat er gebeurt als een uplink uitvalt.

## Wanneer gebruik je dit?

- Je koppelt twee of meer fysieke poorten aan een vSwitch voor redundantie.
- Een VM of vmkernel-poort verliest kort verbinding bij een kabel- of switchstoring.
- Je moet de fysieke switchconfiguratie afstemmen op het teamingbeleid.

## Onderdelen van het beleid

| Instelling | Betekenis |
|---|---|
| Load balancing | Hoe verkeer over actieve uplinks wordt verdeeld |
| Network failure detection | Detectie via alleen linkstatus of ook beacon probing |
| Notify switches | Of de fysieke switch een melding krijgt na failover |
| Failback | Of verkeer terugkeert naar de oorspronkelijke uplink na herstel |
| Failover order | Actieve uplinks, stand-by-uplinks en ongebruikte uplinks |

## Load-balancing-opties op een standard switch

- **Route based on originating virtual port:** elke virtuele poort wordt aan een uplink gekoppeld. Geen speciale switchconfiguratie nodig. Meestal de standaard.
- **Route based on source MAC hash:** koppeling op basis van het MAC-adres van de verzender.
- **Route based on IP hash:** verdeelt per combinatie van bron- en doel-IP. Vereist op de fysieke switch een statische EtherChannel.
- **Use explicit failover order:** altijd de eerste actieve uplink; geen verdeling.

> [!LET OP] Bij IP hash moeten alle uplinks aan dezelfde aggregatie op de fysieke switch hangen. Een mismatch geeft haperende of verdwijnende verbinding. LACP is een functie van de distributed switch.

## Huidig beleid bekijken

```bash safe
esxcli network vswitch standard policy failover get -v vSwitch0
```

```text output
   Load Balancing: srcport
   Network Failure Detection: link
   Notify Switches: true
   Failback: true
   Active Adapters: vmnic0, vmnic1
   Standby Adapters:
   Unused Adapters:
```

> [!INFO] Illustratieve uitvoer met voorbeeldwaarden; `srcport` hoort bij route based on originating virtual port.

## Fysieke adapters controleren

```bash safe
esxcli network nic list
```

Dit toont per vmnic status, snelheid, duplex en driver. Een vmnic met link `Down` is geen bruikbare uplink.

## Ontwerpadvies

1. Verbind uplinks met twee verschillende fysieke switches voor redundantie.
2. Houd beheer, vMotion en VM-verkeer logisch gescheiden met VLAN's.
3. Test een uplinkuitval in een onderhoudsvenster.

## Veelvoorkomende fouten

- **IP hash zonder EtherChannel op de switch:** verkeer valt weg.
- **Beide uplinks op dezelfde fysieke switch:** die switch is een single point of failure.
- **Portgroup-beleid vergeten:** een portgroup kan het beleid van de vSwitch overschrijven.

## Controle achteraf

- `esxcli network nic list` toont alle bedoelde uplinks als `Up`.
- Een continue ping naar een VM verliest hooguit enkele pakketten bij het loskoppelen van een uplink.
- Het portgroup-beleid komt overeen met het ontwerp.

## Waarschuwingen

> [!WAARSCHUWING] Wijzig teamingbeleid op een beheer-vmkernel-poort nooit zonder toegang tot de console. Een fout kan de host onbereikbaar maken.

---
id: vsphere-vmotion-storage-vmotion-concept
title: vMotion en Storage vMotion: werking, eisen en uitvoeren
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Wat vMotion en Storage vMotion doen, welke eisen gelden en hoe je een migratie veilig start en controleert.
kind: procedure
platform: VMware vSphere 7.0 en 8.0 (vCenter Server en ESXi)
version: vSphere 7.0 en 8.0; ondersteunde combinaties en licentie-eisen controleren in de Broadcom-documentatie
difficulty: gemiddeld
tech: [VMware, vSphere, vMotion, PowerCLI]
tags: [vmotion, storage vmotion, live migration, migratie, svmotion, cpu compatibiliteit, evc, vmkernel, shared storage, move-vm, hot migration, cold migration]
wp: [B1-K2-W1, B1-K2-W2]
related: [vsphere-vmotion-netwerk-diagnose, vsphere-evc-cpu-compatibiliteit, esxi-disk-provisioning-thin-thick-lazy-eager]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je verplaatst een draaiende VM tussen hosts (vMotion) of tussen datastores (Storage vMotion) zonder uitval, en je weet waar het misgaat als dat niet lukt.

## Wanneer gebruik je dit?

- Een host moet in onderhoud en de VM's moeten blijven draaien.
- Een datastore is bijna vol of wordt vervangen.
- Je verdeelt belasting handmatig over hosts.

## Begrippen

| Begrip | Wat verplaatst er | VM blijft aan |
|---|---|---|
| vMotion | Rekenkracht (geheugen en uitvoerstatus) naar een andere host | Ja |
| Storage vMotion | De bestanden van de VM naar een andere datastore | Ja |
| Gecombineerd | Zowel host als datastore | Ja, in ondersteunde configuraties |
| Cold migration | VM staat uit tijdens verplaatsen | Nee |

## Eisen voor vMotion

- Beide hosts worden beheerd door dezelfde vCenter Server (voor migratie tussen vCenters bestaan aparte functies).
- Een vmkernel-adapter met de dienst vMotion op beide hosts, onderling bereikbaar.
- Compatibele CPU-functies of een EVC-modus op het cluster.
- Het doelnetwerk (portgroup) bestaat op de doelhost, of je kiest een ander netwerk.
- Voldoende vrije resources op de doelhost.
- Geen gekoppeld apparaat dat migratie blokkeert, zoals een lokale ISO die niet bereikbaar is.

## Uitvoeren in de vSphere Client

1. Rechtsklik op de VM en kies Migrate.
2. Kies het type: alleen rekenresource, alleen opslag, of beide.
3. Kies doelhost en eventueel doelnetwerk en datastore.
4. Controleer de samenvatting en bevestig.

## Uitvoeren met PowerCLI

```powershell change
Move-VM -VM "app01" -Destination (Get-VMHost "esx02.lab.local")
```

```powershell change
Move-VM -VM "app01" -Datastore (Get-Datastore "DS02")
```

De eerste regel verplaatst de VM naar een andere host, de tweede naar een andere datastore. Parameters: `-VM` is de VM, `-Destination` de doelhost, `-Datastore` de doeldatastore.

> [!TIP] Voeg `-WhatIf` toe om te zien wat het commando zou doen zonder uit te voeren.

```text output
Name   PowerState Num CPUs MemoryGB
----   ---------- -------- --------
app01  PoweredOn  2        8.000
```

> [!INFO] Illustratieve uitvoer; Move-VM geeft het VM-object terug.

## Veelvoorkomende fouten

- **Migratie faalt op een vast percentage:** vaak een netwerk- of vmkernel-probleem tussen de hosts (zie het artikel over vMotion-diagnose).
- **CPU-incompatibiliteit:** hosts van verschillende CPU-generaties zonder EVC.
- **Doelportgroup ontbreekt:** de VM verliest netwerk of de wizard waarschuwt hiervoor.
- **Storage vMotion bij weinig vrije ruimte:** de doeldatastore moet de volledige schijfgrootte kunnen bevatten.

## Controle achteraf

- De VM draait op de doelhost of -datastore.
- De VM is bereikbaar en heeft netwerk.
- Er blijven geen verweesde bestanden achter op de bron-datastore.

## Waarschuwingen

> [!WAARSCHUWING] Een migratie is meestal veilig, maar niet risicoloos. Voer geen massale migraties uit tijdens drukte en test eerst met een niet-kritieke VM.

---
id: vsphere-drs-automatiseringsniveaus-werking
title: vSphere DRS: werking, automatiseringsniveaus en migratiedrempel
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Hoe DRS plaatsingen en vMotion-aanbevelingen bepaalt en wat de automatiseringsniveaus betekenen.
kind: concept
platform: VMware vSphere 7.0 en 8.0
version: vSphere 7.0 en 8.0; het DRS-algoritme is in 7.0 aangepast, details per versie controleren
difficulty: gevorderd
tech: [VMware, vSphere, DRS]
tags: [drs, distributed resource scheduler, cluster, automation level, fully automated, partially automated, manual, migration threshold, load balancing, vm score, initial placement, vmotion]
wp: [B1-K2-W1, P2-K1-W1]
related: [vsphere-drs-affinity-regels-beheer, vsphere-vmotion-storage-vmotion-concept, vsphere-evc-cpu-compatibiliteit]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je begrijpt wat vSphere DRS automatisch doet en welk automatiseringsniveau bij jouw omgeving past.

## Wanneer gebruik je dit?

- Je richt een cluster in en kiest de DRS-instellingen.
- VM's lijken zonder reden te verhuizen tussen hosts.
- Een host is zwaar belast terwijl een andere vrijwel stilstaat.

## Wat DRS doet

DRS (Distributed Resource Scheduler) werkt op clusterniveau en doet twee dingen:

1. **Initiele plaatsing:** bij het aanzetten van een VM kiest DRS een geschikte host.
2. **Balanceren:** DRS adviseert of voert vMotion uit om belasting gelijkmatiger te verdelen.

DRS vereist een cluster met minimaal twee hosts, een vMotion-netwerk en een geschikte licentie.

## Automatiseringsniveaus

| Niveau | Plaatsing bij opstarten | Balancering |
|---|---|---|
| Manual | Aanbeveling, jij voert uit | Aanbeveling, jij voert uit |
| Partially automated | Automatisch | Aanbeveling |
| Fully automated | Automatisch | Automatisch via vMotion |

## Migratiedrempel

Een schuif bepaalt hoe agressief DRS is. Een conservatieve instelling voert alleen noodzakelijke migraties uit. Een agressieve instelling migreert al bij kleine onbalans. Meer migraties betekenen meer vMotion-verkeer.

> [!TIP] Begin met het standaardniveau en pas alleen aan als je een aantoonbaar probleem hebt.

## Overrides per VM

Je kunt per VM een afwijkend automatiseringsniveau instellen, bijvoorbeeld Manual voor een kritieke database die je niet automatisch wilt laten verhuizen. Regels voor samen- of uiteenhouden staan in het artikel over affinityregels.

## DRS bekijken met PowerCLI

```powershell safe
Get-Cluster -Name "Prod01" | Select-Object Name, DrsEnabled, DrsAutomationLevel
```

```text output
Name    DrsEnabled DrsAutomationLevel
----    ---------- ------------------
Prod01  True       FullyAutomated
```

> [!INFO] Illustratieve uitvoer met voorbeeldwaarden.

## Automatiseringsniveau wijzigen

```powershell change
Set-Cluster -Cluster "Prod01" -DrsAutomationLevel PartiallyAutomated -Confirm:$false
```

Parameter: `-DrsAutomationLevel` accepteert `Manual`, `PartiallyAutomated` en `FullyAutomated`.

## Veelvoorkomende fouten

- **DRS uit laten staan en handmatig balanceren:** zonder DRS is er geen initiele plaatsing.
- **Fully automated met te strenge affinityregels:** DRS kan dan niet meer balanceren.
- **Verwachten dat DRS capaciteit toevoegt:** DRS verdeelt, het maakt geen extra capaciteit.

## Controle achteraf

- `DrsEnabled` is True en het niveau komt overeen met je ontwerp.
- Er staan geen vergeten openstaande aanbevelingen.
- Er zijn geen onverwachte migratiepieken in de taken.

## Waarschuwingen

> [!WAARSCHUWING] Productversies en gedrag wijzigen. Controleer in de actuele Broadcom-documentatie; deze tekst is niet live gecontroleerd.

---
id: vsphere-ha-werking-heartbeat-isolatie
title: vSphere HA: werking, host-monitoring, heartbeats en isolatiereactie
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Hoe vSphere HA een hostuitval detecteert en VM's herstart, inclusief heartbeat-datastores en isolatie.
kind: concept
platform: VMware vSphere 7.0 en 8.0
version: vSphere 7.0 en 8.0; controleer instellingen per versie
difficulty: gevorderd
tech: [VMware, vSphere, HA, fdm]
tags: [ha, high availability, fdm, heartbeat, datastore heartbeat, isolation response, host failure, vm restart priority, vm monitoring, primary host, split brain, cluster, beschikbaarheid]
wp: [B1-K2-W1, P2-K1-W1]
related: [vsphere-ha-admission-control-capaciteit, vsphere-troubleshoot-host-disconnected, esxi-architectuur-vmkernel-hostd-vpxa]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je begrijpt hoe vSphere HA een uitgevallen host herkent, welke VM's het herstart en waarom het onderscheid tussen een uitgevallen en een geisoleerde host belangrijk is.

## Wanneer gebruik je dit?

- Je richt een cluster in en schakelt HA in.
- Na een hostuitval wil je uitleggen waarom bepaalde VM's wel of niet herstartten.
- Je krijgt meldingen over heartbeats of isolatie.

## Wat HA doet

HA herstart VM's van een uitgevallen host op andere hosts in het cluster. Het is geen continue beschikbaarheid: de VM start opnieuw op, dus er is een korte onderbreking. Voor continue beschikbaarheid bestaat Fault Tolerance (zie het FT-artikel).

Op elke host draait een HA-agent (fdm). Eén host in het cluster is de primaire host en bewaakt de andere hosts.

## Detectie van problemen

| Situatie | Wat HA ziet | Typische reactie |
|---|---|---|
| Host valt uit | Geen netwerk-heartbeat en geen datastore-heartbeat | VM's worden elders herstart |
| Host geisoleerd | Geen heartbeats van anderen, maar de host zelf leeft nog | Volgens ingestelde isolatiereactie |
| Netwerkpartitie | Hosts zien elkaar deels niet | HA werkt per partitie |

Naast netwerk-heartbeats gebruikt HA **datastore-heartbeating**: de agents schrijven naar gedeelde datastores. Zo kan HA onderscheid maken tussen een dode host en een host die alleen het beheernetwerk kwijt is.

## Isolatiereactie

De isolatiereactie bepaalt wat een geisoleerde host met zijn eigen VM's doet, bijvoorbeeld niets doen, afsluiten of uitschakelen. De juiste keuze hangt af van je opslag- en netwerkontwerp.

> [!LET OP] Een verkeerd gekozen isolatiereactie kan leiden tot onnodige VM-herstarts of tot VM's die niet herstarten. Overleg het ontwerp voordat je dit wijzigt.

## Aanvullende instellingen

- **VM restart priority:** volgorde waarin VM's na uitval herstarten, bijvoorbeeld eerst domeincontrollers.
- **VM monitoring:** herstart een VM als VMware Tools-heartbeats uitblijven.
- **Admission control:** reserveert capaciteit zodat herstart mogelijk blijft (zie het aparte artikel).

## HA-status controleren met PowerCLI

```powershell safe
Get-Cluster -Name "Prod01" | Select-Object Name, HAEnabled, HAAdmissionControlEnabled, HAFailoverLevel
```

```text output
Name    HAEnabled HAAdmissionControlEnabled HAFailoverLevel
----    --------- ------------------------- ---------------
Prod01  True      True                                    1
```

> [!INFO] Illustratieve uitvoer met voorbeeldwaarden.

## Veelvoorkomende fouten

- **Geen heartbeat-datastores:** meer valse isolatiemeldingen.
- **HA aan zonder capaciteit:** VM's kunnen na uitval niet herstarten.
- **HA verwarren met back-up:** HA beschermt niet tegen dataverlies of verwijdering.

## Controle achteraf

- `HAEnabled` is True en de agents draaien op alle hosts.
- Er zijn heartbeat-datastores aanwezig en bereikbaar.
- Een geplande test herstart de VM's zoals bedoeld.

## Waarschuwingen

> [!WAARSCHUWING] Test HA nooit op een productiehost zonder afstemming. Gebruik een testcluster of een onderhoudsvenster.

---
id: vsphere-fault-tolerance-concept
title: vSphere Fault Tolerance (FT): concept, eisen en beperkingen
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Uitleg van Fault Tolerance als continue beschikbaarheid voor een VM, en wanneer HA volstaat.
kind: concept
platform: VMware vSphere 7.0 en 8.0
version: vSphere 7.0 en 8.0; maximaal aantal vCPU's, licenties en eisen verschillen per versie en editie
difficulty: gevorderd
tech: [VMware, vSphere, Fault Tolerance]
tags: [fault tolerance, ft, continue beschikbaarheid, secondary vm, primary vm, ft logging, zero downtime, ha, beschikbaarheid, lockstep]
wp: [B1-K2-W1, P2-K1-W1]
related: [vsphere-ha-werking-heartbeat-isolatie, vsphere-ha-admission-control-capaciteit, esxi-disk-provisioning-thin-thick-lazy-eager]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je begrijpt wat Fault Tolerance doet, wat het kost en wanneer vSphere HA een betere keuze is.

## Wanneer gebruik je dit?

- Een kleine, kritieke VM mag bij hostuitval geen onderbreking hebben.
- Je vergelijkt HA met FT voor een beschikbaarheidsontwerp.

## Werking in het kort

Bij FT draait er een secundaire VM op een andere host die de primaire VM live volgt. Valt de host van de primaire VM uit, dan neemt de secundaire VM zonder herstart over. Voor de verbinding tussen beide hosts is een vmkernel-adapter met FT-logging nodig.

| Eigenschap | HA | FT |
|---|---|---|
| Onderbreking bij hostuitval | Korte (VM start opnieuw op) | Geen of vrijwel geen |
| Extra resources | Alleen gereserveerde capaciteit | Dubbele VM-resources (secundaire VM) |
| Bescherming tegen gastfout | Nee | Nee: beide kopieen draaien dezelfde software |
| Beperkingen op VM | Weinig | Meer (aantal vCPU's, bepaalde functies) |

## Eisen en ontwerp

- Een cluster met minimaal twee hosts met FT-logging-netwerk.
- Voldoende netwerkcapaciteit en lage latentie tussen de hosts.
- Opslag voor de secundaire VM; eager zeroed schijven worden in veel scenario's vereist.
- Aparte hosts voor primaire en secundaire VM.

> [!LET OP] FT beschermt niet tegen een fout in het besturingssysteem of de applicatie. Een crash of corrupt bestand wordt gespiegeld. Back-ups blijven nodig.

> [!VERIFIEER] Beperkingen (maximaal aantal vCPU's, ondersteunde functies, snapshot-gedrag) verschillen per vSphere-versie. Controleer dit in de Broadcom-documentatie voor je FT inzet.

## Beoordelen of FT nodig is

1. Hoe lang mag de VM maximaal uit de lucht zijn? Een korte HA-herstart is vaak voldoende.
2. Is de VM klein genoeg om te voldoen aan de FT-limieten?
3. Kan de applicatie zelf clusteren (bijvoorbeeld een databasecluster of loadbalancer)? Dat is vaak beter dan FT.

## Veelvoorkomende fouten

- **FT als vervanging van back-up zien.**
- **FT op een VM met te veel vCPU's proberen aan te zetten.**
- **Geen apart FT-logging-netwerk:** de vertraging van de primaire VM kan toenemen.

## Controle achteraf

- De status van de secundaire VM is gezond in de vSphere Client.
- Er verschijnen geen alarmen voor FT-logging of ontbrekende secundaire VM.
- Een geplande failover-test is succesvol uitgevoerd.

## Waarschuwingen

> [!WAARSCHUWING] FT verdubbelt het resourcegebruik van de VM. Reken dit mee in je capaciteitsplanning.

---
id: vsphere-resource-pools-shares-reservations-limits
title: Resource pools, shares, reservations en limits in vSphere
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Hoe je CPU en geheugen met shares, reserveringen en limieten verdeelt, en welke valkuilen daarbij horen.
kind: concept
platform: VMware vSphere 7.0 en 8.0
version: vSphere 7.0 en 8.0
difficulty: gevorderd
tech: [VMware, vSphere, DRS, PowerCLI]
tags: [resource pool, shares, reservation, limit, cpu, geheugen, memory, expandable reservation, drs, contention, overcommit, resource management, prioriteit]
wp: [B1-K2-W1, P2-K1-W1]
related: [vsphere-drs-automatiseringsniveaus-werking, vsphere-capaciteitsplanning-vcpu-pcpu-geheugen, vsphere-performance-troubleshooting-esxtop]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je begrijpt de drie knoppen waarmee vSphere resources verdeelt en past ze alleen toe waar ze iets oplossen.

## Wanneer gebruik je dit?

- Meerdere afdelingen of workloads delen een cluster en je wilt een eerlijke of prioritaire verdeling.
- Een kritieke VM moet bij drukte altijd resources krijgen.
- Je moet een test-VM begrenzen.

## De drie instellingen

| Instelling | Betekenis | Werkt wanneer |
|---|---|---|
| Shares | Relatief gewicht ten opzichte van andere VM's of pools | Alleen bij schaarste (contention) |
| Reservation | Gegarandeerde minimale hoeveelheid | Altijd gereserveerd, ook als de VM niets gebruikt (geheugen) |
| Limit | Harde bovengrens | Altijd |

Shares zijn dus relatief: bij een VM met High en een VM met Normal krijgt de eerste meer als er niet genoeg is. Is er genoeg capaciteit, dan doen shares niets.

## Resource pools

Een resource pool is een container in een cluster of host met eigen shares, reservation en limit. Je groepeert VM's per afdeling of project en verdeelt resources per pool.

> [!LET OP] Zet geen VM's en resource pools als gelijken op hetzelfde niveau zonder na te denken over shares. Een pool met veel VM's kan per VM minder krijgen dan een losse VM op hetzelfde niveau.

## Reservation en limit: valkuilen

- Een **geheugenreservering** wordt direct gereserveerd en telt mee bij het opstarten (power on) en bij HA-capaciteit. Te veel reserveringen beperken het aantal VM's dat kan starten.
- Een **limit** kan een VM laten vertragen terwijl de host genoeg capaciteit heeft. Het gastbesturingssysteem ziet niets van de limiet, wat tot ballooning of swapping binnen de limiet kan leiden.
- Een lage CPU-limit maakt een VM traag zonder dat de host belast lijkt.

> [!WAARSCHUWING] Gebruik limits spaarzaam. Ze veroorzaken vaak onverklaarbare trage VM's.

## Instellingen bekijken met PowerCLI

```powershell safe
Get-VM -Name "app01" | Get-VMResourceConfiguration | Select-Object VM, CpuSharesLevel, CpuReservationMhz, CpuLimitMhz, MemSharesLevel, MemReservationGB, MemLimitGB
```

```text output
VM     CpuSharesLevel CpuReservationMhz CpuLimitMhz MemSharesLevel MemReservationGB MemLimitGB
--     -------------- ----------------- ----------- -------------- ---------------- ----------
app01  Normal                         0              Normal                        0
```

> [!INFO] Illustratieve uitvoer; een leeg limietveld betekent dat er geen limiet is ingesteld.

## Resource pool maken

```powershell change
New-ResourcePool -Name "Productie" -Location (Get-Cluster "Prod01") -CpuSharesLevel High -MemSharesLevel High
```

Parameters: `-Location` is cluster of host, `-CpuSharesLevel` en `-MemSharesLevel` accepteren onder meer `Low`, `Normal` en `High`.

## Veelvoorkomende fouten

- **Overal High zetten:** als alles hoog is, is niets hoog.
- **Reservering vergeten wanneer HA admission control actief is:** het kan capaciteit en startmogelijkheden beperken.
- **Limit blijven staan na een test.**

## Controle achteraf

- De VM of pool toont de bedoelde shares, reservation en limit.
- De VM kan opstarten en voldoet aan het gewenste prestatieniveau.
- Er zijn geen onbedoelde limieten op VM's (zoek met Get-VMResourceConfiguration).

## Waarschuwingen

> [!WAARSCHUWING] Wijzig resourceinstellingen niet op productie-VM's zonder afstemming; een limit of reservering werkt direct.

---
id: vsphere-sso-rollen-permissies-beheer
title: vCenter-toegang: SSO, rollen, permissies en overerving
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Hoe vCenter Single Sign-On, rollen en permissies samenwerken en hoe je minimale rechten toekent.
kind: concept
platform: VMware vCenter Server 7.0 en 8.0
version: vCenter Server 7.0 en 8.0; ondersteunde identiteitsbronnen verschillen per versie
difficulty: gevorderd
tech: [VMware, vCenter, SSO, PowerCLI]
tags: [sso, single sign-on, vsphere.local, rollen, permissies, permissions, roles, privileges, overerving, active directory, identity source, administrator, read-only, least privilege, toegang]
wp: [B1-K2-W1, B1-K1-W3]
related: [esxi-architectuur-vmkernel-hostd-vpxa, esxi-hardening-checklist, vsphere-concepten-esxi-vcenter]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je begrijpt hoe een gebruiker in vCenter wordt geauthenticeerd en autoriseert, en kent het principe waarmee je rechten beperkt.

## Wanneer gebruik je dit?

- Je koppelt vCenter aan Active Directory.
- Je moet een beheerder, een helpdeskmedewerker of een back-upaccount beperkte rechten geven.
- Iemand kan een actie niet uitvoeren door ontbrekende rechten.

## Authenticatie en autorisatie

- **SSO** regelt wie je bent (authenticatie). vCenter heeft een eigen SSO-domein; het standaarddomein heet `vsphere.local`, tenzij tijdens installatie anders gekozen.
- **Identiteitsbronnen** zoals Active Directory kunnen worden toegevoegd. Zie de Broadcom-documentatie voor de op jouw versie ondersteunde typen.
- **Rollen en permissies** regelen wat je mag (autorisatie).

## Rol, privilege en permissie

| Term | Betekenis |
|---|---|
| Privilege | Eén afzonderlijk recht, bijvoorbeeld VM's aanzetten |
| Rol | Verzameling privileges, bijvoorbeeld Administrator of Read-only |
| Permissie | Koppeling van een gebruiker of groep aan een rol op een object |
| Propageren | Of de permissie doorwerkt naar onderliggende objecten |

Een permissie op een map of cluster werkt via propagatie door naar de VM's daarin. Een permissie op een lager object kan een hogere permissie aanvullen of overschrijven.

## Standaardrollen

vCenter bevat vooraf gedefinieerde rollen zoals Administrator, Read-only en No Access. Maak voor gedetailleerde situaties eigen rollen, zonder de standaardrollen te wijzigen.

> [!TIP] Wijs rechten toe aan groepen, niet aan individuele gebruikers. Dat maakt beheer en audit eenvoudiger.

## Permissies bekijken met PowerCLI

```powershell safe
Get-VIPermission | Select-Object Principal, Role, Entity, Propagate | Sort-Object Entity
```

```text output
Principal               Role           Entity  Propagate
---------               ----           ------  ---------
LAB\vm-operators        VirtualMachine Folder  True
```

> [!INFO] Illustratieve uitvoer met voorbeeldwaarden; rolnamen verschillen per omgeving.

## Permissie toekennen

```powershell change
New-VIPermission -Entity (Get-Folder -Name "Test") -Principal "LAB\vm-operators" -Role (Get-VIRole -Name "ReadOnly") -Propagate:$true
```

Parameters: `-Entity` het object, `-Principal` de gebruiker of groep, `-Role` de rol, `-Propagate` of onderliggende objecten meedoen.

## Veelvoorkomende fouten

- **Rechten op rootniveau van vCenter geven:** dat werkt overal door.
- **Dagelijks beheer met het SSO-beheerdersaccount.**
- **Gebruiker in AD aangemaakt maar niet toegevoegd aan de gekoppelde groep.**
- **Verwachten dat een permissie op een VM een hogere beperking opheft zonder te controleren welke rol hoger geldt.**

## Controle achteraf

- De gebruiker kan inloggen en alleen de bedoelde acties uitvoeren.
- Get-VIPermission toont geen onverwachte permissies op rootniveau.
- Het beheerdersaccount is niet in dagelijks gebruik.

## Waarschuwingen

> [!WAARSCHUWING] Wijzig nooit zonder afstemming de permissies van het beheerdersaccount of van de SSO-beheergroep: je kunt jezelf buitensluiten.

---
id: vsphere-vm-hardwareversie-compatibiliteit
title: VM-hardwareversie in vSphere: wat het is en wanneer je upgradet
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Uitleg van de VM-hardwareversie, de relatie met ESXi-versies en hoe je veilig upgradet.
kind: concept
platform: VMware vSphere 7.0 en 8.0
version: Hardwareversie-nummers per ESXi-versie controleren in de Broadcom-documentatie
difficulty: gemiddeld
tech: [VMware, vSphere, ESXi]
tags: [hardwareversie, hardware version, vmx-19, vmx-20, vm compatibility, compatibiliteit, upgrade, vmx, esxi versie, schedule upgrade, virtual hardware]
wp: [B1-K2-W1, B1-K1-W3]
related: [vsphere-vmware-tools-in-vsphere, vsphere-upgrade-volgorde-patchplanning, vmware-workstation-hardwareversie-compatibiliteit]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je begrijpt wat de hardwareversie van een VM bepaalt en weet wanneer een upgrade nuttig of juist riskant is.

## Wanneer gebruik je dit?

- Je upgradet hosts en vraagt je af of VM's mee moeten.
- Een VM mag niet naar een oudere host omdat de hardwareversie te nieuw is.
- Je wilt een nieuwe functie gebruiken die een hogere hardwareversie vereist.

## Wat is het?

De hardwareversie (VM compatibility) beschrijft welke virtuele hardware een VM aangeboden krijgt. Elke ESXi-versie ondersteunt een maximum. In de configuratie van de VM staat dit als `virtualHW.version` in het VMX-bestand.

Een upgrade is eenrichtingsverkeer: terugzetten naar een lagere hardwareversie is niet ondersteund; herstel gaat via een snapshot of back-up.

## Bekijken met PowerCLI

```powershell safe
Get-VM | Select-Object Name, HardwareVersion, PowerState | Sort-Object HardwareVersion
```

```text output
Name    HardwareVersion PowerState
----    --------------- ----------
app01   vmx-19          PoweredOn
db01    vmx-15          PoweredOn
```

> [!INFO] Illustratieve uitvoer; welke versies bestaan hangt van je ESXi-versie af.

## Upgraden: voorbereiding

1. Controleer dat alle hosts waarop de VM moet kunnen draaien de nieuwe versie ondersteunen.
2. Werk eerst VMware Tools bij op de VM (zie het Tools-artikel).
3. Maak een back-up of snapshot.
4. Plan een onderhoudsvenster: de VM moet worden uitgezet voor de upgrade.

## Upgraden in de vSphere Client

Zet de VM uit, rechtsklik en kies Compatibility, dan Upgrade VM Compatibility, en kies de doelversie. Je kunt ook een upgrade plannen bij de volgende herstart van de gast.

> [!VERIFIEER] De exacte menunamen en opties in de vSphere Client verschillen per versie. Controleer dit in de Broadcom-documentatie.

## Wanneer niet upgraden

- Als de VM nog op een oudere host moet kunnen draaien.
- Als de applicatieleverancier niet ondersteunt wat er verandert.
- Als er geen noodzaak is: een werkende VM hoeft niet altijd te worden bijgewerkt.

## Veelvoorkomende fouten

- **Hardwareversie verhogen voordat alle hosts zijn bijgewerkt:** de VM kan niet meer terug migreren.
- **Upgraden zonder snapshot of back-up.**
- **Verwarren van hardwareversie en VMware Tools-versie:** het zijn twee losse zaken.

## Controle achteraf

- `HardwareVersion` toont de nieuwe versie.
- De gast herkent de netwerk- en opslagadapters; de VM start normaal.
- VMware Tools meldt de verwachte status.

## Waarschuwingen

> [!WAARSCHUWING] Een hardwareversie-upgrade is niet terug te draaien. Maak vooraf een back-up.

---
id: vsphere-vmware-tools-in-vsphere
title: VMware Tools in vSphere: installeren, bijwerken en status controleren
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Wat VMware Tools in een vSphere-VM doet, welke statussen je kunt zien en hoe je Tools bijwerkt.
kind: procedure
platform: VMware vSphere 7.0 en 8.0; Windows en Linux gasten
version: vSphere 7.0 en 8.0; voor Linux zijn open-vm-tools gebruikelijk, controleer ondersteuning per distributie
difficulty: gemiddeld
tech: [VMware, vSphere, VMware Tools, PowerCLI]
tags: [vmware tools, open-vm-tools, tools status, toolsok, toolsold, toolsnotrunning, toolsnotinstalled, vmxnet3, graceful shutdown, guest customization, heartbeat, update-tools, vm tools]
wp: [B1-K2-W1, B1-K1-W3]
related: [vmware-workstation-tools-shared-folders, powercli-rapport-vmware-tools-status, vsphere-vm-hardwareversie-compatibiliteit]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je weet waarom VMware Tools belangrijk is in vSphere, hoe je de status leest en hoe je Tools zonder verrassingen bijwerkt.

## Wanneer gebruik je dit?

- Een VM kan niet netjes worden afgesloten vanuit vCenter.
- Het IP-adres of de hostnaam van de gast verschijnt niet in de vSphere Client.
- Je plant een bulkupgrade van Tools na een ESXi-update.

## Wat Tools doet

- Betere stuurprogramma's voor netwerk (bijvoorbeeld vmxnet3), opslag en beeldscherm.
- Rapporteert gastgegevens (IP-adres, hostnaam, OS) aan vCenter.
- Maakt gecontroleerd afsluiten en herstarten vanuit vCenter mogelijk.
- Verzorgt de heartbeat die HA VM-monitoring gebruikt.
- Nodig voor guest customization en quiesced snapshots.

## Statussen

| Status in PowerCLI | Betekenis |
|---|---|
| toolsOk | Draait en is actueel |
| toolsOld | Draait, maar een nieuwere versie is beschikbaar |
| toolsNotRunning | Geinstalleerd, maar de dienst draait niet |
| toolsNotInstalled | Niet geinstalleerd |

## Status controleren

```powershell safe
Get-VM | Select-Object Name, @{N="ToolsStatus";E={$_.ExtensionData.Guest.ToolsStatus}}, @{N="ToolsVersionStatus";E={$_.ExtensionData.Guest.ToolsVersionStatus}}
```

```text output
Name    ToolsStatus  ToolsVersionStatus
----    -----------  ------------------
app01   toolsOk      guestToolsCurrent
db01    toolsOk      guestToolsNeedUpgrade
```

> [!INFO] Illustratieve uitvoer met voorbeeldwaarden.

## Bijwerken

```powershell change
Update-Tools -VM (Get-VM "app01") -NoReboot
```

Parameter `-NoReboot` voorkomt een automatische herstart. Of een herstart toch nodig is, hangt af van de gast en versie.

> [!LET OP] Een Tools-upgrade kan stuurprogramma's vervangen, waaronder het netwerk. Voer dit voor kritieke VM's uit in een onderhoudsvenster en niet voor alle VM's tegelijk.

## Linux-gasten

Op veel Linux-distributies levert de distributie zelf het pakket `open-vm-tools`. Dat wordt dan bijgewerkt met de pakketbeheerder van de distributie in plaats van via vSphere.

```bash safe
vmware-toolbox-cmd -v
```

Dit toont de Tools-versie in de gast (aanwezig als open-vm-tools of VMware Tools is geinstalleerd).

## Veelvoorkomende fouten

- **Tools nooit bijwerken na een ESXi-upgrade.**
- **Bulkupgrade op alle VM's tegelijk.**
- **Tools in de gast uit laten staan:** geen IP-adres in vCenter en geen netjes afsluiten.
- **Verouderde ISO gebruiken:** zorg dat de host de actuele Tools aanbiedt.

## Controle achteraf

- Status is `toolsOk` en `guestToolsCurrent`.
- Het IP-adres en de hostnaam verschijnen in de vSphere Client.
- Een gecontroleerde afsluiting vanuit vCenter werkt.

## Waarschuwingen

> [!WAARSCHUWING] Test Tools-upgrades eerst op een niet-kritieke VM met dezelfde besturingssysteemversie.

---
id: vsphere-snapshots-consolidation-needed-oplossen
title: vSphere-snapshots en de melding "Virtual machine disks consolidation is needed"
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Waarom snapshots een prestatie- en ruimterisico zijn, en hoe je een consolidatiemelding diagnosticeert en oplost.
kind: troubleshooting
platform: VMware vSphere 7.0 en 8.0
version: vSphere 7.0 en 8.0
difficulty: gevorderd
tech: [VMware, vSphere, ESXi, PowerCLI]
tags: [snapshot, consolidation needed, consolidatie, delta vmdk, snapshot chain, vmsd, orphaned snapshot, disk consolidation, backup snapshot, snapshot vol, datastore vol, quiesce, vm snapshot, consolidate]
wp: [B1-K2-W1, B1-K2-W2]
related: [esxi-snapshots-cli-vim-cmd, vm-snapshot-keten-herstel-consolidatie, vsphere-vm-backup-vadp-cbt-concept]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je begrijpt hoe snapshots werken in vSphere, waarom ze geen back-up zijn en hoe je een "consolidation needed"-status veilig oplost.

## Wanneer gebruik je dit?

- De vSphere Client toont "Virtual machine disks consolidation is needed" bij een VM.
- Een datastore vult zich door delta-bestanden.
- Een back-up liet snapshots achter.

## Hoe snapshots werken

Bij een snapshot worden de basisschijven read-only gemaakt. Nieuwe schrijfacties gaan naar een delta-schijf (`-delta.vmdk` of een sesparse-bestand). Hoe langer de snapshot bestaat en hoe meer er wordt geschreven, hoe groter de delta. Snapshots verwijderen betekent de delta terugschrijven in de basisschijf: consolidatie.

> [!LET OP] Een snapshot is geen back-up. Bewaar productiesnapshots hooguit kort. Lange ketens maken de VM trager en kosten ruimte.

## Waarom consolidatie nodig kan zijn

Soms verdwijnt een snapshot uit de lijst (bijvoorbeeld na een mislukte verwijdering door een back-uptool), terwijl de delta-schijven nog bestaan. vSphere markeert de VM dan voor consolidatie. Mogelijke oorzaken zijn een vergrendeld bestand, te weinig ruimte of een onderbroken taak.

## Diagnose

1. Kijk in de vSphere Client of de VM de waarschuwing toont en of er nog snapshots in de snapshotlijst staan.
2. Kijk in de datastore-browser naar het aantal `-delta.vmdk`- of `-sesparse.vmdk`-bestanden.
3. Controleer de vrije ruimte op de datastore.
4. Kijk of een back-uptaak de VM nog vasthoudt.

Via PowerCLI vind je VM's met de markering:

```powershell safe
Get-VM | Where-Object { $_.ExtensionData.Runtime.ConsolidationNeeded } | Select-Object Name, PowerState
```

```text output
Name    PowerState
----    ----------
app01   PoweredOn
```

> [!INFO] Illustratieve uitvoer met een voorbeeld-VM.

Snapshots van een VM bekijken:

```powershell safe
Get-Snapshot -VM "app01" | Select-Object Name, Created, SizeGB
```

## Oplossen

In de vSphere Client: rechtsklik op de VM, kies Snapshots, dan Consolidate. Via PowerCLI:

```powershell change
(Get-VM -Name "app01").ExtensionData.ConsolidateVMDisks()
```

Dit start consolidatie van de schijven van deze VM. De duur hangt af van de grootte van de delta's.

> [!WAARSCHUWING] Consolidatie schrijft veel data en kan de VM vertragen of tijdelijk laten bevriezen aan het einde. Doe het buiten piekuren en zorg voor genoeg vrije ruimte (grof gezegd minstens de omvang van de grootste delta).

## Als consolidatie faalt

- Controleer of de datastore vol is en maak ruimte (bijvoorbeeld via Storage vMotion van een andere VM).
- Controleer of een back-up- of ander proces de bestanden vergrendeld houdt; stop dat proces.
- Kijk in `/var/log/hostd.log` en in het vmware.log van de VM naar de foutmelding.
- Raadpleeg de Broadcom-documentatie en je supportkanaal voor lock- of corruptiemeldingen voordat je bestanden handmatig verwijdert.

> [!GEVAAR] Verwijder nooit handmatig delta- of VMDK-bestanden uit de datastore om ruimte vrij te maken. Je breekt de schijfketen en verliest gegevens.

## Veelvoorkomende fouten

- **Snapshots als back-up gebruiken.**
- **Meerdere snapshots achter elkaar laten staan.**
- **Consolidatie starten bij een bijna volle datastore.**

## Controle achteraf

- De waarschuwing is weg en `ConsolidationNeeded` is niet meer True.
- Er staan geen losse delta-bestanden meer in de VM-map.
- De VM presteert weer normaal.

## Waarschuwingen

> [!WAARSCHUWING] Maak voor je ingrijpt een back-up van de VM als die nog niet beschikbaar is.

---
id: vsphere-templates-content-library
title: VM-templates en Content Library in vSphere
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Het verschil tussen een VM-template en een Content Library, en hoe je een goede basis-image beheert.
kind: concept
platform: VMware vCenter Server 7.0 en 8.0
version: vCenter Server 7.0 en 8.0; functies van Content Library (zoals versiebeheer van templates) verschillen per versie
difficulty: gemiddeld
tech: [VMware, vCenter, PowerCLI]
tags: [template, content library, vm template, golden image, ovf template, subscribed library, published library, convert to template, basis-image, sjabloon, iso bibliotheek]
wp: [B1-K2-W1, B1-K1-W3]
related: [vsphere-clone-customization-spec, vsphere-ovf-ova-deploy, powercli-vm-uitrollen-template]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je kiest tussen een VM-template in de inventaris en een Content Library, en houdt je basis-image consistent en actueel.

## Wanneer gebruik je dit?

- Je rolt regelmatig VM's uit met dezelfde basisinstallatie.
- Je wilt templates, OVF's of ISO's delen tussen vCenters of sites.
- Je beheert patchniveaus van een basis-image.

## Twee manieren

| Aspect | VM-template (inventaris) | Content Library |
|---|---|---|
| Waar | In de vCenter-inventaris, op een datastore | Bibliotheek met eigen opslag |
| Inhoud | Een VM die als template is gemarkeerd | Templates, OVF/OVA en ISO's |
| Delen tussen vCenters | Nee (zonder export) | Ja, via publiceren en abonneren |
| Typisch gebruik | Eenvoudig, een enkele vCenter | Meerdere sites, gestandaardiseerde catalogus |

## Een goede basis-image

1. Installeer het besturingssysteem minimaal, met actuele patches en VMware Tools.
2. Verwijder omgevingsspecifieke zaken: machine-specifieke sleutels, logbestanden en tijdelijke gegevens.
3. Zet de gast op DHCP of laat netwerk over aan de customization spec.
4. Gebruik zo mogelijk een algemeen schijfformaat (thin) en een passende hardwareversie.
5. Zet de VM uit en converteer naar template.

> [!LET OP] Zorg dat Sysprep (Windows) of cloud-init/een vergelijkbaar mechanisme (Linux) wordt toegepast bij uitrol, zodat elke kloon een eigen identiteit krijgt. Zie het artikel over customization specs.

## Template onderhouden

Een template is een bevroren VM. Om te patchen converteer je hem terug naar een VM, werk je hem bij, controleer je hem, en zet je hem weer als template. Houd een wijzigingslog bij met datum en patchniveau.

## Templates bekijken met PowerCLI

```powershell safe
Get-Template | Select-Object Name, Id
```

```text output
Name             Id
----             --
tpl-win2022-v3   VirtualMachine-vm-1234
tpl-ubuntu2204   VirtualMachine-vm-1250
```

> [!INFO] Illustratieve uitvoer met voorbeeldnamen en IDs.

## Veelvoorkomende fouten

- **Een template starten als gewone VM en dan vergeten terug te zetten:** de template krijgt een eigen identiteit en patchstatus.
- **Templates zonder versienummer:** niemand weet welke versie wordt gebruikt.
- **Een ISO-bibliotheek en templates door elkaar zetten zonder naamafspraak.**
- **Content Library zonder voldoende opslag of back-up.**

## Controle achteraf

- De template heeft actuele patches en Tools.
- Een testuitrol levert een werkende VM op met een eigen identiteit.
- De naamgeving wijst het versienummer aan.

## Waarschuwingen

> [!WAARSCHUWING] Productversies en functies wijzigen. Controleer in de actuele Broadcom-documentatie; deze tekst is niet live gecontroleerd.

---
id: vsphere-clone-customization-spec
title: VM klonen en uitrollen met een customization specification
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Hoe je een VM kloont of uit een template uitrolt en met een customization specification hostnaam, netwerk en domein automatisch instelt.
kind: procedure
platform: VMware vSphere 7.0 en 8.0; Windows en Linux gasten
version: vSphere 7.0 en 8.0; ondersteunde gastbesturingssystemen controleren in de compatibiliteitsgids
difficulty: gevorderd
tech: [VMware, vSphere, vCenter, PowerCLI]
tags: [clone, kloon, deploy from template, customization specification, guest customization, sysprep, hostname, ip-adres, domein, new-vm, new-oscustomizationspec, uitrol, linux customization]
wp: [B1-K2-W1, B1-K1-W3]
related: [vsphere-templates-content-library, powercli-vm-uitrollen-template, vmware-vm-uitrol-checklist]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je maakt een nieuwe VM van een bestaande VM of template en laat vSphere de identiteit (naam, netwerk, domein) automatisch instellen.

## Wanneer gebruik je dit?

- Je rolt servers uit op basis van een standaardimage.
- Je wilt dat elke kloon een uniek SID of machine-ID, hostnaam en IP-adres krijgt.

## Begrippen

| Begrip | Betekenis |
|---|---|
| Clone | Complete kopie van een VM |
| Deploy from template | Een VM maken uit een template |
| Customization spec | Opgeslagen set instellingen: naam, tijdzone, netwerk, domein, licentie |
| Guest customization | Het proces in de gast dat de spec toepast; vereist VMware Tools |

## Voorwaarden

- VMware Tools (of open-vm-tools) is geinstalleerd in de basis-image.
- Het gastbesturingssysteem wordt ondersteund voor customization.
- Op Linux kan extra software in de gast nodig zijn (zoals perl, afhankelijk van versie en methode).
- Voor domeinjoin: een account met rechten en bereikbare DNS.

> [!VERIFIEER] Eisen voor Linux guest customization (pakketten, cloud-init-ondersteuning) verschillen per vSphere-versie en distributie. Controleer de compatibiliteitsgids.

## Spec bekijken

```powershell safe
Get-OSCustomizationSpec | Select-Object Name, OSType, Type
```

## Uitrollen met PowerCLI

```powershell change
New-VM -Name "app02" -Template (Get-Template "tpl-win2022-v3") -VMHost (Get-VMHost "esx01.lab.local") -Datastore (Get-Datastore "DS01") -OSCustomizationSpec (Get-OSCustomizationSpec "spec-win2022")
```

Parameters: `-Name` de nieuwe VM, `-Template` de bron, `-VMHost` de host, `-Datastore` de opslag, `-OSCustomizationSpec` de spec. In een cluster kun je `-ResourcePool` gebruiken in plaats van `-VMHost`.

Start daarna de VM; de customization draait bij de eerste start.

```powershell change
Start-VM -VM "app02"
```

## Verwachte uitvoer

```text output
Name   PowerState Num CPUs MemoryGB
----   ---------- -------- --------
app02  PoweredOff 2        8.000
```

> [!INFO] Illustratieve uitvoer met voorbeeldwaarden.

## Veelvoorkomende fouten

- **Twee VM's met dezelfde naam of hetzelfde IP-adres in het netwerk.**
- **Customization start niet:** Tools ontbreekt, niet ondersteund OS of de spec past niet bij het OS-type.
- **Domeinjoin mislukt:** DNS of rechten ontbreken.
- **Netwerkadapter van de kloon staat los:** controleer of de portgroup bestaat en de adapter Connected is.

## Controle achteraf

- De gast heeft de bedoelde naam en netwerkinstellingen.
- De VM staat in het domein (indien bedoeld).
- De VM staat in de juiste map en heeft de juiste tags en permissies.

## Waarschuwingen

> [!WAARSCHUWING] Zet wachtwoorden voor domeinjoin niet in scripts of in de repository. Gebruik een veilige methode voor credentials.

---
id: vsphere-ovf-ova-deploy
title: OVF- en OVA-sjablonen uitrollen in vSphere
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Hoe je een OVF- of OVA-pakket in vCenter of op ESXi uitrolt en welke instellingen je daarbij controleert.
kind: procedure
platform: VMware vSphere 7.0 en 8.0
version: vSphere 7.0 en 8.0
difficulty: gemiddeld
tech: [VMware, vSphere, OVF, PowerCLI]
tags: [ovf, ova, deploy ovf template, import-vapp, appliance, virtual appliance, ovf-eigenschappen, vapp, export, mf, cert, vmdk]
wp: [B1-K2-W1, B1-K1-W3]
related: [vmware-workstation-ovf-ova-ovftool-import-export, vsphere-templates-content-library, vmware-snapshots-clones-ovftool]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je rolt een virtual appliance of exporteerde VM uit een OVF/OVA-pakket uit in vSphere en controleert wat er is geimporteerd.

## Wanneer gebruik je dit?

- Je krijgt een appliance (bijvoorbeeld een firewall of monitoring-VM) als OVA.
- Je wilt een VM verplaatsen tussen niet-gekoppelde omgevingen.

## Formaten

- **OVF:** een map met een beschrijving (`.ovf`), een of meer schijfbestanden (`.vmdk`) en vaak een manifest (`.mf`).
- **OVA:** hetzelfde als een enkel archiefbestand.

## Uitrollen in de vSphere Client

1. Rechtsklik op een host, cluster of map en kies Deploy OVF Template.
2. Kies het bronbestand (lokaal of URL).
3. Kies naam en locatie, en een rekenresource.
4. Controleer de details en geef eventuele licentie- of voorwaardenmeldingen weer.
5. Kies de opslag en het schijfformaat (thin of thick).
6. Kies de netwerktoewijzing voor elke netwerkadapter van het pakket.
7. Vul eventuele OVF-eigenschappen in (zoals IP-adres of wachtwoord) en bevestig.

## Uitrollen met PowerCLI

```powershell change
Import-VApp -Source "C:\ova\appliance.ova" -VMHost (Get-VMHost "esx01.lab.local") -Datastore (Get-Datastore "DS01") -Name "appliance01" -DiskStorageFormat Thin
```

Parameters: `-Source` is het OVF of OVA, `-VMHost` bepaalt de host, `-Datastore` de opslag, `-Name` de VM-naam en `-DiskStorageFormat` het schijfformaat.

> [!VERIFIEER] Of `-Source` bij jouw PowerCLI-versie direct een OVA accepteert en welke aanvullende parameters beschikbaar zijn, controleer je met `Get-Help Import-VApp -Full`.

## Verwachte uitvoer

```text output
Name          PowerState Num CPUs MemoryGB
----          ---------- -------- --------
appliance01   PoweredOff 2        4.000
```

> [!INFO] Illustratieve uitvoer.

## Controle voor uitrol

- Vertrouw de bron. Een appliance bevat software die met hoge rechten draait; controleer de herkomst en de checksum (zie de documentatie van de leverancier).
- Controleer de hardwareversie van het pakket tegen de host.
- Plan IP-adres, DNS en netwerk vooraf.

## Veelvoorkomende fouten

- **Netwerktoewijzing overgeslagen:** de appliance krijgt geen netwerk.
- **Hardwareversie te nieuw voor de doelhost:** de import geeft een foutmelding of waarschuwing.
- **Onvoldoende vrije ruimte:** de import faalt halverwege.
- **OVF-eigenschappen vergeten:** de appliance start zonder IP-instellingen.

## Controle achteraf

- De VM staat op de bedoelde host en datastore.
- De netwerkadapters zijn gekoppeld aan de juiste portgroup.
- De appliance start en is bereikbaar volgens de documentatie van de leverancier.

## Waarschuwingen

> [!WAARSCHUWING] Rol alleen OVA-bestanden uit van bronnen die je vertrouwt, en wijzig standaardwachtwoorden direct na de eerste start.

---
id: esxi-onderhoudsmodus-host
title: ESXi-host in onderhoudsmodus zetten en weer uit onderhoudsmodus halen
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Procedure voor onderhoudsmodus voor patchen, hardwarewerk of herstart, inclusief controle op blokkades.
kind: procedure
platform: VMware ESXi 7.0 en 8.0, vCenter Server 7.0 en 8.0
version: ESXi 7.0 en 8.0
difficulty: gemiddeld
tech: [VMware, ESXi, vSphere, PowerCLI]
tags: [onderhoudsmodus, maintenance mode, evacuate, drs, vmotion, patchen, herstart, esxcli system maintenanceMode, set-vmhost, host onderhoud, enter maintenance mode]
wp: [B1-K2-W1, B1-K2-W2]
related: [vsphere-vmotion-storage-vmotion-concept, vsphere-drs-automatiseringsniveaus-werking, vsphere-vlcm-host-update-remediatie]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je zet een host veilig in onderhoudsmodus, zodat er geen VM's op draaien terwijl je patcht, herstart of hardware vervangt.

## Wanneer gebruik je dit?

- Je past patches of een firmware-update toe.
- Je vervangt hardware of herstart de host.
- Je voert netwerk- of opslagwerkzaamheden uit.

## Wat gebeurt er

In onderhoudsmodus start de host geen VM's meer en accepteert hij geen inkomende vMotion. Draaiende VM's moeten eerst naar andere hosts (vMotion) of worden uitgezet. In een DRS-cluster met automatische plaatsing gebeurt dit vaak automatisch.

## Voorbereiding

1. Controleer of de rest van het cluster de VM's kan dragen (HA-capaciteit en vrije resources).
2. Controleer of er VM's zijn die niet kunnen migreren (lokale opslag, gekoppelde apparaten, affinityregels).
3. Controleer of er geen back-up of andere taak loopt.
4. Informeer betrokkenen.

## Uitvoeren in de vSphere Client

Rechtsklik op de host, kies Maintenance Mode en dan Enter Maintenance Mode. Kies zo nodig hoe VM's op niet-migreerbare hosts worden behandeld.

## Uitvoeren met PowerCLI

```powershell change
Set-VMHost -VMHost "esx02.lab.local" -State Maintenance -Evacuate
```

Parameter `-Evacuate` laat vCenter de VM's verplaatsen; dit werkt in een DRS-cluster met volledig automatische migratie. Zonder `-Evacuate` blijft de actie hangen op draaiende VM's.

```powershell change
Set-VMHost -VMHost "esx02.lab.local" -State Connected
```

De tweede regel haalt de host weer uit onderhoudsmodus.

## Uitvoeren op de host zelf

```bash safe
esxcli system maintenanceMode get
```

```text output
Disabled
```

```bash change
esxcli system maintenanceMode set --enable true
```

> [!INFO] Illustratieve uitvoer. De opdracht `set` gebruik je alleen op een host die zelf geen VM's meer heeft of als je weet wat je doet; in een cluster verdient de vSphere Client de voorkeur.

## Veelvoorkomende fouten

- **Onderhoudsmodus blijft hangen op 2 procent of een vast percentage:** een VM kan niet migreren of een taak blokkeert. Controleer de taken en de VM's.
- **Te weinig capaciteit op de overige hosts:** de wizard waarschuwt of VM's herstarten niet.
- **Host na onderhoud niet uit onderhoudsmodus gehaald:** de host blijft leeg staan.
- **VM's met een gekoppelde lokale ISO of een apparaat blokkeren vMotion.**

## Controle achteraf

- `esxcli system maintenanceMode get` toont `Disabled` na het werk.
- De host staat Connected in vCenter.
- DRS verdeelt VM's weer over de hosts; er zijn geen openstaande alarmen.

## Waarschuwingen

> [!WAARSCHUWING] Zet nooit twee hosts tegelijk in onderhoudsmodus in een klein cluster zonder te controleren of de capaciteit voor de resterende hosts volstaat.

---
id: vsphere-licenties-neutraal-overzicht
title: vSphere-licenties: neutraal overzicht en controle
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Overzicht van hoe licenties in vSphere werken en hoe je controleert wat er is toegewezen, zonder uitspraken over actuele prijzen of modellen.
kind: reference
platform: VMware vSphere 7.0 en 8.0
version: Licentiemodellen en productnamen zijn gewijzigd; controleer altijd de actuele voorwaarden van Broadcom
difficulty: gemiddeld
tech: [VMware, vSphere, vCenter]
tags: [licentie, license, vsphere licentie, evaluatiemodus, 60 dagen, licentiesleutel, asset, vcenter licentie, esxi licentie, abonnement, subscription, broadcom, licentiebeheer]
wp: [B1-K1-W3]
related: [vsphere-concepten-esxi-vcenter, esxi-installatie-systeemeisen-checklist, vsphere-vs-hyper-v-vergelijking]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je weet waar licenties in vSphere worden beheerd en wat je moet controleren, zonder uit te gaan van verouderde aannames over modellen en prijzen.

## Wanneer gebruik je dit?

- Een host toont een licentiewaarschuwing of een verlopen evaluatie.
- Je controleert of functies zoals DRS, HA of vMotion beschikbaar zijn.
- Je plant een upgrade en moet licentie-eisen vaststellen.

## Wat is bekend

- Licenties worden toegewezen aan ESXi-hosts en aan vCenter Server. In vCenter beheer je ze centraal onder het licentiebeheer.
- Nieuwe installaties draaien normaal in een **evaluatiemodus** voor een beperkte periode. De exacte duur controleer je in de documentatie; veel handboeken noemen 60 dagen.
- Welke functies beschikbaar zijn hangt af van de licentie-editie (bijvoorbeeld voor DRS, vMotion of Fault Tolerance).

> [!LET OP] VMware-licentiemodellen, productbundels en voorwaarden zijn onder Broadcom meermaals gewijzigd. Dit artikel doet geen uitspraken over huidige prijzen, edities of beschikbaarheid. Raadpleeg je leverancier en de actuele Broadcom-documentatie.

## Licenties bekijken in de vSphere Client

Ga in de vSphere Client naar het licentiebeheer van vCenter. Je ziet de licentiesleutels, het product, de vervaldatum en welke assets (hosts, vCenter) eraan gekoppeld zijn.

## Licentie van een host controleren met PowerCLI

```powershell safe
Get-VMHost | Select-Object Name, LicenseKey, @{N="Versie";E={$_.Version}}
```

> [!VERIFIEER] Welke licentie-eigenschappen en cmdlets beschikbaar zijn verschilt per PowerCLI-versie. Licentiesleutels zijn gevoelig: laat ze niet in rapporten of tickets staan.

## Veiligheid van sleutels

Een licentiesleutel is gevoelig. Plaats hem niet in openbare documentatie, in chats of in repositories.

## Veelvoorkomende fouten

- **Evaluatie verloopt zonder dat iemand het merkt:** hosts kunnen daarna VM's niet meer starten. Zet een herinnering of alarm.
- **Licentie toegewezen aan de verkeerde host.**
- **Functies verwachten die de licentie niet bevat:** de optie is grijs of foutmelding.
- **Aannames over een licentiemodel van jaren geleden.**

## Controle achteraf

- Alle hosts en vCenter hebben een geldige licentie of geplande evaluatie.
- Het licentiebeheer toont de bedoelde koppelingen.
- Er staat een herinnering voor de vervaldatum.

## Waarschuwingen

> [!WAARSCHUWING] Neem licentiebeslissingen op basis van schriftelijke voorwaarden van de leverancier, niet op basis van dit artikel.

---
id: esxi-host-firewall-esxcli
title: ESXi-hostfirewall bekijken en beheren met esxcli
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Hoe de ESXi-firewall werkt (rulesets, toegestane IP-adressen) en hoe je die met esxcli controleert en beperkt.
kind: command
platform: VMware ESXi 7.0 en 8.0
version: ESXi 7.0 en 8.0
difficulty: gevorderd
tech: [VMware, ESXi, esxcli, firewall]
tags: [esxi firewall, esxcli network firewall, ruleset, allowed ip, sshServer, poorten, beveiliging, host firewall, hardening, vmware firewall regels, vSphere Client firewall]
wp: [B1-K1-W3, B1-K2-W1]
related: [esxi-ssh-shell-inschakelen-risicos, esxi-hardening-checklist, esxi-cli-esxcli-vim-cmd]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je bekijkt welke netwerkdiensten de ESXi-firewall toestaat en beperkt toegang tot beheerdiensten tot vertrouwde adressen.

## Wanneer gebruik je dit?

- Je controleert welke poorten open staan.
- Je wilt SSH alleen toestaan vanaf een beheernetwerk.
- Een dienst (bijvoorbeeld NTP of syslog) werkt niet door een geblokkeerde poort.

## Werking

De ESXi-firewall werkt met **rulesets**: een ruleset bundelt een dienst met bijbehorende poorten en richting. Je schakelt rulesets in of uit en kunt per ruleset de toegestane IP-adressen beperken. Standaard staan alleen de noodzakelijke rulesets aan.

## Firewallstatus bekijken

```bash safe
esxcli network firewall get
```

```text output
   Default Action: DROP
   Enabled: true
   Loaded: true
```

> [!INFO] Illustratieve uitvoer; controleer op je host of `Enabled` true is.

## Rulesets bekijken

```bash safe
esxcli network firewall ruleset list
```

```text output
Name         Enabled
-----------  -------
sshServer    false
sshClient    false
ntpClient    true
...
```

> [!INFO] Illustratieve en ingekorte uitvoer. De namen en aantallen verschillen per versie.

## Toegestane IP-adressen van een ruleset

```bash safe
esxcli network firewall ruleset allowedip list --ruleset-id sshServer
```

## Ruleset in- of uitschakelen

```bash change admin
esxcli network firewall ruleset set --ruleset-id sshServer --enabled true
```

Parameters: `--ruleset-id` is de naam van de ruleset, `--enabled` is `true` of `false`.

## Toegang beperken tot een netwerk

```bash change admin
esxcli network firewall ruleset set --ruleset-id sshServer --allowed-all false
esxcli network firewall ruleset allowedip add --ruleset-id sshServer --ip-address 10.0.10.0/24
```

De eerste regel schakelt "alle IP-adressen toegestaan" uit; de tweede voegt een subnet toe. Zo kan alleen het beheernetwerk SSH gebruiken.

> [!VERIFIEER] Controleer de exacte parameternamen op jouw versie met `esxcli network firewall ruleset set --help` voor je dit in productie gebruikt.

## Veelvoorkomende fouten

- **Alle IP-adressen toegestaan laten staan voor beheerdiensten.**
- **Jezelf buitensluiten door een verkeerd subnet toe te staan:** zorg voor een console- of out-of-band-toegang.
- **Wijzigingen verwachten na een herstart zonder te controleren of ze zijn opgeslagen.**
- **Verwachten dat de hostfirewall verkeer van VM's filtert:** de firewall regelt verkeer van en naar de ESXi-host zelf, niet het VM-verkeer.

## Controle achteraf

- `esxcli network firewall ruleset list` toont de bedoelde status.
- Een test vanaf een toegestaan en een niet toegestaan adres geeft het verwachte resultaat.
- SSH is weer uitgeschakeld als je het tijdelijk hebt aangezet.

## Waarschuwingen

> [!WAARSCHUWING] Wijzig firewallregels niet zonder alternatieve toegang tot de host (DCUI of out-of-band console).

---
id: esxi-ntp-tijdsynchronisatie
title: Tijdsynchronisatie op ESXi: NTP configureren en controleren
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Waarom de ESXi-hosttijd belangrijk is en hoe je NTP instelt en controleert met de vSphere Client en PowerCLI.
kind: procedure
platform: VMware ESXi 7.0 en 8.0
version: ESXi 7.0 en 8.0
difficulty: gemiddeld
tech: [VMware, ESXi, NTP, PowerCLI]
tags: [ntp, tijd, tijdsynchronisatie, ntpd, klok, time sync, certificaten, kerberos, logs, esxi tijd, vmhostntpserver, get-vmhostservice]
wp: [B1-K1-W3, B1-K2-W1]
related: [esxi-host-firewall-esxcli, esxi-logbestanden-log-bundle-syslog, esxi-hardening-checklist]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je zorgt dat ESXi-hosts en vCenter dezelfde betrouwbare tijd gebruiken, zodat logs, certificaten, Active Directory-verificatie en taken kloppen.

## Wanneer gebruik je dit?

- Na de installatie van een nieuwe host.
- Je ziet tijdverschillen in logs tussen hosts.
- Inloggen met Active Directory of certificaatvalidatie mislukt door een afwijkende klok.

## Waarom het ertoe doet

Veel zaken hangen af van tijd: Kerberos (maximale tijdsafwijking is meestal enkele minuten), certificaten, back-ups en het vergelijken van logbestanden tussen hosts.

## Huidige tijd controleren op de host

```bash safe
esxcli system time get
```

```text output
2026-12-01T09:15:22Z
```

> [!INFO] Illustratieve uitvoer; de tijd staat in UTC.

## NTP-servers bekijken met PowerCLI

```powershell safe
Get-VMHost | Select-Object Name, @{N="NTP";E={(Get-VMHostNtpServer -VMHost $_) -join ", "}}
```

```text output
Name              NTP
----              ---
esx01.lab.local   ntp1.lab.local, ntp2.lab.local
```

> [!INFO] Illustratieve uitvoer met voorbeeldservers.

## NTP configureren

```powershell change
Add-VMHostNtpServer -VMHost "esx01.lab.local" -NtpServer "ntp1.lab.local"
```

Zet daarna de NTP-dienst op automatisch starten en start hem:

```powershell change
Get-VMHostService -VMHost "esx01.lab.local" | Where-Object { $_.Key -eq "ntpd" } | Set-VMHostService -Policy On
Get-VMHostService -VMHost "esx01.lab.local" | Where-Object { $_.Key -eq "ntpd" } | Start-VMHostService
```

Parameter `-Policy On` laat de dienst met de host starten. In de vSphere Client doe je hetzelfde onder de hostconfiguratie bij tijdinstellingen.

## Ontwerpadvies

- Gebruik minimaal twee, bij voorkeur drie, betrouwbare tijdbronnen.
- Gebruik dezelfde bronnen op alle hosts en op vCenter.
- Laat de gast niet naar de host synchroniseren als de gast zelf een goede bron heeft (bijvoorbeeld een domeincontroller als PDC-emulator); volg de richtlijnen van de leverancier.
- Zorg dat de firewall UDP-verkeer naar de NTP-bron toestaat (de ruleset `ntpClient`).

## Veelvoorkomende fouten

- **NTP-dienst niet gestart of niet op automatisch gezet:** na een herstart is de tijd weer afwijkend.
- **Firewall blokkeert NTP.**
- **Hosts met verschillende bronnen:** kleine verschillen tussen hosts.
- **Tijdzone verward met UTC:** ESXi toont tijd in UTC.

## Controle achteraf

- `esxcli system time get` wijkt niet af van de referentie.
- De dienst ntpd draait en staat op automatisch.
- Logs van verschillende hosts zijn onderling vergelijkbaar.

## Waarschuwingen

> [!WAARSCHUWING] Zet de tijd van een host niet handmatig ver terug of vooruit tijdens bedrijf; dat kan HA, taken en certificaten verstoren.

---
id: esxi-hardening-checklist
title: ESXi-hardening: checklist voor een veilige hostconfiguratie
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Praktische checklist om een ESXi-host veiliger te configureren: toegang, diensten, firewall, tijd, logging en patches.
kind: reference
platform: VMware ESXi 7.0 en 8.0
version: ESXi 7.0 en 8.0; volg voor een formele baseline de actuele VMware Security Configuration Guide
difficulty: gevorderd
tech: [VMware, ESXi, beveiliging, PowerCLI]
tags: [hardening, beveiliging, security, lockdown mode, ssh, esxi shell, firewall, syslog, ntp, patches, secure boot, dcui timeout, esxishelltimeout, baseline, cis, security configuration guide]
wp: [B1-K1-W3, B1-K2-W1]
related: [esxi-ssh-shell-inschakelen-risicos, esxi-host-firewall-esxcli, vsphere-sso-rollen-permissies-beheer]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je hebt een controlelijst om een ESXi-host terug te brengen tot wat nodig is: minder open diensten, beperkte toegang en controleerbare logging.

## Wanneer gebruik je dit?

- Na de installatie van een nieuwe host.
- Voor een audit of beveiligingsreview.
- Na een incident waarbij beheertoegang een rol speelde.

## Checklist

| Onderwerp | Wat controleren |
|---|---|
| Patches | Host is bijgewerkt volgens het patchbeleid |
| Beheertoegang | Alleen een beheernetwerk; geen beheer-vmkernel op een algemeen VM-netwerk |
| SSH en ESXi Shell | Uit, tenzij tijdelijk nodig; time-out ingesteld |
| DCUI | Time-out ingesteld; toegang tot console fysiek beveiligd |
| Lockdown mode | Overweeg lockdown mode (Normal of Strict) zodat beheer via vCenter loopt |
| Firewall | Alleen noodzakelijke rulesets aan; toegestane IP's beperkt |
| Accounts | Geen gedeeld root-gebruik; rechten via vCenter en AD-groepen |
| Tijd | NTP ingesteld |
| Logging | Syslog naar een centrale server |
| Netwerk | Beheer-, vMotion- en opslagverkeer gescheiden met VLAN's |
| Secure Boot | Waar de hardware dit ondersteunt |
| Certificaten | Eigen vertrouwde certificaten voor Host Client en vCenter |

## Time-outs bekijken en instellen

```powershell safe
Get-VMHost "esx01.lab.local" | Get-AdvancedSetting -Name UserVars.ESXiShellTimeOut, UserVars.ESXiShellInteractiveTimeOut, UserVars.DcuiTimeOut | Select-Object Name, Value
```

```text output
Name                               Value
----                               -----
UserVars.ESXiShellTimeOut              0
UserVars.ESXiShellInteractiveTimeOut   0
UserVars.DcuiTimeOut                 600
```

> [!INFO] Illustratieve uitvoer; de standaardwaarden verschillen per versie. De waarde 0 betekent doorgaans dat de time-out niet actief is.

```powershell change
Get-VMHost "esx01.lab.local" | Get-AdvancedSetting -Name UserVars.ESXiShellTimeOut | Set-AdvancedSetting -Value 900 -Confirm:$false
```

Dit stelt in dat de SSH- en Shell-dienst na 900 seconden automatisch stopt na inschakelen.

## Diensten controleren

```powershell safe
Get-VMHost "esx01.lab.local" | Get-VMHostService | Where-Object { $_.Running } | Select-Object Key, Label, Policy
```

Beoordeel elke draaiende dienst: is hij nodig? Zet SSH uit als je hem niet gebruikt.

## Lockdown mode

In lockdown mode is directe toegang tot de host beperkt en loopt beheer via vCenter. Dat verkleint het aanvalsoppervlak, maar vraagt een goed werkend vCenter en een noodtoegang.

> [!LET OP] Test lockdown mode eerst op een testhost en leg vast hoe je noodtoegang regelt (bijvoorbeeld een uitzonderingsgebruiker of de DCUI). Het onjuist configureren kan beheer onmogelijk maken.

## Veelvoorkomende fouten

- **SSH permanent aan laten staan.**
- **Beheernetwerk en VM-netwerk niet scheiden.**
- **Geen centrale logging:** bij een incident ontbreken de logs.
- **Standaardcertificaten blijven in gebruik zonder dat dit bewust is.**
- **Een eenmalige hardening zonder periodieke controle.**

## Controle achteraf

- Elke regel in de checklist is afgevinkt of bewust afgeweken en gedocumenteerd.
- Hostconfiguraties zijn gelijk over het cluster (gebruik zo mogelijk host profiles of een script om te vergelijken).
- Er is een back-up van de configuratie (zie het artikel over configuratieback-up).

## Waarschuwingen

> [!WAARSCHUWING] Controleer een formele baseline in de actuele VMware Security Configuration Guide en je organisatiebeleid; deze lijst is een uitgangspunt en geen certificering.

---
id: esxi-configuratie-back-up-restore-concept
title: ESXi-hostconfiguratie back-uppen en terugzetten: concept en opties
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Welke hostconfiguratie je kunt bewaren, hoe je een back-up maakt en wat je moet weten voor een restore.
kind: concept
platform: VMware ESXi 7.0 en 8.0
version: ESXi 7.0 en 8.0
difficulty: gevorderd
tech: [VMware, ESXi, PowerCLI]
tags: [esxi configuratie back-up, configbundle, get-vmhostfirmware, set-vmhostfirmware, restore, host profile, herinstallatie, vmware config backup, hostconfig, firmware backup]
wp: [B1-K1-W3, B1-K2-W2]
related: [esxi-installatie-systeemeisen-checklist, esxi-dcui-host-client-beheernetwerk, vsphere-upgrade-volgorde-patchplanning]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je weet wat een ESXi-configuratieback-up bevat en hoe je een host na een herinstallatie of mislukte upgrade snel weer in dezelfde staat brengt.

## Wanneer gebruik je dit?

- Voor een upgrade of ingrijpende wijziging.
- Als onderdeel van een standaard back-upproces voor de infrastructuur.
- Na een hardwarevervanging van het opstartmedium.

## Wat zit erin, wat niet

De configuratieback-up bevat hostinstellingen zoals netwerk, opslagconfiguratie en gebruikers. Het bevat **niet** de VM's of de data op datastores. VM's beveilig je met een aparte VM-back-up.

> [!LET OP] Een configuratieback-up vervangt geen VM-back-up. Zonder VM-back-up kun je na een opslagverlies de gegevens niet herstellen.

## Alternatieven

| Methode | Kenmerk |
|---|---|
| Configuratiebundel | Een bestand met de hostconfiguratie, teruggezet op dezelfde ESXi-build |
| Host profile (vCenter) | Een configuratiesjabloon toegepast op meerdere hosts |
| Gedocumenteerde standaardconfiguratie / script | Infrastructure as code met PowerCLI, herhaalbaar |

## Back-up maken met PowerCLI

```powershell safe
Get-VMHostFirmware -VMHost "esx01.lab.local" -BackupConfiguration -DestinationPath "C:\esxi-backup"
```

Parameters: `-BackupConfiguration` maakt de bundel en `-DestinationPath` bepaalt de lokale map. Het commando schrijft een bestand naar de opgegeven map en wijzigt de host niet.

> [!VERIFIEER] Op de host zelf bestaan ook commando's om de configuratie te synchroniseren en te bundelen. Controleer de exacte werkwijze en commandonamen voor jouw ESXi-versie in de Broadcom-documentatie voordat je ze gebruikt.

## Terugzetten

Een restore zet de configuratie van de bundel terug en vereist doorgaans een host in onderhoudsmodus en een herstart. De bundel hoort bij dezelfde ESXi-versie en vaak dezelfde build.

> [!GEVAAR] Een restore overschrijft de huidige hostconfiguratie en herstart de host. Doe dit alleen op een host in onderhoudsmodus waarvan je zeker weet dat de bundel correct is.

Raadpleeg de Broadcom-documentatie voor de exacte restore-procedure; deze tekst geeft bewust geen restore-commando.

## Veelvoorkomende fouten

- **Back-up alleen na een ramp willen maken.**
- **Bundel bewaren op dezelfde host:** de bundel moet naar een andere plek.
- **Bundel van een andere ESXi-versie gebruiken.**
- **Wachtwoorden en gevoelige gegevens in de bundel niet beschermen.**

## Controle achteraf

- Het bundelbestand bestaat en heeft een logische omvang.
- De bundel staat op een externe plek met toegangsbeperking.
- Het back-upproces staat gedocumenteerd, met datum, hostnaam en ESXi-build.

## Waarschuwingen

> [!WAARSCHUWING] Behandel de bundel als gevoelig bestand en bewaar hem versleuteld of op beperkte toegang.

---
id: vsphere-vm-backup-vadp-cbt-concept
title: VM-back-up in vSphere: VADP, Changed Block Tracking en snapshots
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Hoe back-upsoftware via de vSphere-API VM's veilig kopieert en waarom CBT en snapshots hierbij een rol spelen.
kind: concept
platform: VMware vSphere 7.0 en 8.0
version: vSphere 7.0 en 8.0
difficulty: gevorderd
tech: [VMware, vSphere, VADP, CBT]
tags: [vadp, vstorage apis for data protection, cbt, changed block tracking, back-up, backup, snapshot, quiesce, vss, transportmodus, hotadd, nbd, san transport, restore, vm backup, rpo, rto]
wp: [B1-K2-W2, P2-K1-W1]
related: [vsphere-snapshots-consolidation-needed-oplossen, esxi-configuratie-back-up-restore-concept, vsphere-ha-werking-heartbeat-isolatie]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je begrijpt hoe moderne VM-back-ups werken en welke onderdelen je moet controleren als een back-up faalt of de VM vertraagt.

## Wanneer gebruik je dit?

- Je kiest of beoordeelt back-upsoftware voor vSphere.
- Een back-up laat snapshots achter of vertraagt een VM.
- Je ontwerpt een back-upstrategie met RPO en RTO.

## Hoofdlijnen

Back-upproducten van derden gebruiken de **vStorage APIs for Data Protection (VADP)**. De back-upsoftware vraagt vCenter om een snapshot van de VM, leest de bevroren basisschijven, en verwijdert de snapshot daarna weer.

## Changed Block Tracking (CBT)

CBT houdt bij welke blokken van een virtuele schijf zijn gewijzigd. De back-upsoftware kan daarna alleen de gewijzigde blokken lezen (incrementele back-up). Dat verkort de back-upduur en de belasting. CBT wordt per VM geactiveerd en door de back-upsoftware beheerd.

> [!LET OP] Wordt CBT of de bijbehorende bestanden (`-ctk.vmdk`) onjuist behandeld, dan kan de back-upsoftware een volledige back-up afdwingen of fouten melden. Zie de documentatie van je back-upproduct.

## Consistentie

- **Crash-consistent:** alsof de stroom is uitgevallen; applicaties herstellen zelf bij het opstarten.
- **Applicatie-consistent:** de gast wordt via VMware Tools en bijvoorbeeld VSS (Windows) gequiesced zodat applicaties een consistente staat bewaren.

Voor databaseservers is applicatie-consistent of een back-up met eigen databasemiddelen gebruikelijk.

## Transportmodi

De back-upsoftware kan data op verschillende manieren lezen, onder meer via het netwerk, via directe SAN-toegang of door een back-upproxy-VM die de schijven hot-add koppelt. De beschikbare modi en namen verschillen per product.

## Back-up en snapshots

Elke back-up maakt tijdelijk een snapshot. Faalt het opruimen, dan blijft er een snapshot achter en ontstaat de melding "consolidation needed" (zie het consolidatie-artikel).

Snapshots van VM's controleren met PowerCLI:

```powershell safe
Get-VM | Get-Snapshot | Select-Object VM, Name, Created, SizeGB | Sort-Object Created
```

```text output
VM     Name                         Created               SizeGB
--     ----                         -------               ------
app01  Backup-snapshot-20261130     30-11-2026 22:00:11     4,2
```

> [!INFO] Illustratieve uitvoer met voorbeeldwaarden.

## Ontwerp: de vragen die je stelt

1. Wat is het RPO (hoeveel data mag je kwijt) en RTO (hoe snel moet het terug)?
2. Staat er een kopie buiten de productieomgeving en offline of onveranderbaar?
3. Is het herstel getest, ook van een volledige VM en van losse bestanden?
4. Wordt het VM-back-upproces bewaakt, inclusief achtergebleven snapshots?

## Veelvoorkomende fouten

- **Back-up nooit testen met een restore.**
- **Back-up op dezelfde opslag als de productie-VM's.**
- **Back-up tijdens piekbelasting:** de snapshot- en I/O-belasting vertraagt de VM.
- **Achtergebleven snapshots niet bewaken.**

## Controle achteraf

- De laatste back-up is geslaagd en heeft een restore-test gehad.
- Er staan geen vergeten back-upsnapshots meer op VM's.
- De datastore heeft voldoende ruimte voor tijdelijke delta's.

## Waarschuwingen

> [!WAARSCHUWING] Een niet-geteste back-up is geen back-up. Plan periodieke restore-tests.

---
id: vsphere-diagnose-vm-start-niet
title: Een VM start niet in vSphere: diagnosepad en veelvoorkomende oorzaken
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Stap-voor-stap diagnose als een VM niet kan worden aangezet: resources, bestanden, locks, opslag en configuratie.
kind: troubleshooting
platform: VMware vSphere 7.0 en 8.0
version: vSphere 7.0 en 8.0
difficulty: gevorderd
tech: [VMware, vSphere, ESXi, vim-cmd]
tags: [vm start niet, power on mislukt, insufficient resources, file lock, failed to lock the file, vmx, vmware.log, reservation, datastore, vim-cmd, power.on, getallvms, troubleshooting, vm startfout]
wp: [B1-K2-W2, B1-K2-W1]
related: [vsphere-resource-pools-shares-reservations-limits, vsphere-vmfs-capaciteit-thin-provisioning, esxi-logbestanden-log-bundle-syslog]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je volgt een vaste volgorde om de oorzaak te vinden wanneer een VM niet opstart, zonder gokwerk.

## Wanneer gebruik je dit?

- Het commando Power On mislukt met een foutmelding.
- De taak blijft hangen of de VM valt direct terug naar uit.
- De VM start wel, maar het gastbesturingssysteem komt niet op.

## Diagnosevolgorde

1. **Lees de exacte foutmelding** in de taak (Recent Tasks) en in de events van de VM.
2. **Resources:** is er genoeg vrij geheugen of CPU op de host, en past de VM-reservering? Bij een melding over onvoldoende resources controleer je reserveringen, limieten en HA admission control.
3. **Opslag:** is de datastore bereikbaar en niet vol? Is de VM-map aanwezig?
4. **Bestanden en locks:** staat de VM mogelijk nog actief op een andere host, of houdt een ander proces een bestand vast?
5. **Configuratie:** een ontbrekende of onbereikbare ISO, een niet-bestaande portgroup of een apparaat dat niet beschikbaar is op deze host.
6. **Licentie en host-status:** is de host Connected, niet in onderhoudsmodus en gelicentieerd?
7. **Logs:** kijk in het VM-logbestand `vmware.log` in de VM-map en in `/var/log/hostd.log` op de host.

## Controle op de host

```bash safe
vim-cmd vmsvc/getallvms
```

```text output
Vmid   Name    File                          Guest OS           Version   Annotation
12     app01   [DS01] app01/app01.vmx        windows2019srv_64  vmx-19
```

> [!INFO] Illustratieve uitvoer met voorbeeldwaarden. Het Vmid gebruik je in de volgende opdrachten.

```bash safe
esxcli vm process list
```

Dit toont VM's met een actief proces op deze host. Een VM die hier staat draait al op deze host.

## VM starten vanaf de host

```bash change
vim-cmd vmsvc/power.on 12
```

Het getal is het Vmid uit `getallvms`. Geeft de opdracht een foutmelding, dan staat die vaak duidelijker beschreven dan in de grafische client.

## Veelvoorkomende oorzaken

| Symptoom | Mogelijke oorzaak | Aanpak |
|---|---|---|
| Insufficient resources | Reservering of admission control | Reservering verlagen of capaciteit toevoegen |
| Failed to lock the file | Bestand in gebruik door een andere host of proces | Vind de eigenaar; start niet blindelings opnieuw |
| Datastore niet beschikbaar | Opslagpad of host verloor verbinding | Opslag diagnose, zie APD/PDL-artikel |
| Ontbrekend apparaat of ISO | Verwijzing naar een niet-bestaande bron | Apparaat loskoppelen of aanpassen |
| VM-bestand beschadigd of ontbreekt | Corruptie of verwijderd | Herstellen uit back-up |

> [!GEVAAR] Als je een lockmelding krijgt, forceer dan niet het starten op een tweede host zonder zeker te weten dat de VM nergens anders draait. Twee actieve kopieen van dezelfde schijf beschadigen het bestandssysteem.

## Veelvoorkomende fouten

- **De melding niet lezen en meteen een herstart van de host doen.**
- **Bestanden handmatig verwijderen om een lock op te heffen.**
- **Vergeten dat HA-reserveringen starten kunnen blokkeren.**

## Controle achteraf

- De VM staat PoweredOn en het gastbesturingssysteem is bereikbaar.
- De oorzaak is gedocumenteerd, zodat de volgende keer sneller wordt opgelost.
- Er zijn geen hangende taken meer.

## Waarschuwingen

> [!WAARSCHUWING] Controleer voor elke handeling dat de VM niet elders draait. Het gelijktijdig draaien van twee kopieen van dezelfde VM veroorzaakt dataverlies.

---
id: vsphere-diagnose-geen-netwerk-in-vm
title: Geen netwerk in een vSphere-VM: diagnosepad van adapter tot uplink
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Stapsgewijs vinden waarom een VM geen netwerkverkeer heeft: VM-adapter, portgroup, VLAN, uplink en gastinstellingen.
kind: troubleshooting
platform: VMware vSphere 7.0 en 8.0
version: vSphere 7.0 en 8.0
difficulty: gevorderd
tech: [VMware, vSphere, ESXi, netwerk, PowerCLI]
tags: [geen netwerk, vm netwerk, portgroup, vlan, uplink, vmnic, netwerkadapter, vmxnet3, connected, start connected, vswitch, troubleshooting, netwerkdiagnose, mac, ip-adres]
wp: [B1-K2-W2, B1-K1-W3]
related: [esxi-nic-teaming-failover-beleid, vsphere-netwerk-vswitch-portgroup, vsphere-vlan-modi-vmkernel-adapters-diensten]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je loopt het netwerkpad van een VM af van de gast tot de fysieke switch en vindt zo de plek waar het verkeer stopt.

## Wanneer gebruik je dit?

- Een nieuwe of gemigreerde VM heeft geen verbinding.
- Een VM was bereikbaar en is dat na een wijziging niet meer.
- Alleen VM's op een bepaalde host of portgroup hebben het probleem.

## Het pad

Gast (stuurprogramma, IP) naar virtuele netwerkadapter naar portgroup (VLAN) naar vSwitch naar uplink (vmnic) naar fysieke switch.

## Stappen

1. **Gast:** heeft het besturingssysteem een netwerkadapter en een IP-configuratie? Staat een firewall in de weg? Controleer het gastbesturingssysteem zelf.
2. **VM-adapter:** staat de adapter op Connected en Connect at power on? Staat hij op de juiste portgroup?
3. **Portgroup:** bestaat hij op de host waar de VM draait? Klopt het VLAN-ID?
4. **vSwitch en uplinks:** heeft de vSwitch actieve uplinks met link up?
5. **Fysieke switch:** staat de poort op het juiste VLAN en trunk?
6. **Scope:** hebben andere VM's op dezelfde host en portgroup het probleem ook? Zo ja, ligt het aan de host; zo nee, aan de VM.

## Adapters van de VM controleren

```powershell safe
Get-VM -Name "app01" | Get-NetworkAdapter | Select-Object Name, NetworkName, Type, MacAddress, @{N="Connected";E={$_.ConnectionState.Connected}}, @{N="StartConnected";E={$_.ConnectionState.StartConnected}}
```

```text output
Name                  NetworkName  Type    MacAddress         Connected StartConnected
----                  -----------  ----    ----------         --------- --------------
Network adapter 1     VM-Prod-100  Vmxnet3 00:50:56:aa:bb:cc      False           True
```

> [!INFO] Illustratieve uitvoer; hier staat de adapter ten onrechte op Connected = False.

## Adapter verbinden

```powershell change
Get-VM -Name "app01" | Get-NetworkAdapter | Set-NetworkAdapter -Connected:$true -Confirm:$false
```

## Op de host: portgroups en uplinks

```bash safe
esxcli network vswitch standard portgroup list
```

```text output
Name         Virtual Switch  Active Clients  VLAN ID
-----------  --------------  --------------  -------
VM-Prod-100  vSwitch0                     4      100
```

> [!INFO] Illustratieve uitvoer.

```bash safe
esxcli network nic list
```

Hiermee controleer je of de uplinks de status `Up` hebben, en welke snelheid en duplex zij gebruiken.

## Veelvoorkomende oorzaken

- **Adapter niet verbonden** na migratie of herstel.
- **Portgroup-naam bestaat niet op de doelhost** na een vMotion naar een niet-identieke host.
- **Verkeerd VLAN-ID** op de portgroup of de switchpoort.
- **Uplink down** of kabel/switch defect.
- **Verkeerd stuurprogramma in de gast** (bijvoorbeeld ontbrekende VMware Tools bij een vmxnet3-adapter).
- **IP-conflict** of verkeerde gateway in de gast.

## Controle achteraf

- De VM kan de gateway en een andere VM op hetzelfde VLAN pingen.
- Het probleem komt na een herstart niet terug.
- De portgroup en het VLAN zijn identiek op alle hosts van het cluster.

## Waarschuwingen

> [!WAARSCHUWING] Wijzig geen vSwitch- of VLAN-instellingen op een productiehost zonder te weten welke andere VM's of vmkernel-poorten daarvan afhankelijk zijn.

---
id: esxi-psod-purple-screen-concept
title: ESXi Purple Screen of Death (PSOD): wat het is en wat je doet
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Uitleg van een PSOD, wat je meteen moet vastleggen en hoe je de oorzaak onderzoekt zonder bewijs te verliezen.
kind: troubleshooting
platform: VMware ESXi 7.0 en 8.0
version: ESXi 7.0 en 8.0
difficulty: gevorderd
tech: [VMware, ESXi, vmkernel]
tags: [psod, purple screen of death, paarse scherm, vmkernel crash, core dump, coredump, kernel panic, hardwarefout, driver, firmware, support bundel, hostcrash]
wp: [B1-K2-W2, B1-K2-W1]
related: [esxi-logbestanden-log-bundle-syslog, vsphere-troubleshoot-host-disconnected, esxi-architectuur-vmkernel-hostd-vpxa]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je weet wat een PSOD is en welke gegevens je moet bewaren voor je de host herstart, zodat de oorzaak achteraf te vinden is.

## Wanneer gebruik je dit?

- Een host is plotseling uitgevallen en toont op de console een paars scherm.
- Een host herstart zichzelf zonder duidelijke oorzaak.

## Wat is een PSOD?

Een PSOD is de kernelcrash van de VMkernel: ESXi stopt omdat het een fout niet veilig kan afhandelen. Het paarse scherm toont onder andere de foutmelding, een backtrace en de versie. De VM's op die host vallen weg; met HA worden ze op andere hosts herstart.

## Eerst vastleggen

1. Maak een foto of schermafbeelding van het scherm (via de beheerconsole van de server).
2. Noteer tijdstip, ESXi-versie en buildnummer.
3. Noteer wat er recent is gewijzigd: patches, drivers, firmware, nieuwe hardware, nieuwe VM's.
4. Herstart pas daarna.

> [!LET OP] Een core dump wordt weggeschreven naar een daarvoor ingestelde locatie en is bij de analyse door support nuttig. Zorg dat die locatie is geconfigureerd, anders ontbreekt het bewijs.

## Coredump-configuratie controleren

```bash safe
esxcli system coredump partition get
```

```text output
   Active: mpx.vmhba32:C0:T0:L0:7
   Configured: mpx.vmhba32:C0:T0:L0:7
```

> [!INFO] Illustratieve uitvoer; de naam van de partitie verschilt per host.

## Na de herstart

1. Controleer in vCenter of HA de VM's heeft hersteld.
2. Maak een log-bundel van de host (zie het artikel over logbestanden).
3. Raadpleeg de hardwareleverancier voor logs van de beheercontroller (iLO, iDRAC of vergelijkbaar), vooral bij geheugen- of CPU-fouten.
4. Controleer of de gebruikte driver en firmware voor deze ESXi-versie op de compatibiliteitslijst staan.

## Mogelijke oorzaken

- Defect geheugen of een CPU-fout.
- Een slecht samenwerkende driver of firmware.
- Een bug in een specifieke ESXi-build.
- Hardware die niet op de compatibiliteitslijst staat.

> [!VERIFIEER] Analyse van de backtrace vereist de versie-specifieke symbolen. Gebruik voor interpretatie de Broadcom-kennisbank of open een supportcase met de log-bundel.

## Veelvoorkomende fouten

- **Direct herstarten zonder foto of logs.**
- **Alleen op de ESXi-versie letten en niet op firmware en drivers.**
- **Een eenmalige PSOD negeren zonder hardwarelogs te controleren.**
- **Geen coredump-locatie ingesteld.**

## Controle achteraf

- De host draait stabiel en alle VM's staan weer aan.
- De hardwarelogs tonen geen fouten.
- De oorzaak of het supportnummer is vastgelegd.

## Waarschuwingen

> [!WAARSCHUWING] Bij een herhaalde PSOD: haal de host uit productie (onderhoudsmodus zodra mogelijk) tot de oorzaak bekend is.

---
id: vsphere-capaciteitsplanning-vcpu-pcpu-geheugen
title: Capaciteitsplanning vSphere: vCPU:pCPU-ratio, geheugen-overcommit en N+1
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Rekenvoorbeelden voor vCPU:pCPU-ratio, geheugenbezetting en failovercapaciteit (N+1) in een vSphere-cluster.
kind: reference
platform: VMware vSphere 7.0 en 8.0
version: vSphere 7.0 en 8.0; rekenmethode is versie-onafhankelijk
difficulty: gevorderd
tech: [VMware, vSphere, capaciteit, PowerCLI]
tags: [capaciteitsplanning, vcpu, pcpu, ratio, overcommit, geheugen, n+1, failover capaciteit, cluster, rekenvoorbeeld, hyperthreading, cpu ready, ballooning, sizing, right-sizing]
wp: [P2-K1-W1, B1-K2-W1]
related: [vm-overcommit-rekenvoorbeelden, vsphere-ha-admission-control-capaciteit, vsphere-performance-troubleshooting-esxtop]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je rekent uit of een cluster voldoende CPU en geheugen heeft, inclusief ruimte voor de uitval van een host (N+1).

## Wanneer gebruik je dit?

- Je plant een nieuw cluster of een uitbreiding.
- Je wilt weten hoeveel VM's er nog bij kunnen.
- Je onderzoekt of trage VM's een capaciteitsprobleem hebben.

## Begrippen

| Begrip | Betekenis |
|---|---|
| pCPU | Fysieke CPU-cores (of threads) van de host |
| vCPU | Virtuele CPU's, toegewezen aan VM's |
| vCPU:pCPU-ratio | Totaal aantal vCPU's gedeeld door het aantal fysieke cores |
| Overcommit | Meer virtuele resources toewijzen dan er fysiek zijn |
| N+1 | Capaciteit voldoende ook als een host uitvalt |

## Voorbeeld 1: CPU-ratio

Een host heeft 2 sockets met elk 16 cores: 32 fysieke cores. Er draaien 40 VM's met elk 4 vCPU's.

- Totaal vCPU's: 40 x 4 = 160.
- Ratio: 160 / 32 = 5 : 1.

Een ratio is geen goed of slecht getal op zichzelf. Een ratio van 5 : 1 kan prima gaan met VM's die weinig CPU gebruiken, en slecht met drukke VM's. De indicator van echte krapte is **CPU ready** (zie het artikel over prestatiemonitoring): de tijd dat een vCPU wil draaien maar moet wachten.

> [!LET OP] Hyperthreading levert extra logische processors, maar geen verdubbeling van prestaties. Reken voorzichtig en meet.

## Voorbeeld 2: geheugen

Een cluster heeft 4 hosts met 256 GB geheugen: 1024 GB in totaal. De VM's hebben samen 600 GB toegewezen geheugen.

- Verhouding toegewezen/fysiek: 600 / 1024 = ongeveer 0,59 : 1. Er is geen overcommit.

Bij uitval van een host blijft 3 x 256 = 768 GB over. 600 GB past daarin, dus de N+1-eis is gehaald voor geheugen. Houd ook rekening met overhead van de hypervisor en per VM.

## Voorbeeld 3: N+1 bij CPU

Dezelfde 4 hosts hebben samen 4 x 32 = 128 cores. Er zijn 480 vCPU's toegewezen.

- Ratio normaal: 480 / 128 = 3,75 : 1.
- Ratio bij uitval van een host: 480 / 96 = 5 : 1.

Past 5 : 1 bij je workloads? Zo niet, plan extra hosts of verlaag het aantal vCPU's.

## Beschikbare gegevens ophalen

```powershell safe
Get-VMHost | Select-Object Name, NumCpu, CpuTotalMhz, CpuUsageMhz, MemoryTotalGB, MemoryUsageGB | Sort-Object Name
```

```text output
Name              NumCpu CpuTotalMhz CpuUsageMhz MemoryTotalGB MemoryUsageGB
----              ------ ----------- ----------- ------------- -------------
esx01.lab.local       32       64000       21000           256           160
```

> [!INFO] Illustratieve uitvoer met voorbeeldwaarden.

Het totaal aantal toegewezen vCPU's en geheugen per cluster:

```powershell safe
Get-Cluster "Prod01" | Get-VM | Measure-Object -Property NumCpu, MemoryGB -Sum
```

## Right-sizing

Veel VM's hebben meer vCPU's dan nodig. Meer vCPU's kunnen een VM zelfs trager maken (meer wachttijd voor gelijktijdige beschikbaarheid van cores). Begin klein en vergroot op basis van meetgegevens.

## Veelvoorkomende fouten

- **Een vaste maximale ratio als regel hanteren zonder te meten.**
- **N+1 vergeten:** alles past bij normaal bedrijf maar niet na een uitval.
- **Alleen het gemiddelde bekijken en niet de pieken.**
- **Geheugenreserveringen niet meerekenen.**

## Controle achteraf

- Berekening voor normaal bedrijf en voor uitval van een host is vastgelegd.
- CPU ready blijft op acceptabel niveau onder piekbelasting.
- Er is ruimte voor groei (bijvoorbeeld 6 tot 12 maanden).

## Waarschuwingen

> [!WAARSCHUWING] Deze rekenvoorbeelden zijn illustratief. Gebruik echte meetgegevens uit je eigen omgeving voor beslissingen.

---
id: vsphere-vs-hyper-v-vergelijking
title: VMware vSphere en Microsoft Hyper-V vergeleken: concepten en beheer
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Neutrale vergelijking van beheerconcepten tussen vSphere en Hyper-V, zonder uitspraken over prijs of marktpositie.
kind: reference
platform: VMware vSphere 7.0 en 8.0; Microsoft Hyper-V op Windows Server
version: Productgedrag en licenties wijzigen; controleer de actuele documentatie van beide leveranciers
difficulty: gemiddeld
tech: [VMware, vSphere, Hyper-V]
tags: [vsphere, hyper-v, vergelijking, esxi, vcenter, scvmm, failover clustering, live migration, vmotion, vhdx, vmdk, checkpoint, snapshot, hypervisor, windows server]
wp: [B1-K1-W3, P2-K1-W1]
related: [vsphere-concepten-esxi-vcenter, vsphere-licenties-neutraal-overzicht, vsphere-ha-werking-heartbeat-isolatie]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je kunt de belangrijkste begrippen van vSphere en Hyper-V naast elkaar leggen, zodat je ze in een gesprek of migratie correct vertaalt.

## Wanneer gebruik je dit?

- Je werkt in een omgeving met beide platformen.
- Je plant een migratie of een keuze voor een nieuw platform.
- Je moet een collega met kennis van het ene platform inwerken op het andere.

## Begrippen naast elkaar

| Onderwerp | vSphere | Hyper-V |
|---|---|---|
| Hypervisor | ESXi (bare-metal) | Hyper-V-rol in Windows Server of Hyper-V Server-variant |
| Centraal beheer | vCenter Server | Failover Cluster Manager, optioneel System Center VMM |
| Hostbeheer | Host Client, DCUI, esxcli | Hyper-V Manager, PowerShell |
| Live migratie | vMotion | Live Migration |
| Opslagmigratie | Storage vMotion | Storage Migration |
| Hoge beschikbaarheid | vSphere HA | Failover Clustering |
| Resourceverdeling | DRS | Dynamische optimalisatie met VMM; handmatig of via cluster |
| Gedeelde opslag | VMFS, NFS, vSAN | Cluster Shared Volumes, SMB, Storage Spaces Direct |
| Virtuele schijf | VMDK | VHDX |
| Momentopname | Snapshot | Checkpoint |
| Gasttools | VMware Tools | Integratieservices |
| Virtuele switch | Standard of distributed switch | Virtuele switch (extern, intern, privé) |
| Automatisering | PowerCLI | PowerShell Hyper-V-module |

## Verschillen in aanpak

- **Hostbesturingssysteem:** ESXi is een gespecialiseerd hypervisorplatform. Hyper-V draait als rol op Windows Server, waardoor ook Windows-beheertools en -beveiliging relevant zijn.
- **Beheerlaag:** vSphere-functies zoals DRS en vMotion vragen vCenter. Bij Hyper-V ligt veel in Windows Failover Clustering.
- **Licenties:** modellen zijn bij beide leveranciers gewijzigd. Zie het artikel over vSphere-licenties.

## Overlap in praktijkvragen

- Snapshots/checkpoints zijn bij beide geen back-up.
- Tijdsynchronisatie, patching en netwerkontwerp spelen op beide platformen.
- Back-up en herstel moeten bij beide getest worden.

## Migratie tussen platformen

Voor het verplaatsen van VM's tussen vSphere en Hyper-V bestaan conversietools van leveranciers en derden. De methode en ondersteunde combinaties wijzigen.

> [!VERIFIEER] Controleer actuele conversietools, ondersteunde gastbesturingssystemen en bekende beperkingen in de documentatie van de betrokken producten voor je een migratie plant.

## Veelvoorkomende fouten

- **Aannemen dat termen één-op-één hetzelfde betekenen:** details verschillen (bijvoorbeeld hoe snapshots met schijven omgaan).
- **Besluiten op basis van verouderde informatie over prijs of functies.**
- **VMware Tools of integratieservices niet verwijderen of vervangen na conversie.**

## Controle achteraf

- De gebruikte begrippen in je documentatie zijn eenduidig.
- Beslissingen zijn onderbouwd met actuele leveranciersdocumentatie.
- Een proefmigratie is succesvol getest.

## Waarschuwingen

> [!WAARSCHUWING] Dit artikel vergelijkt concepten. Het bevat geen aanbeveling voor een platformkeuze.

---
id: vsphere-nested-esxi-lab-workstation
title: Nested ESXi-lab op VMware Workstation opzetten
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: ESXi als VM in VMware Workstation draaien voor een testlab, met de benodigde instellingen en beperkingen.
kind: procedure
platform: VMware Workstation Pro 17.x met ESXi 7.0 of 8.0 als gast
version: Workstation Pro 17.x; ESXi 7.0 en 8.0 als gast; niet op alle hardware en versiecombinaties getest
difficulty: gevorderd
tech: [VMware, Workstation, ESXi, nested virtualization]
tags: [nested esxi, nested virtualization, lab, vmware workstation, esxi in workstation, vhv.enable, vt-x, ept, testomgeving, homelab, vcenter lab, promiscuous mode]
wp: [B1-K2-W1, B1-K1-W3]
related: [vmware-workstation-nested-virtualization, vmware-workstation-hyperv-conflict-oplossen, esxi-installatie-systeemeisen-checklist]
status: unverified
source: VMware Workstation en vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Je draait een ESXi-host als VM in VMware Workstation om vSphere-functies te oefenen zonder fysieke servers.

## Wanneer gebruik je dit?

- Je wilt oefenen met vCenter, vMotion, HA of netwerkontwerp op een laptop of desktop.
- Je test scripts en procedures voordat je ze in productie gebruikt.

> [!LET OP] Nested ESXi is een testopstelling en geen productieomgeving. Prestaties zijn lager en de combinatie is niet bedoeld voor productie.

## Voorwaarden

- Een host-CPU met hardwarevirtualisatie (Intel VT-x/EPT of AMD-V/RVI) ingeschakeld in de BIOS.
- Voldoende geheugen: de ESXi-VM heeft zelf enkele GB nodig, plus ruimte voor VM's erin. Controleer de minimumeisen van jouw ESXi-versie.
- Op Windows: Hyper-V, Virtual Machine Platform of Memory Integrity kunnen de virtualisatie van Workstation beperken. Zie het artikel over Hyper-V-conflicten.
- Voldoende schijfruimte voor de ESXi-VM en datastore.

## Stappen

1. Maak in Workstation een nieuwe VM en kies als gastbesturingssysteem VMware ESX (de typenaam in de wizard kan per versie iets afwijken).
2. Geef minimaal 2 vCPU's en voldoende geheugen. Controleer de eisen van jouw ESXi-versie in de documentatie.
3. Kies in de processorinstellingen de optie voor het virtualiseren van Intel VT-x/EPT of AMD-V/RVI.
4. Kies een netwerkadapter die past bij het lab (bijvoorbeeld NAT of host-only) en een schijf met genoeg ruimte voor een datastore.
5. Koppel de ESXi-installatie-ISO en start de VM.
6. Doorloop de ESXi-installatie en stel het beheernetwerk in via de DCUI.

## Relevante VMX-optie

De optie voor het doorgeven van virtualisatie aan de gast is `vhv.enable`:

```ini change
vhv.enable = "TRUE"
```

Zet dit alleen in het .vmx-bestand van de ESXi-VM als de VM is uitgezet. De Workstation-interface zet de optie meestal zelf via de instelling "Virtualize Intel VT-x/EPT or AMD-V/RVI".

> [!VERIFIEER] Aanvullende .vmx-opties voor nested labs (bijvoorbeeld voor netwerkverkeer van VM's binnen de nested host) verschillen per versie. Controleer ze in de Broadcom-documentatie en test in je eigen omgeving.

## Netwerk voor geneste VM's

Verkeer van een VM binnen de nested ESXi-host komt via de virtuele adapter van de ESXi-VM naar buiten. Een virtuele switch kan dit verkeer weigeren omdat er extra MAC-adressen opduiken. Pas het beveiligingsbeleid van de virtuele switch of portgroup in de ESXi-host aan als geneste VM's geen netwerk krijgen.

> [!VERIFIEER] Of en hoe je promiscuous mode of vergelijkbare instellingen nodig hebt, verschilt per netwerkmodus van Workstation en per hostbesturingssysteem. Test stap voor stap.

## Verwachte uitkomst

- De ESXi-DCUI toont het beheer-IP.
- De Host Client is bereikbaar op `https://<ip>/ui` vanaf de Workstation-host.
- Je kunt een kleine VM maken en starten in de nested ESXi.

## Veelvoorkomende fouten

- **Virtualisatie niet doorgegeven:** ESXi meldt dat hardwarevirtualisatie ontbreekt of VM's starten niet.
- **Te weinig geheugen:** de installer of de host is traag of faalt.
- **Hyper-V of Memory Integrity actief op de Windows-host.**
- **Verwachten dat prestatiemetingen in het lab realistisch zijn.**

## Controle achteraf

- ESXi draait, de Host Client werkt en een geneste VM start.
- Je hebt een snapshot van de schone ESXi-VM voor snelle terugzet.
- Het lab staat op een geisoleerd virtueel netwerk als je geen verkeer naar het productienetwerk wilt.

## Waarschuwingen

> [!WAARSCHUWING] Gebruik voor het lab een afgesloten virtueel netwerk. Een nested ESXi met een bridge naar het bedrijfsnetwerk kan ongewenst verkeer veroorzaken.

---
id: vsphere-terminologie-spiekbrief
title: vSphere-terminologie: spiekbrief van begrippen en afkortingen
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Naslag van veelgebruikte vSphere-begrippen en afkortingen (ESXi, vCenter, VMFS, vMotion, DRS, HA, VADP en meer).
kind: reference
platform: VMware vSphere 7.0 en 8.0
version: vSphere 7.0 en 8.0
difficulty: beginner
tech: [VMware, vSphere, ESXi]
tags: [terminologie, spiekbrief, cheat sheet, begrippen, afkortingen, esxi, vcenter, vmfs, vmotion, drs, ha, vds, vss, vmkernel, vapp, ovf, cbt, vadp, vsan, psod, vmx, vmdk, glossary]
wp: [B1-K1-W3, B1-K2-W1]
related: [vsphere-concepten-esxi-vcenter, esxi-architectuur-vmkernel-hostd-vpxa, vsphere-vs-hyper-v-vergelijking]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Een snelle naslag van vSphere-termen, zodat je documentatie, alarmen en gesprekken correct leest.

## Wanneer gebruik je dit?

- Je begint in een vSphere-omgeving en komt onbekende afkortingen tegen.
- Je schrijft documentatie en wilt consistente termen gebruiken.

## Platform en beheer

| Term | Betekenis |
|---|---|
| ESXi | De hypervisor die op de server draait |
| vCenter Server | Centrale beheerserver voor meerdere ESXi-hosts |
| VCSA | vCenter Server Appliance: vCenter als VM-appliance |
| vSphere Client | De webinterface van vCenter |
| Host Client | De webinterface van een enkele ESXi-host (`/ui`) |
| DCUI | Direct Console User Interface: de tekstconsole op de host |
| SSO | Single Sign-On: authenticatie voor vCenter |
| VMkernel | De kern van ESXi |
| hostd, vpxa | Host-agent en vCenter-agent op de host |
| Cluster | Groep hosts met gedeelde resources en functies als DRS en HA |
| Datacenter, Folder | Containerobjecten voor inventarisordening |

## Opslag

| Term | Betekenis |
|---|---|
| Datastore | Logische opslagplek voor VM-bestanden |
| VMFS | Het clusterbestandssysteem van VMware voor blokopslag |
| NFS | Netwerkbestandssysteem dat als datastore kan worden gekoppeld |
| vSAN | VMware's software-defined opslag over hosts heen |
| VMDK | Virtuele schijf van een VM |
| Thin / Thick | Schijfformaten (zie artikel over schijfformaten) |
| APD / PDL | All Paths Down / Permanent Device Loss: opslagpaden verloren |

## Netwerk

| Term | Betekenis |
|---|---|
| vSwitch (VSS) | Standard switch op een enkele host |
| vDS (VDS) | Distributed switch, centraal beheerd over meerdere hosts |
| Portgroup | Groep poorten met gemeenschappelijk beleid en VLAN |
| VMkernel-adapter (vmk) | Virtuele adapter voor beheer, vMotion, opslag en dergelijke |
| vmnic | Fysieke netwerkadapter van de host |
| Uplink | Verbinding van een switch naar een vmnic |

## Beschikbaarheid en resources

| Term | Betekenis |
|---|---|
| vMotion | Live migratie van een VM tussen hosts |
| Storage vMotion | Live migratie van VM-bestanden tussen datastores |
| DRS | Automatische verdeling van VM's over hosts |
| HA | Herstart van VM's na hostuitval |
| FT | Fault Tolerance: continue beschikbaarheid via een schaduw-VM |
| EVC | CPU-compatibiliteitsmodus voor vMotion tussen CPU-generaties |
| Shares / Reservation / Limit | Instellingen voor resourceverdeling |
| Admission control | Reservering van failovercapaciteit |

## VM en beheer

| Term | Betekenis |
|---|---|
| VMX / VMDK | Configuratiebestand en schijfbestand van een VM |
| Snapshot | Bevroren toestand van schijven en optioneel geheugen |
| Template | Sjabloon-VM voor uitrol |
| Content Library | Bibliotheek met templates, OVF's en ISO's |
| OVF / OVA | Standaard uitwisselformaat voor VM's en appliances |
| VMware Tools | Gastsoftware voor integratie |
| VADP / CBT | API voor back-up en Changed Block Tracking |
| vLCM | vSphere Lifecycle Manager voor patching en upgrades |
| PSOD | Purple Screen of Death: kernelcrash van ESXi |
| PowerCLI | PowerShell-module voor vSphere-automatisering |

## Veelvoorkomende fouten

- **vCenter en ESXi door elkaar halen:** vCenter is de beheerlaag, ESXi de hypervisor.
- **Datastore en VMFS verwarren:** een datastore kan ook NFS of vSAN zijn.
- **vSwitch en portgroup door elkaar halen.**

## Controle achteraf

- Je kunt zonder naslag uitleggen wat ESXi, vCenter, datastore en cluster zijn.
- Documentatie gebruikt één term per begrip.

## Waarschuwingen

> [!WAARSCHUWING] Productnamen en functies wijzigen. Controleer termen en versies in de actuele Broadcom-documentatie.

---
id: vsphere-cluster-ontwerpchecklist
title: Ontwerpchecklist voor een vSphere-cluster
category: virtualisatie
subcategory: VMware ESXi en vSphere
description: Een praktische checklist met ontwerpvragen voor een vSphere-cluster: hosts, netwerk, opslag, beschikbaarheid, beveiliging, beheer en back-up.
kind: reference
platform: VMware vSphere 7.0 en 8.0
version: vSphere 7.0 en 8.0; compatibiliteit en limieten per versie controleren
difficulty: gevorderd
tech: [VMware, vSphere, ontwerp]
tags: [ontwerp, design, checklist, cluster, vsphere design, n+1, netwerkontwerp, opslagontwerp, beschikbaarheid, beveiliging, back-up, beheer, capaciteit, documentatie, hcl]
wp: [P2-K1-W1, B1-K2-W1]
related: [vsphere-capaciteitsplanning-vcpu-pcpu-geheugen, esxi-hardening-checklist, vsphere-ha-werking-heartbeat-isolatie]
status: unverified
source: VMware vSphere documentatie (hoofdpagina, niet live gecontroleerd) | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd
---

## Doel

Een checklist met vragen die je beantwoordt voor je een vSphere-cluster bouwt of beoordeelt. Het is een denkraamwerk, geen vervanging van leveranciersrichtlijnen.

## Wanneer gebruik je dit?

- Bij het ontwerpen van een nieuw cluster.
- Bij een review van een bestaande omgeving.
- Bij voorbereiding op een uitbreiding of migratie.

## 1. Eisen en kaders

- Welke workloads draaien er, en wat zijn hun beschikbaarheids- en prestatie-eisen?
- Wat zijn RPO en RTO?
- Welke wet- en regelgeving of intern beleid geldt (bijvoorbeeld voor logging en toegang)?
- Welke budget- en ruimtebeperkingen gelden?

## 2. Hosts

- Staat de hardware (server, netwerkkaarten, opslagcontrollers, firmware) op de VMware-compatibiliteitslijst voor de gekozen ESXi-versie?
- Zijn de hosts zo gelijk mogelijk (CPU-generatie, geheugen, netwerk)? Zo niet, is EVC ingepland?
- Is er N+1-capaciteit voor geheugen en CPU (zie het capaciteitsartikel)?
- Hoe is het opstartmedium en de coredump-locatie geregeld?

## 3. Netwerk

- Zijn beheer, vMotion, opslag, back-up en VM-verkeer logisch gescheiden met VLAN's?
- Zijn er minimaal twee uplinks per verkeerssoort op twee fysieke switches?
- Is het NIC-teamingbeleid afgestemd met de fysieke switches?
- Is de MTU consequent ingesteld waar je jumbo frames gebruikt?
- Standard of distributed switch, en hoe wordt dat beheerd?

## 4. Opslag

- Welk opslagtype (blok, NFS, vSAN) en welke redundantie?
- Welk schijfformaat en welk beleid voor thin provisioning en alarmen?
- Is er voldoende vrije ruimte voor snapshots, back-ups en groei?
- Zijn er meerdere paden naar de opslag en is multipathing gecontroleerd?

## 5. Beschikbaarheid en resources

- DRS: welk automatiseringsniveau en welke affinityregels?
- HA: admission control, heartbeat-datastores en isolatiereactie.
- Welke VM's hebben herstartprioriteit?
- Zijn er VM's die FT of applicatieclustering nodig hebben?

## 6. Beheer en beveiliging

- vCenter-ontwerp: back-up van vCenter, rollen, permissies en SSO-identiteitsbronnen.
- Hardening van hosts: SSH uit, lockdown, firewall, NTP, syslog.
- Patchstrategie met Lifecycle Manager en testen voor uitrol.
- Certificaatbeheer en wachtwoordbeleid.

## 7. Back-up en herstel

- VM-back-up met VADP, geteste restores en een kopie buiten het cluster.
- Back-up van hostconfiguratie en van vCenter.
- Herstelprocedures: wat als vCenter of een datastore wegvalt?

## 8. Operationeel

- Naamgevings- en taggingbeleid voor objecten.
- Monitoring en alarmen (datastoregebruik, snapshots, HA-status, hardware).
- Documentatie: ontwerp, IP-plan, VLAN-overzicht, runbooks.
- Wie beheert wat, en hoe verloopt wijzigingsbeheer?

## Veelvoorkomende fouten

- **Alleen op prestaties ontwerpen en beschikbaarheid vergeten.**
- **Geen testomgeving voor patches.**
- **Documentatie die niet wordt bijgewerkt.**
- **Een single point of failure in netwerk of opslag.**

## Controle achteraf

- Elke sectie heeft een besluit of een bewuste afwijking met motivatie.
- Het ontwerp is door een collega gereviewd.
- Er is een geteste herstelprocedure voor de belangrijkste storingsscenario's.

## Waarschuwingen

> [!WAARSCHUWING] Controleer compatibiliteit, limieten en best practices in de actuele Broadcom-documentatie en de documentatie van je hardwareleverancier. Deze lijst is niet live gecontroleerd.
