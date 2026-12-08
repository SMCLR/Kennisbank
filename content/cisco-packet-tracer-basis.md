---
id: pt-installatie-interface-werkruimte
title: Packet Tracer: interface, werkruimte, PDU-inspectie en tijdsbesturing
category: cisco
subcategory: Packet Tracer
description: Volledige rondleiding door de Cisco Packet Tracer-werkomgeving: Logical en Physical view, Fast Forward Time, clusters, notities, voorkeuren en effectief werken met grote topologieën.
kind: procedure
platform: Cisco Packet Tracer 8.x (Windows, macOS, Linux)
difficulty: beginner
tech: [Cisco Packet Tracer, Cisco IOS]
tags: [packet tracer, interface, logical view, physical view, fast forward time, cluster, pdu, werkruimte, voorkeuren, labels, topologie]
wp: [B1-K2-W1]
related: [cisco-packet-tracer-werken-met, pt-apparaten-kiezen-en-modules, pt-bekabeling-console-en-terminal, pt-simulatiemodus-pdu-analyse]
status: practice
errorcodes: []
source: Cisco Networking Academy – Packet Tracer | https://www.netacad.com/cisco-packet-tracer | official | 2026-12-08
---

## Doel

Wie grotere Cisco-netwerken bouwt in Packet Tracer verliest snel het overzicht zonder de juiste instellingen en sneltoetsen. In dit artikel richt je de werkruimte in zoals docenten en netwerkbeheerders dat doen bij complexe labs en examenopdrachten.

## Aanbevolen voorkeuren (Options > Preferences)

Stel deze opties direct na installatie in onder **Options > Preferences > Interface**:

| Instelling | Aanbevolen | Waarom |
|---|---|---|
| Always Show Port Labels in Logical Workspace | **Aan** | Je ziet direct of een kabel op `Fa0/1`, `Gig0/0` of `Gig0/0/1` zit zonder te hoveren |
| Show Device Model Labels | **Aan** | Direct onderscheid tussen 2960 (L2), 3560/3650 (L3) en 1941/4331 routers |
| Show Device Name Labels | **Aan** | Matcht je eigen `hostname`-plan (`SW-CORE-1`, `R-HQ`) |
| Show Link Lights | **Aan** | Direct zien of links groen (`up`), rood (`down`) of oranje (STP) zijn |
| Enable Cable Length Effects | **Uit** (bij standaard labs) | Voorkomt onverwacht signaalverlies op grote Logical-canvasen |
| CLI Font Size (tab Font) | **11–13 pt** | Veel rustiger lezen tijdens lange configuratiesessies |

> [!TIP] Zet onder **Options > Preferences > Administrative** of met `Ctrl+S` de gewoonte aan om elke 5 minuten op te slaan. Packet Tracer heeft geen automatische cloud-autosave.

## Logical View versus Physical View

- **Logical View (`Shift+L`)**: het standaard schema waarin je netwerken ontwerpt, bekabelt en test.
- **Physical View (`Shift+P`)**: toont steden, gebouwen, serverruimtes en 19-inch racks. Handig voor:
  - Kabels fysiek inpatchten in een patchpanel of rack (bij sommige NetAcad-opdrachten verplicht).
  - Controleren of een switch of router in het rack wel aanstaat (voeding/schakelaar).
  - Draadloos bereik (coverage-cirkel) van access points visualiseren.

## Tijdsbesturing: Realtime, Fast Forward en Power Cycle

Onderin het scherm staan drie cruciale knoppen die je voortdurend gebruikt:

1. **Fast Forward Time (`Alt+D`)**: spoelt de gesimuleerde klok 30 seconden vooruit. Onmisbaar wanneer switchpoorten oranje zijn door Spanning Tree (STP) of wanneer OSPF/HSRP moet convergeren. Twee keer klikken = 60 seconden direct vooruit.
2. **Power Cycle Devices (`Alt+S`)**: herstart alle apparaten tegelijk. Handig om te testen of je overal `copy running-config startup-config` hebt uitgevoerd — alles wat niet opgeslagen was, verdwijnt!
3. **Realtime vs. Simulation (`Shift+R` / `Shift+S`)**: schakel naar Simulation om pakketten per stap te inspecteren, en altijd terug naar Realtime om weer normaal te pingen en te configureren.

## Grote topologieën overzichtelijk houden

Gebruik vanaf 4 apparaten deze vaste indeling:

- **Kleurvlakken (`Draw Rectangle` / `Draw Ellipse`)**: markeer elk VLAN of elke vestiging met een zacht pastelvlak (bijv. VLAN 10 lichtblauw, DMZ lichtoranje, WAN/ISP lichtgrijs).
- **Place Note (`N`)**: zet naast elke router/switch het IP-plan, subnetmasker en de VLAN-tabel.
- **Clusters (`New Cluster`)**: groepeer bijvoorbeeld een hele nevenvestiging of het ISP-netwerk in één cloud-icoon zodat de hoofdtopologie overzichtelijk blijft.
- **Apparaatnamen synchroon houden**: pas zowel de **Display Name** in het canvas als de `hostname` in de CLI aan zodat ze identiek zijn.

## Handige sneltoetsen

| Sneltoets | Actie |
|---|---|
| `Esc` | Terug naar selectiepijl |
| `N` | Notitie plaatsen |
| `Delete` | Verwijdermodus (let op: klik daarna weer op `Esc`!) |
| `P` | Simple PDU plaatsen (snelle ping-test tussen twee apparaten) |
| `C` | Complex PDU plaatsen (eigen poortnummer, TCP/UDP, TTL) |
| `Alt+D` | Fast Forward Time (+30 seconden) |
| `Ctrl+Z` / `Ctrl+Y` | Ongedaan maken / opnieuw |

> [!LET OP] Na het drukken op `Delete` blijft de cursor een kruisje. Klik je daarna op een router om de CLI te openen, dan verwijder je de router. Druk altijd direct op `Esc` na het verwijderen.

---
id: pt-apparaten-kiezen-en-modules
title: Packet Tracer: juiste Cisco-apparaten, modellen en modules kiezen
category: cisco
subcategory: Packet Tracer
description: Overzicht van alle belangrijke routers, switches, firewalls en eindapparaten in Cisco Packet Tracer: wanneer kies je welk model, welke uitbreidingsmodules heb je nodig en veelvoorkomende hardware-valkuilen zoals de 3650-voeding.
kind: reference
platform: Cisco Packet Tracer 8.x
difficulty: beginner
tech: [Cisco Packet Tracer, Cisco IOS, Catalyst, ISR, ASA]
tags: [packet tracer, 2960, 3560, 3650, 1941, 2911, 4321, 4331, 2811, asa 5506, hwic-2t, nim-2t, modules, voeding, hardware]
wp: [B1-K2-W1, P2-K1-W1]
related: [pt-installatie-interface-werkruimte, pt-bekabeling-console-en-terminal, pt-layer3-switch-svi-routing, pt-asa-firewall-basis-en-dmz, pt-voip-ip-telefonie-basis]
status: practice
errorcodes: []
source: Cisco Networking Academy – Packet Tracer | https://www.netacad.com/cisco-packet-tracer | official | 2026-12-08
---

## Doel

Een van de meest gemaakte fouten in Packet Tracer is het kiezen van het verkeerde model apparaat (bijvoorbeeld een 2960 gebruiken voor Layer 3-routing, of vergeten een voeding in de 3650 te slepen). Deze naslag helpt je direct de juiste hardware en modules kiezen.

## Routers in Packet Tracer

| Model | Standaard poorten | IOS / kenmerken | Wanneer kiezen? |
|---|---|---|---|
| **1941** | 2× GigabitEthernet (`G0/0`, `G0/1`) | IOS 15.x, 2× HWIC-slots | Standaard keuze voor kleine labs, Router-on-a-Stick, OSPF, NAT, ACL |
| **2911** | 3× GigabitEthernet (`G0/0`–`G0/2`) | IOS 15.x, 4× HWIC-slots | Ideaal als je 3 LAN/WAN-koppelingen nodig hebt (bijv. LAN + DMZ + ISP) |
| **4321 / 4331** | 2× of 3× GigabitEthernet (`G0/0/0`, `G0/0/1`, `G0/0/2`) | IOS-XE stijl poortnamen, NIM-slots | Moderne NetAcad/CCNA-labs; let op de 3-delige poortnotatie `G0/0/0`! |
| **2811** | 2× FastEthernet (`Fa0/0`, `Fa0/1`) | Ondersteunt **CallManager Express (`telephony-service`)** | **Verplicht** voor VoIP / IP-telefonie labs in Packet Tracer |
| **Router-PT** | Modulair (leeg/mix) | Oudere generieke simulator-router | Vermijden bij moderne labs; gebruik liever 1941, 2911 of 4331 |

## Switches in Packet Tracer

| Model | Laag | Standaard poorten | Belangrijke bijzonderheden |
|---|---|---|---|
| **2960-24TT** | Layer 2 | 24× `Fa0/1–24`, 2× `Gig0/1–2` | Standaard access-switch; geen `ip routing`, wel VLAN's, trunks, STP, Port Security, EtherChannel |
| **3560-24PS** | Layer 3 | 24× `Fa0/1–24` (PoE), 2× `Gig0/1–2` | Klassieke L3-switch; **let op**: vereist `switchport trunk encapsulation dot1q` vóór `switchport mode trunk` |
| **3650-24PS** | Layer 3 | 24× `Gig1/0/1–24` (PoE), 4× `Gig1/1/1–4` | Moderne L3-switch (IOS-XE poortnamen). **Valkuil:** wordt standaard **zonder voeding** geleverd! |
| **Switch-PT** | Layer 2 | Modulair | Generiek; heeft minder IOS-commando's. Gebruik liever de **2960** |

> [!WAARSCHUWING] De **Catalyst 3650-24PS** start in Packet Tracer niet op totdat je op het tabblad **Physical** een voedingsmodule (**AC-POWER-SUPPLY**) in een van de twee voedingssleuven aan de achterkant sleept. Zonder voeding geeft de CLI de melding *"Device must be powered on"*.

## Firewalls, Wireless en Servers

| Apparaat | Categorie in PT | Gebruik |
|---|---|---|
| **ASA 5505 / 5506-X** | Security | Stateful firewall met zones (`inside`, `outside`, `dmz`), ASA-NAT en inspectie; 5506-X gebruikt routed interfaces (`Gig1/1`–`Gig1/8`), 5505 gebruikt switchpoorten + VLAN-interfaces |
| **WLC-2504 / WLC-3504** | Wireless Devices | Enterprise Wireless LAN Controller voor Lightweight Access Points (`LAP-PT` / `3702i`) |
| **AP-PT / Home Router** | Wireless Devices | Eenvoudige standalone Wi-Fi voor SOHO- en thuisnetwerken |
| **Server-PT** | End Devices | Alles-in-één server: DHCP, DNS, HTTP/HTTPS, SMTP/POP3, FTP, TFTP, NTP, Syslog, AAA (RADIUS/TACACS+) |

## Veelgebruikte uitbreidingsmodules

Een apparaat moet altijd **uitgezet worden** (aan/uit-schakelaar op het tabblad **Physical**) voordat je een module kunt plaatsen of verwijderen:

| Module | Past in | Functie |
|---|---|---|
| **HWIC-2T** | 1941, 2911 | Voegt 2 seriële WAN-poorten toe (`Serial0/0/0`, `Serial0/0/1`) |
| **NIM-2T** | 4321, 4331 | Voegt 2 seriële WAN-poorten toe voor ISR 4000-serie |
| **HWIC-4ESW** | 1941, 2911 | 4 Layer 2-switchpoorten in een router |
| **GLC-LH-SMD / PT-SWITCH-NM-1FGE** | 3650 / PT-Switch | Glasvezel (SFP) uplink-poort |
| **WMP300N** | PC-PT / Laptop-PT | Vervangt de bekabelde NIC door een Wi-Fi-adapter (verwijder eerst de oude NIC!) |

## Controleren of modules herkend zijn

Na het aanzetten van de router of switch controleer je in de CLI welke interfaces actief beschikbaar zijn:

```cisco safe
show ip interface brief
show inventory
```

Zie je een verwacht poorttype (zoals `Serial0/0/0`) niet terug, controleer dan op het tabblad **Physical** of de juiste module in het juiste slot zit en of de schakelaar weer op **aan** staat.

---
id: pt-bekabeling-console-en-terminal
title: Packet Tracer: bekabeling, linklampjes, seriële WAN-kabels en console-toegang
category: cisco
subcategory: Packet Tracer
description: Welke kabel je tussen welke apparaten gebruikt, hoe auto-MDIX werkt, wat rode en oranje linklampjes betekenen, hoe DCE/DTE op seriële links werkt en hoe je via een consolekabel op de CLI inlogt.
kind: procedure
platform: Cisco Packet Tracer 8.x
difficulty: beginner
tech: [Cisco Packet Tracer, Cisco IOS, Ethernet, RS-232]
tags: [packet tracer, bekabeling, straight-through, crossover, console, rs232, terminal, serieel, dce, dte, clock rate, linklampjes, auto-mdix]
wp: [B1-K2-W1]
related: [pt-apparaten-kiezen-en-modules, pt-basisconfiguratie-router-en-switch, pt-wan-serieel-en-gre-tunnel, pt-troubleshooting-stappenplan-osi]
status: practice
errorcodes: []
source: Cisco Networking Academy – Packet Tracer | https://www.netacad.com/cisco-packet-tracer | official | 2026-12-08
---

## Doel

Een correcte fysieke laag (OSI Laag 1) is de basis van elk lab. In dit artikel leer je foutloos de juiste kabels kiezen, linkstatussen interpreteren en via een echte consoleverbinding inloggen op routers en switches.

## Overzicht van kabeltypes

| Kabel in Packet Tracer | Icoon / kleur | Gebruik tussen |
|---|---|---|
| **Copper Straight-Through** | Zwarte doorgetrokken lijn | Ongelijke apparaten: PC ↔ Switch, Server ↔ Switch, Switch ↔ Router, AP ↔ Switch |
| **Copper Cross-Over** | Zwarte gestippelde lijn | Gelijke apparaten: Switch ↔ Switch, Router ↔ Router, PC ↔ PC, Router ↔ PC (tenzij auto-MDIX actief is) |
| **Console** | Lichtblauwe gebogen lijn | PC (`RS 232`) ↔ Router/Switch (`Console`) voor out-of-band beheer |
| **Fiber** | Oranje doorgetrokken lijn | Glasvezelpoorten (SFP/fiber-modules) tussen switches of routers |
| **Serial DCE** | Rode bliksem met klokje | WAN-verbinding tussen twee routers; de **DCE-kant** levert de `clock rate` |
| **Serial DTE** | Rode bliksem zonder klokje | Zelfde seriële verbinding, maar dan beginnend aan de DTE-kant |

> [!TIP] Kies bij examenopdrachten niet gedachteloos de automatische bliksemkabel: docenten en beoordelingsscripts controleren soms expliciet of de juiste poort (`Gig0/1` i.p.v. `Fa0/1`) en het juiste kabeltype is gebruikt.

## Betekenis van de linklampjes

| Kleur driehoekje | Betekenis | Actie |
|---|---|---|
| **Groen** | Fysieke link actief (`up/up`) | Geen actie nodig |
| **Knipperend groen** | Dataverkeer over de lijn | Normaal gedrag |
| **Oranje (amber)** | Switchpoort in Spanning Tree (Listening/Learning) of geblokkeerd (STP Blocking) | Klik 1–2× op **Fast Forward Time (`Alt+D`)**; blijft hij oranje, dan blokkeert STP een lus |
| **Rood** | Poort staat `administratively down` (`shutdown`), apparaat staat uit, verkeerde kabel of andere kant is down | Controleer voeding, kabeltype en voer `no shutdown` uit |

## Inloggen via Consolekabel en Terminal

In de praktijk (en in sommige Packet Tracer-examens waar de directe CLI-tab is vergrendeld) verbind je een laptop of pc met een **Console-kabel**:

1. Kies **Connections > Console** (lichtblauw).
2. Klik op de **PC/Laptop** en kies **RS 232**.
3. Klik op de **Router of Switch** en kies **Console**.
4. Open de PC > tab **Desktop** > **Terminal**.
5. Laat de standaard seriële instellingen staan (**9600 bps, 8 data bits, Parity None, 1 stop bit, Flow Control None**) en klik op **OK**.
6. Druk op **Enter** om de IOS-prompt te zien.

## Seriële WAN-verbinding: DCE en `clock rate`

Bij een seriële verbinding tussen twee routers (bijv. `R1` en `R2` met een `HWIC-2T`-module) heeft één kant een **klokje** (DCE). Controleer in de CLI welke kant DCE is:

```cisco safe
show controllers Serial0/0/0
```

Voorbeeld van wat je zoekt in de uitvoer:

```text output
Interface Serial0/0/0
Hardware is PowerQUICC MPC860
DCE V.35, clock rate 2000000
```

Stel op de **DCE-router** (indien nodig op oudere IOS-modellen) de `clock rate` in en zet beide kanten aan:

```cisco change
configure terminal
interface Serial0/0/0
 description WAN-naar-R2
 ip address 10.0.12.1 255.255.255.252
 clock rate 64000
 no shutdown
end
```

En op de **DTE-router** (`R2`):

```cisco change
configure terminal
interface Serial0/0/0
 description WAN-naar-R1
 ip address 10.0.12.2 255.255.255.252
 no shutdown
end
```

Pas zodra **beide** zijden `no shutdown` hebben gekregen, worden de lampjes groen en toont `show ip interface brief` status `up` en protocol `up`.

---
id: pt-basisconfiguratie-router-en-switch
title: Packet Tracer: complete basisconfiguratie van een Cisco-router en -switch
category: cisco
subcategory: Packet Tracer
description: Stap-voor-stap basisconfiguratie vanaf een lege Cisco-router en -switch in Packet Tracer: hostname, wachtwoorden, banner, DNS-lookup uitzetten, console-logging, beheer-SVI en opslaan.
kind: procedure
platform: Cisco Packet Tracer 8.x (IOS 15.x / IOS-XE)
difficulty: beginner
tech: [Cisco Packet Tracer, Cisco IOS]
tags: [packet tracer, basisconfiguratie, hostname, enable secret, banner motd, no ip domain-lookup, logging synchronous, service password-encryption, svi, default-gateway, copy running-config startup-config]
wp: [B1-K2-W1]
related: [pt-bekabeling-console-en-terminal, pt-ssh-en-beheertoegang, pt-vlans-en-accesspoorten, cisco-ios-switch-basis]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Doel

Elke nieuwe router of switch in een lab of examen begint met dezelfde basisstappen. Met deze vaste volgorde voorkom je irritante vertragingen (zoals DNS-lookups bij typefouten), beveilig je de toegang en vergeet je nooit op te slaan.

## Basisconfiguratie op een Cisco-router

Open de CLI van de router. Krijg je de vraag `Would you like to enter the initial configuration dialog? [yes/no]:`, antwoord dan altijd `no`.

```cisco change
enable
configure terminal
hostname R1
no ip domain-lookup
enable secret LabSecret2026!
service password-encryption
security passwords min-length 8

banner motd #
====================================================
ALLEEN GEAUTORISEERDE TOEGANG - R1 LABOMGEVING
====================================================
#

line console 0
 password ConsoleLab2026!
 login
 logging synchronous
 exec-timeout 10 0
exit

line vty 0 4
 password VtyLab2026!
 login
 logging synchronous
 exec-timeout 10 0
exit

interface GigabitEthernet0/0
 description LAN-Gateway-192.168.10.0/24
 ip address 192.168.10.1 255.255.255.0
 no shutdown
exit
end
copy running-config startup-config
```

### Wat doet elk commando?

| Commando | Functie |
|---|---|
| `no ip domain-lookup` | Voorkomt dat IOS bij een typefout 30 seconden gaat zoeken naar `Translating "shwo"...domain server (255.255.255.255)` |
| `enable secret ...` | Versleuteld wachtwoord voor Privileged EXEC (`#`) |
| `service password-encryption` | Verbergt platte-tekst wachtwoorden (zoals console/VTY) als type-7 in `show running-config` |
| `logging synchronous` | Voorkomt dat systeemmeldingen dwars door het commando heen worden geprint dat je aan het typen bent |
| `exec-timeout 10 0` | Logt inactieve sessies na 10 minuten automatisch uit |
| `copy running-config startup-config` | Slaat de configuratie op in NVRAM (`wr` werkt ook als afkorting) |

## Basisconfiguratie op een Cisco Layer 2-switch (2960)

Een Layer 2-switch heeft een **SVI** (Switch Virtual Interface, bijv. `interface vlan 99` of in eenvoudige labs `interface vlan 1`) én een **`ip default-gateway`** nodig om op afstand beheerbaar te zijn vanuit andere subnetten:

```cisco change
enable
configure terminal
hostname SW1
no ip domain-lookup
enable secret LabSecret2026!
service password-encryption

banner motd #
ALLEEN GEAUTORISEERDE TOEGANG - SW1
#

line console 0
 password ConsoleLab2026!
 login
 logging synchronous
 exec-timeout 10 0
exit

line vty 0 15
 password VtyLab2026!
 login
 logging synchronous
 exec-timeout 10 0
exit

interface Vlan1
 description Beheer-SVI
 ip address 192.168.10.2 255.255.255.0
 no shutdown
exit
ip default-gateway 192.168.10.1
end
copy running-config startup-config
```

> [!LET OP] Op een Layer 2-switch wordt `interface Vlan1` pas `up/up` wanneer er minstens één actieve switchpoort in VLAN 1 verbonden is (groen lampje). Zonder verbonden apparaat blijft de SVI `up/down`.

## Verificatie

Controleer na het instellen altijd met deze drie commando's:

```cisco safe
show ip interface brief
show running-config
show startup-config
```

Test daarna vanaf een aangesloten PC (bijv. `192.168.10.10 /24`, gateway `192.168.10.1`) in **Desktop > Command Prompt**:

```cmd safe
ping 192.168.10.1
ping 192.168.10.2
```

---
id: pt-ssh-en-beheertoegang
title: Packet Tracer: SSHv2 configureren en testen op routers en switches
category: cisco
subcategory: Packet Tracer
description: Volledige handleiding om veilig op afstand in te loggen met SSH versie 2 in Cisco Packet Tracer: domeinnaam, RSA-sleutels, lokale gebruiker, VTY-lijnen en testen vanaf een beheer-PC.
kind: procedure
platform: Cisco Packet Tracer 8.x (IOS 15.x)
difficulty: beginner
tech: [Cisco Packet Tracer, Cisco IOS, SSH]
tags: [packet tracer, ssh, sshv2, crypto key generate rsa, ip domain-name, transport input ssh, login local, vty, beheer, telnet uitzetten]
wp: [B1-K2-W1, P2-K2-W1]
related: [pt-basisconfiguratie-router-en-switch, pt-standaard-en-uitgebreide-acl, pt-casus-2-middelgroot-bedrijf-l3-switch]
status: official
errorcodes: []
source: Cisco – Configuring Secure Shell (SSH) on Cisco IOS | https://www.cisco.com/c/en/us/support/docs/security-implementation-technologies/secure-shell-ssh/4145-ssh.html | official | 2026-12-08
---

## Doel

Telnet verstuurt gebruikersnamen en wachtwoorden onversleuteld. In vrijwel elk praktijk- en examenlab moet je **SSHv2** inrichten en Telnet uitschakelen. In Packet Tracer werkt SSH op zowel routers (1941/2911/4331) als switches (2960/3560/3650).

## Vereisten vóór je begint

1. Het apparaat heeft een **unieke `hostname`** (niet de standaardnaam `Router` of `Switch`, anders weigert IOS de RSA-sleutel aan te maken).
2. Het apparaat heeft een bereikbaar **IP-adres** (router-interface of switch-SVI + `ip default-gateway`).

## Stap-voor-stap SSHv2 configureren

Voer onderstaande blokken uit op de router of switch:

```cisco change
configure terminal
hostname R1
ip domain-name lab.local
username admin privilege 15 secret AdminSSH2026!
crypto key generate rsa general-keys modulus 2048
ip ssh version 2
ip ssh time-out 60
ip ssh authentication-retries 3

line vty 0 4
 login local
 transport input ssh
 exec-timeout 5 0
exit
end
copy running-config startup-config
```

> [!INFO] Op sommige oudere switch-images in Packet Tracer (zoals een 2960) vraagt `crypto key generate rsa` interactief om de sleutellengte in plaats van `general-keys modulus 2048` op één regel te accepteren. Typ dan `crypto key generate rsa`, druk op Enter en typ `2048` (of `1024`).

### Waarom `login local` en `transport input ssh`?

- `login local` dwingt IOS om te controleren tegen de lokaal aangemaakte `username ... secret ...` in plaats van een gedeeld lijnwachtwoord.
- `transport input ssh` blokkeert Telnet volledig op de VTY-lijnen.
- Op een switch zijn er 16 VTY-lijnen: gebruik daar `line vty 0 15`.

## Verificatie op de router of switch

```cisco safe
show ip ssh
show ssh
```

Verwachte uitvoer van `show ip ssh`:

```text output
SSH Enabled - version 2.0
Authentication timeout: 60 secs; Authentication retries: 3
```

## SSH testen vanaf een PC in Packet Tracer

Open op de beheer-PC **Desktop > Command Prompt** en verbind met `-l` (kleine letter L van login):

```cmd safe
ssh -l admin 192.168.10.1
```

Voer het wachtwoord `AdminSSH2026!` in. Je landt direct op de `R1#` prompt (dankzij `privilege 15`). Test ook of Telnet inderdaad geweigerd wordt:

```cmd safe
telnet 192.168.10.1
```

De verbinding moet direct worden geweigerd (`Connection refused by remote host`).

## Veelvoorkomende fouten bij SSH in Packet Tracer

| Probleem | Oorzaak | Oplossing |
|---|---|---|
| `% Please define a hostname other than Router.` | Hostname is nog standaard | Stel eerst `hostname R1` in |
| `% Please define a domain-name first.` | Geen domeinnaam ingesteld | Voer `ip domain-name lab.local` in |
| `ip ssh version 2` werkt niet | RSA-sleutel kleiner dan 768 bits | Genereer opnieuw met minimaal `1024` of `2048` bits |
| Verbinding mislukt naar switch vanuit ander VLAN | Switch heeft geen gateway | Voeg `ip default-gateway <router-ip>` toe op de switch |

---
id: pt-simulatiemodus-pdu-analyse
title: Packet Tracer: pakketanalyse in Simulation Mode (PDU-inspectie)
category: cisco
subcategory: Packet Tracer
description: Hoe je met Simulation Mode, Simple/Complex PDU's en het OSI Model-venster exact ziet waar een pakket wordt geblokkeerd, hoe ARP/ICMP/DHCP/NAT werken en hoe je fouten visueel opspoort.
kind: procedure
platform: Cisco Packet Tracer 8.x
difficulty: beginner
tech: [Cisco Packet Tracer, OSI-model, TCP/IP]
tags: [packet tracer, simulation mode, simulatiemodus, pdu, simple pdu, complex pdu, osi model, inbound pdu, outbound pdu, arp, icmp, dhcp, troubleshooting]
wp: [B1-K2-W2, B1-K1-W1]
related: [pt-installatie-interface-werkruimte, pt-troubleshooting-stappenplan-osi, pt-storing-geen-ping-en-arp, pt-nat-pat-en-port-forwarding]
status: practice
errorcodes: []
source: Cisco Networking Academy – Packet Tracer | https://www.netacad.com/cisco-packet-tracer | official | 2026-12-08
---

## Doel

In een echt netwerk gebruik je Wireshark; in Packet Tracer heb je **Simulation Mode**. Daarmee kun je elk pakket letterlijk per hop bevriezen en op elke OSI-laag zien wat een switch of router met het pakket doet (bijvoorbeeld waarom een ACL een pakket dropt of hoe NAT het bron-IP herschrijft).

## Simulation Mode schoon instellen

1. Klik rechtsonder op **Simulation** (`Shift+S`).
2. Klik onderaan het Simulation Panel op **Show All/None** zodat alle vinkjes verdwijnen (anders word je overspoeld door STP- en CDP-pakketten).
3. Klik op **Edit Filters** en vink alleen de protocollen aan die je wilt onderzoeken:
   - Voor basisbereikbaarheid: **ARP** en **ICMP**.
   - Voor IP-uitgifte: **DHCP**.
   - Voor web/naamomzetting: **DNS**, **TCP** en **HTTP**.
   - Voor routing: **OSPF** of **EIGRP**.

## Simple PDU versus Complex PDU

- **Simple PDU (`P`)**: stuurt één ICMP Echo Request (ping) tussen bron en bestemming. Ideaal om snel te zien of een pad werkt. Let op het statusvenster rechtsonder: `In Progress`, `Successful` of `Failed`.
- **Complex PDU (`C`)**: laat je zelf een bronpoort, doelpoort (bijv. TCP 80 voor HTTP of TCP 22 voor SSH), TTL en pakketgrootte kiezen. Onmisbaar om **Extended ACL's** per poortnummer te testen zonder eerst een echte webserver te bouwen.

## Het PDU Information-venster lezen

Klik in het **Event List**-overzicht op het gekleurde vierkantje van een pakket op een apparaat (bijv. een router):

1. **Tab OSI Model**:
   - Links (**In Layers**): wat het apparaat ontvangt (Laag 1 t/m 7).
   - Rechts (**Out Layers**): wat het apparaat na verwerking verstuurt.
   - Klik op een specifieke laag (bijv. **Layer 3**) om onderaan in tekst te lezen *waarom* een beslissing is genomen, bijvoorbeeld: *"The packet matches the criteria of the access-list 110. The packet is dropped."*
2. **Tab Inbound PDU Details / Outbound PDU Details**:
   - Toont de echte Ethernet-, IP-, TCP/UDP- en applicatieheaders met bron/doel MAC-adres, bron/doel IP-adres en 802.1Q VLAN-tag (`TPID 0x8100`).
   - Vergelijk Inbound en Outbound op een NAT-router om live te zien dat het interne IP (`192.168.10.10`) verandert in het publieke IP (`203.0.113.2`).

## Praktisch voorbeeld: ARP en ICMP volgen

1. Zet de filters op **ARP** en **ICMP**.
2. Plaats een **Simple PDU** van `PC1` naar `PC2` in een ander VLAN (via `R1`).
3. Klik stap voor stap op **Capture / Forward (`Alt+C`)**:
   - `PC1` stuurt eerst een **ARP Request** (broadcast `FFFF.FFFF.FFFF`) om het MAC-adres van zijn **default gateway** (`R1`) te leren.
   - `R1` antwoordt met een **ARP Reply**.
   - Nu vertrekt het **ICMP-pakket** met doel-MAC van `R1`, maar doel-IP van `PC2`.
   - Op `R1` zie je bij Layer 2 dat de oude Ethernet-header wordt gestript en een nieuwe wordt gebouwd richting `PC2` (nadat `R1` eerst zelf een ARP Request doet voor `PC2`).
4. Klik na afloop altijd op **Delete** bij de scenario-lijst en schakel terug naar **Realtime (`Shift+R`)**.
