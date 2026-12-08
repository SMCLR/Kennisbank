---
id: pt-vlans-en-accesspoorten
title: Packet Tracer: VLAN's aanmaken en accesspoorten configureren
category: cisco
subcategory: Packet Tracer
description: Volledige uitleg voor het aanmaken van VLAN's, toewijzen van accesspoorten, werken met interface ranges, beheer-VLAN's en het opschonen van vlan.dat op Cisco-switches in Packet Tracer.
kind: procedure
platform: Cisco Packet Tracer 8.x (Catalyst 2960 / 3560 / 3650)
difficulty: beginner
tech: [Cisco Packet Tracer, Cisco IOS, VLAN]
tags: [packet tracer, vlan, accesspoort, switchport mode access, switchport access vlan, interface range, vlan.dat, show vlan brief, parking vlan]
wp: [B1-K2-W1]
related: [pt-basisconfiguratie-router-en-switch, pt-trunking-8021q-en-native-vlan, pt-inter-vlan-router-on-a-stick, pt-storing-vlan-trunk-en-intervlan]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Doel

VLAN's (Virtual LAN's) splitsen één fysieke switch op in meerdere gescheiden broadcastdomeinen (bijvoorbeeld Directie, Personeel, Gasten en Beheer). Zonder router of Layer 3-switch kunnen apparaten in verschillende VLAN's elkaar niet bereiken.

## Ontwerpvoorbeeld

| VLAN ID | Naam | Subnet | Poorten op SW1 |
|---|---|---|---|
| `10` | `PERSONEEL` | `192.168.10.0/24` | `Fa0/1 - Fa0/10` |
| `20` | `GASTEN` | `192.168.20.0/24` | `Fa0/11 - Fa0/16` |
| `30` | `SERVERS` | `192.168.30.0/24` | `Fa0/17 - Fa0/20` |
| `99` | `BEHEER` | `192.168.99.0/24` | SVI `Vlan99` |
| `999` | `PARKING` | Geen (ongebruikt) | `Fa0/21 - Fa0/24` (shutdown) |

## Stap 1: VLAN's aanmaken

```cisco change
configure terminal
vlan 10
 name PERSONEEL
vlan 20
 name GASTEN
vlan 30
 name SERVERS
vlan 99
 name BEHEER
vlan 999
 name PARKING
exit
```

## Stap 2: Poorten toewijzen met `interface range`

Gebruik altijd expliciet `switchport mode access` zodat de poort niet per ongeluk via DTP naar trunk-modus kan schakelen:

```cisco change
configure terminal
interface range FastEthernet0/1 - 10
 description Personeel-werkplekken
 switchport mode access
 switchport access vlan 10
exit

interface range FastEthernet0/11 - 16
 description Gasten
 switchport mode access
 switchport access vlan 20
exit

interface range FastEthernet0/17 - 20
 description Servers
 switchport mode access
 switchport access vlan 30
exit

interface range FastEthernet0/21 - 24
 description Ongebruikt-Parking
 switchport mode access
 switchport access vlan 999
 shutdown
exit
end
copy running-config startup-config
```

## Stap 3: Verificatie

```cisco safe
show vlan brief
show interfaces FastEthernet0/1 switchport
```

Verwachte uitvoer van `show vlan brief`:

```text output
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Gig0/1, Gig0/2
10   PERSONEEL                        active    Fa0/1, Fa0/2, Fa0/3, Fa0/4
                                                Fa0/5, Fa0/6, Fa0/7, Fa0/8
                                                Fa0/9, Fa0/10
20   GASTEN                           active    Fa0/11, Fa0/12, Fa0/13, Fa0/14
                                                Fa0/15, Fa0/16
30   SERVERS                          active    Fa0/17, Fa0/18, Fa0/19, Fa0/20
99   BEHEER                           active
999  PARKING                          active    Fa0/21, Fa0/22, Fa0/23, Fa0/24
```

## Let op: `vlan.dat` bij resetten van een switch

VLAN's worden niet alleen in `startup-config` bewaard, maar in het bestand `flash:vlan.dat`. Wil je een switch volledig schoonmaken, dan is `erase startup-config` alleen niet genoeg:

```cisco danger
delete flash:vlan.dat
erase startup-config
reload
```

> [!TIP] Wijs je een poort toe aan een VLAN dat nog niet bestaat, dan maakt IOS het VLAN automatisch aan (bijv. `VLAN0010`), maar zonder jouw eigen naam. Maak VLAN's dus het liefst eerst expliciet aan met `name`.

---
id: pt-trunking-8021q-en-native-vlan
title: Packet Tracer: 802.1Q trunking, allowed VLAN's en Native VLAN
category: cisco
subcategory: Packet Tracer
description: Hoe je 802.1Q trunks tussen switches (2960, 3560, 3650) configureert, het Native VLAN aanpast, DTP uitschakelt en alleen de benodigde VLAN's toelaat.
kind: procedure
platform: Cisco Packet Tracer 8.x (Catalyst 2960 / 3560 / 3650)
difficulty: beginner
tech: [Cisco Packet Tracer, Cisco IOS, 802.1Q, Trunking]
tags: [packet tracer, trunk, 802.1q, dot1q, native vlan, allowed vlan, nonegotiate, dtp, 3560, show interfaces trunk]
wp: [B1-K2-W1, P2-K2-W1]
related: [pt-vlans-en-accesspoorten, pt-inter-vlan-router-on-a-stick, pt-etherchannel-lacp-pagp, pt-storing-vlan-trunk-en-intervlan]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Doel

Een **trunk** transporteert verkeer van meerdere VLAN's tegelijk over één enkele kabel tussen twee switches (of van een switch naar een router) door elk Ethernet-frame een **802.1Q VLAN-tag** van 4 bytes mee te geven.

## Trunk configureren op een 2960-switch

Stel aan **beide kanten** van de uplink (bijv. `GigabitEthernet0/1` op `SW1` en `SW2`) dezelfde instellingen in:

```cisco change
configure terminal
vlan 99
 name NATIVE
exit
interface GigabitEthernet0/1
 description Trunk-naar-SW2
 switchport mode trunk
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,20,30,99
 switchport nonegotiate
 no shutdown
exit
end
copy running-config startup-config
```

## Extra stap op een Catalyst 3560-switch!

De 3560 ondersteunt naast 802.1Q ook het oudere Cisco-protocol ISL. Daarom weigert `switchport mode trunk` met de foutmelding `Command rejected: An interface whose trunk encapsulation is "Auto" can not be configured to "trunk" mode.` Voer eerst de encapsulatie in:

```cisco change
configure terminal
interface GigabitEthernet0/1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,20,30,99
 switchport nonegotiate
exit
```

## Waarom `switchport trunk allowed vlan` en `nonegotiate`?

- `switchport trunk allowed vlan 10,20,30,99` beperkt onnodig broadcastverkeer en voorkomt dat het parking-VLAN over trunks lekt. Wil je later een extra VLAN toevoegen? Gebruik **`add`** (`switchport trunk allowed vlan add 40`) — zonder `add` overschrijf je de hele lijst!
- `switchport nonegotiate` schakelt DTP (Dynamic Trunking Protocol) uit, een belangrijke best practice tegen VLAN-hopping.
- Het **Native VLAN** (verkeer zonder 802.1Q-tag) moet aan **beide uiteinden** identiek zijn. Bij een mismatch geeft CDP continu de melding `%CDP-4-NATIVE_VLAN_MISMATCH`.

## Verificatie

```cisco safe
show interfaces trunk
```

Verwachte uitvoer:

```text output
Port        Mode         Encapsulation  Status        Native vlan
Gig0/1      on           802.1q         trunking      99

Port        Vlans allowed on trunk
Gig0/1      10,20,30,99

Port        Vlans allowed and active in management domain
Gig0/1      10,20,30,99

Port        Vlans in spanning tree forwarding state and not pruned
Gig0/1      10,20,30,99
```

> [!LET OP] Een trunkpoort verdwijnt uit `show vlan brief`! Dat is normaal en geen fout — trunkpoorten controleer je altijd met `show interfaces trunk`.

---
id: pt-inter-vlan-router-on-a-stick
title: Packet Tracer: Inter-VLAN routing met Router-on-a-Stick
category: cisco
subcategory: Packet Tracer
description: Volledige configuratie van Router-on-a-Stick in Packet Tracer: 802.1Q subinterfaces op de router, trunkpoort op de switch, Native VLAN, client-gateways en end-to-end testen.
kind: procedure
platform: Cisco Packet Tracer 8.x (1941 / 2911 / 4331 + 2960)
difficulty: beginner
tech: [Cisco Packet Tracer, Cisco IOS, Inter-VLAN, 802.1Q]
tags: [packet tracer, router on a stick, roas, subinterface, encapsulation dot1q, inter-vlan, vlan routing, trunk, gateway]
wp: [B1-K2-W1]
related: [pt-vlans-en-accesspoorten, pt-trunking-8021q-en-native-vlan, pt-layer3-switch-svi-routing, pt-storing-vlan-trunk-en-intervlan]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Doel

Met **Router-on-a-Stick (ROAS)** routeert één fysieke routerpoort het verkeer tussen meerdere VLAN's op een Layer 2-switch. De fysieke routerpoort wordt opgesplitst in logische **subinterfaces** (één per VLAN), verbonden met een **trunkpoort** op de switch.

## Topologie

```text output
[PC1: 192.168.10.10/24] --(Fa0/1 VLAN 10)--+
                                            |
                                         [SW1 2960] --(Gig0/1 Trunk)-- (Gig0/0) [R1 1941]
                                            |
[PC2: 192.168.20.10/24] --(Fa0/11 VLAN 20)-+
```

## Stap 1: Switch (`SW1`) configureren

Zorg dat alle VLAN's bestaan en dat de poort naar de router (`Gig0/1`) een trunk is:

```cisco change
configure terminal
vlan 10
 name PERSONEEL
vlan 20
 name GASTEN
vlan 99
 name BEHEER
exit

interface FastEthernet0/1
 switchport mode access
 switchport access vlan 10
exit

interface FastEthernet0/11
 switchport mode access
 switchport access vlan 20
exit

interface GigabitEthernet0/1
 description Trunk-naar-R1
 switchport mode trunk
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,20,99
exit

interface Vlan99
 ip address 192.168.99.2 255.255.255.0
 no shutdown
exit
ip default-gateway 192.168.99.1
end
copy running-config startup-config
```

## Stap 2: Router (`R1`) subinterfaces aanmaken

De fysieke hoofdinterface (`GigabitEthernet0/0`) krijgt **geen** IP-adres, maar moet wél `no shutdown` krijgen!

```cisco change
configure terminal
interface GigabitEthernet0/0
 description Uplink-naar-SW1-Trunk
 no ip address
 no shutdown
exit

interface GigabitEthernet0/0.10
 description Gateway-VLAN10-PERSONEEL
 encapsulation dot1Q 10
 ip address 192.168.10.1 255.255.255.0
exit

interface GigabitEthernet0/0.20
 description Gateway-VLAN20-GASTEN
 encapsulation dot1Q 20
 ip address 192.168.20.1 255.255.255.0
exit

interface GigabitEthernet0/0.99
 description Gateway-VLAN99-BEHEER-Native
 encapsulation dot1Q 99 native
 ip address 192.168.99.1 255.255.255.0
exit
end
copy running-config startup-config
```

> [!WAARSCHUWING] Vergeet nooit `encapsulation dot1Q <vlan-id>` **vóór** `ip address` op een subinterface; zonder die regel weigert IOS het IP-adres. En vergeet `native` niet op de subinterface van het Native VLAN (`99`).

## Stap 3: Verificatie

Controleer op `R1`:

```cisco safe
show ip interface brief
show ip route connected
```

Je moet drie `C` (Connected) routes zien voor `192.168.10.0/24`, `192.168.20.0/24` en `192.168.99.0/24`. Test vanaf `PC1` (`192.168.10.10`, gateway `192.168.10.1`):

```cmd safe
ping 192.168.10.1
ping 192.168.20.10
ping 192.168.99.2
```

---
id: pt-layer3-switch-svi-routing
title: Packet Tracer: Inter-VLAN routing met een Layer 3-switch (3560 / 3650)
category: cisco
subcategory: Packet Tracer
description: Hoe je snel intern verkeer routeert met een Catalyst 3560 of 3650 Layer 3-switch: ip routing inschakelen, SVI-gateways aanmaken, een routed poort (no switchport) naar de edge-router en default route instellen.
kind: procedure
platform: Cisco Packet Tracer 8.x (Catalyst 3560 / 3650)
difficulty: gemiddeld
tech: [Cisco Packet Tracer, Cisco IOS, Layer 3 Switch, SVI]
tags: [packet tracer, layer 3 switch, multilayer switch, 3560, 3650, ip routing, svi, no switchport, routed port, inter-vlan]
wp: [B1-K2-W1, P2-K1-W1]
related: [pt-apparaten-kiezen-en-modules, pt-inter-vlan-router-on-a-stick, pt-casus-2-middelgroot-bedrijf-l3-switch, pt-storing-vlan-trunk-en-intervlan]
status: official
errorcodes: []
source: Cisco – Configuring InterVLAN Routing with Catalyst 3560/3650 | https://www.cisco.com/ | official | 2026-12-08
---

## Doel

In middelgrote en grote bedrijfsnetwerken is Router-on-a-Stick een bottleneck omdat al het interne VLAN-verkeer over één kabel heen en terug naar de router moet. Een **Layer 3-switch (Multilayer Switch)** zoals de **3560** of **3650** routeert intern verkeer op wirespeed in hardware via **SVI's** (Switch Virtual Interfaces).

> [!LET OP] Gebruik je een **Catalyst 3650** in Packet Tracer? Vergeet dan niet op het tabblad **Physical** een voeding (**AC-POWER-SUPPLY**) in de switch te slepen voordat hij aangaat.

## Topologie

```text output
[SW-ACC1 2960] --(Trunk)-- [SW-CORE 3560/3650] --(Routed Port 10.0.0.2/30)-- (10.0.0.1/30) [R-EDGE]
```

## Configuratie op de Layer 3-switch (`SW-CORE`)

### 1. Routing inschakelen en VLAN's aanmaken

Zonder het commando `ip routing` gedraagt een 3560/3650 zich als een gewone Layer 2-switch!

```cisco change
configure terminal
hostname SW-CORE
ip routing

vlan 10
 name DIRECTIE
vlan 20
 name PERSONEEL
vlan 30
 name SERVERS
exit
```

### 2. SVI's aanmaken als default gateway voor elk VLAN

```cisco change
configure terminal
interface Vlan10
 description Gateway-VLAN10
 ip address 192.168.10.1 255.255.255.0
 no shutdown
exit

interface Vlan20
 description Gateway-VLAN20
 ip address 192.168.20.1 255.255.255.0
 no shutdown
exit

interface Vlan30
 description Gateway-VLAN30
 ip address 192.168.30.1 255.255.255.0
 no shutdown
exit
```

### 3. Trunk naar access-switch en Routed Port naar edge-router

Met `no switchport` maak je van een gewone switchpoort een volwaardige Layer 3-routerinterface:

```cisco change
configure terminal
interface GigabitEthernet0/1
 description Trunk-naar-SW-ACC1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk allowed vlan 10,20,30
exit

interface GigabitEthernet0/2
 description Routed-Uplink-naar-R-EDGE
 no switchport
 ip address 10.0.0.2 255.255.255.252
 no shutdown
exit

ip route 0.0.0.0 0.0.0.0 10.0.0.1
end
copy running-config startup-config
```

*(Op een Catalyst 3650 laat je `switchport trunk encapsulation dot1q` weg omdat deze alleen 802.1Q kent, en gebruik je poortnamen zoals `GigabitEthernet1/0/1`.)*

### 4. Return-routes op `R-EDGE`

Vergeet op de edge-router niet om verkeer voor de interne VLAN's terug te sturen naar de Layer 3-switch (`10.0.0.2`), statisch of via OSPF:

```cisco change
configure terminal
interface GigabitEthernet0/0
 ip address 10.0.0.1 255.255.255.252
 no shutdown
exit
ip route 192.168.10.0 255.255.255.0 10.0.0.2
ip route 192.168.20.0 255.255.255.0 10.0.0.2
ip route 192.168.30.0 255.255.255.0 10.0.0.2
end
```

## Verificatie

```cisco safe
show ip route
show ip interface brief
show interfaces trunk
```

Controleer of elke SVI `up/up` staat. Een SVI blijft `down/down` zolang er geen enkele actieve access- of trunkpoort voor dat VLAN actief is.

---
id: pt-stp-en-rstp-configuratie
title: Packet Tracer: Spanning Tree (STP / Rapid-PVST+), Root Bridge, PortFast en BPDU Guard
category: cisco
subcategory: Packet Tracer
description: Hoe Spanning Tree lussen voorkomt in Packet Tracer, waarom switchpoorten oranje worden, hoe je de Root Bridge bewust aanwijst, Rapid-PVST+ activeert en eindpoorten versnelt met PortFast en BPDU Guard.
kind: procedure
platform: Cisco Packet Tracer 8.x (Catalyst 2960 / 3560 / 3650)
difficulty: gemiddeld
tech: [Cisco Packet Tracer, Cisco IOS, STP, RSTP]
tags: [packet tracer, stp, rstp, rapid-pvst, root bridge, priority, portfast, bpduguard, oranje poort, switching loop]
wp: [B1-K2-W1, B1-K2-W2]
related: [pt-trunking-8021q-en-native-vlan, pt-etherchannel-lacp-pagp, pt-casus-4-redundant-bedrijfsnetwerk-hsrp-stp]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Doel

Zodra je twee switches met dubbele kabels of drie switches in een driehoek verbindt voor redundantie, ontstaat er een Layer 2-lus. **Spanning Tree Protocol (STP)** blokkeert automatisch één poort (oranje lampje in Packet Tracer) zodat er geen broadcaststorm ontstaat. In dit artikel neem je zelf de regie over STP.

## Stap 1: Overschakelen naar Rapid-PVST+ (RSTP)

Standaard draait een 2960 in Packet Tracer op klassieke `pvst` (30–50 seconden convergentie). Schakel op **alle** switches over naar `rapid-pvst` (1–2 seconden convergentie):

```cisco change
configure terminal
spanning-tree mode rapid-pvst
end
```

## Stap 2: Root Bridge bewust vastleggen

Zonder configuratie wint de switch met het laagste (vaak oudste) MAC-adres de Root Bridge-verkiezing — soms een willekeurige access-switch! Wijs altijd je **core-switch** aan als primaire Root Bridge en je tweede core-switch als secundaire Root Bridge:

Op **Core-1 (`SW-CORE-1`)**:

```cisco change
configure terminal
spanning-tree vlan 1,10,20,30,99 root primary
exit
```

Op **Core-2 (`SW-CORE-2`)**:

```cisco change
configure terminal
spanning-tree vlan 1,10,20,30,99 root secondary
exit
```

Je kunt de prioriteit ook handmatig instellen in stappen van `4096` (lager wint; standaard is `32768`):

```cisco change
configure terminal
spanning-tree vlan 10 priority 4096
exit
```

## Stap 3: PortFast en BPDU Guard op accesspoorten

Een PC of server kan geen switch-lus veroorzaken, maar moet zonder PortFast toch 30 seconden wachten (waardoor DHCP vaak mislukt!). **PortFast** zet een accesspoort direct op Forwarding; **BPDU Guard** schakelt de poort direct uit (`err-disabled`) als iemand toch per ongeluk een switch aansluit.

```cisco change
configure terminal
interface range FastEthernet0/1 - 20
 switchport mode access
 spanning-tree portfast
 spanning-tree bpduguard enable
exit
end
copy running-config startup-config
```

> [!WAARSCHUWING] Zet **nooit** `spanning-tree portfast` op een trunkpoort tussen twee switches — dat kan tijdelijk een switching-lus veroorzaken.

## Verificatie

```cisco safe
show spanning-tree
show spanning-tree summary
show spanning-tree vlan 10
```

In `show spanning-tree vlan 10` zie je per poort:
- **Role `Root`** (`FWD`): kortste pad naar de Root Bridge.
- **Role `Desg`** (`FWD`): Designated Port (stuurt verkeer door).
- **Role `Altn`** (`BLK`): geblokkeerde backup-poort (oranje lampje in Packet Tracer!). Verwijder de actieve kabel en druk op `Alt+D` om te zien dat de geblokkeerde poort binnen seconden groen (`FWD`) wordt.

---
id: pt-etherchannel-lacp-pagp
title: Packet Tracer: EtherChannel configureren met LACP en PAgP
category: cisco
subcategory: Packet Tracer
description: Meerdere parallelle kabels tussen switches bundelen tot één snelle, redundante logische link met EtherChannel (LACP/PAgP), zowel Layer 2 als Layer 3, inclusief de regels tegen misconfiguratie.
kind: procedure
platform: Cisco Packet Tracer 8.x (Catalyst 2960 / 3560 / 3650)
difficulty: gemiddeld
tech: [Cisco Packet Tracer, Cisco IOS, EtherChannel, LACP, PAgP]
tags: [packet tracer, etherchannel, lacp, pagp, port-channel, channel-group, link aggregation, show etherchannel summary]
wp: [B1-K2-W1, B1-K2-W2]
related: [pt-trunking-8021q-en-native-vlan, pt-stp-en-rstp-configuratie, pt-casus-2-middelgroot-bedrijf-l3-switch, pt-casus-4-redundant-bedrijfsnetwerk-hsrp-stp]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Doel

Als je twee kabels tussen twee switches legt, blokkeert Spanning Tree één van de twee kabels. Met **EtherChannel** bundel je 2 tot 8 fysieke poorten tot één logische `Port-channel`-interface: hogere bandbreedte, load balancing én directe failover als één kabel uitvalt — zonder dat STP blokkeert.

## Protocol-combinaties (LACP vs. PAgP)

| Protocol | Standaard | Werkende combinaties | Werkt NIET |
|---|---|---|---|
| **LACP** (aanbevolen) | IEEE 802.3ad | `active` ↔ `active` of `active` ↔ `passive` | `passive` ↔ `passive` |
| **PAgP** | Cisco-eigen | `desirable` ↔ `desirable` of `desirable` ↔ `auto` | `auto` ↔ `auto` |
| **Statisch** | Geen onderhandeling | `on` ↔ `on` | `on` ↔ `active`/`desirable` |

## Stap-voor-stap Layer 2 EtherChannel (LACP)

Verbind `Fa0/21` en `Fa0/22` tussen `SW1` en `SW2`. **Belangrijk:** alle fysieke poorten in de bundel moeten identieke snelheid, duplex, trunk/access-modus, native VLAN en allowed VLAN's hebben.

Voer uit op **beide switches** (`SW1` en `SW2`):

```cisco change
configure terminal
interface range FastEthernet0/21 - 22
 shutdown
 switchport mode trunk
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,20,30,99
 channel-group 1 mode active
 no shutdown
exit

interface Port-channel 1
 description LACP-Trunk-SW1-SW2
 switchport mode trunk
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,20,30,99
exit
end
copy running-config startup-config
```

*(Op een 3560 voeg je `switchport trunk encapsulation dot1q` toe vóór `switchport mode trunk`.)*

## Layer 3 EtherChannel (tussen twee Layer 3-switches)

```cisco change
configure terminal
interface Port-channel 2
 no switchport
 ip address 10.0.12.1 255.255.255.252
 no shutdown
exit

interface range GigabitEthernet0/1 - 2
 no switchport
 channel-group 2 mode active
 no shutdown
exit
```

## Verificatie

```cisco safe
show etherchannel summary
show interfaces trunk
```

Let in `show etherchannel summary` op de vlaggen achter `Po1` en de poorten:

```text output
Group  Port-channel  Protocol    Ports
------+-------------+-----------+-----------------------------------------------
1      Po1(SU)       LACP        Fa0/21(P) Fa0/22(P)
```

- **`SU`** (Layer 2) of **`RU`** (Layer 3) + **`(P)`** (in port-channel): alles werkt perfect!
- **`SD`** of **`(I)`** (stand-alone) of **`(D)`** (down): er is een mismatch in modus (`active`/`desirable`), native VLAN of allowed VLAN's tussen beide switches.

---
id: pt-port-security-en-l2-beveiliging
title: Packet Tracer: Port Security, DHCP Snooping en Layer 2-beveiliging
category: cisco
subcategory: Packet Tracer
description: Switchpoorten beveiligen in Packet Tracer met Port Security (sticky MAC, maximum, violation), geblokkeerde err-disabled poorten herstellen en rogue DHCP-servers blokkeren met DHCP Snooping.
kind: procedure
platform: Cisco Packet Tracer 8.x (Catalyst 2960 / 3560)
difficulty: gemiddeld
tech: [Cisco Packet Tracer, Cisco IOS, Port Security, DHCP Snooping]
tags: [packet tracer, port security, sticky, violation, shutdown, restrict, err-disabled, dhcp snooping, layer 2 security]
wp: [B1-K2-W1, P2-K2-W1, P2-K2-W2]
related: [pt-vlans-en-accesspoorten, pt-dhcp-server-en-relay, pt-casus-2-middelgroot-bedrijf-l3-switch, pt-casus-6-storingscasus-kapot-netwerk-herstellen]
status: official
errorcodes: []
source: Cisco Networking Academy – CCNA Switching, Routing, and Wireless Essentials | https://www.netacad.com/ | official | 2026-12-08
---

## Doel

Een fysieke wandcontactdoos op een kantoor of school is een risico: iedereen kan zijn eigen laptop of een malafide DHCP-server inprikken. Met **Port Security** en **DHCP Snooping** voorkom je ongeautoriseerde apparaten en MAC-flooding in Packet Tracer.

## Stap 1: Port Security configureren

Port Security werkt alleen op een statische **accesspoort** (`switchport mode access`).

```cisco change
configure terminal
interface range FastEthernet0/1 - 10
 switchport mode access
 switchport access vlan 10
 switchport port-security
 switchport port-security maximum 2
 switchport port-security mac-address sticky
 switchport port-security violation restrict
exit
end
copy running-config startup-config
```

### Violation-modi vergeleken

| Modus | Dropt verkeer? | Logt / telt overtreding? | Zet poort op `err-disabled` (rood)? |
|---|---|---|---|
| `protect` | Ja | Nee | Nee |
| `restrict` | Ja | Ja (`SecurityViolation` teller omhoog) | Nee |
| `shutdown` (standaard) | Ja | Ja | **Ja** (handmatig herstel vereist) |

## Stap 2: Testen en `err-disabled` herstellen

Stel `violation shutdown` in op `Fa0/1`, ping vanaf `PC1` zodat het MAC-adres wordt geleerd, koppel `PC1` los en sluit een andere laptop aan. Zodra die laptop verkeer stuurt, wordt het linklampje direct **rood**!

Controleer de status op de switch:

```cisco safe
show port-security interface FastEthernet0/1
show interfaces status err-disabled
```

Herstel de poort nadat het ongeautoriseerde apparaat is verwijderd:

```cisco change
configure terminal
interface FastEthernet0/1
 shutdown
 no shutdown
exit
```

*(Was een foutief MAC-adres met `sticky` opgeslagen? Verwijder dat dan eerst uit de interface met `no switchport port-security mac-address sticky <mac>`.)*

## Stap 3: DHCP Snooping (tegen malafide DHCP-servers)

Markeer alleen de uplink-poort richting de echte DHCP-server of router (`Gig0/1`) als **trusted**; alle andere poorten worden automatisch **untrusted** (mogen geen DHCP Offer/Ack versturen):

```cisco change
configure terminal
ip dhcp snooping
ip dhcp snooping vlan 10,20
interface GigabitEthernet0/1
 ip dhcp snooping trust
exit
interface range FastEthernet0/1 - 20
 ip dhcp snooping limit rate 15
exit
end
copy running-config startup-config
```

Verifieer met:

```cisco safe
show ip dhcp snooping
show ip dhcp snooping binding
```
