---
id: cisco-ospfv2-single-area-config
title: OSPFv2 single-area (area 0) configureren op Cisco IOS
category: cisco
subcategory: Routing
description: Stapsgewijze configuratie van OSPFv2 in area 0 op Cisco IOS-routers: proces-ID, router-ID, netwerkadvertenties met wildcardmaskers, passive-interface, default route en referentiebandbreedte.
kind: procedure
platform: Cisco IOS / IOS XE (router en layer 3-switch)
version: Gebaseerd op Cisco IOS 15 / IOS XE; exacte subcommando's kunnen per versie licht verschillen
difficulty: gemiddeld
tech: [Cisco IOS, OSPF, OSPFv2, IPv4, Routing]
tags: [ospf, ospfv2, single-area, area 0, backbone area, router ospf, router-id, wildcard, passive-interface, default-information originate, auto-cost reference-bandwidth, link-state, dr bdr, show ip ospf neighbor, dynamische routing]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [cisco-routing-lab-topologie, cisco-routingtabel-show-ip-route-lezen, cisco-routingprotocollen-vergelijking, cisco-routing-diagnosepad, cisco-show-commandos-routing-overzicht, cisco-acl-wildcard-masker-rekenen]
rights: Privileged EXEC (enable) en global configuration op de routers
status: practice
errorcodes: []
source: RFC 2328 OSPF Version 2 | https://www.rfc-editor.org/rfc/rfc2328 | official | niet live gecontroleerd (2026-12)
source: Cisco IOS IP Routing OSPF Configuration Guide (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met OSPFv2 (Open Shortest Path First versie 2) wisselen routers automatisch IPv4-routeninformatie uit. In plaats van overal handmatig statische routes te onderhouden, bouwen OSPF-routers een gezamenlijke topologiekaart op (de Link-State Database, LSDB) en berekenen zij zelf het kortste pad op basis van kosten (cost).

In kleine tot middelgrote netwerken en labs wordt meestal een **single-area OSPF**-ontwerp gebruikt waarin alle interfaces in **area 0** (de backbone-area) zitten.

## Belangrijkste begrippen

| Begrip | Betekenis |
|---|---|
| Proces-ID (`router ospf 1`) | Lokaal nummer op de router (1-65535). Hoeft tussen buren niet gelijk te zijn, maar gelijk houden voorkomt verwarring. |
| Router-ID | Unieke 32-bits identificatie in IPv4-formaat (bijv. `1.1.1.1`). Wordt gekozen op basis van: 1) handmatige `router-id`, 2) hoogste actieve loopback-IP, 3) hoogste actieve fysieke interface-IP. |
| Area 0 | De verplichte backbone-area. Bij single-area OSPF horen alle OSPF-interfaces in `area 0`. |
| Wildcardmasker | Het omgekeerde van een subnetmasker (`255.255.255.255` minus subnetmasker). Een `/24` heeft wildcard `0.0.0.255`, een `/30` heeft `0.0.0.3`. |
| Passive interface | Interface waarvan het subnet wel wordt geadverteerd in OSPF, maar waarop geen Hello-pakketten worden verstuurd of geaccepteerd (gebruikelijk op client-LAN's). |
| Cost | Metric van OSPF, berekend als `referentiebandbreedte / interfacebandbreedte`. Standaard is de referentiebandbreedte 100 Mbps (`10^8` bps). |

## Voorbeeldtopologie

Dit artikel gebruikt de standaard labtopologie uit [cisco-routing-lab-topologie]:

- **R1** (Router-ID `1.1.1.1`): `Gi0/0` = `192.168.10.1/24` (LAN A), `Gi0/1` = `10.0.12.1/30` (naar R2).
- **R2** (Router-ID `2.2.2.2`): `Gi0/0` = `192.168.20.1/24` (LAN B), `Gi0/1` = `10.0.12.2/30` (naar R1), `Gi0/2` = `10.0.23.1/30` (naar R3).
- **R3** (Router-ID `3.3.3.3`): `Gi0/0` = `192.168.30.1/24` (LAN C), `Gi0/1` = `10.0.23.2/30` (naar R2).

Zorg dat alle interfaces eerst een IP-adres hebben, op `up/up` staan en dat elke router zijn directe buren kan pingen.

## Stappen: OSPFv2 configureren met network-commando's

### Configuratie op R1

```cisco change admin
configure terminal
router ospf 1
 router-id 1.1.1.1
 auto-cost reference-bandwidth 1000
 network 192.168.10.0 0.0.0.255 area 0
 network 10.0.12.0 0.0.0.3 area 0
 passive-interface GigabitEthernet0/0
end
```

### Configuratie op R2

```cisco change admin
configure terminal
router ospf 1
 router-id 2.2.2.2
 auto-cost reference-bandwidth 1000
 network 192.168.20.0 0.0.0.255 area 0
 network 10.0.12.0 0.0.0.3 area 0
 network 10.0.23.0 0.0.0.3 area 0
 passive-interface GigabitEthernet0/0
end
```

### Configuratie op R3

```cisco change admin
configure terminal
router ospf 1
 router-id 3.3.3.3
 auto-cost reference-bandwidth 1000
 network 192.168.30.0 0.0.0.255 area 0
 network 10.0.23.0 0.0.0.3 area 0
 passive-interface GigabitEthernet0/0
end
```

> [!TIP] Zet `auto-cost reference-bandwidth 1000` (voor 1 Gbps) of `10000` (voor 10 Gbps) op **alle** OSPF-routers in het domein gelijk. Met de standaardwaarde van 100 Mbps krijgen zowel FastEthernet (100 Mbps) als GigabitEthernet (1000 Mbps) een cost van 1, waardoor OSPF het snelheidsverschil niet ziet.

### Alternatief: OSPF per interface inschakelen

In plaats van `network`-regels met wildcardmaskers kun je OSPF ook direct op de interface activeren. Dit voorkomt fouten met wildcardmaskers:

```cisco change admin
configure terminal
router ospf 1
 router-id 1.1.1.1
 passive-interface GigabitEthernet0/0
interface GigabitEthernet0/0
 ip ospf 1 area 0
interface GigabitEthernet0/1
 ip ospf 1 area 0
end
```

### Default route verspreiden binnen OSPF (optioneel)

Als bijvoorbeeld R1 een statische default route naar een ISP heeft (`ip route 0.0.0.0 0.0.0.0 203.0.113.1`), kun je die aan R2 en R3 doorgeven zonder overal handmatig een default route te zetten:

```cisco change admin
configure terminal
router ospf 1
 default-information originate
end
```

> [!INFO] Zonder het sleutelwoord `always` adverteert `default-information originate` de default route alleen als de router zelf een geldige default route in zijn routingtabel heeft.

### Router-ID achteraf aanpassen

Verander je de `router-id` nadat het OSPF-proces al draait, dan wordt de nieuwe ID pas actief na een herstart van het OSPF-proces:

```cisco danger admin
clear ip ospf process
```

> [!WAARSCHUWING] `clear ip ospf process` verbreekt tijdelijk alle OSPF-buurrelaties op die router en veroorzaakt een korte onderbreking van het netwerkverkeer. Gebruik dit alleen tijdens een onderhoudsvenster of in een lab.

## Voorbeelduitvoer

Controleer de buurrelaties op R2 met `show ip ospf neighbor`:

```text output
Neighbor ID     Pri   State           Dead Time   Address         Interface
1.1.1.1           1   FULL/DR         00:00:34    10.0.12.1       GigabitEthernet0/1
3.3.3.3           1   FULL/BDR        00:00:38    10.0.23.2       GigabitEthernet0/2
```

De status moet `FULL` zijn (met `/DR`, `/BDR` of `/ -` op point-to-point-links).

Controleer de geleerde OSPF-routes op R1 met `show ip route ospf`:

```text output
O    10.0.23.0/30 [110/2] via 10.0.12.2, 00:04:12, GigabitEthernet0/1
O    192.168.20.0/24 [110/2] via 10.0.12.2, 00:04:12, GigabitEthernet0/1
O    192.168.30.0/24 [110/3] via 10.0.12.2, 00:03:58, GigabitEthernet0/1
```

Hier staat `O` voor OSPF intra-area, `110` voor de administrative distance van OSPF en `2` of `3` voor de totale cost naar het doelnetwerk.

## Veelvoorkomende fouten

- **Geen OSPF-buurrelatie (lege uitvoer bij `show ip ospf neighbor`)**:
  - Verkeerde `area` aan een van beide kanten (bijv. `area 0` vs `area 1`).
  - Verkeerd wildcardmasker waardoor de interface niet binnen het `network`-commando valt.
  - `passive-interface` per ongeluk op een link tussen twee routers gezet.
  - Afwijkende Hello- of Dead-timers of verschillend subnetmasker op dezelfde link.
- **Buur blijft hangen in `EXSTART` of `EXCHANGE`**: meestal een MTU-verschil tussen de twee interfaces.
- **Dubbele Router-ID**: twee routers met dezelfde Router-ID bouwen geen geldige topologie op en geven foutmeldingen in de log.
- **Vergeten op te slaan**: na een herstart is de OSPF-configuratie weg zonder `copy running-config startup-config`.

## Controle achteraf

```cisco safe
show ip ospf neighbor
show ip ospf interface brief
show ip route ospf
show ip protocols
ping 192.168.30.1 source GigabitEthernet0/0
```

Sla de werkende configuratie op:

```cisco change admin
copy running-config startup-config
```

De configuratie is geslaagd wanneer alle directe routerburen in status `FULL` staan, elke router de externe LAN-subnetten als `O`-route ziet en een ping van LAN A (`192.168.10.1`) naar LAN C (`192.168.30.1`) slaagt.

---
id: cisco-routing-diagnosepad
title: Cisco routing troubleshooten: stapsgewijs diagnosepad
category: cisco
subcategory: Routing
description: Systematisch stappenplan om IPv4-routingproblemen op Cisco IOS-routers en layer 3-switches op te sporen: van laag 1/2 en directe buren tot routingtabel, retourroute, OSPF en ACL/NAT.
kind: troubleshooting
platform: Cisco IOS / IOS XE (router en layer 3-switch)
version: Algemeen voor Cisco IOS / IOS XE IPv4-routing
difficulty: gemiddeld
tech: [Cisco IOS, IPv4, Routing, OSPF, Troubleshooting]
tags: [troubleshooting, diagnosepad, routing probleem, geen verbinding, ping faalt, traceroute, retourroute, asymmetrische routing, show ip route, show ip interface brief, ospf neighbor, next hop, gateway]
wp: [B1-K1-W1, B1-K2-W2, B1-K3-W1]
related: [cisco-routingtabel-show-ip-route-lezen, cisco-show-commandos-routing-overzicht, cisco-ospfv2-single-area-config, cisco-statische-routes-default-route, cisco-longest-prefix-match, cisco-l2-troubleshooting-diagnosepad]
rights: Privileged EXEC (enable) voor inspectie; global configuration alleen bij herstel
status: practice
errorcodes: []
source: Cisco IOS IP Routing Troubleshooting (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een client in subnet A een server in subnet B niet kan bereiken, kan de oorzaak overal op het pad liggen: een uitgeschakelde interface, een verkeerde gateway, een ontbrekende route, een kapotte OSPF-buurrelatie, een ontbrekende retourroute of een blokkerende ACL. Dit diagnosepad helpt je de fout gestructureerd en zonder gokken te isoleren.

## Uitgangspunt

Bepaal eerst het **exacte symptoom**:

- Wat is het bron-IP en wat is het doel-IP?
- Werkt alleen een bepaalde dienst niet (bijv. HTTPS), of faalt ook ICMP (`ping`)?
- Werkt het vanaf geen enkele host in het subnet, of alleen vanaf een enkele client?

Begin daarna bij de router die het dichtst bij de bron zit (de default gateway van de client).

## Diagnosepad

### Stap 1: Controleer interfaces op laag 1 en laag 2

```cisco safe
show ip interface brief
show interfaces GigabitEthernet0/1
```

**Beslismoment:**
- Staat Status op `administratively down`? Dan ontbreekt `no shutdown` op de interface.
- Staat Status op `up` en Protocol op `down` (of beide `down`)? Dan is er een laag 1- of laag 2-probleem (kabel, transceiver, duplex/speed, trunk/VLAN). Los dat eerst op (zie ook [cisco-l2-troubleshooting-diagnosepad]) voordat je verdergaat met routing.
- Klopt het IP-adres en subnetmasker (`show ip interface GigabitEthernet0/1` of `show running-config interface GigabitEthernet0/1`)?
- Staan beide relevante interfaces `up/up` en kloppen de adressen? Ga door naar stap 2.

### Stap 2: Test de directe buur en ARP

Ping vanaf de router het IP-adres van de direct verbonden buurrouter (of de client in het eigen LAN):

```cisco safe
ping 10.0.12.2
show arp
```

**Beslismoment:**
- Faalt de ping naar een direct verbonden buur? Controleer dan het subnetmasker aan beide kanten, VLAN-tagging op tussenliggende switches en of er geen ACL op de interface staat. Zolang een directe buur onbereikbaar is, heeft het geen zin om verderop in het netwerk te zoeken.
- Slaagt de ping naar de directe buur? Ga door naar stap 3.

### Stap 3: Controleer de routingtabel voor het doeladres

Kijk niet alleen naar de hele tabel, maar vraag specifiek op welke route de router kiest voor het doel-IP:

```cisco safe
show ip route 192.168.30.10
show ip route
```

**Beslismoment:**
- Geeft de router `% Network not in table`? Dan kent deze router geen route (en geen default route) naar het doelnetwerk. Ga naar stap 5 (bij dynamische routing) of controleer je statische routes (`show running-config | include ip route`).
- Staat er wel een route, maar wijst die naar de verkeerde next hop of uitgaande interface? Controleer dan of er een specifiekere prefix bestaat (zie [cisco-longest-prefix-match]) of een route met een lagere administrative distance (zie [cisco-administrative-distance-metric]).
- Klopt de route op deze router? Ga door naar stap 4.

### Stap 4: Volg het pad en controleer de retourroute

Voer een traceroute uit vanaf de router met het LAN-adres als bron, en test ook een extended ping:

```cisco safe
traceroute 192.168.30.10 source 192.168.10.1
ping 192.168.30.10 source 192.168.10.1
```

**Beslismoment:**
- **Belangrijke test**: werkt `ping 192.168.30.10` *zonder* `source` wel, maar *met* `source 192.168.10.1` niet? Dan kent de doelrouter of doelhost het transit-subnet (`10.0.12.0/30`) wel, maar mist deze een **retourroute** terug naar `192.168.10.0/24`!
- Stopt `traceroute` bij een specifieke router? Log in op die router (en op de router direct erna) en herhaal stap 1 t/m 3.
- Bereikt het pakket de doelrouter wel, maar krijgt de client geen antwoord? Controleer op de doelhost de default gateway en de lokale firewall (Windows Firewall / ufw blokkeert vaak ICMP vanaf andere subnetten).

### Stap 5: Controleer dynamische routing (bijv. OSPF)

Als routes ontbreken terwijl je OSPF (of een ander dynamisch protocol) gebruikt:

```cisco safe
show ip protocols
show ip ospf neighbor
show ip ospf interface brief
```

**Beslismoment:**
- Ontbreekt een buur in `show ip ospf neighbor` of staat deze niet op `FULL`? Controleer dan `area`-nummer, `passive-interface`, wildcardmasker in `network`-regels, timers en MTU.
- Staat de buur wel op `FULL`, maar ontbreekt een specifiek subnet? Controleer op de buurrouter of dat LAN-subnet wel is opgenomen in OSPF (`show ip ospf interface brief`).
- Gebruik je een Layer 3-switch? Controleer met `show running-config | include ip routing` of `ip routing` wel globaal is ingeschakeld.

### Stap 6: Controleer ACL's, NAT en policy-filters

Als de heen- en terugroute op alle routers kloppen maar verkeer toch wordt tegengehouden:

```cisco safe
show ip interface GigabitEthernet0/1 | include access list
show access-lists
show ip nat translations
show ip nat statistics
```

**Beslismoment:**
- Is er een inkomende of uitgaande ACL gekoppeld? Kijk naar de hitcounts (`matches`) achter de `deny`-regels in `show access-lists`. Vergeet de impliciete `deny any` onderaan elke ACL niet.
- Zit er NAT op de router? Controleer of `ip nat inside` en `ip nat outside` op de juiste interfaces staan en of de NAT-ACL het juiste bronnetwerk matcht.

## Voorbeelduitvoer

Voorbeeld van `show ip route 192.168.30.10` op R1:

```text output
Routing entry for 192.168.30.0/24
  Known via "ospf 1", distance 110, metric 3, type intra area
  Last update from 10.0.12.2 on GigabitEthernet0/1, 00:12:41 ago
  Routing Descriptor Blocks:
  * 10.0.12.2, from 3.3.3.3, 00:12:41 ago, via GigabitEthernet0/1
      Route metric is 3, traffic share count is 1
```

Voorbeeld van een `traceroute` vanaf R1 waarbij R2 de route naar `192.168.30.0/24` mist (symptoom: sterretjes of `!N` / `!H` vanaf R2):

```text output
Type escape sequence to abort.
Tracing the route to 192.168.30.10
VRF info: (vrf in name/id, vrf out name/id)
  1 10.0.12.2 4 msec 2 msec 2 msec
  2 10.0.12.2 !H  *  !H
```

`!H` (host unreachable) of `!N` (network unreachable) direct vanaf `10.0.12.2` betekent dat R2 het pakket ontvangt maar geen route naar het doel heeft.

## Veelvoorkomende fouten

- **Alleen de heenroute controleren**: netwerkverkeer is altijd tweerichtingsverkeer. Een ontbrekende retourroute is een van de meest voorkomende oorzaken van "ping werkt niet".
- **Pingen zonder `source`-adres**: een router gebruikt standaard het IP-adres van de uitgaande interface als bron. Daarmee test je niet of het client-LAN bereikbaar is.
- **Lokale hostfirewall vergeten**: een router kan het hele pad perfect routeren terwijl Windows Defender Firewall op de doel-pc ICMP-echo van andere subnetten weigert.
- **Debug aanzetten in productie zonder voorzorg**: vermijd `debug ip packet` op drukke routers; dit kan de CPU overbelasten. Gebruik eerst `show`-commando's.

## Controle achteraf

Na het oplossen van het probleem:

```cisco safe
ping 192.168.30.10 source 192.168.10.1
traceroute 192.168.30.10 source 192.168.10.1
show ip route 192.168.30.10
```

Test daarnaast altijd vanaf een echte client (of een applicatie/poorttest zoals TCP 80/443) en sla eventuele configuratiewijzigingen op met `copy running-config startup-config`.

---
id: cisco-show-commandos-routing-overzicht
title: Cisco routing: overzicht van de belangrijkste show-commando's
category: cisco
subcategory: Routing
description: Praktisch naslagoverzicht van Cisco IOS show-commando's voor IPv4-routing: interfaces, routingtabel, CEF, OSPF, buren, bereikbaarheidstests en configuratiefilters.
kind: reference
platform: Cisco IOS / IOS XE (router en layer 3-switch)
version: Algemeen voor Cisco IOS 15 / IOS XE; subopties kunnen per platform verschillen
difficulty: beginner
tech: [Cisco IOS, Routing, OSPF, IPv4, show]
tags: [show ip route, show ip protocols, show ip ospf neighbor, show ip interface brief, show arp, show ip cef, show cdp neighbors, show running-config, routing commando's, naslag, spiekbrief, cheat sheet]
wp: [B1-K2-W1, B1-K2-W2, B1-K1-W1]
related: [cisco-show-commandos-spiekbrief, cisco-routingtabel-show-ip-route-lezen, cisco-routing-diagnosepad, cisco-ospfv2-single-area-config, cisco-show-commando-overzicht-switch, cisco-cli-modi-navigatie]
rights: Privileged EXEC (enable) voor volledige uitvoer
status: practice
errorcodes: []
source: Cisco IOS IP Routing Command Reference (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Dit overzicht bundelt de meest gebruikte `show`- en diagnosecommando's voor het beheren en troubleshooten van IPv4-routing op Cisco IOS-routers en Layer 3-switches. Alle commando's op deze pagina zijn alleen-lezen en wijzigen de configuratie niet.

## Interfaces en IPv4-adressering

```cisco safe
show ip interface brief
show ip interface GigabitEthernet0/1
show interfaces description
show arp
```

| Commando | Wanneer gebruiken? |
|---|---|
| `show ip interface brief` | Snel overzicht van alle interfaces, IP-adressen en `Status`/`Protocol` (`up/up`). |
| `show ip interface <if>` | Controle van subnetmasker, gekoppelde ACL's, MTU, helper-address (DHCP relay) en proxy ARP. |
| `show interfaces description` | Snel zien welke link waarheen gaat (mits `description` netjes is ingevuld). |
| `show arp` | Controle of IP-adressen van directe buren of clients worden opgelost naar een MAC-adres. |

## Routingtabel en doorsturen (forwarding)

```cisco safe
show ip route
show ip route summary
show ip route connected
show ip route static
show ip route ospf
show ip route 192.168.30.10
show ip cef
```

| Commando | Wanneer gebruiken? |
|---|---|
| `show ip route` | Volledige IPv4-routingtabel bekijken met codes (`C`, `L`, `S`, `O`, `*`), AD en metric. |
| `show ip route summary` | Telt het aantal routes per bron (connected, static, OSPF) en het geheugengebruik. Handig op grote routers. |
| `show ip route static` / `ospf` | Filtert de routingtabel direct op alleen statische of alleen OSPF-routes. |
| `show ip route <ip-adres>` | Laat exact zien welke route (via longest prefix match) voor een specifiek doel-IP wordt gekozen, inclusief leeftijd en next hop. |
| `show ip cef` | Toont de Cisco Express Forwarding-tabel (de daadwerkelijke forwarding-tabel in de data plane). |

## Routingprotocollen en OSPF

```cisco safe
show ip protocols
show ip ospf
show ip ospf neighbor
show ip ospf interface brief
show ip ospf interface GigabitEthernet0/1
show ip ospf database
```

| Commando | Wanneer gebruiken? |
|---|---|
| `show ip protocols` | Overzicht van alle actieve routingprotocollen, Router-ID, geadverteerde netwerken, passive interfaces en administrative distance. |
| `show ip ospf` | Procesdetails, Router-ID, referentiebandbreedte, aantal SPF-berekeningen en actieve area's. |
| `show ip ospf neighbor` | Controle of OSPF-buren gevonden zijn en de status `FULL` hebben bereikt. |
| `show ip ospf interface brief` | Compact overzicht van welke interfaces in OSPF meedoen, hun area, cost, status (DR/BDR/P2P) en aantal buren. |
| `show ip ospf interface <if>` | Detailcontrole van Hello/Dead-timers, netwerktype, cost en Router-ID op een specifieke interface. |
| `show ip ospf database` | Bekijken van de Link-State Database (LSDB) met alle LSA's die de router kent. |

## Burendetectie en bereikbaarheid

```cisco safe
show cdp neighbors
show cdp neighbors detail
show lldp neighbors
ping 192.168.30.1 source 192.168.10.1
traceroute 192.168.30.1 source 192.168.10.1
```

- `show cdp neighbors detail` toont het IP-adres en platform van direct aangesloten Cisco-apparaten (als CDP aanstaat).
- `ping` en `traceroute` met `source` testen bereikbaarheid vanaf een specifiek LAN-adres in plaats van de uitgaande transit-interface.

## Routingconfiguratie gericht filteren

```cisco safe
show running-config | section router
show running-config | include ip route
show running-config | include passive-interface
```

Met `| section` en `| include` voorkom je dat je door honderden regels `running-config` hoeft te bladeren.

## Voorbeelduitvoer

Uitvoer van `show ip route summary` op R1:

```text output
IP routing table name is default (0x0)
IP routing table maximum-paths is 32
Route Source    Networks    Subnets     Replicates  Overhead    Memory (bytes)
connected       0           2           0           128         576
static          0           1           0           64          288
ospf 1          0           3           0           192         864
  Intra-area: 3 Inter-area: 0 External-1: 0 External-2: 0
  NSSA External-1: 0 NSSA External-2: 0
internal        1                                               400
Total           1           6           0           384         2128
```

Uitvoer van `show ip ospf interface brief` op R2:

```text output
Interface    PID   Area            IP Address/Mask    Cost  State Nbrs F/C
Gi0/0        1     0               192.168.20.1/24    1     DR    0/0
Gi0/1        1     0               10.0.12.2/30       1     BDR   1/1
Gi0/2        1     0               10.0.23.1/30       1     DR    1/1
```

In `Nbrs F/C` betekent `1/1` dat 1 buur in status `FULL` staat van in totaal 1 gedetecteerde buur. Op `Gi0/0` staat `0/0` omdat dit de passive LAN-interface is.

## Veelvoorkomende fouten

- **`show ip route` op een grote router zonder filter**: leidt tot lange uitvoer. Gebruik liever `show ip route <ip>` of `show ip route summary`.
- **Verkeerde CLI-modus**: vanuit `(config)#` werkt `show` alleen met `do` ervoor (bijv. `do show ip route`).
- **`show ip protocols` vergeten**: veel beheerders kijken alleen naar `running-config`, terwijl `show ip protocols` direct laat zien wat er daadwerkelijk actief is (zoals passive interfaces en de actuele Router-ID).

## Controle achteraf

Combineer bij een snelle gezondheidscontrole van een router altijd deze drie commando's:

```cisco safe
show ip interface brief
show ip ospf neighbor
show ip route summary
```

---
id: cisco-routingprotocollen-vergelijking
title: Routingprotocollen vergelijken: statisch, RIP, OSPF, EIGRP en BGP
category: cisco
subcategory: Routing
description: Overzichtelijke vergelijking van statische routing, RIPv2, OSPFv2, EIGRP en BGP op basis van type, IGP/EGP, administrative distance, metric, convergentie en praktijksituaties.
kind: concept
platform: Platformonafhankelijk / Cisco IOS
version: Gebaseerd op standaardwaarden in Cisco IOS voor IPv4
difficulty: gemiddeld
tech: [Cisco IOS, Routing, OSPF, EIGRP, BGP, RIP]
tags: [routingprotocollen, vergelijking, igp, egp, distance vector, link-state, path vector, ospf, eigrp, rip, bgp, statische routing, administrative distance, metric, convergentie, keuze routingprotocol]
wp: [B1-K2-W1, P2-K1-W1, P2-K1-W2]
related: [cisco-administrative-distance-metric, cisco-statische-routes-default-route, cisco-ospfv2-single-area-config, cisco-redistribute-concept, cisco-route-summarization, cisco-routingtabel-show-ip-route-lezen]
rights: Niet van toepassing (conceptartikel)
status: general
errorcodes: []
source: RFC 2328 OSPF Version 2 | https://www.rfc-editor.org/rfc/rfc2328 | official | niet live gecontroleerd (2026-12)
source: RFC 4271 A Border Gateway Protocol 4 (BGP-4) | https://www.rfc-editor.org/rfc/rfc4271 | official | niet live gecontroleerd (2026-12)
source: Cisco IOS IP Routing Configuration Guides (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het ontwerpen of beheren van een netwerk moet je kiezen hoe routers hun routes leren: handmatig (statisch) of via een dynamisch routingprotocol. Dit artikel vergelijkt de bekendste opties en helpt je een onderbouwde keuze te maken voor een ontwerp of praktijkopdracht.

## Hoofdindeling: IGP versus EGP

- **IGP (Interior Gateway Protocol)**: wordt gebruikt *binnen* een eigen organisatie of autonoom systeem (AS). Voorbeelden: **RIP**, **OSPF**, **EIGRP** en **IS-IS**.
- **EGP (Exterior Gateway Protocol)**: wordt gebruikt *tussen* verschillende autonome systemen, zoals tussen een bedrijf en internetproviders (ISP's) of tussen ISP's onderling. De huidige standaard is **BGP** (BGP-4).

## Type algoritme

- **Distance vector** (bijv. RIP): routers vertellen periodiek aan hun directe buren welke netwerken ze kennen en op welke afstand (hop count). Ze kennen de volledige topologie niet ("routing by rumor").
- **Advanced distance vector** (EIGRP): gebruikt het DUAL-algoritme, stuurt alleen updates bij wijzigingen en houdt een back-uppad (feasible successor) paraat voor snelle failover.
- **Link-state** (bijv. OSPF, IS-IS): elke router verzamelt informatie over alle links in de area, bouwt dezelfde topologiekaart (LSDB) op en berekent zelf het kortste pad met het Dijkstra-algoritme (SPF).
- **Path vector** (BGP): kiest routes niet alleen op basis van snelheid, maar op basis van beleidsregels (policy) en pad-attributen zoals de lijst van gepasseerde autonome systemen (AS_PATH).

## Vergelijkingstabel

| Kenmerk | Statisch | RIPv2 | OSPFv2 | EIGRP | BGP (eBGP / iBGP) |
|---|---|---|---|---|---|
| Categorie | Handmatig | IGP | IGP | IGP | EGP (en intern iBGP) |
| Type | Geen protocol | Distance vector | Link-state | Advanced distance vector | Path vector |
| Standaard AD (Cisco) | 1 | 120 | 110 | 90 (intern), 170 (extern) | 20 (eBGP), 200 (iBGP) |
| Metric | Geen | Hop count (max 15) | Cost (o.b.v. bandbreedte) | Samengesteld (bandbreedte + delay) | Pad-attributen (o.a. Local Pref, AS_PATH, MED) |
| Standaard / fabrikant | Universeel | Open standaard (RFC 2453) | Open standaard (RFC 2328) | Oorspronkelijk Cisco (deels RFC 7868) | Open standaard (RFC 4271) |
| Convergentiesnelheid | N.v.t. (handmatig) | Traag | Snel | Zeer snel | Bewust langzamer (stabiliteit internet) |
| Schaalbaarheid | Klein netwerk | Zeer klein / verouderd | Middelgroot tot groot (met area's) | Middelgroot tot groot | Zeer groot (hele internet) |
| CPU / geheugengebruik | Minimaal | Laag | Gemiddeld tot hoger | Gemiddeld | Hoog (bij volledige internettabel) |

> [!INFO] De vermelde waarden voor Administrative Distance (AD) zijn de standaardwaarden op Cisco IOS. Andere fabrikanten hanteren soms andere getallen (bijvoorbeeld 10 of 15 voor OSPF).

## Wanneer kies je welk protocol?

| Situatie | Beste keuze | Reden |
|---|---|---|
| Klein kantoor met 1 router en 1 ISP-uplink | **Statische routing** (default route) | Simpel, geen protocol-overhead, volledig voorspelbaar. |
| Bedrijfsnetwerk met routers van meerdere merken (bijv. Cisco + Fortinet + Mikrotik) | **OSPF** | Open standaard, breed ondersteund, snelle convergentie, goede schaalbaarheid. |
| Puur Cisco-netwerk waar snelle failover en eenvoudige configuratie gewenst zijn | **EIGRP** of **OSPF** | EIGRP is snel en flexibel; OSPF blijft vaak de voorkeur houden om vendor lock-in te voorkomen. |
| Koppeling met twee ISP's met eigen publiek IP-blok (PI-ruimte / eigen AS) | **BGP (eBGP)** | Alleen BGP biedt fijnmazige routeringscontrole tussen autonome systemen op het internet. |
| Legacy-omgeving of simpele lesopdracht | **RIPv2** | In moderne productienetwerken vrijwel niet meer gebruikt door de limiet van 15 hops en trage convergentie. |

## Voorbeelduitvoer

Met `show ip protocols` zie je op een Cisco-router welke dynamische protocollen actief zijn en welke administrative distance ze gebruiken:

```text output
*** IP Routing is NSF aware ***

Routing Protocol is "ospf 1"
  Outgoing update filter list for all interfaces is not set
  Incoming update filter list for all interfaces is not set
  Router ID 1.1.1.1
  Number of areas in this router is 1. 1 normal 0 stub 0 nssa
  Maximum path: 4
  Routing for Networks:
    10.0.12.0 0.0.0.3 area 0
    192.168.10.0 0.0.0.255 area 0
  Passive Interface(s):
    GigabitEthernet0/0
  Routing Information Sources:
    Gateway         Distance      Last Update
    2.2.2.2              110      00:08:15
    3.3.3.3              110      00:08:15
  Distance: (default is 110)
```

## Veelvoorkomende misverstanden

- **"Een lagere AD betekent een sneller pad"**: onjuist. Administrative Distance geeft alleen de *betrouwbaarheid* van de bron aan wanneer twee verschillende protocollen precies hetzelfde prefix aanbieden. Een statische route (AD 1) over een trage 10 Mbps-link wint het nog steeds van OSPF (AD 110) over een 10 Gbps-link.
- **"Metric wordt vergeleken tussen protocollen"**: onjuist. De cost van OSPF (bijv. 2) en de hop count van RIP (bijv. 1) zijn onvergelijkbaar. Eerst kiest de router de langste prefix (longest prefix match), daarna de laagste AD, en pas binnen hetzelfde protocol de laagste metric.
- **"BGP is sneller dan OSPF"**: onjuist. BGP is ontworpen voor stabiliteit en beleid over duizenden netwerken, niet voor milliseconden-failover binnen een LAN.

## Controle in een ontwerp

Controleer bij het kiezen van een routingprotocol in een technisch ontwerp altijd:

1. Gebruiken alle routers in het netwerk hetzelfde protocol (en dezelfde fabrikant of open standaard)?
2. Is een dynamisch protocol wel nodig, of volstaat een statische default route (eventueel met floating static + IP SLA)?
3. Zijn er grenzen tussen twee routingprotocollen nodig (redistribution), en zo ja: is dat echt onvermijdelijk?

---
id: cisco-redistribute-concept
title: Route redistribution op Cisco IOS: concept, seed metric en risico's
category: cisco
subcategory: Routing
description: Uitleg van route redistribution op Cisco IOS: hoe routes uit statische routing, connected netwerken of een ander protocol in OSPF worden opgenomen, inclusief seed metric, subnets, E1/E2 en looprisico's.
kind: concept
platform: Cisco IOS / IOS XE (router en layer 3-switch)
version: Gebaseerd op Cisco IOS 15 / IOS XE IPv4-routing
difficulty: gevorderd
tech: [Cisco IOS, Routing, OSPF, Redistribution]
tags: [redistribute, redistribution, route redistribution, seed metric, subnets, ospf e1 e2, asbr, route-map, prefix-list, routing loop, suboptimale routing, static naar ospf]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [cisco-ospfv2-single-area-config, cisco-routingprotocollen-vergelijking, cisco-administrative-distance-metric, cisco-statische-routes-default-route, cisco-route-summarization, cisco-routing-diagnosepad]
rights: Privileged EXEC (enable) en global configuration voor configuratievoorbeelden
status: practice
errorcodes: []
source: Cisco IOS IP Routing Protocol-Independent Configuration Guide (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

**Route redistribution** is het doorgeven van routes uit de ene routingsbron (bijvoorbeeld statische routes, connected netwerken of EIGRP) naar een ander routingprotocol (bijvoorbeeld OSPF). De router die deze vertaling uitvoert staat op de grens tussen beide domeinen; binnen OSPF heet zo'n router een **ASBR** (Autonomous System Boundary Router).

In de praktijk gebruik je redistribution onder meer bij:
- Het verspreiden van een statische route (bijv. naar een firewall of VPN-subnet) binnen een OSPF-netwerk.
- Een tijdelijke migratie van het ene routingprotocol naar het andere (bijv. van EIGRP of RIP naar OSPF).
- Een fusie tussen twee bedrijven met verschillende routingprotocollen.

## Kernbegrippen: seed metric en OSPF-extensies

Routingprotocollen gebruiken verschillende metrics (OSPF gebruikt cost, EIGRP gebruikt bandbreedte/delay, RIP gebruikt hops). Omdat die waarden niet rechtstreeks om te rekenen zijn, moet het doelprotocol een startwaarde toekennen: de **seed metric**.

| Doelprotocol | Standaard seed metric bij redistribution | Gevolg als je geen metric opgeeft |
|---|---|---|
| **OSPF** | Cost `20` (voor BGP: `1`), type **E2** | Routes worden wel opgenomen met cost 20, maar **alleen classful** tenzij je `subnets` toevoegt. |
| **EIGRP** | Oneindig (infinity) | Routes worden **niet** geredistribueerd totdat je een seed metric opgeeft (`metric` of `default-metric`). Uitzondering: `connected` en `static` krijgen automatisch de interface-metric. |
| **RIP** | Oneindig (infinity) | Routes worden **niet** geredistribueerd totdat je een seed metric (1-15) opgeeft. |

### OSPF External Type 1 (E1) versus Type 2 (E2)

- **E2 (standaard)**: de metric blijft overal in het OSPF-netwerk gelijk aan de seed metric (bijv. 20), ongeacht hoeveel OSPF-routers ertussen zitten. Geschikt als er maar een ASBR is.
- **E1**: elke OSPF-router telt de interne OSPF-cost naar de ASBR op bij de seed metric. Geschikt als er meerdere uitgangsrouters naar hetzelfde externe netwerk zijn, zodat het dichtstbijzijnde pad wordt gekozen.

## Praktijkvoorbeeld: statische routes in OSPF opnemen

Stel dat R1 een statische route heeft naar een los test- of VPN-subnet `172.16.50.0/24` en je wilt dat R2 en R3 deze route via OSPF leren.

### Zonder filter (alle statische routes)

```cisco change admin
configure terminal
ip route 172.16.50.0 255.255.255.0 198.51.100.2
router ospf 1
 redistribute static subnets metric 50 metric-type 1
end
```

- `subnets` is in Cisco IOS verplicht om ook niet-classful subnetten (zoals `/24` uit de `172.16.0.0`-reeks of `/26`-subnetten) mee te nemen. Zonder `subnets` waarschuwt IOS en worden alleen classful netwerken geredistribueerd.
- `metric 50` en `metric-type 1` zijn optioneel; zonder deze opties gebruikt OSPF standaard `metric 20` en `metric-type 2` (`O E2`).

### Netter: gericht filteren met prefix-list en route-map

In productie wil je bijna nooit *alle* statische routes blind doorgeven. Met een `ip prefix-list` en `route-map` kies je exact welk subnet mee mag:

```cisco change admin
configure terminal
ip prefix-list PL-STATIC-TO-OSPF seq 10 permit 172.16.50.0/24
route-map RM-STATIC-TO-OSPF permit 10
 match ip address prefix-list PL-STATIC-TO-OSPF
 set metric 50
 set metric-type type-1
router ospf 1
 redistribute static subnets route-map RM-STATIC-TO-OSPF
end
```

> [!TIP] Een `route-map` heeft aan het einde een impliciete `deny any`. Alles wat niet door `PL-STATIC-TO-OSPF` wordt toegestaan, wordt dus niet geredistribueerd.

## Voorbeelduitvoer

Op R2 verschijnt de geredistribueerde route in `show ip route ospf` als `O E1` (of `O E2` bij het standaardtype):

```text output
O E1  172.16.50.0/24 [110/51] via 10.0.12.1, 00:02:14, GigabitEthernet0/1
```

De metric is `51`: de seed metric `50` plus de interne OSPF-cost `1` van R2 naar R1. Bij `O E2` zou hier `[110/50]` hebben gestaan.

## Risico's en veelvoorkomende fouten

- **`subnets` vergeten bij OSPF**: Cisco IOS geeft de melding `% Only classful networks will be redistributed`. Subnetten zoals `10.10.1.0/24` of `172.16.50.0/24` verdwijnen dan stilzwijgend uit de OSPF-updates.
- **Seed metric vergeten bij EIGRP of RIP**: de configuratie wordt geaccepteerd, maar er verschijnt geen enkele geredistribueerde route bij de buren.
- **Tweerichtings-redistribution op meerdere routers (routingloops)**: als twee routers zowel OSPF naar EIGRP als EIGRP naar OSPF redistribueren zonder route-tagging of filtering, kunnen routes terug het oorspronkelijke domein in lekken. Door verschillen in Administrative Distance (EIGRP intern 90 vs OSPF 110 vs EIGRP extern 170) ontstaan dan suboptimale paden of routingloops.
- **Default route verwachten via `redistribute static`**: OSPF redistribueert een statische default route (`0.0.0.0/0`) **niet** via `redistribute static`. Gebruik daarvoor `default-information originate`.

> [!WAARSCHUWING] Pas tweerichtings-redistribution op meerdere grensrouters alleen toe met een doordacht ontwerp (route-tags en route-maps om feedback te blokkeren) en test dit altijd eerst in een lab.

## Controle achteraf

```cisco safe
show ip protocols
show ip route ospf
show ip ospf database external
show route-map RM-STATIC-TO-OSPF
```

Controleer op een andere OSPF-router (zoals R2 en R3) met `show ip route 172.16.50.0` of de route als `O E1` of `O E2` is binnengekomen met de verwachte next hop en metric, en of ongewenste statische routes buiten OSPF blijven.

---
id: cisco-route-summarization
title: Route summarization (route-aggregatie) op Cisco IOS
category: cisco
subcategory: Routing
description: Hoe route summarization (supernetting) werkt, hoe je een summary-route binair berekent en hoe je handmatige samenvatting toepast bij statische routes en OSPF op Cisco IOS, inclusief Null0-preventie.
kind: concept
platform: Cisco IOS / IOS XE (router en layer 3-switch)
version: Gebaseerd op Cisco IOS 15 / IOS XE IPv4-routing
difficulty: gevorderd
tech: [Cisco IOS, IPv4, Routing, OSPF, Subnetting]
tags: [route summarization, route aggregatie, supernetting, summary route, null0, auto-summary, no auto-summary, area range, summary-address, cidr, routingtabel verkleinen, route flapping]
wp: [B1-K2-W1, P2-K1-W1, P2-K1-W2]
related: [subnetting-cidr, vlan-subnetplan-vlsm, cisco-longest-prefix-match, cisco-statische-routes-default-route, cisco-ospfv2-single-area-config, cisco-routingtabel-show-ip-route-lezen]
rights: Privileged EXEC (enable) en global configuration voor configuratievoorbeelden
status: practice
errorcodes: []
source: Cisco IOS IP Routing Configuration Guides (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
source: RFC 4632 Classless Inter-domain Routing (CIDR) | https://www.rfc-editor.org/rfc/rfc4632 | official | niet live gecontroleerd (2026-12)
---

## Doel

**Route summarization** (ook wel *route-aggregatie* of *supernetting* genoemd) voegt meerdere aaneengesloten subnetten samen tot een enkele, bredere route in de routingtabel.

Dit levert drie directe voordelen op:
- **Kleinere routingtabel**: minder regels om te doorzoeken, minder geheugengebruik en snellere lookups.
- **Minder routingverkeer**: routers wisselen minder updates uit.
- **Hogere stabiliteit**: als een enkel onderliggend subnet klappert (*route flapping*), blijft de samengevatte route stabiel en hoeven andere routers hun routingtabel niet steeds opnieuw te berekenen.

Voorwaarde voor goede summarization is een **hiërarchisch IP-adresplan**: subnetten op dezelfde locatie of achter dezelfde router moeten aaneengesloten genummerd zijn (zie [vlan-subnetplan-vlsm]).

## Een summary-route berekenen

Stel dat achter router R3 vier aaneengesloten `/24`-subnetten liggen:
- `192.168.16.0/24`
- `192.168.17.0/24`
- `192.168.18.0/24`
- `192.168.19.0/24`

### Stap 1: Schrijf het veranderende octet binair uit

De eerste twee octetten (`192.168`) zijn voor alle vier netwerken gelijk (16 bits). Het derde octet verschilt:

```text output
192.168.16.0  ->  11000000.10101000.000100|00.00000000
192.168.17.0  ->  11000000.10101000.000100|01.00000000
192.168.18.0  ->  11000000.10101000.000100|10.00000000
192.168.19.0  ->  11000000.10101000.000100|11.00000000
                                    ^^^^^^
                  Gemeenschappelijke bits: 8 + 8 + 6 = 22 bits
```

### Stap 2: Bepaal netwerkadres en prefixlengte

- De eerste **22 bits** zijn identiek -> nieuwe prefixlengte is **`/22`** (subnetmasker `255.255.252.0`).
- Zet alle bits rechts van de scheiding op `0` -> het samengevatte netwerkadres is **`192.168.16.0/22`**.

Controle: een `/22` omvat precies `4` blokken van `/24` (`16`, `17`, `18` en `19`), dus er is geen enkel adres te veel of te weinig meegenomen.

## Auto-summarization versus handmatige summarization

| Type | Werking | Advies |
|---|---|---|
| **Auto-summarization** | Oudere protocollen (RIPv2, oudere EIGRP-versies) vatten routes automatisch samen op classful-grenzen (`/8`, `/16`, `/24`). | **Uitschakelen** (`no auto-summary`). Veroorzaakt problemen bij niet-aaneengesloten (*discontiguous*) netwerken. In moderne IOS 15+ staat `no auto-summary` voor EIGRP standaard al uit. |
| **Handmatige summarization** | De beheerder bepaalt exact welk blok wordt samengevat en op welke router. | **Aanbevolen** bij een netjes opgezet IP-adresplan. |

## Configureren op Cisco IOS

### 1. Statische summary-route (met Null0-beveiliging)

In plaats van vier losse statische routes op R2 naar R3, maak je een enkele statische summary-route aan:

```cisco change admin
configure terminal
ip route 192.168.16.0 255.255.252.0 10.0.23.2
end
```

Stel dat R3 zelf maar drie van de vier subnetten in gebruik heeft (`16`, `17` en `18`, dus `.19.0/24` bestaat nog niet) en R3 heeft een default route terug naar R2. Een pakket voor `192.168.19.5` zou dan eindeloos tussen R2 en R3 heen en weer stuiteren (**routingloop**). Voorkom dat door op R3 een **Null0-route** voor de summary te plaatsen:

```cisco change admin
configure terminal
ip route 192.168.16.0 255.255.252.0 Null0
end
```

Dankzij *longest prefix match* gaan pakketten voor bestaande `/24`-subnetten gewoon naar het juiste LAN, terwijl pakketten voor het ongebruikte `192.168.19.0/24` op R3 direct via `Null0` worden weggegooid.

### 2. Summarization in OSPF (ABR en ASBR)

OSPF kan **niet** op een willekeurige router binnen dezelfde area samenvatten, omdat alle routers in een area exact dezelfde LSDB moeten hebben. Samenvatten in OSPF gebeurt daarom alleen op grensrouters:

- **Op een ABR** (tussen twee OSPF-area's, bijv. van `area 1` naar `area 0`):

```cisco change admin
configure terminal
router ospf 1
 area 1 range 192.168.16.0 255.255.252.0
end
```

- **Op een ASBR** (voor externe routes die via `redistribute` OSPF binnenkomen):

```cisco change admin
configure terminal
router ospf 1
 summary-address 192.168.16.0 255.255.252.0
end
```

> [!INFO] Bij `area ... range` en `summary-address` maakt Cisco IOS OSPF automatisch zelf een bijbehorende `Null0`-route aan op de ABR of ASBR om loops te voorkomen.

## Voorbeelduitvoer

Op R2 is na de statische summary nog maar een regel nodig in `show ip route static`:

```text output
S    192.168.16.0/22 [1/0] via 10.0.23.2
```

Op R3 zie je de beveiligende `Null0`-route naast de direct verbonden `/24`-netwerken in `show ip route`:

```text output
C    192.168.16.0/24 is directly connected, GigabitEthernet0/0.16
C    192.168.17.0/24 is directly connected, GigabitEthernet0/0.17
C    192.168.18.0/24 is directly connected, GigabitEthernet0/0.18
S    192.168.16.0/22 is directly connected, Null0
```

## Veelvoorkomende fouten

- **Te breed samenvatten (overlapping)**: als je `192.168.16.0/22` samenvat op R3, terwijl `192.168.19.0/24` op een *andere* locatie (bijv. achter R1) zit, kan verkeer verkeerd worden gestuurd of bij uitval van de specifieke route in een black hole verdwijnen.
- **Niet op een blokgrens beginnen**: `192.168.17.0/22` is geen geldig netwerkadres; een `/22` begint op een veelvoud van 4 in het derde octet (`0, 4, 8, 12, 16, 20, ...`).
- **`Null0` vergeten bij handmatige statische summary**: veroorzaakt een tijdelijke routingloop (tot TTL=0) voor ongebruikte subnetten zodra er een default route aanwezig is.
- **Proberen samen te vatten binnen single-area OSPF**: binnen `area 0` zonder ABR/ASBR ondersteunt OSPF geen route summarization.

## Controle achteraf

```cisco safe
show ip route
show ip route 192.168.17.10
show ip route 192.168.19.10
```

Controleer dat:
1. Bestaande subnetten binnen het blok bereikbaar zijn via de summary-route.
2. Een ongebruikt IP-adres binnen het samengevatte blok wordt gematcht door `Null0` op de doelrouter in plaats van teruggestuurd te worden naar de default gateway.

---
id: cisco-ip-sla-track-concept
title: Cisco IP SLA en object tracking: failover voor statische routes
category: cisco
subcategory: Routing
description: Hoe je op Cisco IOS met IP SLA (ICMP-echo) en object tracking (track) een statische default route automatisch laat overschakelen naar een back-up ISP zodra de primaire lijn achter de router uitvalt.
kind: procedure
platform: Cisco IOS / IOS XE (router)
version: Syntaxis voor moderne Cisco IOS 15 / IOS XE; oudere IOS-versies gebruikten rtr in plaats van ip sla
difficulty: gevorderd
tech: [Cisco IOS, IP SLA, Object Tracking, Routing, Failover]
tags: [ip sla, track, object tracking, floating static route, failover, redundantie, dual isp, icmp-echo, reachability, static route tracking, backup lijn, show ip sla, show track]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [cisco-floating-static-route, cisco-statische-routes-default-route, cisco-administrative-distance-metric, cisco-routing-diagnosepad, cisco-routing-lab-topologie, cisco-show-commandos-routing-overzicht]
rights: Privileged EXEC (enable) en global configuration op de router
status: practice
errorcodes: []
source: Cisco IOS IP SLAs Configuration Guide (hoofdsite) | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gewone [cisco-floating-static-route] schakelt alleen over naar de back-upverbinding als de lokale routerinterface fysiek `down` gaat. In de praktijk blijft een Ethernet-interface naar een ISP-modem of glasvezelconverter echter vaak gewoon **`up/up`**, ook als de internetverbinding verderop bij de provider is uitgevallen. De router blijft dan verkeer naar een dode lijn sturen.

Met **IP SLA** in combinatie met **Enhanced Object Tracking (`track`)** laat je de router actief testen of een extern doel via de primaire ISP nog reageert (bijvoorbeeld met `icmp-echo`). Valt de test weg, dan trekt de router de primaire statische route automatisch in en neemt de floating static route via de back-up ISP het direct over.

## Hoe de onderdelen samenwerken

```text output
[ IP SLA probe (ping via ISP 1) ]
              |
              v
[ Track-object (Up / Down) ]
              |
              v
[ Primaire default route (AD 1, track 1) ]  <-- verdwijnt bij Track = Down
[ Back-up default route  (AD 10)         ]  <-- wordt actief bij Track = Down
```

1. **IP SLA-operatie**: stuurt periodiek (bijv. elke 5 of 10 seconden) een ICMP-echo naar een betrouwbaar testdoel via ISP 1.
2. **IP SLA-schedule**: activeert de meting (zonder schedule draait de probe niet!).
3. **Track-object**: bewaakt de status van de IP SLA-operatie en vertaalt deze naar `Up` of `Down` (eventueel met vertraging tegen klapperen).
4. **Statische routes**: de primaire route hangt aan `track 1`; de back-uproute heeft een hogere administrative distance (bijv. `10`).

## Voorbeeldscenario

Router **R1** heeft twee WAN-verbindingen (fictieve documentatie-IP's uit RFC 5737):
- **Primaire ISP (ISP 1)**: `GigabitEthernet0/1`, next hop `203.0.113.1`.
- **Back-up ISP (ISP 2)**: `GigabitEthernet0/2`, next hop `198.51.100.1`.
- **Testdoel voor IP SLA**: `192.0.2.10` (bijvoorbeeld een betrouwbare gateway of monitoring-IP bij ISP 1, of een vast extern adres).

## Configuratie op Cisco IOS

### Stap 1: IP SLA-probe aanmaken en inplannen

```cisco change admin
configure terminal
ip sla 1
 icmp-echo 192.0.2.10 source-interface GigabitEthernet0/1
 timeout 2000
 frequency 5
ip sla schedule 1 life forever start-time now
end
```

- `timeout 2000`: wacht maximaal 2000 ms (2 seconden) op antwoord.
- `frequency 5`: herhaalt de test elke 5 seconden.
- `ip sla schedule 1 life forever start-time now`: start de probe direct en laat deze doorlopen.

### Stap 2: Track-object koppelen aan IP SLA

```cisco change admin
configure terminal
track 1 ip sla 1 reachability
 delay down 15 up 20
end
```

- `delay down 15 up 20`: voorkomt onnodig heen-en-weer schakelen (*flapping*). De lijn moet 15 seconden onbereikbaar zijn voordat failover plaatsvindt, en 20 seconden stabiel terug zijn voordat verkeer terugschakelt naar ISP 1.

> [!VERIFIEER] Op sommige oudere Cisco IOS-versies wordt `track 1 rtr 1 reachability` gebruikt in plaats van `track 1 ip sla 1 reachability`. Controleer de beschikbare syntaxis op jouw IOS-versie met `track 1 ?`.

### Stap 3: Statische routes en hostroute voor de probe instellen

```cisco change admin
configure terminal
ip route 192.0.2.10 255.255.255.255 203.0.113.1
ip route 0.0.0.0 0.0.0.0 203.0.113.1 track 1
ip route 0.0.0.0 0.0.0.0 198.51.100.1 10
end
```

> [!LET OP] De statische `/32`-hostroute naar het testdoel (`192.0.2.10`) via ISP 1 (`203.0.113.1`) is essentieel! Zonder deze regel zou de IP SLA-probe na een failover via de back-up default route (ISP 2) gaan lopen. De probe slaagt dan opeens weer, `track 1` wordt `Up`, de router schakelt terug naar de kapotte ISP 1, de probe faalt weer, enzovoort (een eindeloze failover-loop).

## Voorbeelduitvoer

Controleer de status van de IP SLA-probe met `show ip sla summary`:

```text output
IPSLAs Latest Operation Summary
Codes: * active, ^ inactive, ~ pending

ID           Type        Destination       Stats       Return      Last
                                           (ms)        Code        Run
-----------------------------------------------------------------------
*1           icmp-echo   192.0.2.10        RTT=12      OK          3 seconds ago
```

Controleer het track-object met `show track 1`:

```text output
Track 1
  IP SLA 1 reachability
  Reachability is Up
    2 changes, last change 00:05:18
  Delay up 20 secs, down 15 secs
  Latest operation return code: OK
  Latest RTT (millisecs) 12
  Tracked by:
    STATIC-IP-ROUTING 0
```

Zolang `Reachability is Up` geldt, staat de primaire route actief in `show ip route static`:

```text output
S*   0.0.0.0/0 [1/0] via 203.0.113.1
S    192.0.2.10/32 [1/0] via 203.0.113.1
```

Zodra de probe faalt en `delay down` verstreken is, verandert `Reachability` naar `Down` en schakelt `show ip route static` automatisch om naar:

```text output
S*   0.0.0.0/0 [10/0] via 198.51.100.1
S    192.0.2.10/32 [1/0] via 203.0.113.1
```

## Veelvoorkomende fouten

- **`ip sla schedule` vergeten**: de probe is wel gedefinieerd, maar draait niet (`inactive`). `track 1` blijft daardoor `Down`.
- **Geen vaste `/32`-route naar het testdoel via ISP 1**: veroorzaakt een flapping-loop zodra ISP 1 uitvalt en de probe via ISP 2 alsnog antwoord krijgt.
- **Testdoel kiest een adres dat ICMP blokkeert of zelf instabiel is**: als het gekozen testdoel (bijv. een enkele server op internet) ICMP rate-limiet toepast of uitvalt terwijl ISP 1 prima werkt, schakelt de router onterecht over. In productie worden daarom vaak meerdere probes gecombineerd via een `track list boolean or`.
- **Geen `delay down`/`delay up` ingesteld**: een enkel verloren ping-pakket kan al een onnodige failover veroorzaken.
- **NAT/firewall op de back-up ISP vergeten**: de routing schakelt netjes om naar `Gi0/2`, maar clients hebben geen internet omdat PAT/NAT alleen voor `Gi0/1` is geconfigureerd.

## Controle achteraf

```cisco safe
show ip sla configuration 1
show ip sla summary
show track 1
show ip route static
```

Test de failover altijd actief in een lab of onderhoudsvenster door de verbinding achter ISP 1 te onderbreken (niet alleen de kabel uit `Gi0/1` trekken, maar de link *voorbij* de directe next hop verbreken) en te controleren of:
1. `show track 1` na ~15 seconden op `Down` springt.
2. `show ip route 0.0.0.0` overschakelt naar `198.51.100.1` met AD `10`.
3. Na herstel van ISP 1 de router na ~20 seconden weer netjes terugschakelt naar `203.0.113.1`.
