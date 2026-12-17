---
id: virt-unikernels-concept
title: Unikernels: concept, voorbeelden en wanneer je ze inzet
category: virtualisatie
subcategory: Concepten
description: Legt uit hoe een unikernel applicatie en minimale kernel combineert tot één image en waar dat nuttig is.
kind: concept
platform: Linux, KVM, QEMU
difficulty: gevorderd
tech: [Unikernel, KVM, QEMU]
tags: [unikernel, mirageos, unikraft, osv, micro-vm, hypervisor]
wp: [B1-K1-W1]
status: general
source: Unikraft | https://unikraft.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een unikernel is een image dat alleen de applicatie en de onderdelen van een besturingssysteem bevat die nodig zijn. Je leert hoe dat verschilt van een gewone VM en een container, en wanneer het zinvol is.

## Hoe het werkt

Bij een gewone VM draait een volledig besturingssysteem met veel diensten, drivers en gebruikersruimte. Bij een unikernel wordt de applicatie samen met een kleine bibliotheek-kernel gecompileerd tot één image. Dat image start direct op een hypervisor zoals KVM of Xen. Er is één proces en één adresruimte, dus geen shell, geen SSH en geen losse gebruikers.

| Eigenschap | Gewone VM | Container | Unikernel |
| --- | --- | --- | --- |
| Kernel | Volledig OS per VM | Gedeelde hostkernel | Eigen minimale kernel in het image |
| Opstarttijd | Seconden tot minuten | Milliseconden tot seconden | Meestal milliseconden |
| Imagegrootte | Honderden MB tot GB | Tientallen tot honderden MB | Vaak enkele MB |
| Aanvalsoppervlak | Groot | Gemiddeld, gedeelde kernel | Klein |
| Inloggen en debuggen | Eenvoudig | Eenvoudig | Beperkt |

## Bekende projecten

- **MirageOS**: unikernels in OCaml.
- **Unikraft**: modulaire bouwomgeving die bestaande applicaties kan omzetten.
- **OSv**: draait een enkele Linux-applicatie op een lichte kernel.
- **Nanos**: unikernel-kernel die ELF-programma's start op een hypervisor.

## Wanneer wel en niet

1. Wel: netwerkdiensten met veel instanties die snel moeten starten, bijvoorbeeld per verzoek of voor edge-functies.
2. Wel: omgevingen waar een klein aanvalsoppervlak zwaar weegt.
3. Niet: toepassingen die meerdere processen, een shell of veel systeemhulpmiddelen nodig hebben.
4. Niet: als je team niet kan werken zonder traditionele monitoring en debugging op het systeem zelf.

## Veelgemaakte fouten

- **Een unikernel zien als vervanging van alle containers.** Het is een aanvulling voor specifieke gevallen.
- **Geen plan voor logging.** Zonder shell stuur je logs en metrics naar buiten via het netwerk of de seriële console.
- **Aannemen dat elke applicatie draait.** Programma's die `fork()` gebruiken, passen vaak niet.

## Controle achteraf

- Je kunt in een tabel uitleggen hoe een unikernel verschilt van VM en container.
- Je kunt twee voorbeelden van unikernel-projecten noemen.
- Je weet voor een gegeven applicatie of die één proces gebruikt en dus geschikt kan zijn.
- Je hebt een route voor logging bedacht voordat je het image uitrolt.

---
id: virt-criu-container-checkpoint
title: Checkpoint en restore van containers met CRIU en podman container checkpoint
category: virtualisatie
subcategory: Containers
description: Laat zien hoe je de toestand van een draaiende container bevriest, opslaat en elders hervat.
kind: procedure
platform: Linux, Podman, CRIU
difficulty: gevorderd
tech: [Podman, CRIU, Linux]
tags: [criu, podman, checkpoint, restore, container, live-migratie]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Podman | https://podman.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

CRIU (Checkpoint/Restore In Userspace) bevriest de processen van een container en schrijft hun geheugen en toestand naar schijf. Je kunt de container later, of op een andere host, op dezelfde plek laten verdergaan. Dit gebruik je voor onderhoud zonder koude start of om een zware opstart over te slaan.

## Voorwaarden

- Een recente Linux-host met `criu` geïnstalleerd en Podman met een geschikte runtime zoals `crun`.
- Meestal een rootful container, dus uitvoeren als root.
- Dezelfde of een vergelijkbare CPU en kernel op de doelhost.

Controleer eerst of de kernel CRIU ondersteunt.

```bash safe
sudo criu check
sudo podman info | grep -i ociruntime
```

## Stappen

Start een testcontainer.

```bash change
sudo podman run -d --name demo docker.io/library/nginx:latest
```

Maak een checkpoint en bewaar het in een archief. De container stopt daarbij standaard.

```bash change
sudo podman container checkpoint demo --export=/tmp/demo.tar.gz
```

Herstel de container op dezelfde of een andere host.

```bash change
sudo podman container restore --import=/tmp/demo.tar.gz
```

Wil je dat de container blijft draaien tijdens het checkpoint, gebruik dan `--leave-running`. Zonder `--export` blijft het checkpoint lokaal bij de container, en herstel je met `podman container restore demo`.

## Beperkingen

| Onderwerp | Let op |
| --- | --- |
| Open netwerkverbindingen | Vereisen extra opties zoals `--tcp-established` |
| Hardware zoals GPU's | Meestal niet te bewaren |
| Rootless containers | Vaak beperkt of niet ondersteund |
| Andere kernel of CPU | Herstel kan mislukken |

## Veelgemaakte fouten

- **Het archief als backup zien.** Het bevat geheugeninhoud, mogelijk met wachtwoorden of sleutels; bescherm het bestand.
- **Herstellen op een afwijkende CPU.** Controleer eerst de CPU-generatie.
- **Vergeten dat de oorspronkelijke container blijft staan.** Verwijder of hernoem die voor je op dezelfde host importeert.

## Controle achteraf

```bash safe
sudo podman ps
sudo podman logs demo
```

- De container staat weer op `running`.
- De logs tonen dat de dienst is doorgegaan en niet opnieuw is opgestart.

---
id: virt-wasm-containers-wasi
title: WebAssembly en WASI als lichtgewicht alternatief voor containers
category: virtualisatie
subcategory: Concepten
description: Beschrijft hoe Wasm-runtimes zoals wasmtime werken en hoe ze zich verhouden tot containers.
kind: concept
platform: Linux, Windows, wasmtime
difficulty: gevorderd
tech: [WebAssembly, WASI, wasmtime]
tags: [webassembly, wasm, wasi, wasmtime, sandbox, container]
wp: [B1-K1-W1]
status: general
source: Wasmtime | https://wasmtime.dev/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

WebAssembly (Wasm) is een compact binair formaat dat in een afgeschermde sandbox draait. Met WASI (WebAssembly System Interface) krijgt zo'n module gecontroleerde toegang tot bestanden en netwerk buiten de browser. Je leert hoe dit zich verhoudt tot containers.

## Vergelijking met containers

| Eigenschap | Container | Wasm-module |
| --- | --- | --- |
| Inhoud | Programma plus besturingssysteemlagen | Alleen gecompileerde module |
| Platform | Gebonden aan CPU-architectuur en OS | Draait op elke host met een runtime |
| Isolatie | Kernel-namespaces en cgroups | Sandbox van de runtime, standaard geen rechten |
| Start | Snel | Zeer snel |
| Toegang tot bestanden | Via volumes | Alleen mappen die je expliciet doorgeeft |
| Ecosysteem | Zeer breed | Nog beperkter, afhankelijk van de taal |

## Een module draaien

Installeer een runtime zoals `wasmtime` en controleer de versie.

```bash safe
wasmtime --version
```

Een Rust-programma compileer je naar WASI. De targetnaam is `wasm32-wasip1` in recente Rust-versies; oudere versies gebruiken `wasm32-wasi`.

```bash change
rustup target add wasm32-wasip1
cargo build --release --target wasm32-wasip1
```

Draai de module en geef alleen de huidige map door.

```bash change
wasmtime run --dir=. target/wasm32-wasip1/release/app.wasm
```

Zonder `--dir` heeft de module geen toegang tot het bestandssysteem. Dat is het beveiligingsmodel: rechten geef je uitdrukkelijk.

## Wanneer kies je wat

1. Wasm: kleine functies, plug-ins en edge-werk waar snelle start en een kleine sandbox tellen.
2. Container: bestaande applicaties met veel afhankelijkheden, databases en diensten die systeemtools nodig hebben.
3. Samen: sommige containerruntimes, zoals `crun` met Wasm-ondersteuning, kunnen Wasm-modules als container starten. Controleer of jouw build dat bevat.

## Veelgemaakte fouten

- **Aannemen dat elke bibliotheek werkt.** Programma's die rauwe sockets of threads nodig hebben, hangen af van de WASI-ondersteuning van de runtime.
- **Rechten te ruim geven.** Geef niet `--dir=/` door; kies de kleinste map.

## Controle achteraf

- De module start en schrijft of leest alleen in de doorgegeven map.
- Een poging buiten die map te lezen mislukt met een toegangsfout.
- Je kunt in een zin uitleggen waarom een Wasm-module kleiner en draagbaarder is dan een container-image.

---
id: virt-vsan-esa-versus-osa
title: vSAN Express Storage Architecture versus Original Storage Architecture
category: virtualisatie
subcategory: VMware vSphere
description: Vergelijkt de opbouw, hardware-eisen en prestaties van vSAN ESA en OSA.
kind: reference
platform: VMware vSphere 8, vSAN
difficulty: gevorderd
tech: [vSAN, ESXi, vSphere]
tags: [vsan, esa, osa, nvme, migratie, hardware-eisen]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Broadcom vSAN | https://www.vmware.com/products/cloud-infrastructure/vsan | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Dit artikel richt zich op de praktische keuze en de migratie tussen de twee vSAN-architecturen: welke architectuur draait je cluster, wat vraagt ESA van je hardware en hoe stap je over.

## Kort verschil

| Onderdeel | OSA | ESA |
| --- | --- | --- |
| Schijfopbouw | Diskgroups met cache- en capaciteitsapparaat | Eén opslagpool, elke schijf draagt bij |
| Schijftypen | Hybride (SSD plus HDD) of all-flash | Alleen gecertificeerde NVMe-schijven |
| Beschikbaar in | Alle vSAN-versies | vSAN 8 en nieuwer |
| Hardware | Bredere keuze | Gecertificeerde ReadyNodes of de compatibiliteitslijst |
| Netwerk | 10 GbE is gangbaar | Snel netwerk aanbevolen, bijvoorbeeld 25 GbE |

## Welke architectuur draait mijn cluster

Op een host lees je de status van het cluster uit.

```bash safe
esxcli vsan cluster get
esxcli vsan storagepool list
esxcli vsan storage list
```

Geeft `storagepool list` schijven terug, dan is het een ESA-host. Toont `storage list` diskgroups, dan is het OSA.

## Overstappen

1. Controleer in de compatibiliteitslijst van Broadcom of je servers, NVMe-schijven en controllers ESA-gecertificeerd zijn.
2. Er is geen aanpassing op de plaats van een bestaand OSA-cluster naar ESA. Je bouwt een nieuw ESA-cluster.
3. Verplaats de VM's met vMotion en Storage vMotion of met een andere migratiemethode naar het nieuwe cluster.
4. Maak opslagbeleid aan dat past bij ESA en controleer na de migratie of de objecten compliant zijn.

## Veelgemaakte fouten

- **Bestaande hardware hergebruiken zonder certificering.** Niet-gecertificeerde schijven worden niet ondersteund.
- **Het netwerk onderschatten.** ESA haalt zijn voordeel pas bij voldoende bandbreedte.
- **Denken dat een upgrade van vSphere automatisch OSA naar ESA maakt.** De architectuur kies je bij het aanmaken van het cluster.

## Controle achteraf

- Je weet van elk cluster of het OSA of ESA is, op basis van `esxcli`-uitvoer.
- De hardware staat op de compatibiliteitslijst voor de gekozen architectuur.
- Na migratie zijn alle VM's bereikbaar en toont vSAN geen non-compliant objecten.

---
id: virt-vsan-stretched-cluster-vmsc
title: vSAN stretched cluster en vSphere Metro Storage Cluster: concept en eisen
category: virtualisatie
subcategory: VMware vSphere
description: Verklaart hoe een cluster over twee locaties met een witness beschikbaar blijft bij uitval van een site.
kind: concept
platform: VMware vSphere, vSAN
difficulty: gevorderd
tech: [vSAN, vSphere, HA]
tags: [stretched cluster, vmsc, witness, metro, hoge beschikbaarheid, fault domain]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Broadcom vSAN | https://www.vmware.com/products/cloud-infrastructure/vsan | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een stretched cluster verdeelt de hosts van één cluster over twee locaties. Valt een locatie uit, dan starten de VM's op de andere. Je leert hoe dit werkt en welke eisen gelden.

## Opbouw

- Twee **datasites** met elk evenveel hosts. In vSAN heten ze de voorkeurs- en de secundaire fault domain.
- Een **witness** op een derde locatie. Die bewaart alleen metadata en zorgt voor een meerderheid bij uitval.
- Elke VM-component staat gespiegeld: een kopie per site, plus witnesscomponenten.

Zonder witness kan het cluster bij uitval van de verbinding niet bepalen welke site gelijk heeft (split-brain). Met de witness houdt één site het quorum.

## Vergelijking met VMSC

| Aspect | vSAN stretched cluster | VMSC met extern storagesysteem |
| --- | --- | --- |
| Opslag | vSAN in het cluster | Gespiegelde externe opslag (metro-storage) |
| Tiebreaker | Witness-host of -appliance | Arbiter of witness van de storageleverancier |
| Beheer | Via opslagbeleid in vSphere | Via de storage- en replicatietool van de leverancier |

## Eisen

| Onderdeel | Richtlijn |
| --- | --- |
| Latentie tussen de datasites | Laag, volgens de vSAN-documentatie enkele milliseconden |
| Latentie naar de witness | Ruimer, maar begrensd door de leverancier |
| Bandbreedte tussen sites | Voldoende voor schrijfverkeer, afhankelijk van de schrijfsnelheid |
| Witness | Op een derde locatie, nooit op de datasites zelf |

Exacte waarden verschillen per versie. Lees die in de documentatie van jouw versie.

## Instellingen die ertoe doen

1. Kies in het opslagbeleid de gewenste site-tolerantie, bijvoorbeeld spiegeling over beide sites.
2. Stel DRS-regels in met voorkeur voor een site per VM-groep, als zachte regel.
3. Controleer de isolatieadressen van HA voor elke site.

Controleer de clusterleden op een host.

```bash safe
esxcli vsan cluster get
```

## Veelgemaakte fouten

- **Witness op een van de datasites.** Dan is de bescherming nutteloos.
- **Geen testplan.** Test de uitval van een site en de witness voordat het cluster in productie gaat.
- **Harde DRS-regels.** Die kunnen een herstart blokkeren.

## Controle achteraf

- De witness is bereikbaar en toont gezond in de vSAN-gezondheid.
- Een geplande uitval van één site laat de VM's op de andere site starten.
- Na herstel synchroniseren de objecten en worden VM's terug verdeeld.

---
id: virt-vsan-skyline-health-resync
title: vSAN-gezondheid controleren: Skyline Health, resync en objectcompliance
category: virtualisatie
subcategory: VMware vSphere
description: Beschrijft welke vSAN-controles je dagelijks uitvoert en hoe je resync-activiteit en non-compliant objecten leest.
kind: procedure
platform: VMware vSphere, vSAN
difficulty: gemiddeld
tech: [vSAN, ESXi, vSphere]
tags: [vsan, skyline health, resync, compliance, objecten, monitoring]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Broadcom vSAN | https://www.vmware.com/products/cloud-infrastructure/vsan | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je voert een vaste gezondheidscontrole van vSAN uit en leert resync-activiteit en objectstatus te lezen, zodat je problemen vindt voordat data in gevaar komt.

## Dagelijkse controle in de vSphere Client

1. Open het cluster en ga naar **Monitor**, dan **vSAN**.
2. Kies **Skyline Health**. Groen is in orde, geel is een waarschuwing, rood is een fout.
3. Open elke niet-groene test en lees de beschrijving en de getroffen hosts.
4. Kies bij **Resyncing objects** hoeveel data er nog gesynchroniseerd wordt en hoe lang dat naar schatting duurt.
5. Bekijk bij **Virtual Objects** de status van de objecten.

## Wat je ziet

| Status | Betekenis |
| --- | --- |
| Compliant | Het object voldoet aan het opslagbeleid |
| Non-compliant | Er zijn te weinig kopieën of componenten voor het beleid, vaak tijdelijk na een uitval |
| Reduced availability with no rebuild | Er ontbreekt een kopie en vSAN bouwt die nog niet opnieuw op, bijvoorbeeld tijdens de wachttijd |
| Inaccessible | Te veel componenten zijn weg, het object is niet leesbaar |

Resync is normaal na onderhoud, een beleidswijziging of een schijfuitval. Veel resync zonder oorzaak is een signaal.

## Via de commandoregel

```bash safe
esxcli vsan health cluster list
esxcli vsan debug resync summary get
esxcli vsan debug object health summary get
```

De eerste regel toont de gezondheidstests, de tweede de resync-omvang, de derde het aantal objecten per status.

## Veelgemaakte fouten

- **Een host in onderhoud zetten terwijl er nog resync loopt.** Wacht tot de synchronisatie klaar is.
- **Rode tests negeren omdat de VM's doordraaien.** De bescherming kan al verminderd zijn.
- **Meerdere hosts tegelijk herstarten.** Doe het één voor één.

## Controle achteraf

- Skyline Health toont geen rode tests.
- Resyncing objects staat op nul of loopt af.
- Alle objecten zijn compliant, het aantal inaccessible objecten is nul.
- Je hebt bevindingen genoteerd met datum en tijd.

---
id: virt-esxi-secure-boot-tpm-attestatie
title: ESXi Secure Boot en TPM 2.0: host-attestatie in vCenter
category: virtualisatie
subcategory: VMware vSphere
description: Laat zien hoe UEFI Secure Boot en een TPM de integriteit van een ESXi-host aantonen en hoe je attestatiefouten oplost.
kind: troubleshooting
platform: VMware vSphere 7 en 8, ESXi
difficulty: gevorderd
tech: [ESXi, vCenter, TPM 2.0]
tags: [secure boot, tpm, attestatie, esxi, uefi, beveiliging]
wp: [B1-K3-W1, P2-K2-W1]
status: general
source: Broadcom vSphere | https://www.vmware.com/products/cloud-infrastructure/vsphere | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Secure Boot zorgt dat een ESXi-host alleen ondertekende code start. De TPM 2.0 legt metingen van het opstartproces vast. vCenter vergelijkt die metingen en toont zo of de host onaangetast is (attestatie). Je leert beide controleren en fouten oplossen.

## Voorwaarden

- Server met UEFI en een TPM 2.0-module die in de firmware is ingeschakeld.
- UEFI Secure Boot aan in de firmware.
- Alle VIB's op de host zijn ondertekend door VMware of een partner.

## Controleren op de host

```bash safe
/usr/lib/vmware/secureboot/bin/secureBoot.py -s
/usr/lib/vmware/secureboot/bin/secureBoot.py -c
esxcli system settings encryption get
```

Het eerste commando toont of Secure Boot aan staat, het tweede of de installatie bij Secure Boot past (onder meer of er niet-ondertekende VIB's zijn). Het derde toont onder meer de modus van de configuratiesleutel; de waarde `TPM` betekent dat die aan de TPM gekoppeld is.

## Attestatie in vCenter

Open het cluster in de vSphere Client en kies **Monitor**, dan **Security**. Daar zie je per host of attestatie geslaagd is. Een host die niet slaagt, toont een waarschuwing met de reden.

## Veelvoorkomende fouten

| Symptoom | Waarschijnlijke oorzaak | Aanpak |
| --- | --- | --- |
| Attestatie mislukt na firmware-update | De gemeten waarden zijn veranderd | Controleer de wijziging en laat de host opnieuw beoordelen volgens de documentatie |
| Secure Boot-fout bij opstarten | Een niet-ondertekende VIB of driver | Verwijder of vervang die door een ondertekende versie |
| TPM niet zichtbaar | Uitgeschakeld in firmware | Zet de TPM aan in de firmware |
| Host toont geen TPM-status | Verkeerde TPM-versie (1.2) | Gebruik een TPM 2.0-module |

## Veelgemaakte fouten

- **Secure Boot uitzetten om een driver te laten werken.** Zoek liever een ondertekende driver.
- **Firmware bijwerken zonder te noteren dat attestatie daarna kan veranderen.**

## Controle achteraf

- `secureBoot.py -s` meldt dat Secure Boot is ingeschakeld.
- `secureBoot.py -c` geeft geen fouten over niet-ondertekende VIB's.
- Het tabblad **Security** toont de host als geslaagd.

---
id: virt-vmrc-webconsole-vsphere
title: VMware Remote Console (VMRC) en de webconsole in vSphere gebruiken
category: virtualisatie
subcategory: VMware vSphere
description: Vergelijkt de browserconsole met VMRC en legt uit wanneer je welke gebruikt, bijvoorbeeld voor ISO's en USB.
kind: reference
platform: VMware vSphere 7 en 8
difficulty: beginner
tech: [vSphere, VMRC, ESXi]
tags: [vmrc, webconsole, console, iso, usb, vsphere client]
wp: [B1-K2-W1]
status: general
source: Broadcom VMware Remote Console | https://www.vmware.com/products/cloud-infrastructure/vsphere | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je kunt in vSphere op twee manieren de console van een VM openen. Hier leer je het verschil en kies je de juiste voor je taak.

## Console openen

1. Open een VM in de vSphere Client.
2. Kies op het tabblad **Summary** het console-venster.
3. Selecteer **Launch Web Console** of **Launch Remote Console**.

De webconsole draait in je browser en heeft niets nodig. VMRC is een apart programma dat je eenmalig installeert; de browser start het via een koppeling.

## Vergelijking

| Eigenschap | Webconsole | VMRC |
| --- | --- | --- |
| Installatie | Geen | Losse toepassing |
| Snelle toegang | Ja | Ja, na installatie |
| ISO van je eigen computer koppelen | Beperkt | Ja, via het apparatenmenu |
| USB-apparaten van je computer doorgeven | Nee | Ja |
| Meerdere schermen en volledig scherm | Beperkt | Beter |
| Gebruik achter strikte browserregels | Kan lastig zijn | Werkt los van de browser |

Dit hangt af van de versie. Controleer bij twijfel de documentatie van jouw release.

## Wanneer welke

1. Even snel inloggen of een melding bekijken: webconsole.
2. Een besturingssysteem installeren vanaf een ISO op je eigen laptop: VMRC.
3. Een USB-stick of dongle doorgeven: VMRC.
4. Geen rechten om software te installeren: webconsole, of een ISO uit een datastore.

Heb je PowerCLI, dan open je de console via de opdrachtregel.

```powershell safe
Open-VMConsoleWindow -VM "vm01"
```

## Veelgemaakte fouten

- **Een ISO van je laptop gebruiken voor een lange installatie.** Verbreekt de verbinding, dan stopt de installatie. Zet de ISO liever op een datastore.
- **De ISO gekoppeld laten staan.** Ontkoppel het cd-station na de installatie.
- **VMRC blokkeren via de browser.** Sta de koppeling toe in de browser.

## Controle achteraf

- Je kunt de console openen met beide methoden.
- Je hebt een ISO gekoppeld en weer losgekoppeld.
- Het cd-station van de VM staat op de gewenste instelling.

---
id: virt-esxi-hardwarestatus-sensoren
title: Hardwarestatus van een ESXi-host bewaken: sensoren, CIM-providers en vendor-addons
category: virtualisatie
subcategory: VMware vSphere
description: Beschrijft hoe ESXi temperatuur, voedingen en schijfstatus uitleest en waar je hardwarealarmen ziet.
kind: reference
platform: VMware vSphere, ESXi
difficulty: gemiddeld
tech: [ESXi, vCenter, IPMI]
tags: [hardware, sensoren, cim, ipmi, vendor addon, alarmen, esxi]
wp: [B1-K3-W1, B1-K3-W2]
status: general
source: Broadcom vSphere | https://www.vmware.com/products/cloud-infrastructure/vsphere | unverified | niet live gecontroleerd (2026-12)
---

## Doel

ESXi leest de status van fysieke hardware uit en toont die in vCenter. Je leert waar je dit ziet en waarom de inhoud afhangt van de fabrikant van je server.

## Waar je het ziet

1. Selecteer de host in de vSphere Client.
2. Ga naar **Monitor**, dan **Hardware Health**.
3. Open de categorieën zoals temperatuur, voeding, ventilatoren en opslag.
4. Bekijk bij **Issues and Alarms** de actieve hardwarealarmen.

## Bronnen van sensorgegevens

| Bron | Wat het levert |
| --- | --- |
| IPMI en baseboard management controller | Temperatuur, ventilatoren, voedingen |
| CIM-providers van de leverancier | Uitgebreidere data, zoals RAID-controller en schijfstatus |
| Vendor-addon of aangepaste ESXi-image | Stuurprogramma's en agents van Dell, HPE, Lenovo en anderen |
| Beheerinterface van de server (zoals iDRAC of iLO) | Aanvullende, buiten ESXi om verzamelde status |

Zonder de juiste vendor-addon blijven sommige categorieën leeg of staan ze op onbekend. Gebruik daarom bij installatie de ESXi-image van je serverleverancier, of voeg de addon toe via lifecycle-beheer. Controleer bij de leverancier hoe nieuwere versies de gegevens ophalen, omdat dit per release kan veranderen.

## Via de commandoregel

```bash safe
esxcli hardware ipmi sdr list
esxcli hardware platform get
esxcli system wbem get
```

Het eerste toont de sensorlijst, het tweede model en serienummer, het derde of de WBEM-dienst voor CIM aan staat.

## Meldingen instellen

Maak in vCenter een alarm of gebruik de bestaande hardwarealarmen. Stel een actie in, zoals een e-mail of SNMP-trap. Test dat de melding aankomt.

## Veelgemaakte fouten

- **Alleen naar vCenter kijken.** Controleer ook de beheerinterface van de server.
- **Een generieke ESXi-image op speciale hardware.** Je mist dan de sensorgegevens.
- **Geen testmelding.** Een alarm dat nooit wordt gezien, helpt niet.

## Controle achteraf

- Hardware Health toont alle verwachte categorieën.
- `esxcli hardware ipmi sdr list` geeft sensoren met een waarde.
- Een testalarm bereikt de beheerder.

---
id: virt-vsphere-vm-bootopties
title: VM-bootopties in vSphere: bootvertraging, firmware-setup forceren en Secure Boot
category: virtualisatie
subcategory: VMware vSphere
description: Laat zien hoe je via de VM-opties de BIOS/EFI-setup opent, een bootvertraging instelt en Secure Boot regelt.
kind: procedure
platform: VMware vSphere, ESXi
difficulty: gemiddeld
tech: [vSphere, PowerCLI, ESXi]
tags: [bootopties, bios, efi, secure boot, bootvertraging, vmx]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Broadcom vSphere | https://www.vmware.com/products/cloud-infrastructure/vsphere | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een VM start razendsnel, soms te snel om op een toets te drukken. Via de bootopties open je de firmware-setup, stel je een vertraging in of kies je Secure Boot.

## Via de vSphere Client

1. Zet de VM uit als je firmware of Secure Boot wilt wijzigen.
2. Kies **Edit Settings**, dan het tabblad **VM Options**.
3. Open **Boot Options**.
4. Pas de gewenste instellingen aan en kies **OK**.

| Instelling | Werking |
| --- | --- |
| Firmware | BIOS of EFI. Wissel alleen bij een nieuwe of nog niet geïnstalleerde VM. |
| Secure Boot | Alleen beschikbaar bij EFI. Start alleen ondertekende bootloaders. |
| Boot Delay | Vertraging in milliseconden voor het opstarten, zodat je een toets kunt indrukken. |
| Force BIOS setup | De volgende start opent de firmware-setup, daarna schakelt de optie zichzelf uit. |

## Via PowerCLI

```powershell change
$vm = Get-VM -Name "vm01"
$spec = New-Object VMware.Vim.VirtualMachineConfigSpec
$spec.BootOptions = New-Object VMware.Vim.VirtualMachineBootOptions
$spec.BootOptions.BootDelay = 5000
$spec.BootOptions.EnterBIOSSetup = $true
$vm.ExtensionData.ReconfigVM($spec)
```

Dit zet een bootvertraging van vijf seconden en opent bij de volgende start de firmware-setup.

## Overeenkomende instellingen in het VMX-bestand

| Optie | Doel |
| --- | --- |
| `bios.bootDelay` | Vertraging in milliseconden |
| `bios.forceSetupOnce` | Setup één keer forceren |
| `uefi.secureBoot.enabled` | Secure Boot aan of uit |

Wijzig het VMX-bestand alleen bij een uitgeschakelde VM en maak eerst een kopie.

## Veelgemaakte fouten

- **Secure Boot aanzetten bij een BIOS-VM.** Dat werkt alleen met EFI.
- **Van BIOS naar EFI wisselen bij een geïnstalleerd systeem.** Het besturingssysteem start dan meestal niet meer.
- **Bootvertraging laten staan.** Dat vertraagt elke start; haal de waarde na gebruik weg.
- **Een niet-ondertekend besturingssysteem met Secure Boot.** De VM start dan niet.

## Controle achteraf

- Bij de volgende start verschijnt de firmware-setup, of de vertraging is merkbaar.
- Binnen het gast-OS bevestigt een tool dat Secure Boot actief is, bijvoorbeeld `Confirm-SecureBootUEFI` in PowerShell op Windows.
- De optie voor het forceren van de setup staat daarna weer uit.
