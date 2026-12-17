---
id: cisco-catalyst-system-mtu-jumbo
title: System MTU en jumbo frames instellen op Catalyst-switches
category: cisco
subcategory: Switching
description: Beschrijft het verschil tussen system mtu, per-poort-MTU en routed MTU op Catalyst-switches en hoe je ze controleert.
kind: command
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, Switching, MTU]
tags: [mtu, jumbo-frames, system-mtu, switching, catalyst]
wp: [B1-K2-W1]
status: general
source: Cisco IOS / IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert welke MTU-instellingen een Catalyst-switch kent, hoe je jumbo frames instelt en hoe je controleert of grote pakketten het hele pad over kunnen.

## Drie niveaus van MTU

Op een Catalyst-switch stel je de Layer 2-MTU meestal globaal in en niet per poort. De opties verschillen per model: op oudere switches (zoals de 2960 en 3750) geldt `system mtu` voor 10/100-poorten en heb je `system mtu jumbo` nodig voor gigabitpoorten. Op de Catalyst 9300 stel je jumbo frames in met alleen `system mtu`.

| Instelling | Commando | Geldt voor |
| :--- | :--- | :--- |
| Systeem-MTU | system mtu | 10/100-poorten (2960/3750) of alle poorten (9300) |
| Jumbo MTU | system mtu jumbo | Gigabitpoorten op de 2960/3750 |
| Routed MTU | system mtu routing | Gerouteerd verkeer op oudere modellen |
| Per poort | mtu (op een routed interface) | Eén routed poort |

## Configuratie

Op een 2960 of 3750:

```cisco change
configure terminal
system mtu jumbo 9000
end
```

Op een Catalyst 9300 gebruik je `system mtu 9000`. Op de 2960 en 3750 wordt de nieuwe waarde pas actief na opslaan en een reload. Een reload onderbreekt al het verkeer door de switch, dus plan die buiten kantooruren.

## Verificatie

```cisco admin
show system mtu
show interfaces gigabitethernet1/0/1 | include MTU
```

```text output
System MTU size is 1500 bytes
System Jumbo MTU size is 9000 bytes
Routing MTU size is 1500 bytes
GigabitEthernet1/0/1 is up, line protocol is up
  MTU 9000 bytes, BW 1000000 Kbit/sec
```

## Veelvoorkomende fouten

- **Alleen de switch ingesteld:** Het pad bestaat uit meerdere apparaten. Als één router of server nog 1500 bytes gebruikt, vallen grote pakketten stil weg.
- **Geen test met DF-bit:** Test vanaf een Cisco-router met `ping 10.0.0.2 size 9000 df-bit`; in IOS is `size` het hele IP-pakket, inclusief koppen. Vanaf Windows gebruik je `ping -f -l 8972 10.0.0.2`; daar geef je alleen de payload op (9000 minus 20 bytes IP-kop en 8 bytes ICMP-kop).
- **MTU van een routed poort verwarren met de systeem-MTU:** Op de 2960 en 3750 blijft de routing-MTU 1500 bytes als je alleen de jumbo MTU verhoogt. Gerouteerd verkeer tussen VLAN's kan dan geen jumbo frames gebruiken.

## Controle achteraf

Controleer met `show system mtu` of de juiste waarden staan. Test daarna het hele pad met een ping met DF-bit naar de verre kant. Lukt die test niet, dan ligt de oorzaak bijna altijd bij een apparaat met een lagere MTU.

---
id: cisco-flex-links
title: Flex Links op Catalyst-switches: uplinkredundantie zonder Spanning Tree
category: cisco
subcategory: Switching
description: Legt uit hoe een actieve en een back-upuplink werken met switchport backup interface en wat de beperkingen zijn.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, Switching, Flex Links]
tags: [flex-links, uplink, redundantie, backup-interface, switching]
wp: [B1-K2-W1]
status: general
source: Cisco IOS / IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je richt een Flex Link-paar in: een actieve uplink met een back-upuplink die alleen overneemt als de actieve poort uitvalt.

## Werking

Een Flex Link-paar bestaat uit twee Layer 2-poorten op dezelfde switch. De actieve poort stuurt verkeer; de back-upport staat in standby. Valt de actieve poort uit, dan schakelt de switch direct over naar de back-up. Dat gebeurt zonder Spanning Tree-convergentie.

| Eigenschap | Waarde |
| :--- | :--- |
| Spanning Tree op de paarpoorten | Wordt door de switch automatisch uitgeschakeld |
| Back-ups per poort | Eén |
| Poort die al in een EtherChannel zit | Kan geen Flex Link zijn |
| VLAN-configuratie van beide poorten | Houd deze gelijk |
| Ondersteuning | Niet op elk model of elke IOS-versie |

## Configuratie

```cisco change
configure terminal
interface gigabitethernet1/0/1
 description Uplink-actief
 switchport mode trunk
 switchport backup interface gigabitethernet1/0/2
 switchport backup interface gigabitethernet1/0/2 preemption mode forced
interface gigabitethernet1/0/2
 description Uplink-back-up
 switchport mode trunk
end
```

De back-upinterface geef je op bij de actieve poort. Met `preemption mode forced` keert het verkeer na herstel van de actieve poort terug naar die poort. Dat gebeurt na de preemption delay (standaard 35 seconden).

## Verificatie

```cisco admin
show interfaces switchport backup
```

```text output
Switch Backup Interface Pairs:

Active Interface           Backup Interface          State
------------------------------------------------------------------------
GigabitEthernet1/0/1       GigabitEthernet1/0/2      Active Up/Backup Standby
```

Test de omschakeling in een onderhoudsvenster door de actieve poort met `shutdown` uit te zetten. Zet hem daarna met `no shutdown` weer aan. Let op: een shutdown op een productie-uplink verbreekt het verkeer even.

## Veelvoorkomende fouten

- **Rekenen op Spanning Tree op de paarpoorten:** STP staat daar uit en detecteert dus geen lus via deze poorten. Gebruik Flex Links alleen voor uplinks waarvan je de topologie kent en laat STP op de rest van de switch draaien.
- **Ongelijke VLAN-configuratie:** Staat een VLAN alleen op de actieve uplink, dan werkt het verkeer na omschakeling niet meer.
- **Verwachting van terugschakelen zonder preemption:** Zonder preemption blijft het verkeer op de back-up staan, ook als de actieve poort weer werkt.

## Controle achteraf

Controleer met `show interfaces switchport backup` of de status `Active Up/Backup Standby` is. Test daarna de omschakeling en controleer of de poort na herstel het verkeer weer overneemt.

---
id: cisco-mac-tabel-statisch-aging
title: Statische MAC-adressen en de aging-time instellen in de MAC-adrestabel
category: cisco
subcategory: Switching
description: Toont hoe je vaste MAC-vermeldingen toevoegt en de verouderingstijd per VLAN aanpast.
kind: command
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, Switching, MAC-adrestabel]
tags: [mac-adrestabel, statisch, aging-time, vlan, switching]
wp: [B1-K2-W2]
status: general
source: Cisco IOS / IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je voegt een vaste MAC-vermelding toe voor een apparaat dat niet van poort mag wisselen, en je past de verouderingstijd van de MAC-adrestabel aan per VLAN.

## Werking van de MAC-adrestabel

De switch leert welk MAC-adres achter welke poort zit door het verkeer te bekijken. Een dynamische vermelding verdwijnt als er gedurende de aging-time geen verkeer van dat adres komt. De standaardwaarde is 300 seconden. Een statische vermelding verdwijnt niet en wordt niet overschreven door leren.

## Configuratie

```cisco change
configure terminal
mac address-table static 0011.2233.4455 vlan 10 interface gigabitethernet1/0/12
mac address-table aging-time 600 vlan 10
end
```

Een statische vermelding is handig voor een beheerserver of printer die vaste poort-koppelingen nodig heeft. Gebruik hem spaarzaam, want hij blijft staan als de host verhuist.

## Verificatie

```cisco admin
show mac address-table static vlan 10
show mac address-table aging-time vlan 10
```

```text output
          Mac Address Table
-------------------------------------------
Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
  10    0011.2233.4455    STATIC      Gi1/0/12
```

## Verwijderen en wissen

Een statische vermelding verwijder je met:

```cisco change
configure terminal
no mac address-table static 0011.2233.4455 vlan 10 interface gigabitethernet1/0/12
end
```

Let op: `clear mac address-table dynamic` wist alle dynamische vermeldingen. Het verkeer wordt daarna tijdelijk naar alle poorten geflood, dus voer dit alleen uit met een reden en niet tijdens piekuren.

## Veelvoorkomende fouten

- **Verkeerde poort in de statische regel:** Verkeer naar het apparaat verdwijnt, omdat de switch het naar de opgegeven poort stuurt en niet naar de juiste.
- **Host verhuist, regel blijft staan:** Controleer bij een verhuizing of de statische vermelding nog klopt.
- **Aging-time te kort:** Servers die weinig verkeer sturen verdwijnen dan te snel uit de tabel, waardoor onnodig geflood wordt.

## Controle achteraf

Controleer met `show mac address-table static` of het adres op de juiste poort en VLAN staat. Bekijk met `show mac address-table aging-time` of de nieuwe waarde is toegepast.

---
id: cisco-poe-vermogen-prioriteit
title: PoE-vermogen per poort begrenzen en prioriteren op Catalyst-switches
category: cisco
subcategory: Switching
description: Beschrijft power inline max, static en never en hoe je het PoE-budget verdeelt over belangrijke apparaten.
kind: command
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, Switching, PoE]
tags: [poe, power-inline, vermogen, prioriteit, switching]
wp: [B1-K3-W1]
status: general
source: Cisco IOS / IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je begrenst het vermogen per poort, zorgt dat belangrijke apparaten altijd stroom krijgen en schakelt PoE uit op poorten waar het niet nodig is.

## Opties per poort

| Instelling | Betekenis |
| :--- | :--- |
| power inline auto max 15400 | Automatische detectie, maximaal 15,4 W (802.3af) |
| power inline static max 30000 | Vast vermogen gereserveerd, maximaal 30 W (802.3at) |
| power inline never | Geen PoE op deze poort |
| power inline port priority high | Prioriteit bij een tekort aan budget |

De waarde na `max` staat in milliwatt. Een IP-telefoon heeft meestal genoeg aan 15,4 W. Een draadloos access point met 802.3at heeft tot 30 W nodig.

## Configuratie

```cisco change
configure terminal
interface gigabitethernet1/0/5
 description IP-telefoon
 power inline auto max 15400
 power inline port priority high
interface gigabitethernet1/0/20
 description Draadloos access point
 power inline static max 30000
interface gigabitethernet1/0/30
 description Niet in gebruik, geen PoE
 power inline never
end
```

Met `static` reserveert de switch het ingestelde vermogen, ook als het apparaat minder gebruikt. Dat voorkomt verrassingen bij een volle switch, maar kost budget.

## Verificatie

```cisco admin
show power inline
show power inline gigabitethernet1/0/5 detail
```

```text output
Available:370.0(w)  Used:45.2(w)  Remaining:324.8(w)

Interface Admin  Oper       Power(Watts)  Device        Class  Max
--------- ------ ---------- ------------  ------------  -----  ----
Gi1/0/5   auto   on         6.3           IP Phone      2      15.4
Gi1/0/30  never  disabled   0.0           n/a           n/a    0.0
```

## Veelvoorkomende fouten

- **Te laag maximum:** Een apparaat dat meer nodig heeft dan het ingestelde maximum krijgt geen stroom of start niet op.
- **Priority zonder budgettekort:** De prioriteit werkt alleen als het totale budget tekortschiet.
- **Vergeten `never` op ongebruikte poorten:** Dan kan een onbedoeld aangesloten apparaat stroom trekken.

## Controle achteraf

Controleer met `show power inline` of het beschikbare en gebruikte vermogen klopt en of de belangrijke apparaten de status `on` hebben. Controleer met `show running-config interface gigabitethernet1/0/5` of het maximum en de prioriteit op de poort staan.

---
id: cisco-show-interfaces-switchport
title: show interfaces switchport lezen: administratieve en operationele modus
category: cisco
subcategory: VLAN's
description: Verklaart de velden van deze uitvoer, zoals trunkingonderhandeling, access-VLAN en voice-VLAN, voor diagnose van poortproblemen.
kind: reference
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, VLAN, Switchport]
tags: [switchport, access-vlan, voice-vlan, trunk, diagnose]
wp: [B1-K2-W2]
status: general
source: Cisco IOS / IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert de velden van `show interfaces switchport` lezen, zodat je snel ziet of een poort de juiste VLAN's gebruikt en of een trunk correct is onderhandeld.

## Het commando

```cisco admin
show interfaces gigabitethernet1/0/5 switchport
```

## Voorbeeld van de uitvoer

```text output
Name: Gi1/0/5
Switchport: Enabled
Administrative Mode: static access
Operational Mode: static access
Administrative Trunking Encapsulation: dot1q
Negotiation of Trunking: Off
Access Mode VLAN: 10 (VLAN0010)
Trunking Native Mode VLAN: 1 (default)
Voice VLAN: 150 (VOICE)
Protected: false
Unknown unicast blocked: disabled
```

## Belangrijke velden

| Veld | Wat het betekent |
| :--- | :--- |
| Administrative Mode | De ingestelde modus, zoals access, trunk of dynamic auto |
| Operational Mode | De werkelijke modus na onderhandeling |
| Negotiation of Trunking | Of DTP actief is; Off betekent dat de poort niet onderhandelt |
| Access Mode VLAN | De VLAN waarin het eindapparaat zit |
| Voice VLAN | De VLAN voor de IP-telefoon, met getagd verkeer |

## Trunkonderhandeling

Als `Administrative Mode` op `dynamic auto` of `dynamic desirable` staat, onderhandelt de poort via DTP. De twee velden verschillen dan altijd; `Operational Mode` laat het resultaat zien. Staat daar `trunk`, dan is er een trunk gevormd. Staat daar `static access` terwijl je een trunk verwachtte, dan is er geen trunk tot stand gekomen, bijvoorbeeld omdat beide kanten op `dynamic auto` staan, de andere kant op `access` staat of daar DTP uit staat.

## Veelvoorkomende fouten

- **Verkeerd access-VLAN:** Het apparaat krijgt een IP-adres uit het verkeerde subnet. Vergelijk `Access Mode VLAN` met het adresplan.
- **Voice VLAN op `none`:** De telefoon komt niet in een apart voice-VLAN en zijn verkeer deelt het VLAN met de pc.
- **Administratieve modus als werkelijke modus lezen:** Kijk altijd naar `Operational Mode` om te weten wat er echt gebeurt.

## Controle achteraf

Controleer na elke wijziging of `Operational Mode` en `Access Mode VLAN` overeenkomen met je plan. Voor trunks kun je daarna `show interfaces trunk` gebruiken om de toegestane VLAN's te bekijken.

---
id: cisco-hsrp-meerdere-groepen
title: Meerdere HSRP-groepen (MHSRP): verkeer per VLAN over twee gateways verdelen
category: cisco
subcategory: FHRP
description: Toont hoe je per VLAN een andere actieve router kiest zodat beide gateways verkeer afhandelen.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, HSRP, FHRP]
tags: [hsrp, mhsrp, load-balancing, standby, gateway]
wp: [P2-K2-W1]
status: general
source: Cisco IOS / IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je verdeelt het gatewayverkeer over twee routers door per VLAN een andere router als actieve HSRP-router in te stellen. In dit voorbeeld zijn R1 en R2 Layer 3-switches met een SVI per VLAN en `ip routing` ingeschakeld.

## Adresplan

| VLAN | Subnet | Virtueel gateway-IP | R1 | R2 | Actief |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 10 | 10.10.10.0/24 | 10.10.10.1 | 10.10.10.2 | 10.10.10.3 | R1 |
| 20 | 10.10.20.0/24 | 10.10.20.1 | 10.10.20.2 | 10.10.20.3 | R2 |

Elke VLAN krijgt een eigen HSRP-groep. Hosts gebruiken in beide VLAN's het virtuele IP als default gateway.

## Configuratie op R1

```cisco change
configure terminal
interface vlan 10
 ip address 10.10.10.2 255.255.255.0
 standby 10 ip 10.10.10.1
 standby 10 priority 110
 standby 10 preempt
interface vlan 20
 ip address 10.10.20.2 255.255.255.0
 standby 20 ip 10.10.20.1
 standby 20 priority 90
 standby 20 preempt
end
```

## Configuratie op R2

R2 spiegelt de prioriteiten. Op VLAN 10 heeft hij de lagere waarde, op VLAN 20 de hogere.

```cisco change
configure terminal
interface vlan 10
 ip address 10.10.10.3 255.255.255.0
 standby 10 ip 10.10.10.1
 standby 10 priority 90
 standby 10 preempt
interface vlan 20
 ip address 10.10.20.3 255.255.255.0
 standby 20 ip 10.10.20.1
 standby 20 priority 110
 standby 20 preempt
end
```

## Verificatie

```cisco admin
show standby brief
```

```text output
                     P indicates configured to preempt.
Interface   Grp  Pri P State    Active          Standby         Virtual IP
Vl10        10   110 P Active   local           10.10.10.3      10.10.10.1
Vl20        20   90  P Standby  10.10.20.3      local           10.10.20.1
```

## Veelvoorkomende fouten

- **Geen `preempt`:** Na een herstart blijft de andere router actief, ook als je de prioriteit hebt ingesteld.
- **Gelijke prioriteit:** Dan wint de router met het hoogste IP-adres, wat je niet bedoelde.
- **Een VLAN vergeten op de tweede router:** Dan is er geen standby voor dat VLAN.

## Controle achteraf

Controleer met `show standby brief` dat VLAN 10 op R1 Active is en VLAN 20 op R2. Schakel daarna een router tijdelijk uit en controleer of de andere beide VLAN's overneemt.

---
id: cisco-hsrp-authenticatie
title: HSRP-authenticatie met MD5 en een key chain
category: cisco
subcategory: FHRP
description: Beschrijft het beveiligen van HSRP-berichten tegen vervalste routers en hoe je een authenticatiefout herkent.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, HSRP, Key chain]
tags: [hsrp, md5, key-chain, authenticatie, beveiliging]
wp: [P2-K2-W2]
status: general
source: Cisco IOS / IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je beveiligt de HSRP-berichten tussen twee routers met MD5-authenticatie via een key chain, zodat een vervalste router zich niet als actieve gateway kan opwerpen.

## Waarom authenticatie

HSRP-hellos gaan via multicast naar het LAN. Zonder authenticatie kan elke host die de juiste berichten verstuurt zich als HSRP-router melden. Met MD5 krijgt elk bericht een hash die met de gedeelde sleutel is berekend. De ontvanger berekent die hash opnieuw en negeert het bericht als de waarden verschillen; de sleutel zelf gaat niet over het netwerk.

## Configuratie

Zet op beide routers exact dezelfde key chain en dezelfde sleutel. De naam van de key chain mag lokaal verschillen, maar het sleutelnummer en de tekst moeten gelijk zijn.

```cisco change
configure terminal
key chain HSRP-KEYS
 key 1
  key-string <wachtwoord>
interface vlan 10
 standby 10 authentication md5 key-chain HSRP-KEYS
end
```

Vervang `<wachtwoord>` door een sterk wachtwoord dat je in je wachtwoordbeheer bewaart. Zet het niet in een document of in een chatbericht.

Let op: zodra de eerste router authenticatie gebruikt en de tweede nog niet, negeren ze elkaars hellos en kunnen beide Active worden. Configureer beide routers kort na elkaar, in een onderhoudsvenster.

## Verificatie

```cisco admin
show key chain HSRP-KEYS
show standby vlan 10
```

Bij `show standby vlan 10` zie je de ingestelde authenticatie per groep. Controleer dat beide routers dezelfde methode, hetzelfde sleutelnummer en dezelfde sleuteltekst gebruiken. `show key chain` kan de sleutel leesbaar tonen, dus plak die uitvoer niet in een ticket of chat.

## Authenticatiefout herkennen

Een verkeerde sleutel valt meestal op doordat de routers elkaar niet zien. Beide kunnen dan Active worden. Controleer dan de volgende punten:

| Symptoom | Oorzaak | Controle |
| :--- | :--- | :--- |
| Beide routers Active | Sleutel of sleutelnummer verschilt | `show key chain` op beide routers |
| Standby-router ziet geen peer | Authenticatie aan één kant | `show standby vlan 10` op beide routers |
| Meldingen in het log | Ongeldige authenticatie | `show logging`, zoek op HSRP of BADAUTH |

## Veelvoorkomende fouten

- **Ander sleutelnummer:** `key 1` op de ene router en `key 2` op de andere werkt niet.
- **Authenticatie maar op één router:** Dan accepteert de andere router de hellos niet.
- **Verlopen levensduur van de sleutel:** Gebruik je tijdsgebonden sleutels, controleer dan of de geldigheid nog klopt.

## Controle achteraf

Controleer met `show standby vlan 10` op beide routers of de groep stabiel is en of er één Active en één Standby is. Zet de authenticatie niet uit om een storing op te lossen zonder de oorzaak te vinden.

---
id: cisco-hsrp-beide-active
title: Beide HSRP-routers zijn Active: oorzaken en diagnose
category: cisco
subcategory: FHRP
description: Diagnosepad voor een split-brain-situatie door VLAN-, groepsnummer-, versie- of authenticatieverschillen.
kind: troubleshooting
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, HSRP, FHRP]
tags: [hsrp, split-brain, active, diagnose, standby]
wp: [B1-K3-W2]
status: general
source: Cisco IOS / IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je zoekt systematisch uit waarom beide HSRP-routers Active zijn en lost het verschil op zonder een router onnodig uit te schakelen.

## Symptoom

Op beide routers staat `show standby brief` op `Active` voor dezelfde groep. Ze sturen dan elk hun eigen hellos met hetzelfde virtuele IP. Hosts krijgen daardoor wisselende ARP-antwoorden en het verkeer hapert.

## Diagnosepad

```cisco admin
show standby brief
show standby vlan 10
show running-config interface vlan 10
show interfaces trunk
```

Doorloop de oorzaken in deze volgorde:

| Oorzaak | Wat je ziet | Controle |
| :--- | :--- | :--- |
| Ander groepsnummer | Groep 10 op de ene, groep 1 op de andere | `show standby brief` op beide |
| Andere HSRP-versie | Versie 1 op de ene, versie 2 op de andere | `show standby vlan 10` |
| Ander VLAN of subnet | Andere IP-range op de SVI | `show running-config interface vlan 10` |
| Authenticatie verschilt | Sleutel of methode niet gelijk | Beide configuraties vergelijken |
| Routers zien elkaar niet | VLAN staat niet op de trunk | `show interfaces trunk` |
| Hellos worden geblokkeerd | ACL blokkeert UDP 1985 naar 224.0.0.2 (v1) of 224.0.0.102 (v2) | `show access-lists` |

## Versieverschil oplossen

HSRP-versie 2 gebruikt groepsnummers van 0 tot 4095. Versie 1 accepteert alleen 0 tot 255. Zet op beide routers dezelfde versie. De versie geldt per interface en een wijziging laat de groepen op die interface opnieuw opkomen, dus doe dit in een onderhoudsvenster:

```cisco change
configure terminal
interface vlan 10
 standby version 2
end
```

## Voorbeeld van de fout

```text output
Interface   Grp  Pri P State    Active          Standby         Virtual IP
Vl10        10   100 P Active   local           unknown         10.10.10.1
```

Hier ziet de router geen peer. Op de andere router zie je hetzelfde. Bij een goede verbinding staat op één router `Standby` met het IP-adres van de Active-router.

## Veelvoorkomende fouten

- **Alleen één router aanpassen:** Versie, groep en authenticatie moeten op beide routers gelijk zijn.
- **Trunk die het VLAN niet doorlaat:** De hellos komen dan nooit aan, ook al is de configuratie juist.
- **Een nieuwe groep op één router toevoegen:** Dan ontstaat juist een extra paar dat elkaar niet kent.

## Controle achteraf

Controleer met `show standby brief` dat op elke groep precies één router Active is en één Standby. Test daarna de failover door de Active-router tijdelijk uit te zetten.

---
id: cisco-vrrpv3-configureren
title: VRRPv3 configureren en verifiëren op Cisco IOS XE
category: cisco
subcategory: FHRP
description: Stap-voor-stap configuratie van VRRP versie 3 voor IPv4 en IPv6 met fhrp version vrrp v3 en show vrrp.
kind: procedure
platform: Cisco IOS XE
difficulty: gevorderd
tech: [Cisco IOS XE, VRRP, FHRP]
tags: [vrrp, vrrpv3, ipv6, fhrp, gateway]
wp: [B1-K3-W1]
status: general
source: Cisco IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je configureert VRRP versie 3 op een Cisco IOS XE-router voor een IPv4-gateway en een IPv6-gateway, en je controleert of de rol klopt.

## Vooraf

VRRPv3 is niet compatibel met VRRPv2. Zet op alle routers in de groep dezelfde versie. Activeer de versie eerst globaal:

```cisco change
configure terminal
fhrp version vrrp v3
ipv6 unicast-routing
end
```

## Configuratie op router R1

```cisco change
configure terminal
interface GigabitEthernet0/0/1
 ip address 10.10.10.2 255.255.255.0
 ipv6 address 2001:db8:10::2/64
 vrrp 10 address-family ipv4
  priority 110
  address 10.10.10.1 primary
 vrrp 20 address-family ipv6
  priority 110
  address fe80::10:1 primary
  address 2001:db8:10::1/64
end
```

Bij IPv6 moet het primaire virtuele adres een link-local adres zijn; het globale virtuele adres voeg je als extra adres toe.

Op R2 gebruik je dezelfde groepen en virtuele adressen met een lagere prioriteit. Zo wordt R1 de Master voor beide adresfamilies en R2 de back-up.

## Verificatie

```cisco admin
show vrrp
```

```text output
GigabitEthernet0/0/1 - Group 10 - Address-Family IPv4
  State is MASTER
  Virtual IP address is 10.10.10.1
  Priority is 110
```

Op R2 zie je `State is BACKUP` voor dezelfde groep. Controleer beide routers na elke wijziging.

## Veelvoorkomende fouten

- **Versie niet globaal ingesteld:** Dan accepteert de router de `vrrp ... address-family`-regels niet.
- **Versies gemengd:** Een VRRPv2-router en een VRRPv3-router zien elkaar niet als groepslid.
- **Prioriteit gelijk:** Dan bepaalt het hoogste IP-adres wie Master wordt.
- **Globaal IPv6-adres als primary:** Gebruik een link-local adres als `primary` en zorg dat de interface zelf een `ipv6 address` in het globale subnet heeft.

## Controle achteraf

Controleer met `show vrrp` op beide routers dat één router Master is en de andere Backup voor elke groep. Schakel daarna de Master tijdelijk uit en controleer of de back-up de rol overneemt.

---
id: cisco-stp-root-hsrp-active-afstemmen
title: STP-root en HSRP-active op dezelfde distributieswitch afstemmen
category: cisco
subcategory: FHRP
description: Legt uit waarom verkeer omwegen maakt als STP-root en HSRP-active per VLAN niet op dezelfde switch liggen.
kind: concept
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, Spanning Tree, HSRP]
tags: [stp-root, hsrp-active, distributie, vlan, omweg]
wp: [P2-K2-W1]
status: general
source: Cisco IOS / IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert waarom de STP-root en de HSRP-active router voor een VLAN op dezelfde distributieswitch moeten liggen, en hoe je dat instelt.

## Waarom dit samenhangt

Verkeer van een toegangsswitch naar de gateway kan alleen over poorten die Spanning Tree open laat. Een toegangsswitch houdt normaal de uplink richting de STP-root open en blokkeert de andere. Ligt de HSRP-active router op een andere distributieswitch dan de STP-root, dan maakt het verkeer een omweg over de uplink tussen de distributieswitches.

| Situatie | Verkeerspad | Gevolg |
| :--- | :--- | :--- |
| Root en active op D1 | Direct via D1 | Geen extra hop |
| Root op D2, active op D1 | Via D2 en de uplink naar D1 | Extra hop en extra belasting |

## Configuratie op distributieswitch D1

Stel D1 in als root en als active voor VLAN 10. Dit gaat ervan uit dat de SVI's en de virtuele HSRP-adressen al op beide switches zijn geconfigureerd. Een nieuwe root laat Spanning Tree opnieuw convergeren, dus voer dit uit in een onderhoudsvenster.

```cisco change
configure terminal
spanning-tree vlan 10 root primary
interface vlan 10
 standby 10 priority 110
 standby 10 preempt
end
```

## Configuratie op distributieswitch D2

Op D2 spiegel je het voor VLAN 20, zodat de belasting over beide switches is verdeeld:

```cisco change
configure terminal
spanning-tree vlan 20 root primary
interface vlan 20
 standby 20 priority 110
 standby 20 preempt
end
```

## Verificatie

```cisco admin
show spanning-tree vlan 10
show standby brief
```

```text output
VLAN0010
  Spanning tree enabled protocol rstp
  Root ID    Priority    24586
             This bridge is the root
```

Controleer of de regel `This bridge is the root` op D1 staat voor VLAN 10 en of `show standby brief` op D1 Active toont.

## Veelvoorkomende fouten

- **Alleen de root instellen:** Het verkeer is nog steeds omgeleid als de HSRP-active elders staat.
- **Alleen de active instellen:** De STP-topologie bepaalt het pad, dus het verkeer loopt alsnog langs de root.
- **Geen `preempt`:** Na een herstart kan de active rol naar de andere distributieswitch verschuiven.

## Controle achteraf

Controleer na elke wijziging dat de STP-root en de HSRP-active voor elk VLAN op dezelfde switch staan. Doe daarna een failover-test en controleer of het verkeer op de verwachte route blijft.
