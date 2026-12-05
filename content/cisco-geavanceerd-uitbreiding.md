---
id: cisco-port-security-dhcp-snooping-dai
title: Cisco Layer 2-beveiliging: Port Security, DHCP Snooping en DAI
category: cisco
subcategory: Beveiliging
description: Layer 2-aanvallen op Cisco Catalyst-switches blokkeren door Port Security, DHCP Snooping en Dynamic ARP Inspection (DAI) in samenhang te configureren, verifiëren en herstellen bij err-disable.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: Catalyst 2960/3560/3750/9200/9300 (IOS 15.x en IOS XE); DAI vereist ondersteunde licentie
difficulty: gevorderd
tech: [Cisco IOS, Port Security, DHCP Snooping, DAI, Switching]
tags: [cisco, port security, switchport port-security, sticky mac, violation, err-disabled, dhcp snooping, ip dhcp snooping, snooping trust, binding table, dai, dynamic arp inspection, ip arp inspection, arp spoofing, rogue dhcp, mac flooding, cam overflow, layer 2 security, errdisable recovery, option 82]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [cisco-switch-hardening, cisco-unused-ports-beveiligen, cisco-mac-adrestabel, cisco-l2-troubleshooting-diagnosepad, cisco-dhcp-server-relay-ip-helper, dhcp-dora]
rights: Privileged EXEC (enable) en global configuration op de switch
status: practice
errorcodes: [%PM-4-ERR_DISABLE, %PORT_SECURITY-2-PSECURE_VIOLATION, %SW_DAI-4-DHCP_SNOOPING_DENY, psecure-violation, dhcp-rate-limit, arp-inspection]
source: Cisco IOS Security Configuration Guide (Port Security, DHCP Snooping, DAI) | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
source: RFC 3046 DHCP Relay Agent Information Option (Option 82) | https://www.rfc-editor.org/rfc/rfc3046 | official | niet live gecontroleerd (2026-12)
---

## Doel

Een standaard geconfigureerde switch vertrouwt elk Ethernet-frame op elke access-poort. Daardoor kan één aangesloten laptop de MAC-adrestabel (CAM-tabel) vullen, zich voordoen als malafide DHCP-server of via ARP-spoofing verkeer van collega's onderscheppen (man-in-the-middle).

In dit artikel richt je drie samenhangende Layer 2-beveiligingslagen in op een Cisco Catalyst access-switch (`SW-ACC-01`): **Port Security**, **DHCP Snooping** en **Dynamic ARP Inspection (DAI)**. Het basisartikel over switch hardening geeft een korte opzet; hieronder staat de volledige configuratie inclusief overtredingsmodi, Option 82, uitzonderingen voor statische hosts en herstel na `err-disabled`.

## Wanneer gebruik je dit?

- Op alle access-switches waar werkplekken, printers, IP-telefoons of wandcontactdozen in openbare of kantoorruimtes op zijn aangesloten.
- Wanneer je wilt voorkomen dat gebruikers eigen switches, routers of malafide DHCP-servers aansluiten.
- Wanneer je ARP-spoofing binnen een gebruikers-VLAN wilt blokkeren zonder handmatig op elke pc statische ARP-regels te beheren.

## Samenhang tussen de drie technieken

De drie maatregelen bouwen op elkaar voort:

| Techniek | Geblokkeerde aanval | Hoe het werkt | Afhankelijkheid en trust-model |
|---|---|---|---|
| **Port Security** | MAC flooding (CAM overflow), onbekende apparaten | Beperkt het aantal toegestane MAC-adressen per access-poort | Werkt zelfstandig op statische access-poorten |
| **DHCP Snooping** | Rogue DHCP-server, DHCP starvation | Staat DHCP-serverantwoorden (Offer/Ack) alleen toe op trusted uplinks en bouwt een binding-tabel op | Geen; alle poorten zijn standaard untrusted |
| **Dynamic ARP Inspection (DAI)** | ARP-spoofing / ARP poisoning (MITM) | Controleert inkomende ARP-pakketten op untrusted poorten tegen de DHCP Snooping Binding Database | Vereist DHCP Snooping (of statische ARP-ACL's voor vaste IP's) |

## Stap 1: Port Security configureren op access-poorten

Port Security werkt alleen op poorten die handmatig op `switchport mode access` staan (niet op `dynamic auto` of `dynamic desirable`). Je kiest vooraf een **violation mode** die bepaalt wat er gebeurt bij een extra of onbekend MAC-adres:

| Violation mode | Verkeer blokkeren? | Teller ophogen en syslog/SNMP? | Poortstatus |
|---|---|---|---|
| `protect` | Ja (onbekende MAC's) | Nee | Blijft `up` |
| `restrict` | Ja (onbekende MAC's) | Ja | Blijft `up` |
| `shutdown` (standaard) | Ja (hele poort uit) | Ja | Wordt `err-disabled` |

Configureer op `SW-ACC-01` de werkplekpoorten `Gi0/1` t/m `Gi0/12` (met ruimte voor bijvoorbeeld 1 IP-telefoon en 1 werkstation, dus `maximum 2`):

```cisco change admin
configure terminal
interface range GigabitEthernet0/1 - 12
 switchport mode access
 switchport access vlan 10
 switchport port-security
 switchport port-security maximum 2
 switchport port-security mac-address sticky
 switchport port-security violation restrict
exit
end
```

Belangrijke opties:
- `switchport port-security`: schakelt Port Security daadwerkelijk in (zonder deze regel doen de overige `port-security`-regels niets).
- `maximum 2`: maximaal twee MAC-adressen tegelijk. Zit er alleen een pc zonder IP-telefoon op de poort, zet dan `maximum 1`.
- `mac-address sticky`: geleerde MAC-adressen worden automatisch als statische regels in de `running-config` gezet. Na `copy running-config startup-config` blijven ze bewaard na een herstart.
- `aging time 60` en `aging type inactivity` kun je toevoegen als werkplekken flexibel zijn (hotdesking) en je géén `sticky` gebruikt, zodat oude MAC-adressen na 60 minuten inactiviteit verdwijnen.

### Automatisch of handmatig herstellen na `err-disabled`

Gebruik je `violation shutdown` (of de rate-limits van DHCP Snooping / DAI), dan kun je automatisch herstel instellen zodat een poort na bijvoorbeeld 300 seconden opnieuw probeert op te komen zodra de oorzaak weg is:

```cisco change admin
configure terminal
errdisable recovery cause psecure-violation
errdisable recovery cause dhcp-rate-limit
errdisable recovery cause arp-inspection
errdisable recovery interval 300
end
```

Wil je een `err-disabled` poort handmatig vrijgeven nadat het foute apparaat is losgekoppeld:

```cisco change admin
configure terminal
interface GigabitEthernet0/1
 shutdown
 no shutdown
end
```

## Stap 2: DHCP Snooping activeren

Bij DHCP Snooping zijn alle poorten standaard **untrusted**: DHCP-serverpakketten (Offer, Ack, Nak) vanaf access-poorten worden direct weggegooid. Alleen de uplink(s) richting de echte DHCP-server of router markeer je als **trusted**.

```cisco change admin
configure terminal
ip dhcp snooping
ip dhcp snooping vlan 10,20
no ip dhcp snooping information option
interface GigabitEthernet0/24
 description Uplink naar SW-DIST-01 / DHCP-server
 ip dhcp snooping trust
exit
interface range GigabitEthernet0/1 - 12
 ip dhcp snooping limit rate 15
exit
end
```

Belangrijke opties:
- `ip dhcp snooping` + `ip dhcp snooping vlan 10,20`: activeert de functie globaal én op de gewenste VLAN's (beide regels zijn verplicht).
- `no ip dhcp snooping information option`: voorkomt dat een Layer 2 access-switch zelf DHCP Option 82 toevoegt met `giaddr 0.0.0.0`. Veel DHCP-relay-routers droppen zulke pakketten standaard, waardoor clients geen IP meer krijgen.
- `ip dhcp snooping limit rate 15`: begrenst untrusted poorten tot 15 DHCP-pakketten per seconde tegen DHCP starvation. Overschrijding zet de poort op `err-disabled` (`dhcp-rate-limit`).

> [!VERIFIEER] Controleer in jouw netwerk of Option 82 vereist is (bijvoorbeeld voor centrale poortidentificatie). Gebruik je Option 82 wel, dan moet op de upstream DHCP-relay-router doorgaans `ip dhcp relay information trust-all` (of per interface `ip dhcp snooping trust`) worden geconfigureerd. Test DHCP Snooping daarom eerst op één test-VLAN.

> [!INFO] De DHCP Snooping Binding Database leeft standaard alleen in het werkgeheugen (RAM) en is leeg na een herstart van de switch. Met `ip dhcp snooping database flash:dhcp-snooping.db` (of een TFTP/FTP-locatie) kun je de tabel bewaren; exacte bestandsopslag en schrijftimers verschillen per Catalyst-model.

## Stap 3: Dynamic ARP Inspection (DAI) inschakelen

Zodra DHCP Snooping een gevulde binding-tabel heeft (en alle actieve clients een geldige lease via DHCP hebben opgehaald), activeer je DAI per VLAN. Markeer uplinks naar routers, andere switches en beheerde servers eerst als `trust`:

```cisco change admin
configure terminal
interface GigabitEthernet0/24
 ip arp inspection trust
exit
ip arp inspection vlan 10,20
ip arp inspection validate src-mac dst-mac ip
end
```

De controle `validate src-mac dst-mac ip` controleert extra of het bron- en doel-MAC in de Ethernet-header overeenkomen met de ARP-body, en blokkeert ongeldige IP-adressen zoals `0.0.0.0` of `255.255.255.255`. Untrusted poorten hebben standaard een DAI-limiet van 15 ARP-pakketten per seconde (`ip arp inspection limit rate 15`).

### Uitzondering voor hosts met een vast IP-adres (ARP ACL)

Apparaten met een statisch IP-adres (zoals een netwerkprinter `10.10.10.20` op een access-poort) staan **niet** in de DHCP Snooping Binding Database en worden door DAI geblokkeerd. Maak hiervoor een statische ARP-ACL aan en koppel die aan het VLAN:

```cisco change admin
configure terminal
arp access-list STATISCHE-HOSTS-VLAN10
 permit ip host 10.10.10.20 mac host 0050.56ab.1234
exit
ip arp inspection filter STATISCHE-HOSTS-VLAN10 vlan 10
end
```

Zonder het trefwoord `static` aan het einde van `ip arp inspection filter` controleert DAI eerst de ARP-ACL en valt daarna voor alle overige adressen terug op de DHCP Snooping Binding Database.

> [!VERIFIEER] Ondersteuning voor Dynamic ARP Inspection en `ip arp inspection validate` is afhankelijk van het Catalyst-model en de IOS/IOS XE-licentie (zoals Network Essentials of LAN Base op oudere modellen). Controleer met `ip arp inspection ?` of de switch de opdracht ondersteunt.

## Voorbeelduitvoer

Voorbeeld van `show port-security interface GigabitEthernet0/1`, `show ip dhcp snooping binding` en `show ip arp inspection statistics vlan 10` op `SW-ACC-01`:

```text output
SW-ACC-01# show port-security interface GigabitEthernet0/1
Port Security              : Enabled
Port Status                : Secure-up
Violation Mode             : Restrict
Aging Time                 : 0 mins
Aging Type                 : Absolute
SecureStatic Address Aging : Disabled
Maximum MAC Addresses      : 2
Total MAC Addresses        : 1
Configured MAC Addresses   : 0
Sticky MAC Addresses       : 1
Last Source Address:Vlan   : 0050.56aa.0101:10
Security Violation Count   : 0

SW-ACC-01# show ip dhcp snooping binding
MacAddress          IpAddress        Lease(sec)  Type           VLAN  Interface
------------------  ---------------  ----------  -------------  ----  --------------------
00:50:56:AA:01:01   10.10.10.101     84120       dhcp-snooping   10    GigabitEthernet0/1
00:50:56:AA:01:02   10.10.10.102     85900       dhcp-snooping   10    GigabitEthernet0/2
Total number of bindings: 2

SW-ACC-01# show ip arp inspection statistics vlan 10

 Vlan      Forwarded        Dropped     DHCP Drops      ACL Drops
 ----      ---------        -------     ----------      ---------
   10            412              3              3              0
```

## Veelvoorkomende fouten

- **`Command rejected: Gi0/1 is a dynamic port` bij Port Security**: de poort staat nog op `dynamic auto` of `desirable`. Zet eerst `switchport mode access`.
- **Clients krijgen geen IP-adres meer na het aanzetten van DHCP Snooping**: de uplink naar de router of DHCP-server heeft geen `ip dhcp snooping trust`, of `no ip dhcp snooping information option` (Option 82) ontbreekt.
- **Printers of servers met een vast IP-adres zijn onbereikbaar na het inschakelen van DAI**: ze staan niet in de DHCP Snooping Binding Database. Voeg ze toe via een `arp access-list` of zet alleen een gecontroleerde serverpoort op `ip arp inspection trust`.
- **Bestaande clients vallen direct uit na aanzetten DAI**: als clients hun DHCP-lease al hadden *voordat* DHCP Snooping aanstond, staan ze nog niet in de binding-tabel. Laat clients eerst een lease vernieuwen (of activeer DHCP Snooping enkele dagen vóór DAI).
- **Sticky MAC-adressen verdwenen na stroomuitval**: `copy running-config startup-config` vergeten. Bij een geplande vervanging van een pc moet je bovendien het oude sticky MAC-adres eerst verwijderen uit de poortconfiguratie.
- **Trunk-poort of EtherChannel geraakt `err-disabled` door `arp-inspection`**: vergeten `ip arp inspection trust` op de `Port-channel`-interface of uplink in te stellen, waardoor de 15 pps-limiet direct wordt overschreden.

## Controle achteraf

Controleer alle drie de lagen en controleer of er geen poorten onbedoeld `err-disabled` staan:

```cisco safe
show port-security
show port-security address
show ip dhcp snooping
show ip dhcp snooping binding
show ip arp inspection vlan 10
show ip arp inspection interfaces
show interfaces status err-disabled
show errdisable recovery
```

---
id: cisco-etherchannel-lacp-configuratie
title: Cisco EtherChannel met LACP (802.3ad) configureren en verifiëren
category: cisco
subcategory: Switching
description: Meerdere fysieke switchpoorten bundelen tot één logische Port-Channel met LACP (IEEE 802.3ad/802.1AX) op Cisco IOS: Layer 2-trunk, Layer 3-bundel, load balancing en troubleshooting.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: Cisco IOS 15.x en IOS XE; load-balancing-opties en aantallen Port-Channels verschillen per switchmodel
difficulty: gemiddeld
tech: [Cisco IOS, EtherChannel, LACP, 802.3ad, Switching]
tags: [cisco, etherchannel, lacp, port-channel, channel-group, 802.3ad, 802.1ax, pagp, link aggregation, lag, bundelen, active, passive, show etherchannel summary, load-balance, trunk, layer 3 etherchannel, switchport, channel-misconfig]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [etherchannel-lacp-link-aggregation, cisco-trunk-8021q-native-vlan, cisco-show-spanning-tree-lezen, cisco-show-vlan-trunk-status, cisco-l2-troubleshooting-diagnosepad, spanning-tree-stp-rstp-uitleg]
rights: Privileged EXEC (enable) en global configuration op beide switches
status: practice
errorcodes: [%EC-5-CANNOT_BUNDLE2, %PM-4-ERR_DISABLE, channel-misconfig]
source: Cisco IOS Layer 2 Configuration Guide - Configuring EtherChannels | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
source: IEEE 802.1AX Link Aggregation (voorheen 802.3ad) | https://www.ieee802.org/1/ | general | niet live gecontroleerd (2026-12)
---

## Doel

Als je twee switches met meerdere netwerkkabels verbindt, blokkeert Spanning Tree (STP) alle extra links om Layer 2-loops te voorkomen. Met **EtherChannel** bundel je 2 tot 8 identieke fysieke poorten tot één logische interface (`Port-channel`). Spanning Tree ziet de hele bundel als één enkele link met een lagere cost, zodat alle kabels tegelijk actief zijn voor extra doorvoercapaciteit en snelle failover bij kabelbreuk.

Voor de algemene werking van Link Aggregation zie het conceptartikel over EtherChannel en LACP; dit artikel behandelt de praktische configuratie en verificatie op Cisco IOS-switches.

## Wanneer gebruik je dit?

- Tussen een access-switch (`SW-ACC-01`) en een distributie- of coreswitch (`SW-DIST-01`) voor redundante uplinks met meer bandbreedte.
- Tussen twee Layer 3-switches als gerouteerde inter-switch link (Layer 3 EtherChannel).
- Tussen een Cisco-switch en een virtualisatiehost (ESXi, Proxmox, Hyper-V) of NAS die LACP ondersteunt.

## Protocollen en modi vergelijken

Gebruik in nieuwe omgevingen altijd **LACP** (open standaard, IEEE 802.1AX / voorheen 802.3ad):

| Protocol | Onderhandelingsmodi | Vormt bundel bij combinatie | Aanbeveling |
|---|---|---|---|
| **LACP** (open standaard) | `active`, `passive` | `active` + `active`, of `active` + `passive` (`passive` + `passive` werkt niet) | **Standaardkeuze**, werkt ook met andere merken |
| **PAgP** (Cisco-eigen) | `desirable`, `auto` | `desirable` + `desirable`, of `desirable` + `auto` | Alleen voor oudere Cisco-only omgevingen |
| **Statisch** (geen protocol) | `on` | Alleen `on` + `on` | Afgeraden: controleert bekabeling niet en kan loops veroorzaken |

> [!WAARSCHUWING] Combineer nooit `mode on` aan de ene kant met `mode active` (LACP) of `desirable` (PAgP) aan de andere kant. De bundel komt niet op en Cisco's EtherChannel Misconfiguration Guard kan de poorten in `err-disabled` (`channel-misconfig`) zetten.

## Voorwaarden voor lidpoorten

Alle fysieke poorten binnen één EtherChannel moeten op **beide switches** dezelfde instellingen hebben:
- Identieke snelheid en duplex (bijv. beide `1000` full-duplex of beide auto-negotiation).
- Zelfde schakelmodus (allemaal `access` in hetzelfde VLAN, allemaal `trunk`, of allemaal `no switchport` voor Layer 3).
- Bij een trunk: identieke encapsulation (`dot1q`), native VLAN en toegestane VLAN's (`allowed vlan`).
- Zelfde Spanning Tree-instellingen op de poort.

## Stap 1: Layer 2 Trunk EtherChannel met LACP configureren

In dit voorbeeld bundelen we `Gi0/23` en `Gi0/24` tussen `SW-ACC-01` en `SW-DIST-01` in `Port-channel 1`. Schakel de fysieke poorten bij voorkeur eerst kort uit (`shutdown`), configureer de bundel en zet ze daarna samen weer aan om tijdelijke loops of `misconfig`-fouten te voorkomen.

Configuratie op `SW-ACC-01` (herhaal identiek op `SW-DIST-01`):

```cisco change admin
configure terminal
interface range GigabitEthernet0/23 - 24
 description Uplink LACP naar SW-DIST-01
 shutdown
 switchport mode trunk
 switchport trunk native vlan 998
 switchport trunk allowed vlan 10,20,30,99
 switchport nonegotiate
 channel-group 1 mode active
exit
interface Port-channel1
 description Trunk-bundel naar SW-DIST-01
 switchport mode trunk
 switchport trunk native vlan 998
 switchport trunk allowed vlan 10,20,30,99
 switchport nonegotiate
exit
interface range GigabitEthernet0/23 - 24
 no shutdown
end
```

Belangrijke aandachtspunten:
- Het nummer in `channel-group 1` is lokaal per switch (het hoeft technisch niet gelijk te zijn aan de overkant, maar gelijk houden maakt beheer en documentatie overzichtelijker).
- Na het aanmaken van de bundel voer je latere trunk-wijzigingen (zoals `switchport trunk allowed vlan add 40`) altijd uit op `interface Port-channel1`, zodat IOS de wijziging gelijkmatig over alle lidpoorten toepast.

> [!VERIFIEER] Op oudere Catalyst-switches (zoals 3560/3750) die zowel ISL als 802.1Q ondersteunen, is vóór `switchport mode trunk` het commando `switchport trunk encapsulation dot1q` verplicht op zowel de fysieke poorten als de `Port-channel`. Op nieuwere switches (zoals 2960/9200/9300) bestaat dit commando niet omdat alleen 802.1Q wordt ondersteund.

## Stap 2: Layer 3 (gerouteerde) EtherChannel (optioneel)

Op Layer 3-switches kun je een bundel ook als gerouteerde point-to-point-link zonder VLAN-trunk gebruiken. Zet eerst `no switchport` op de `Port-channel` én op de fysieke poorten voordat je de poorten toevoegt:

```cisco change admin
configure terminal
interface Port-channel2
 description L3-uplink naar SW-CORE-01
 no switchport
 ip address 10.10.255.1 255.255.255.252
exit
interface range GigabitEthernet1/0/23 - 24
 no switchport
 no ip address
 channel-group 2 mode active
end
```

## Stap 3: Load-balancing controleren en instellen

EtherChannel verdeelt verkeer op basis van een hash over adresgegevens (**per flow**, niet per los pakket). Daardoor benut één enkele TCP-verbinding maximaal de snelheid van één fysieke poort, terwijl veel gelijktijdige verbindingen over alle kabels worden gespreid.

Bekijk de huidige methode:

```cisco safe
show etherchannel load-balance
```

Staat de switch nog op het verouderde `src-mac` (waarbij al het verkeer vanaf één router of firewall over dezelfde kabel gaat), pas de methode dan globaal aan naar `src-dst-ip`:

```cisco change admin
configure terminal
port-channel load-balance src-dst-ip
end
```

> [!VERIFIEER] Welke hash-methoden beschikbaar zijn (zoals `src-dst-ip`, `src-dst-port` of `src-dst-mixed-ip-port`) verschilt sterk per Catalyst-hardwareplatform. Controleer de opties op de switch met `port-channel load-balance ?`.

## Voorbeelduitvoer

Controle van de actieve LACP-bundel met `show etherchannel summary` en `show lacp neighbor` op `SW-ACC-01`:

```text output
SW-ACC-01# show etherchannel summary
Flags:  D - down        P - bundled in port-channel
        I - stand-alone s - suspended
        H - Hot-standby (LACP only)
        R - Layer3      S - Layer2
        U - in use      f - failed to allocate aggregator

Number of channel-groups in use: 1
Number of aggregators:           1

Group  Port-channel  Protocol    Ports
------+-------------+-----------+-----------------------------------------------
1      Po1(SU)         LACP      Gi0/23(P)   Gi0/24(P)

SW-ACC-01# show lacp neighbor
Flags:  S - Device is requesting Slow LACPDUs
        F - Device is requesting Fast LACPDUs
        A - Device is in Active mode       P - Device is in Passive mode

Channel group 1 neighbors

                  LACP port                        Admin  Oper   Port        Port
Port      Flags   Priority  Dev ID          Age    key    Key    Number      State
Gi0/23    SA      32768     001e.49aa.1100   12s   0x0    0x1    0x17        0x3D
Gi0/24    SA      32768     001e.49aa.1100   14s   0x0    0x1    0x18        0x3D
```

Let in `show etherchannel summary` vooral op de statusletters:
- `Po1(SU)`: **S** = Layer 2, **U** = in use (bij Layer 3 zie je `RU`). Zie je `SD`, dan is de bundel down.
- `Gi0/23(P)` en `Gi0/24(P)`: **P** = succesvol gebundeld in de Port-channel.
- Zie je `I` (stand-alone), dan ontvangt de poort geen LACP-frames van de overkant.
- Zie je `s` (suspended), dan klopt een poortinstelling niet met de overige leden of de overkant.

## Veelvoorkomende fouten

- **Beide kanten op `passive` gezet**: geen van beide switches start LACP-onderhandeling; poorten blijven `I` (stand-alone). Zet minimaal één kant (bij voorkeur beide) op `active`.
- **Poort staat op `s` (suspended) met `%EC-5-CANNOT_BUNDLE2`**: één van de fysieke poorten heeft een afwijkend allowed VLAN, native VLAN, snelheid of duplex. Vergelijk met `show running-config interface Gi0/23` en `Gi0/24` en herstel op `interface Port-channel1`.
- **Latere VLAN-aanpassing op slechts één fysieke poort gedaan**: de gewijzigde poort valt direct uit de bundel. Pas trunk-instellingen altijd alleen op `interface Port-channel1` aan.
- **L3 EtherChannel mislukt omdat een fysieke poort nog een IP-adres of `switchport` heeft**: op de lidpoorten mag géén IP-adres staan; het IP-adres hoort alleen op `interface Port-channel2`.
- **Snelheidstest vanaf één laptop haalt maar 1 Gbps op een 2x1 Gbps-bundel**: normaal gedrag door flow-based hashing. Test met meerdere gelijktijdige stromen en bekijk de poorttellers met `show interfaces counters`.

## Controle achteraf

Controleer op beide switches de bundelstatus, LACP-buren, trunkstatus en Spanning Tree (waar nu `Po1` in plaats van de losse poorten verschijnt):

```cisco safe
show etherchannel summary
show etherchannel port-channel
show lacp neighbor
show interfaces trunk
show spanning-tree vlan 10
show etherchannel load-balance
```

---
id: cisco-hsrp-configuratie-verificatie
title: Cisco HSRP configureren en verifiëren (default-gateway redundantie)
category: cisco
subcategory: Redundantie
description: HSRP versie 2 configureren op Cisco-routers en Layer 3-switches voor een redundante virtuele default gateway, inclusief priority, preempt, uplink object tracking, authenticatie en verificatie.
kind: procedure
platform: Cisco IOS en IOS XE (routers en Layer 3-switches)
version: HSRPv2 beschikbaar vanaf IOS 12.2(46)SE / IOS 15.x en IOS XE; standaard staat HSRP op versie 1
difficulty: gevorderd
tech: [Cisco IOS, HSRP, FHRP, High Availability, Routing]
tags: [cisco, hsrp, standby, fhrp, gateway redundantie, default gateway, virtual ip, vip, active router, standby router, preempt, priority, track, object tracking, standby version 2, show standby brief, failover, ha, high availability]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [fhrp-hsrp-vrrp-gateway-redundantie, cisco-ip-sla-track-concept, cisco-layer3-switch-ip-routing-svi, cisco-router-subinterfaces-inter-vlan, cisco-floating-static-route, high-availability-beschikbaarheid-sla-rekenen]
rights: Privileged EXEC (enable) en global configuration op beide routers of Layer 3-switches
status: practice
errorcodes: [%HSRP-5-STATECHANGE, %HSRP-4-DIFFVIP1, %HSRP-4-DUPADDR, %HSRP-4-BADAUTH]
source: RFC 2281 Cisco Hot Standby Router Protocol (HSRP) | https://www.rfc-editor.org/rfc/rfc2281 | official | niet live gecontroleerd (2026-12)
source: Cisco IOS First Hop Redundancy Protocols Configuration Guide - Configuring HSRP | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een client op een subnet heeft meestal maar één default gateway ingesteld. Valt die ene router of Layer 3-switch uit, dan kunnen clients hun eigen VLAN niet meer uit, zelfs als er fysiek een tweede router aanwezig is. Met **HSRP (Hot Standby Router Protocol)** delen twee (of meer) Cisco-routers of Layer 3-switches één **virtueel IP-adres (VIP)** en één **virtueel MAC-adres**.

Eén apparaat is **Active** en verwerkt het gateway-verkeer; het andere is **Standby** en neemt het virtuele IP- en MAC-adres binnen enkele seconden automatisch over bij uitval. Voor de theoretische vergelijking tussen HSRP, VRRP en GLBP zie het algemene FHRP-artikel.

## Wanneer gebruik je dit?

- In een redundant netwerkontwerp met twee core- of distributieswitches (SVI's) of twee edge-routers (fysieke interfaces of subinterfaces).
- Wanneer je onderhoud of een IOS-upgrade op een gateway wilt uitvoeren zonder dat gebruikers hun netwerkverbinding verliezen.
- In combinatie met object tracking (of IP SLA) zodat een router de Active-rol vrijwillig afstaat als zijn eigen WAN-uplink uitvalt.

## HSRPv1 versus HSRPv2

Stel op moderne Cisco-apparatuur altijd expliciet **HSRPv2** in. Beide versies zijn **niet** onderling compatibel:

| Eigenschap | HSRPv1 (standaard) | HSRPv2 (aanbevolen) |
|---|---|---|
| Groepsnummers | `0` t/m `255` | `0` t/m `4095` (kan gelijk lopen met VLAN-ID) |
| Virtueel MAC-adres | `0000.0c07.acXX` (XX = groep in hex) | `0000.0c9f.fXXX` (XXX = groep in hex) |
| Multicast-adres (UDP 1985) | `224.0.0.2` | `224.0.0.102` |
| IPv6-ondersteuning | Nee | Ja |
| Timers | Seconden | Milliseconden mogelijk |

## Voorbeeldtopologie

We richten gateway-redundantie in voor **VLAN 10 (`10.10.10.0/24`)** met virtuele gateway `10.10.10.1`:

| Apparaat | Rol | LAN-interface en IP | Priority | Preempt | Uplink-bewaking |
|---|---|---|---|---|---|
| `RTR-GW-01` | Active (primair) | `Gi0/0.10` (of `Vlan10`): `10.10.10.2/24` | `110` | Aan (met vertraging 30s) | `track 1` op `Gi0/1` (decrement `20`) |
| `RTR-GW-02` | Standby (secundair) | `Gi0/0.10` (of `Vlan10`): `10.10.10.3/24` | `100` (standaard) | Aan | Optioneel eigen uplink |
| Clients / DHCP | Default gateway | `10.10.10.1` (virtueel IP) | n.v.t. | n.v.t. | n.v.t. |

Op Layer 3-switches pas je precies dezelfde `standby`-opdrachten toe onder `interface Vlan10` in plaats van `interface GigabitEthernet0/0.10`.

## Stap 1: Uplink object tracking aanmaken op de primaire router

Zonder tracking blijft `RTR-GW-01` Active zolang zijn LAN-poort up is, zelfs wanneer zijn WAN-uplink (`Gi0/1`) uitvalt. Verkeer loopt dan dood. Maak daarom eerst een track-object aan op `RTR-GW-01` (voor uitgebreidere bereikbaarheidscontroles kun je dit koppelen aan een IP SLA-probe):

```cisco change admin
configure terminal
track 1 interface GigabitEthernet0/1 line-protocol
end
```

## Stap 2: HSRP configureren op `RTR-GW-01` (Active)

Configureer HSRPv2, het virtuele IP, de verhoogde priority (`110`), `preempt` met herstelvertraging en het track-object met decrement `20`:

```cisco change admin
configure terminal
interface GigabitEthernet0/0.10
 encapsulation dot1Q 10
 ip address 10.10.10.2 255.255.255.0
 standby version 2
 standby 10 ip 10.10.10.1
 standby 10 priority 110
 standby 10 preempt delay minimum 30
 standby 10 track 1 decrement 20
 standby 10 authentication md5 key-string HsrpGeheim!2026
end
```

Belangrijke opties:
- `standby 10 priority 110`: standaard is `100`. De hoogste priority wint; bij gelijke priority wint het hoogste IP-adres op de interface.
- `standby 10 preempt delay minimum 30`: zorgt dat `RTR-GW-01` na een herstart de Active-rol weer terugneemt, maar 30 seconden wacht zodat OSPF of andere routing eerst volledig kan opbouwen.
- `standby 10 track 1 decrement 20`: valt `Gi0/1` weg, dan daalt de priority van `110` naar `90`. Omdat `90` lager is dan `100` van `RTR-GW-02`, neemt `RTR-GW-02` direct over.
- `standby 10 timers 1 3` (optioneel): versnelt de standaardtimers (Hello 3s / Hold 10s) naar 1s / 3s. Stel afwijkende timers altijd identiek in op beide routers.

> [!VERIFIEER] De exacte syntaxis voor MD5-authenticatie (`standby 10 authentication md5 key-string ...` of via een `key chain`) verschilt per IOS-versie en platform; oudere basisimages ondersteunen soms alleen plain-text authenticatie. Controleer met `standby 10 authentication ?`.

## Stap 3: HSRP configureren op `RTR-GW-02` (Standby)

Stel op de tweede router dezelfde HSRP-versie, groepsnummer, virtuele IP en authenticatiesleutel in. Schakel ook hier `preempt` in zodat `RTR-GW-02` direct Active wordt zodra de priority van `RTR-GW-01` door `track 1` onder de `100` zakt:

```cisco change admin
configure terminal
interface GigabitEthernet0/0.10
 encapsulation dot1Q 10
 ip address 10.10.10.3 255.255.255.0
 standby version 2
 standby 10 ip 10.10.10.1
 standby 10 priority 100
 standby 10 preempt
 standby 10 authentication md5 key-string HsrpGeheim!2026
end
```

> [!TIP] Gebruik je HSRP op twee Layer 3-switches met meerdere VLAN's (bijv. VLAN 10 en VLAN 20), dan kun je **load sharing** bereiken door Switch 1 Active te maken voor VLAN 10 (en tevens STP primary root voor VLAN 10) en Switch 2 Active voor VLAN 20 (en STP primary root voor VLAN 20).

## Voorbeelduitvoer

Controle van HSRP en object tracking op `RTR-GW-01`:

```text output
RTR-GW-01# show standby brief
                     P indicates configured to preempt.
                     |
Interface   Grp  Pri P State   Active          Standby         Virtual IP
Gi0/0.10    10   110 P Active  local           10.10.10.3      10.10.10.1

RTR-GW-01# show standby GigabitEthernet0/0.10
GigabitEthernet0/0.10 - Group 10 (version 2)
  State is Active
    2 state changes, last state change 00:08:14
  Virtual IP address is 10.10.10.1
  Active virtual MAC address is 0000.0c9f.f00a
    Local virtual MAC address is 0000.0c9f.f00a (v2 default)
  Hello time 3 sec, hold time 10 sec
    Next hello sent in 1.824 secs
  Authentication MD5, key-string
  Preemption enabled, delay min 30 secs
  Active router is local
  Standby router is 10.10.10.3, priority 100 (expires in 9.104 sec)
  Priority 110 (configured 110)
    Track object 1 state Up decrement 20
  Group name is "hsrp-Gi0/0.10-10" (default)

RTR-GW-01# show track 1
Track 1
  Interface GigabitEthernet0/1 line-protocol
  Line protocol is Up
    1 change, last change 00:12:40
  Tracked by:
    HSRP GigabitEthernet0/0.10 10
```

In `show standby brief` hoort op de ene router `Active: local` en `Standby: 10.10.10.3` te staan, en op de tweede router `Active: 10.10.10.2` en `Standby: local`. De letter `P` bevestigt dat `preempt` actief is.

## Veelvoorkomende fouten

- **Beide routers tonen `State: Active` en `Standby: unknown` (split-brain)**: de routers zien elkaars HSRP Hello-pakketten niet. Controleer of beide op `standby version 2` en hetzelfde groepsnummer staan, of VLAN 10 is toegestaan over de trunk tussen beide apparaten, of de MD5-sleutel gelijk is (`%HSRP-4-BADAUTH`) en of geen ACL UDP-poort 1985 naar `224.0.0.102` blokkeert.
- **Geen failover wanneer de uplink op `RTR-GW-01` uitvalt**: de decrement is te klein (bijv. priority `120` met standaard decrement `10` blijft `110`, nog steeds hoger dan `100`), óf `standby 10 preempt` ontbreekt op `RTR-GW-02`.
- **Geen terugschakeling (failback) na herstel van `RTR-GW-01`**: `standby 10 preempt` ontbreekt op `RTR-GW-01`.
- **Verkeer stopt kort na herstel van een herstarte router**: zonder `preempt delay minimum` neemt de router de Active-rol al terug voordat OSPF of BGP zijn routetabel heeft gevuld.
- **Melding `%HSRP-4-DIFFVIP1`**: beide routers hebben een ander virtueel IP ingesteld binnen dezelfde HSRP-groep.
- **Clients zijn ingesteld op `10.10.10.2` in plaats van `10.10.10.1`**: pas de `default-router` in de DHCP-scope aan naar het virtuele IP (`10.10.10.1`).

## Controle achteraf

Controleer op beide routers de status en voer in een lab of onderhoudsvenster een gecontroleerde failover-test uit met een doorlopende ping vanaf een client:

```cisco safe
show standby brief
show standby
show track
```

Tijdens een geplande failover-test op `RTR-GW-01` (veroorzaakt korte overschakeling naar `RTR-GW-02`):

```cisco danger admin
configure terminal
interface GigabitEthernet0/1
 shutdown
end
```

Controleer op `RTR-GW-02` dat `show standby brief` binnen enkele seconden `Active: local` toont en zet daarna `GigabitEthernet0/1` op `RTR-GW-01` weer op `no shutdown`.

---
id: cisco-ipv6-configuratie-statisch-ospfv3
title: Cisco IPv6 configureren: adressen, statische routes en OSPFv3
category: cisco
subcategory: IPv6 en routing
description: IPv6 inschakelen en configureren op Cisco IOS-routers: Global Unicast- en link-local-adressen, ipv6 unicast-routing, statische routes, default route en OSPFv3 single-area (area 0) met verificatie.
kind: procedure
platform: Cisco IOS en IOS XE (routers en Layer 3-switches)
version: Cisco IOS 15.x en IOS XE; oudere Catalyst Layer 3-switches vereisen soms een dual-stack SDM-template
difficulty: gevorderd
tech: [Cisco IOS, IPv6, OSPFv3, Routing, SLAAC]
tags: [cisco, ipv6, ipv6 unicast-routing, ipv6 address, link-local, fe80, global unicast, eui-64, ipv6 route, default route, ospfv3, ipv6 router ospf, ipv6 ospf area, show ipv6 interface brief, show ipv6 route, show ipv6 ospf neighbor, dual-stack]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [ipv6-basis, ipv6-subnetting-slaac-dhcpv6, cisco-ospfv2-single-area-config, cisco-statische-routes-default-route, cisco-routing-diagnosepad, cisco-routingtabel-show-ip-route-lezen]
rights: Privileged EXEC (enable) en global configuration op de routers
status: practice
errorcodes: [%OSPFv3-4-NORTRID, %IPV6-4-DUPLICATE]
source: RFC 8200 Internet Protocol, Version 6 (IPv6) Specification | https://www.rfc-editor.org/rfc/rfc8200 | official | niet live gecontroleerd (2026-12)
source: RFC 5340 OSPF for IPv6 (OSPFv3) | https://www.rfc-editor.org/rfc/rfc5340 | official | niet live gecontroleerd (2026-12)
source: Cisco IOS IPv6 Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een dual-stack- of IPv6-netwerk hebben routers naast (of in plaats van) IPv4 ook IPv6-adressen en IPv6-routing nodig. Dit artikel laat zien hoe je IPv6 inschakelt op Cisco IOS-routers, Global Unicast- en vaste link-local-adressen toewijst, statische IPv6-routes instelt en **OSPFv3** in `area 0` configureert.

Voor de basis van IPv6-notatie, prefixen en SLAAC zie de algemene IPv6-artikelen. Alle voorbeelden hieronder gebruiken het officiële documentatieprefix `2001:db8::/32` (RFC 3849).

## Belangrijkste verschillen met IPv4 op Cisco IOS

| Onderwerp | IPv4 op Cisco IOS | IPv6 op Cisco IOS |
|---|---|---|
| Routing aanzetten | Standaard aan op routers (`ip routing`) | Standaard **uit**; vereist altijd `ipv6 unicast-routing` |
| Link-local-adres | Niet van toepassing | Elke interface heeft een `fe80::/10`-adres; handmatig instellen (bijv. `fe80::1`) houdt gateways en routes leesbaar |
| OSPF-interfaces activeren | Vaak via `network` met wildcardmasker | Direct op elke interface met `ipv6 ospf 1 area 0` (geen `network`-regels) |
| OSPF Router-ID | Automatisch uit IPv4-adressen of handmatig | Blijft een 32-bits IPv4-notatie (`1.1.1.1`) en **moet handmatig** op een IPv6-only router |
| Default route | `ip route 0.0.0.0 0.0.0.0 ...` | `ipv6 route ::/0 ...` |

## Voorbeeldtopologie

| Router | Router-ID | LAN-interface | Inter-router link (`Gi0/1`) | WAN-uplink (`Gi0/2`) |
|---|---|---|---|---|
| `RTR-1` | `1.1.1.1` | `Gi0/0`: `2001:db8:10::1/64` + `fe80::1` | `2001:db8:12::1/64` + `fe80::1` | n.v.t. |
| `RTR-2` | `2.2.2.2` | `Gi0/0`: `2001:db8:20::1/64` + `fe80::2` | `2001:db8:12::2/64` + `fe80::2` | `2001:db8:ffff::2/64` (ISP: `2001:db8:ffff::1`) |

Let op: link-local-adressen zijn alleen uniek per link (segment). `RTR-1` mag dus prima op al zijn eigen interfaces `fe80::1` gebruiken, zolang `RTR-2` op dezelfde gedeelde link een ander adres (`fe80::2`) gebruikt.

## Stap 1: IPv6-routing en interface-adressen instellen

Activeer eerst `ipv6 unicast-routing`. Dit schakelt niet alleen het doorsturen van IPv6-pakketten in, maar laat de router ook Router Advertisements (RA) versturen zodat clients via SLAAC automatisch een adres en default gateway kunnen kiezen.

Configuratie op `RTR-1`:

```cisco change admin
configure terminal
ipv6 unicast-routing
interface GigabitEthernet0/0
 description LAN VLAN 10
 ipv6 address 2001:db8:10::1/64
 ipv6 address fe80::1 link-local
 no shutdown
exit
interface GigabitEthernet0/1
 description Link naar RTR-2
 ipv6 address 2001:db8:12::1/64
 ipv6 address fe80::1 link-local
 no shutdown
end
```

Configuratie op `RTR-2`:

```cisco change admin
configure terminal
ipv6 unicast-routing
interface GigabitEthernet0/0
 description LAN VLAN 20
 ipv6 address 2001:db8:20::1/64
 ipv6 address fe80::2 link-local
 no shutdown
exit
interface GigabitEthernet0/1
 description Link naar RTR-1
 ipv6 address 2001:db8:12::2/64
 ipv6 address fe80::2 link-local
 no shutdown
exit
interface GigabitEthernet0/2
 description WAN naar ISP
 ipv6 address 2001:db8:ffff::2/64
 ipv6 address fe80::2 link-local
 no shutdown
end
```

Alternatief voor interface-ID: met `ipv6 address 2001:db8:10::/64 eui-64` berekent IOS de laatste 64 bits uit het MAC-adres. Voor router-interfaces en gateways is een kort handmatig adres (`::1`) veel overzichtelijker bij beheer en troubleshooting.

> [!VERIFIEER] Op oudere Catalyst Layer 3-switches (zoals 2960/3560/3750) is IPv6-routing pas beschikbaar na het instellen van een dual-stack SDM-template (bijv. `sdm prefer dual-ipv4-and-ipv6 routing` gevolgd door opslaan en `reload`). Controleer de huidige stand met `show sdm prefer`.

## Stap 2: Statische IPv6-routes en default route

In kleinere netwerken of richting een ISP stel je statische routes in met `ipv6 route`:

```cisco change admin
configure terminal
! Op RTR-1: statische route via Global Unicast next-hop
ipv6 route 2001:db8:20::/64 2001:db8:12::2

! Alternatief: via link-local next-hop (uitgaande interface is verplicht!)
ipv6 route 2001:db8:20::/64 GigabitEthernet0/1 fe80::2

! Op RTR-2: default route richting ISP
ipv6 route ::/0 2001:db8:ffff::1

! Optioneel: floating static back-up route met administrative distance 5
ipv6 route ::/0 2001:db8:fffe::1 5
end
```

Belangrijke regel: verwijs je in een statische route naar een **link-local** next-hop (`fe80::2`), dan moet je **altijd** de uitgaande interface (`GigabitEthernet0/1`) meegeven, omdat hetzelfde link-local-adres op meerdere links kan bestaan.

## Stap 3: OSPFv3 single-area (area 0) configureren

Gebruik je dynamische routing tussen `RTR-1` en `RTR-2`, verwijder dan eventuele overlappende statische LAN-routes en richt OSPFv3 in. De `router-id` stel je altijd expliciet in (in IPv4-formaat) en per interface activeer je het proces direct.

Configuratie op `RTR-1`:

```cisco change admin
configure terminal
ipv6 router ospf 1
 router-id 1.1.1.1
 auto-cost reference-bandwidth 1000
 passive-interface GigabitEthernet0/0
exit
interface GigabitEthernet0/0
 ipv6 ospf 1 area 0
exit
interface GigabitEthernet0/1
 ipv6 ospf 1 area 0
end
```

Configuratie op `RTR-2` (inclusief verspreiden van de statische default route `::/0` naar `RTR-1`):

```cisco change admin
configure terminal
ipv6 router ospf 1
 router-id 2.2.2.2
 auto-cost reference-bandwidth 1000
 passive-interface GigabitEthernet0/0
 default-information originate
exit
interface GigabitEthernet0/0
 ipv6 ospf 1 area 0
exit
interface GigabitEthernet0/1
 ipv6 ospf 1 area 0
end
```

> [!INFO] Op nieuwere IOS 15.1+- en IOS XE-routers bestaat naast de klassieke vorm (`ipv6 router ospf 1`) ook de gecombineerde address-family-syntaxis (`router ospfv3 1` met `address-family ipv6 unicast` en `ospfv3 1 ipv6 area 0` op de interface). Beide methoden praten hetzelfde OSPFv3-protocol (RFC 5340) en werken probleemloos met elkaar samen.

## Voorbeelduitvoer

Controle op `RTR-1` van interfaces, OSPFv3-buren en de IPv6-routetabel:

```text output
RTR-1# show ipv6 interface brief
GigabitEthernet0/0     [up/up]
    FE80::1
    2001:DB8:10::1
GigabitEthernet0/1     [up/up]
    FE80::1
    2001:DB8:12::1

RTR-1# show ipv6 ospf neighbor

            OSPFv3 Router with ID (1.1.1.1) (Process ID 1)

Neighbor ID     Pri   State           Dead Time   Interface ID    Interface
2.2.2.2           1   FULL/DR         00:00:36    4               GigabitEthernet0/1

RTR-1# show ipv6 route
IPv6 Routing Table - default - 7 entries
Codes: C - Connected, L - Local, S - Static, U - Per-user Static route
       O - OSPF Intra, OI - OSPF Inter, OE1 - OSPF ext 1, OE2 - OSPF ext 2
OE2  ::/0 [110/1]
     via FE80::2, GigabitEthernet0/1
C    2001:DB8:10::/64 [0/0]
     via GigabitEthernet0/0, directly connected
L    2001:DB8:10::1/128 [0/0]
     via GigabitEthernet0/0, receive
C    2001:DB8:12::/64 [0/0]
     via GigabitEthernet0/1, directly connected
L    2001:DB8:12::1/128 [0/0]
     via GigabitEthernet0/1, receive
O    2001:DB8:20::/64 [110/2]
     via FE80::2, GigabitEthernet0/1
L    FF00::/8 [0/0]
     via Null0, receive
```

Let op twee belangrijke details in `show ipv6 route`:
- OSPFv3 gebruikt altijd het **link-local-adres** (`FE80::2`) als next-hop. Doordat we dat adres handmatig als `fe80::2` hebben ingesteld, zie je direct dat het verkeer via `RTR-2` loopt.
- Elke geconfigureerde interface verschijnt tweemaal: als `C` (`/64`, het aangesloten subnet) en als `L` (`/128`, het eigen adres van de router).

## Veelvoorkomende fouten

- **`ipv6 unicast-routing` vergeten**: interfaces zijn wel bereikbaar binnen het eigen segment, maar de router stuurt geen pakketten tussen subnetten door, verstuurt geen SLAAC Router Advertisements en weigert `ipv6 router ospf`.
- **Foutmelding `%OSPFv3-4-NORTRID`**: op een IPv6-only router zonder IPv4-adressen kan OSPFv3 niet automatisch een Router-ID kiezen. Stel handmatig `router-id 1.1.1.1` in onder `ipv6 router ospf 1`.
- **Statische route met `fe80::` wordt geweigerd**: de uitgaande interface ontbreekt vóór het link-local-adres.
- **LAN-subnet ontbreekt in OSPFv3**: `passive-interface GigabitEthernet0/0` voorkomt alleen Hello-pakketten, maar activeert OSPFv3 niet. Vergeet `ipv6 ospf 1 area 0` niet op de LAN-interface zelf.
- **Duplicate Address Detection (`%IPV6-4-DUPLICATE`)**: aan beide kanten van dezelfde link is per ongeluk hetzelfde link-local-adres (bijv. beide `fe80::1`) ingesteld. Geef elke router een uniek link-local-adres op een gedeeld segment.

## Controle achteraf

Controleer op beide routers de IPv6-adressen, OSPFv3-buren, routetabel en end-to-end bereikbaarheid met een bron-ping tussen beide LAN's:

```cisco safe
show ipv6 interface brief
show ipv6 ospf neighbor
show ipv6 ospf interface brief
show ipv6 route
show ipv6 protocols
ping ipv6 2001:db8:20::1 source 2001:db8:10::1
```

---
id: cisco-ssh-aaa-tacacs-radius-beheer
title: Cisco veilig beheren met SSHv2 en AAA (TACACS+ en RADIUS)
category: cisco
subcategory: Beveiliging
description: Centraal en veilig beheer inrichten op Cisco IOS met SSHv2 en AAA (Authentication, Authorization, Accounting) via TACACS+ of RADIUS, inclusief lokale fallback om buitensluiting te voorkomen.
kind: procedure
platform: Cisco IOS en IOS XE (routers en Catalyst-switches)
version: Cisco IOS 15.x en IOS XE (k9 crypto-image vereist voor SSH; moderne tacacs server / radius server syntaxis)
difficulty: gevorderd
tech: [Cisco IOS, SSH, AAA, TACACS+, RADIUS]
tags: [cisco, ssh, sshv2, aaa, aaa new-model, tacacs, tacacs+, radius, authentication, authorization, accounting, fallback, local, vty, console, beheertoegang, ise, nps, central authentication, lockout, security]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [cisco-acl-vty-access-class, cisco-switch-hardening, cisco-logging-klok-ntp, wifi-wpa2-wpa3-enterprise-8021x, cia-triad-least-privilege, ssh-hardening]
rights: Privileged EXEC (enable) en global configuration; houd console- of tweede SSH-sessie paraat
status: practice
errorcodes: [% Authorization failed., % Authentication failed, %AAA-3-NO_SERVERS, Connection refused]
source: RFC 8907 The Terminal Access Controller Access-Control System Plus (TACACS+) Protocol | https://www.rfc-editor.org/rfc/rfc8907 | official | niet live gecontroleerd (2026-12)
source: RFC 2865 Remote Authentication Dial In User Service (RADIUS) | https://www.rfc-editor.org/rfc/rfc2865 | official | niet live gecontroleerd (2026-12)
source: Cisco IOS Security Configuration Guide - Configuring AAA | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een omgeving met meerdere switches en routers zijn gedeelde lokale beheeraccounts onveilig en foutgevoelig: bij vertrek van een medewerker moet je op elk apparaat het wachtwoord wijzigen en je ziet niet wie welke wijziging doorvoerde. Met **SSHv2** versleutel je het beheerverkeer en met **AAA (Authentication, Authorization, Accounting)** koppel je het inloggen, de toegestane commando's en de auditlogging aan een centrale server (zoals Cisco ISE, FreeRADIUS of Windows NPS).

Dit artikel bouwt voort op het basisartikel over VTY-beveiliging met `access-class` en toont de volledige SSHv2- en AAA-configuratie met een veilige lokale nood-fallback.

## Wanneer gebruik je dit?

- Zodra je meer dan een handvol netwerkapparaten beheert en elke beheerder een persoonlijk account moet gebruiken.
- Wanneer volgens securitybeleid (least privilege en auditing) moet worden vastgelegd wie wanneer inlogde en welke configuratiecommando's zijn uitgevoerd.
- Wanneer je onbevoegde Telnet-toegang volledig wilt blokkeren en centraal wilt overstappen op TACACS+ of RADIUS.

## TACACS+ versus RADIUS

| Eigenschap | TACACS+ | RADIUS |
|---|---|---|
| Transportprotocol en poorten | TCP poort `49` | UDP poort `1812` (auth) en `1813` (acct) |
| Versleuteling | Volledige pakket-payload versleuteld | Alleen het wachtwoordveld is versleuteld |
| Scheiding van AAA | Volledig gescheiden; autorisatie en logging per CLI-commando mogelijk | Combineert Authentication en Authorization |
| Standaard | RFC 8907 (oorspronkelijk Cisco) | Open standaard (RFC 2865 / 2866) |
| Meest geschikt voor | **Apparaatbeheer** van switches, routers en firewalls | **Netwerktoegang** (802.1X Wi-Fi/LAN, VPN); ook bruikbaar voor apparaatbeheer met Windows NPS |

## Voorbereiding: buitensluiting voorkomen

Een typefout in AAA kan direct alle SSH- en consoletoegang blokkeren. Neem altijd vooraf deze vier maatregelen:

1. Zorg voor een lokaal noodaccount (`username admin-nood privilege 15 secret ...`) en een sterk `enable secret`.
2. Werk bij voorkeur met fysieke consoletoegang, of stel op afstand eerst `reload in 15` in (zonder op te slaan).
3. Houd je huidige SSH-sessie geopend tot je in een **tweede** terminalvenster succesvol hebt getest.
4. Richt op de TACACS+- of RADIUS-server vooraf de switch (`SW-CORE-01`, bron-IP `10.10.99.2`) als AAA-client in met dezelfde shared secret.

```cisco change admin
reload in 15
```

## Stap 1: SSHv2 en broninterface instellen

Voor SSHv2 heb je een hostnaam (niet de standaard `Switch`/`Router`), een domeinnaam, een RSA-sleutel van minimaal 2048 bits en een crypto-image (`k9`) nodig:

```cisco change admin
configure terminal
hostname SW-CORE-01
ip domain-name contoso.local
username admin-nood privilege 15 secret NoodWachtwoord!2026
enable secret EnableGeheim!2026
crypto key generate rsa modulus 2048
ip ssh version 2
ip ssh time-out 60
ip ssh authentication-retries 3
ip ssh logging events
ip ssh source-interface Vlan99
end
```

`ip ssh source-interface Vlan99` dwingt af dat de switch zijn beheer-SVI gebruikt voor uitgaande SSH-verbindingen; voor inkomend beheer beperk je `line vty` met een `access-class` (zie het artikel over VTY en `access-class`).

## Stap 2: AAA met TACACS+ configureren (aanbevolen voor beheer)

In dit voorbeeld staat de TACACS+-server (`SRV-TACACS-01`) op `10.10.99.50`. De switch gebruikt `Vlan99` als vast bron-IP richting de AAA-server en valt alleen terug op `local` wanneer de server onbereikbaar is.

```cisco change admin
configure terminal
aaa new-model

tacacs server SRV-TACACS-01
 address ipv4 10.10.99.50
 key TacacsSharedSecret!2026
exit

aaa group server tacacs+ TACACS-GROEP
 server name SRV-TACACS-01
 ip tacacs source-interface Vlan99
exit

aaa authentication login default group TACACS-GROEP local
aaa authentication login CONSOLE-AUTH local
aaa authentication enable default group TACACS-GROEP enable
aaa authorization exec default group TACACS-GROEP local if-authenticated
aaa authorization commands 15 default group TACACS-GROEP local
aaa accounting exec default start-stop group TACACS-GROEP
aaa accounting commands 15 default start-stop group TACACS-GROEP

line console 0
 login authentication CONSOLE-AUTH
 exec-timeout 5 0
 logging synchronous
exit

line vty 0 15
 transport input ssh
 login authentication default
 exec-timeout 10 0
 logging synchronous
end
```

Belangrijke details:
- `CONSOLE-AUTH local`: houdt de fysieke console-poort bereikbaar met het lokale noodaccount, ook bij netwerkstoringen of foutieve AAA-policies.
- `local` achter `group TACACS-GROEP`: de switch valt **alleen** terug op lokale accounts als de TACACS+-server niet reageert (timeout/onbereikbaar), **niet** wanneer de server een geldig "wachtwoord onjuist"-antwoord geeft.
- `aaa authorization exec default ... if-authenticated`: voorkomt dat een succesvolle lokale fallback-login toch blijft hangen op EXEC-autorisatie.

> [!WAARSCHUWING] Activeer `aaa authorization commands 15` pas nadat je hebt getest dat je TACACS+-server command-autorisatie voor privilege 15 toestaat. Zonder juiste serverpolicy weigert de switch elk configuratiecommando met `% Authorization failed.` — inclusief commando's om AAA weer uit te schakelen.

> [!VERIFIEER] Op oudere IOS-versies (voor IOS 15.x) bestaat `tacacs server <naam>` soms nog niet en gebruik je de oudere syntaxis `tacacs-server host 10.10.99.50 key ...` met globaal `ip tacacs source-interface Vlan99`. Controleer de juiste vorm op het apparaat met `tacacs ?`.

## Stap 3: Alternatief met RADIUS (bijv. Windows NPS of FreeRADIUS)

Heb je geen TACACS+-server maar wel een RADIUS-server (`SRV-NPS-01` op `10.10.99.51`), dan gebruik je onderstaande AAA-opzet (zonder per-commando-autorisatie, omdat RADIUS dat standaard niet ondersteunt):

```cisco change admin
configure terminal
aaa new-model

radius server SRV-NPS-01
 address ipv4 10.10.99.51 auth-port 1812 acct-port 1813
 key RadiusSharedSecret!2026
exit

aaa group server radius RADIUS-GROEP
 server name SRV-NPS-01
 ip radius source-interface Vlan99
exit

aaa authentication login default group RADIUS-GROEP local
aaa authentication login CONSOLE-AUTH local
aaa authorization exec default group RADIUS-GROEP local
aaa accounting exec default start-stop group RADIUS-GROEP
end
```

## Stap 4: AAA testen vóórdat je uitlogt

Test de koppeling direct vanaf de CLI met een tijdelijk testaccount op de AAA-server, terwijl je huidige sessie open blijft:

```cisco safe
test aaa group TACACS-GROEP testbeheerder TijdelijkWachtwoord! legacy
```

> [!LET OP] Bij `test aaa` typ je het wachtwoord zichtbaar in de CLI (en mogelijk in terminal-logging). Gebruik hiervoor een speciaal testaccount en wijzig of verwijder dat wachtwoord direct na de test. Op nieuwere IOS XE-versies gebruik je vaak `new-code` in plaats van `legacy`.

Open daarna een **nieuw** SSH-venster vanaf een beheerwerkplek, log in met je AAA-account en controleer of je privilege 15 en configuratiemodus bereikt. Pas als dat lukt, annuleer je de geplande herstart en sla je op:

```cisco change admin
reload cancel
copy running-config startup-config
```

## Voorbeelduitvoer

Controle van SSHv2, actieve SSH-sessies en de AAA-serverstatistieken op `SW-CORE-01`:

```text output
SW-CORE-01# show ip ssh
SSH Enabled - version 2.0
Authentication timeout: 60 secs; Authentication retries: 3
Minimum expected Diffie Hellman key size : 1024 bits
IOS Keys in SECSH format(ssh-rsa, base64 encoded): SW-CORE-01.contoso.local

SW-CORE-01# show ssh
Connection Version Mode Encryption  Hmac         State                 Username
0          2.0     IN   aes256-ctr  hmac-sha2-256 Session started      j.devries
0          2.0     OUT  aes256-ctr  hmac-sha2-256 Session started      j.devries

SW-CORE-01# show aaa servers | include TACACS|Platform|total
TACACS+: id 1, priority 1, host 10.10.99.50, auth-port 49, acct-port 49
     State: current UP, duration 412s, previous duration 0s
     Authentication: requests 4, replies 4, timeouts 0, fails 0
     Authorization: requests 6, replies 6, timeouts 0, fails 0
     Accounting: requests 5, replies 5, timeouts 0, fails 0
```

## Veelvoorkomende fouten

- **AAA-server reageert niet (timeouts in `show aaa servers`)**: `ip tacacs source-interface` of `ip radius source-interface` is vergeten, waardoor de switch pakketten stuurt vanaf een ander IP-adres dan als client op de AAA-server bekend is. Controleer ook of een firewall TCP 49 (TACACS+) of UDP 1812/1813 (RADIUS) doorlaat.
- **Inloggen mislukt met juist wachtwoord**: de gedeelde sleutel (`key`) op de switch en de AAA-server wijkt af (let op spaties of hoofdletters).
- **Lokaal noodaccount werkt niet tijdens een test**: dat is normaal zolang de AAA-server *bereikbaar* is. De switch probeert `local` pas wanneer de server een timeout geeft (of via een aparte `CONSOLE-AUTH local`-methode).
- **Inloggen lukt, maar gebruiker belandt in User EXEC (`>`) zonder rechten**: de AAA-server geeft geen `priv-lvl=15` (TACACS+) of `cisco-avpair="shell:priv-lvl=15"` (RADIUS) terug, óf `aaa authorization exec` ontbreekt.
- **Moderne SSH-client weigert verbinding met oudere IOS-switch (`no matching key exchange method`)**: oudere IOS-versies bieden verouderde KEX- of cipher-algoritmen aan. Update bij voorkeur IOS of stem ondersteunde algoritmen af met `ip ssh server algorithm` (op IOS XE).

## Controle achteraf

```cisco safe
show ip ssh
show ssh
show aaa sessions
show aaa servers
show running-config | include ^aaa
show running-config | section line vty
```

---
id: cisco-dhcp-server-relay-ip-helper
title: Cisco DHCP-server en DHCP Relay (ip helper-address) configureren
category: cisco
subcategory: Netwerkservices
description: Een Cisco IOS-router of Layer 3-switch inrichten als lokale DHCPv4-server (pools, excluded-address, lease, opties en reserveringen) of als DHCP Relay Agent met ip helper-address richting een centrale DHCP-server.
kind: procedure
platform: Cisco IOS en IOS XE (routers en Layer 3-switches)
version: Cisco IOS 15.x en IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, DHCP, DHCP Relay, IPv4]
tags: [cisco, dhcp, ip dhcp pool, ip dhcp excluded-address, default-router, dns-server, lease, ip helper-address, dhcp relay, relay agent, giaddr, broadcast, unicast, option 150, show ip dhcp binding, show ip dhcp pool, show ip dhcp conflict, ip forward-protocol, reservering]
wp: [B1-K2-W1, B1-K2-W2]
related: [dhcp-dora, dhcp-opties-lease-gedrag, dhcp-probleem-169-254-diagnosepad, dhcp-scope-beheren, dhcp-failover-reservations-scopes, cisco-port-security-dhcp-snooping-dai]
rights: Privileged EXEC (enable) en global configuration op de router of Layer 3-switch
status: practice
errorcodes: [%DHCPD-4-PING_CONFLICT, 169.254.x.x (APIPA)]
source: RFC 2131 Dynamic Host Configuration Protocol | https://www.rfc-editor.org/rfc/rfc2131 | official | niet live gecontroleerd (2026-12)
source: Cisco IOS IP Addressing Services Configuration Guide - Configuring DHCP | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Clients hebben via DHCP automatisch een IP-adres, subnetmasker, default gateway en DNS-server nodig. Op een Cisco-router of Layer 3-switch zijn er twee veelgebruikte scenario's: je gebruikt de Cisco zelf als **lokale DHCPv4-server** (voor een klein kantoor, gastnetwerk of lab), óf je laat het apparaat werken als **DHCP Relay Agent** (`ip helper-address`) zodat DHCP-broadcasts vanuit meerdere VLAN's als unicast worden doorgestuurd naar een centrale DHCP-server (bijvoorbeeld Windows Server).

## Wanneer kies je lokale DHCP-server versus DHCP Relay?

| Criterium | Lokale Cisco DHCP-server | Centrale DHCP-server + `ip helper-address` |
|---|---|---|
| Schaal | Klein kantoor, vestiging zonder server, lab | Middelgroot tot groot bedrijfsnetwerk met meerdere VLAN's |
| Integratie | Geen directe Active Directory- of Dynamic DNS-koppeling | Volledige integratie met AD/DNS en centraal beheer |
| Failover & persistentie | Bindings staan standaard alleen in RAM (weg na herstart) | DHCP-failover tussen twee servers mogelijk |
| Configuratie op Cisco | `ip dhcp excluded-address` en `ip dhcp pool` | Alleen `ip helper-address` op elke client-gateway-interface |

## Deel 1: Cisco IOS als lokale DHCPv4-server

In dit voorbeeld deelt router `RTR-EDGE-01` adressen uit voor VLAN 10 (`10.10.10.0/24`, gateway `10.10.10.1`). De adressen `.1` t/m `.20` en `.250` t/m `.254` worden vrijgehouden voor gateways, switches, access points en printers.

### Stap 1: Uitgesloten adressen en DHCP-pool aanmaken

Configureer `ip dhcp excluded-address` **altijd vóór** het aanmaken van de pool, zodat de router niet direct een gereserveerd adres uitdeelt:

```cisco change admin
configure terminal
service dhcp
ip dhcp excluded-address 10.10.10.1 10.10.10.20
ip dhcp excluded-address 10.10.10.250 10.10.10.254

ip dhcp pool VLAN10-CLIENTS
 network 10.10.10.0 255.255.255.0
 default-router 10.10.10.1
 dns-server 10.10.30.10 10.10.30.11
 domain-name contoso.local
 lease 1 0 0
exit
end
```

Belangrijke opties:
- `service dhcp`: schakelt zowel de DHCP-server- als relay-service in (staat standaard aan op IOS).
- `lease 1 0 0`: lease-duur van `1` dag, `0` uur, `0` minuten. Kies voor een druk gast-Wi-Fi-VLAN liever een korte lease zoals `lease 0 4` (4 uur) zodat de pool niet volloopt.
- `option 150 ip 10.10.30.20`: optioneel in een voice-VLAN om Cisco IP-telefoons het IP-adres van hun TFTP/CallManager-server mee te geven.

### Stap 2: Statische DHCP-reservering op Cisco IOS (optioneel)

Wil je een vaste printer of server via DHCP altijd hetzelfde adres (`10.10.10.15`) geven, dan maak je daarvoor een aparte host-pool aan. Windows- en Linux-clients sturen standaard een `client-identifier` die begint met `01` (Ethernet) gevolgd door het MAC-adres:

```cisco change admin
configure terminal
ip dhcp pool RES-PRINTER-01
 host 10.10.10.15 255.255.255.0
 client-identifier 0100.5056.ab12.34
 default-router 10.10.10.1
 dns-server 10.10.30.10
exit
end
```

Zie je bij `show ip dhcp binding` geen `01`-prefix voor het betreffende apparaat (zoals bij sommige oudere apparaten of BOOTP-clients), gebruik dan `hardware-address 0050.56ab.1234` in plaats van `client-identifier`.

## Deel 2: DHCP Relay Agent met `ip helper-address`

Omdat routers broadcasts (`255.255.255.255`) niet doorgeven naar andere subnetten, kunnen clients in VLAN 10 (`10.10.10.0/24`) een centrale DHCP-server in VLAN 30 (`10.10.30.10`) normaal niet bereiken.

Zo werkt `ip helper-address`:
1. Een client in VLAN 10 stuurt een **DHCP Discover** als broadcast (UDP-doelpoort `67`).
2. De router of Layer 3-switch ontvangt dit pakket op de client-interface (`Vlan10` of `Gi0/0.10`), zet zijn eigen interface-IP (`10.10.10.1`) in het **`giaddr`**-veld (Gateway IP Address) en stuurt het pakket als **unicast** door naar `10.10.30.10`.
3. De centrale DHCP-server ziet `giaddr = 10.10.10.1`, selecteert automatisch de scope voor `10.10.10.0/24` en stuurt de **DHCP Offer** als unicast terug naar `10.10.10.1`.
4. De router bezorgt het antwoord in VLAN 10 bij de client.

Configureer `ip helper-address` op **elke interface of SVI waar clients zitten** (niet op het server-VLAN). Bij een Windows DHCP-failoverpaar geef je beide servers op:

```cisco change admin
configure terminal
interface GigabitEthernet0/0.10
 description Gateway VLAN 10 (Werkplekken)
 encapsulation dot1Q 10
 ip address 10.10.10.1 255.255.255.0
 ip helper-address 10.10.30.10
 ip helper-address 10.10.30.11
exit
interface GigabitEthernet0/0.20
 description Gateway VLAN 20 (VoIP)
 encapsulation dot1Q 20
 ip address 10.10.20.1 255.255.255.0
 ip helper-address 10.10.30.10
 ip helper-address 10.10.30.11
end
```

### Overbodige UDP-broadcasts uitzetten (`ip forward-protocol`)

Zodra je `ip helper-address` configureert, stuurt Cisco IOS standaard niet alleen DHCP (UDP 67/68), maar ook zeven andere UDP-broadcastprotocollen door (waaronder TFTP 69, DNS 53, Time 37, NetBIOS 137/138 en TACACS 49). Om onnodig verkeer richting de DHCP-server te beperken, schakel je de overige protocollen globaal uit:

```cisco change admin
configure terminal
no ip forward-protocol udp tftp
no ip forward-protocol udp nameserver
no ip forward-protocol udp domain
no ip forward-protocol udp time
no ip forward-protocol udp netbios-ns
no ip forward-protocol udp netbios-dgm
no ip forward-protocol udp tacacs
end
```

> [!VERIFIEER] De exacte lijst standaard doorgestuurde UDP-poorten bij `ip helper-address` en de toegestane trefwoorden achter `no ip forward-protocol udp` kunnen per IOS- of IOS XE-versie licht verschillen. Controleer de beschikbare opties met `no ip forward-protocol udp ?`.

> [!LET OP] Draait op een onderliggende access-switch **DHCP Snooping**, controleer dan dat Option 82 op de access-switch uit staat (`no ip dhcp snooping information option`), óf dat de relay-router deze pakketten accepteert (`ip dhcp relay information trust-all`). Anders weigert de Cisco relay-router DHCP-verzoeken met `giaddr 0.0.0.0` en Option 82 stilzwijgend.

## Voorbeelduitvoer

Controle van een lokale Cisco DHCP-server (`show ip dhcp pool` en `show ip dhcp binding`) en van DHCP Relay (`show ip interface`):

```text output
RTR-EDGE-01# show ip dhcp pool

Pool VLAN10-CLIENTS :
 Utilization mark (high/low)    : 100 / 0
 Subnet size (first/next)       : 0 / 0
 Total addresses                : 254
 Leased addresses               : 2
 Excluded addresses             : 25
 Pending event                  : none
 1 subnet is currently in the pool :
 Current index        IP address range                    Leased/Excluded/Total
 10.10.10.23          10.10.10.1       - 10.10.10.254      2     / 25    / 254

RTR-EDGE-01# show ip dhcp binding
Bindings from all pools not associated with VRF:
IP address      Client-ID/              Lease expiration        Type       State      Interface
                Hardware address/
                User name
10.10.10.21     0100.5056.aa01.01       Dec 02 2026 10:15 AM    Automatic  Active     GigabitEthernet0/0.10
10.10.10.22     0100.5056.aa01.02       Dec 02 2026 10:18 AM    Automatic  Active     GigabitEthernet0/0.10

RTR-EDGE-01# show ip interface GigabitEthernet0/0.10 | include Helper
  Helper addresses are 10.10.30.10
                       10.10.30.11
```

## Veelvoorkomende fouten

- **`ip helper-address` op de verkeerde interface gezet**: het commando moet op de gateway-interface van de **clients** (bijv. `Vlan10`), niet op de interface van het server-VLAN (`Vlan30`).
- **Clients krijgen APIPA (`169.254.x.x`) ondanks juist `ip helper-address`**:
  - De centrale DHCP-server heeft geen scope voor het subnet van `giaddr` (`10.10.10.0/24`) of de scope is niet geactiveerd.
  - De centrale DHCP-server heeft geen terugroute richting `10.10.10.0/24`, of een ACL/hostfirewall blokkeert UDP-poort `67`.
  - Een access-switch met DHCP Snooping mist `ip dhcp snooping trust` op de uplink of voegt Option 82 toe.
- **Lokale DHCP-pool geeft geen adressen meer uit terwijl er genoeg IP's lijken te zijn**: bekijk `show ip dhcp conflict`. IOS pingt een adres vóór uitgifte; bij een bestaand vast IP-adres dat niet in `ip dhcp excluded-address` staat, markeert de router dat adres als conflict en geeft het pas weer uit na `clear ip dhcp conflict *` (en uitsluiten van de vaste IP's).
- **Statische reservering op Cisco werkt niet**: `hardware-address` gebruikt terwijl de client een `client-identifier` (met `01`-prefix) meestuurt. Vergelijk met het formaat in `show ip dhcp binding`.
- **Bindings weg na herstart van de Cisco-router**: standaard bewaart IOS DHCP-leases alleen in RAM. Voor productieomgevingen is een centrale DHCP-server met `ip helper-address` daarom de aanbevolen oplossing.

## Controle achteraf

Controleer op de router of Layer 3-switch de pool, actieve leases, conflicten en helper-adressen:

```cisco safe
show ip dhcp pool
show ip dhcp binding
show ip dhcp conflict
show ip dhcp server statistics
show ip interface GigabitEthernet0/0.10 | include Helper
```

Vernieuw indien nodig op een testclient de lease (`ipconfig /release` gevolgd door `ipconfig /renew` op Windows) en controleer of de client een adres uit het juiste subnet, het juiste subnetmasker, de juiste default gateway en DNS-servers ontvangt. Als je conflicten op een lokale Cisco DHCP-server wilt opschonen nadat je dubbele vaste IP's hebt opgelost:

```cisco danger admin
clear ip dhcp conflict *
```
