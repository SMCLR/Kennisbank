---
id: cisco-ios-spanning-tree-rapid-pvst-vs-mst-keuze
title: Rapid PVST+ versus MST (802.1s) kiezen op Cisco-switches
category: cisco
subcategory: Switching
description: Vergelijking tussen Rapid PVST+ en MST (Multiple Spanning Tree) om op Cisco IOS-switches de juiste STP-modus te kiezen voor schaalbaarheid en load balancing.
kind: concept
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, Switching, Spanning Tree]
tags: [spanning-tree, rapid-pvst, mst, 802.1s, 802.1w, vlan, root-bridge, stp-regio, load-balancing, switching, convergentie]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-show-spanning-tree-lezen, cisco-switch-hardening, cisco-ios-copp-control-plane-policing-concept, cisco-ios-ipv6-nd-inspection-ra-guard-switch]
status: practice
errorcodes: []
source: Cisco IOS / IOS XE Security & Switching Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert wanneer je in een switched netwerk kiest voor Rapid PVST+ of voor Multiple Spanning Tree (MST, IEEE 802.1s), hoe beide modi omgaan met VLAN-instanties en hoe je de gekozen modus correct configureert op Cisco IOS-switches.

## Verschil tussen Rapid PVST+ en MST

Rapid PVST+ (Cisco-eigen uitbreiding op IEEE 802.1w) maakt voor elk actief VLAN een aparte Spanning Tree-instantie aan. Dat maakt load balancing per VLAN eenvoudig, maar elke extra VLAN-instantie kost CPU-tijd, geheugen en extra BPDU-verkeer op trunks.

MST (IEEE 802.1s) groepeert meerdere VLANs in een klein aantal STP-instanties, zoals instantie 1 voor gebruikers-VLANs en instantie 2 voor server-VLANs. Zo behoud je snelle RSTP-convergentie en load balancing over redundante uplinks, terwijl het aantal STP-berekeningen laag blijft.

| Kenmerk | Rapid PVST+ | MST (802.1s) |
| :--- | :--- | :--- |
| Standaard | Cisco-eigen (op basis van 802.1w) | Open IEEE-standaard (802.1s) |
| Aantal STP-instanties | 1 instantie per actief VLAN | Vrij instelbaar aantal instanties (groepen VLANs) |
| CPU- en BPDU-belasting | Stijgt lineair met het aantal VLANs | Blijft laag, ook bij honderden VLANs |
| Load balancing | Per individueel VLAN instelbaar | Per MST-instantie instelbaar |
| Multi-vendor compatibiliteit | Beperkt (niet-Cisco valt terug op CST) | Hoog tussen switches die 802.1s ondersteunen |
| Configuratiecomplexiteit | Laag (vaak standaard actief) | Hoger (regio-instellingen moeten exact matchen) |

## Keuzecriteria in de praktijk

- Kies **Rapid PVST+** in kleine tot middelgrote Cisco-omgevingen met ongeveer 1 tot 50 VLANs waar eenvoud van beheer voorop staat.
- Kies **MST** in grotere campus- of datacenternetwerken met veel VLANs, of wanneer Cisco-switches op Layer 2 moeten samenwerken met switches van andere fabrikanten.
- Let op bij MST: alle switches binnen dezelfde MST-regio moeten exact dezelfde **region name**, **revision number** en **VLAN-to-instance mapping** hebben. Verschilt een van deze drie waarden, dan beschouwen switches elkaar als aparte regio's en wordt alleen de gezamenlijke CST-topologie gebruikt.

> [!VERIFIEER] Het maximaal ondersteunde aantal PVST-instanties (bijvoorbeeld 128 op een Catalyst 2960-X tegenover hogere aantallen op Catalyst 9200/9300) hangt af van het switchmodel en de IOS/IOS XE-versie. Controleer voor een migratie de datasheet van je hardware en plan de overstap buiten kantooruren vanwege korte herconvergentie.

## Modus instellen op Cisco IOS

```cisco change
! Voorbeeld 1: Rapid PVST+ instellen met root-prioriteit per VLAN
configure terminal
spanning-tree mode rapid-pvst
spanning-tree vlan 10,20 root primary
spanning-tree vlan 30,40 root secondary
end
```

```cisco admin
! Voorbeeld 2: MST-regio aanmaken en activeren
configure terminal
spanning-tree mode mst
spanning-tree mst configuration
 name CAMPUS-REGIO
 revision 1
 instance 1 vlan 10,20
 instance 2 vlan 30,40
 exit
spanning-tree mst 1 root primary
spanning-tree mst 2 root secondary
end
```

## Voorbeeld

```text output
SW-CORE-01# show spanning-tree mst configuration
Name      [CAMPUS-REGIO]
Revision  1     Instances configured 3

Instance  Vlans mapped
--------  ---------------------------------------------------------------------
0         1-9,11-19,21-29,31-39,41-4094
1         10,20
2         30,40
-------------------------------------------------------------------------------

SW-CORE-01# show spanning-tree summary
Switch is in mst mode (IEEE Standard)
Root bridge for: MST0, MST1
EtherChannel misconfig guard            is enabled
Portfast Default                        is disabled
UplinkFast                              is disabled
BackboneFast                            is disabled
```

In deze uitvoer zie je dat instantie `0` (de Internal Spanning Tree of IST) automatisch alle niet-toegewezen VLANs bevat, terwijl VLAN 10 en 20 in `MST1` zitten en VLAN 30 en 40 in `MST2`.

## Veelvoorkomende fouten

- **Afwijkende MST-regiogegevens:** Een typfout in `name`, een ander `revision`-nummer of een vergeten VLAN in de mapping zorgt ervoor dat een switch buiten de regio valt en suboptimale paden kiest.
- **Vergeten `exit` in MST-configuratiemodus:** De VLAN-mapping wordt pas actief nadat je de `spanning-tree mst configuration`-submodus netjes verlaat met `exit` (niet met `Ctrl+Z`).
- **Ongeplande moduswissel:** Overschakelen van `rapid-pvst` naar `mst` veroorzaakt een tijdelijke herberekening van de topologie en mogelijk kort pakketverlies.
- **Geen root bridge per instantie gekozen:** Zonder expliciete `root primary` en `root secondary` per MST-instantie lopen alle VLANs alsnog over dezelfde uplink.

## Controle achteraf

```cisco safe
show spanning-tree summary
show spanning-tree mst configuration
show spanning-tree mst
```

Controleer of elke switch dezelfde `Name`, `Revision` en `Vlans mapped` toont, of de gewenste core-switch root bridge is voor `MST1` en `MST2`, en of er geen onverwachte `BKN` (broken) of `BLK` poorten op kritieke uplinks staan.

---
id: cisco-ios-ipv6-nd-inspection-ra-guard-switch
title: IPv6 RA Guard en ND Inspection configureren op Cisco-switches
category: cisco
subcategory: Beveiliging
description: Stappenplan om op Cisco IOS-switches First-Hop Security in te schakelen met IPv6 RA Guard en ND Inspection tegen rogue routers en Neighbor Discovery-spoofing.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, IPv6, Switching, Security]
tags: [ipv6, ra-guard, nd-inspection, first-hop-security, fhs, router-advertisement, neighbor-discovery, spoofing, rogue-router, slaac, switch-beveiliging]
wp: [B1-K2-W2, P2-K2-W1]
related: [cisco-ipv6-configuratie-statisch-ospfv3, cisco-switch-hardening, cisco-ios-copp-control-plane-policing-concept, cisco-ios-spanning-tree-rapid-pvst-vs-mst-keuze]
status: practice
errorcodes: []
source: Cisco IOS / IOS XE Security & Switching Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert hoe je op een Cisco Layer 2-switch voorkomt dat werkstations zich voordoen als IPv6-router (rogue Router Advertisements) of valse Neighbor Discovery-berichten versturen om verkeer om te leiden.

## Hoe IPv6 RA Guard en ND Inspection werken

In een IPv6-netwerk gebruiken clients het Neighbor Discovery Protocol (NDP, ICMPv6) om automatisch een IPv6-adres en default gateway te verkrijgen via Router Advertisements (RA) en om Layer 2-adressen te vinden via Neighbor Solicitation (NS) en Neighbor Advertisement (NA). Zonder Layer 2-beveiliging kan een aanvaller op een accesspoort een valse RA uitsturen en zichzelf als default gateway aanbieden (Man-in-the-Middle of Denial of Service).

Cisco IPv6 First-Hop Security (FHS) beschermt het toegangsnetwerk met twee kernfuncties die samenwerken met de IPv6-bindingstabel van de switch:

| FHS-onderdeel | Doel | Typische plaatsing |
| :--- | :--- | :--- |
| IPv6 RA Guard (`device-role host`) | Blokkeert inkomende RA- en Redirect-berichten | Alle accesspoorten richting eindgebruikers |
| IPv6 RA Guard (`device-role router`) | Laat geldige RA-berichten van routers door | Uplink- en trunkpoorten richting legitieme routers |
| IPv6 ND Inspection | Valideert NS/NA-berichten tegen de bindingstabel | Accesspoorten of volledige gebruikers-VLANs |
| Binding Table / Device Tracking | Koppelt IPv6-adres, MAC-adres, VLAN en switchpoort | Automatisch opgebouwd door de switch |

> [!VERIFIEER] Ondersteuning en exacte CLI-syntax voor IPv6 First-Hop Security verschillen per IOS/IOS XE-versie en licentie (bijvoorbeeld LAN Base op oudere Catalyst 2960-X tegenover Network Essentials/Advantage op Catalyst 9200/9300). Op sommige oudere versies wordt nog `ipv6 nd raguard` rechtstreeks op de interface gebruikt in plaats van `attach-policy`, en op IOS XE 16/17 gebruikt de bindingstabel vaak `show device-tracking database`.

## Policies aanmaken en toepassen

Maak eerst aparte RA Guard-policies aan voor hosts en routers, plus een ND Inspection-policy. Koppel deze daarna aan de juiste poorten of VLANs.

```cisco admin
configure terminal
! 1. RA Guard-policy voor accesspoorten (blokkeert RA van clients)
ipv6 nd raguard policy RA_HOST_POLICY
 device-role host
 exit

! 2. RA Guard-policy voor uplinks naar legitieme IPv6-routers
ipv6 nd raguard policy RA_ROUTER_POLICY
 device-role router
 exit

! 3. ND Inspection-policy voor validatie van NS/NA-berichten
ipv6 nd inspection policy ND_INSPECT_POLICY
 device-role host
 tracking enable
 exit

! 4. Policies toepassen op accesspoorten
interface range GigabitEthernet1/0/1 - 24
 ipv6 nd raguard attach-policy RA_HOST_POLICY
 ipv6 nd inspection attach-policy ND_INSPECT_POLICY
 exit

! 5. Router-policy toepassen op de uplink naar de router of distributieswitch
interface GigabitEthernet1/0/48
 ipv6 nd raguard attach-policy RA_ROUTER_POLICY
 end
```

## Voorbeeld

```text output
SW-ACC-01# show ipv6 nd raguard policy RA_HOST_POLICY
Policy RA_HOST_POLICY configuration:
  device-role host
Policy RA_HOST_POLICY is applied on the following Targets:
Target               Type  Policy               Feature        Target range
Gi1/0/1              PORT  RA_HOST_POLICY       RA guard       vlan all
Gi1/0/2              PORT  RA_HOST_POLICY       RA guard       vlan all

SW-ACC-01# show ipv6 neighbors binding
Binding Table has 2 entries, 2 dynamic (limit 100000)
Codes: L - Local, S - Static, ND - Neighbor Discovery, DH - DHCP, PKT - Other Packet, API - API created
Preflevel flags (prlvl):
0001:MAC and LLA match     0002:Orig trunk            0004:Orig access
...
    Network Layer Address                    Link Layer Addr Interface vlan prlvl  age   state    Time left
ND  FE80::1A2B:3CFF:FE4D:5E6F                182b.3c4d.5e6f  Gi1/0/1     10  0005  12s   REACHABLE 288 s
ND  2001:DB8:10::105                         182b.3c4d.5e6f  Gi1/0/1     10  0005  12s   REACHABLE 288 s
```

In deze uitvoer is zichtbaar dat `RA_HOST_POLICY` actief is op de accesspoorten en dat de switch zowel het link-local adres (`FE80::...`) als het global unicast adres (`2001:DB8:10::105`) van de client op `Gi1/0/1` dynamisch in de bindingstabel heeft vastgelegd.

## Veelvoorkomende fouten

- **Host-policy op een uplink of routerpoort zetten:** Clients ontvangen geen Router Advertisements meer van de echte gateway en verliezen hun IPv6-connectiviteit.
- **Alleen op een deel van de accesspoorten toepassen:** Een aanvaller kan via een vergeten poort alsnog rogue RA-berichten het VLAN in sturen. Pas policies bij voorkeur uniform toe op hele interface-ranges of op VLAN-niveau (met uitzondering op de router-uplink).
- **Privacy Extensions over het hoofd zien:** Werkstations genereren met IPv6 Privacy Extensions (RFC 4941/8981) tijdelijke adressen. Als de bindingstabel te krap is begrensd per poort, kunnen geldige tijdelijke adressen worden geweigerd.
- **Geen scheiding tussen lab-routers en clients:** Vergeet niet dat ook virtuele machines of testrouters op een werkplekpoort geblokkeerd worden zodra `device-role host` actief is.

## Controle achteraf

```cisco safe
show ipv6 nd raguard policy
show ipv6 nd inspection policy
show ipv6 neighbors binding
show ipv6 nd raguard counters
```

Test vanaf een client op een accesspoort of SLAAC en pingen naar de IPv6-gateway blijven werken, en controleer via de counters of ongewenste RA-berichten op hostpoorten netjes worden gedropt.

---
id: cisco-ios-acl-logging-hit-counts-analyseren
title: ACL-logging en hit counts analyseren in Cisco IOS
category: cisco
subcategory: ACL
description: Praktische handleiding om met ACL hit counters en het log-trefwoord verkeer op Cisco IOS-routers en L3-switches gericht te testen en te troubleshooten.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, ACL, Security, Troubleshooting]
tags: [acl, access-list, hit-counts, logging, log-input, matches, troubleshooting, syslog, deny-any, cpu-belasting, pakketfilter]
wp: [B1-K2-W2, P2-K2-W1]
related: [cisco-acl-extended-regels-en-volgorde, cisco-ios-copp-control-plane-policing-concept, cisco-switch-hardening, cisco-ios-tftp-scp-config-backup-automatiseren]
status: practice
errorcodes: []
source: Cisco IOS / IOS XE Security & Switching Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert hoe je aan de hand van ACL hit counts en ACL-logging vaststelt welke regel in een Access Control List netwerkverkeer doorlaat of blokkeert, zonder de CPU van de router of switch te overbelasten.

## Verschil tussen hit counts, `log` en `log-input`

Elke regel (ACE) in een Cisco IOS-ACL houdt standaard het aantal matches bij. Alleen de onzichtbare, impliciete `deny ip any any` helemaal onderaan een ACL wordt niet getoond in `show access-lists` en genereert geen logmeldingen. Door gericht een expliciete regel met `log` of `log-input` te gebruiken, maak je geblokkeerd verkeer zichtbaar in syslog.

| Optie in ACL-regel | Zichtbaar in `show access-lists` | Syslog-melding | Extra info (broninterface/MAC) | CPU-impact |
| :--- | :--- | :--- | :--- | :--- |
| Zonder `log` (standaard) | Ja (`matches`) | Nee | Nee | Minimaal (CEF/hardware) |
| Met `log` | Ja (`matches`) | Ja (IP, poort, protocol) | Nee | Middel tot hoog bij druk verkeer |
| Met `log-input` | Ja (`matches`) | Ja (IP, poort, protocol) | Ja (inkomende interface en bron-MAC) | Hoog (pakketten gaan naar CPU) |
| Impliciete `deny any` | Nee | Nee | Nee | Minimaal |

> [!VERIFIEER] Op hardware-geaccelereerde Catalyst-switches (TCAM) worden pakketten die een ACL-regel met `log` raken naar de CPU gestuurd (process switching of punt-to-CPU). Instellingen voor log-snelheidsbeperking zoals `ip access-list log-update threshold` verschillen per IOS- en IOS XE-platform; gebruik `log` daarom spaarzaam op drukke productielinks.

## Logging gericht toepassen en tellers resetten

Reset voor een test eerst de bestaande tellers zodat je alleen nieuw testverkeer meet. Voeg onderaan een extended ACL een expliciete `deny ip any any log` toe om onverwacht geblokkeerd verkeer zichtbaar te maken.

```cisco change
! 1. Expliciete deny met logging toevoegen aan een bestaande named ACL
configure terminal
ip access-list extended LAN_TO_SERVER
 990 deny ip any any log
 end

! 2. Bestaande hit counters op nul zetten voor een schone meting
clear access-list counters LAN_TO_SERVER
```

Voer nu vanaf een testclient het verkeer uit (bijvoorbeeld HTTPS, SSH of ping) en controleer zowel de hit counters als de logbuffer:

```cisco safe
show access-lists LAN_TO_SERVER
show logging | include IPACCESSLOG
```

Verwijder tijdelijke `log`-trefwoorden op drukke `permit`-regels direct weer zodra de foutanalyse klaar is.

## Voorbeeld

```text output
RTR-EDGE-01# show access-lists LAN_TO_SERVER
Extended IP access list LAN_TO_SERVER
    10 permit tcp 10.10.20.0 0.0.0.255 host 10.10.50.10 eq 443 (1420 matches)
    20 permit tcp 10.10.20.0 0.0.0.255 host 10.10.50.10 eq 22 (85 matches)
    30 permit icmp 10.10.20.0 0.0.0.255 host 10.10.50.10 echo (12 matches)
    990 deny ip any any log (18 matches)

RTR-EDGE-01# show logging | include IPACCESSLOG
*Dec  6 14:22:11.402: %SEC-6-IPACCESSLOGP: list LAN_TO_SERVER denied tcp 10.10.20.44(51982) -> 10.10.50.10(8080), 1 packet
*Dec  6 14:22:16.410: %SEC-6-IPACCESSLOGP: list LAN_TO_SERVER denied tcp 10.10.20.44(51982) -> 10.10.50.10(8080), 5 packets
```

Uit de output blijkt direct dat verkeer naar poort 443 werkt (`1420 matches`), maar dat client `10.10.20.44` verbinding probeert te maken met poort `8080` op `10.10.50.10`, wat wordt tegengehouden door regel `990`.

## Veelvoorkomende fouten

- **`log` op een brede `permit`-regel laten staan:** Bij hoog verkeersvolume veroorzaakt dit duizenden syslog-berichten en een stijgende CPU-belasting.
- **Verkeerde ACL-richting controleren:** Als de ACL op `out` staat terwijl je verkeer verwacht op `in` (of op een andere interface), blijven de tellers op nul staan.
- **Vergeten tellers te resetten:** Oude matches van eerdere dagen wekken de indruk dat een regel nu geraakt wordt, terwijl nieuw verkeer een andere regel raakt.
- **Verwachten dat elk pakket apart wordt gelogd:** Cisco IOS groepeert opeenvolgende identieke matches in een samenvattende logregel (bijvoorbeeld `5 packets`) om log-flooding te beperken.

## Controle achteraf

```cisco safe
show access-lists LAN_TO_SERVER
show ip interface GigabitEthernet0/1 | include access list
show logging | include IPACCESSLOG
```

Controleer of de juiste ACL in de juiste richting aan de interface gekoppeld is, of alleen de beoogde regel oploopt tijdens de test en of tijdelijke debug-logging na afloop is opgeruimd.

---
id: cisco-ios-copp-control-plane-policing-concept
title: Control Plane Policing (CoPP) concept en werking in Cisco IOS
category: cisco
subcategory: Beveiliging
description: Uitleg van het concept Control Plane Policing (CoPP) op Cisco IOS-routers en switches om de CPU te beschermen tegen overbelasting en DoS-verkeer.
kind: concept
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, Security, QoS, Control Plane]
tags: [copp, control-plane, policing, mqc, class-map, policy-map, cpu-bescherming, dos, punt-verkeer, management-plane, qos]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-acl-extended-regels-en-volgorde, cisco-ios-acl-logging-hit-counts-analyseren, cisco-switch-hardening, cisco-ios-ipv6-nd-inspection-ra-guard-switch]
status: practice
errorcodes: []
source: Cisco IOS / IOS XE Security & Switching Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je begrijpt het verschil tussen de data plane en de control plane van een Cisco-apparaat en weet hoe Control Plane Policing (CoPP) de CPU beschermt tegen pakketstromen die het beheer of de routering kunnen verstoren.

## Data plane versus control plane

Een router of Layer 3-switch verwerkt normaal transitverkeer via de **data plane** (CEF/ASIC-hardware), waardoor de CPU nauwelijks wordt belast. Verkeer dat bestemd is voor het apparaat zelf — zoals SSH, SNMP, OSPF, BGP, ARP, ICMP-echo naar een router-IP of pakketten met TTL=1 — gaat echter naar de **control plane** (de CPU).

Zonder bescherming kan een aanval of netwerkfout (zoals een ICMP-flood, poortscan op router-IP's of grote aantallen ARP-verzoeken) de CPU op 100% brengen. Gevolg: routing-neighbors vallen weg en je kunt niet meer via SSH inloggen. **CoPP** past QoS-policing toe op een virtuele `control-plane`-interface om verkeer richting de CPU per categorie te begrenzen.

| CoPP-verkeersklasse | Voorbeelden van verkeer | Gewenste behandeling |
| :--- | :--- | :--- |
| Kritiek routingverkeer | OSPF, BGP, EIGRP, HSRP/VRRP | Ruime bandbreedte, prioriteit, niet snel droppen |
| Beheerverkeer | SSH, SNMP, Syslog, NTP vanaf beheernetwerk | Begrensd op normale beheerpieken, alleen bekende bron-IP's |
| Monitoring en diagnostiek | ICMP ping en traceroute naar router-IP | Strikt begrenzen (rate-limit) tegen floods |
| Overig / ongewenst (`class-default`) | Onbekend verkeer naar router-IP's | Laag plafond of droppen na baseline-meting |

## Opbouw van CoPP met MQC

CoPP gebruikt de standaard Modular QoS CLI (MQC) in vier stappen:

1. Definieer **extended ACL's** die het verkeer per categorie herkennen.
2. Koppel elke ACL aan een **`class-map`**.
3. Stel in een **`policy-map`** per klasse een limiet in met `police`.
4. Pas de policy-map toe onder **`control-plane`** met `service-policy input`.

> [!VERIFIEER] De exacte CoPP-mogelijkheden verschillen sterk per platform. Klassieke IOS-routers gebruiken vaak `police <bps>` met MQC, terwijl Catalyst 9000-switches (IOS XE) standaard werken met ingebouwde hardware-CoPP-profielen (`system-cpp-policy`) in pakketten per seconde (`pps`). Test een nieuwe policy eerst in monitoring-modus (`exceed-action transmit`) voordat je `drop` activeert.

```cisco admin
configure terminal
! 1. ACL's voor categorieen richting de CPU
ip access-list extended COPP_MGMT
 permit tcp 10.99.0.0 0.0.0.255 any eq 22
ip access-list extended COPP_ICMP
 permit icmp any any

! 2. Class-maps koppelen
class-map match-all CM_MGMT
 match access-group name COPP_MGMT
class-map match-all CM_ICMP
 match access-group name COPP_ICMP

! 3. Policy-map met policing per klasse
policy-map PM_COPP
 class CM_MGMT
  police 512000 16000 conform-action transmit exceed-action drop
 class CM_ICMP
  police 64000 8000 conform-action transmit exceed-action drop
 class class-default
  police 128000 8000 conform-action transmit exceed-action transmit

! 4. Toepassen op de control plane
control-plane
 service-policy input PM_COPP
 end
```

## Voorbeeld

```text output
RTR-CORE-01# show policy-map control-plane
 Control Plane

  Service-policy input: PM_COPP

    Class-map: CM_MGMT (match-all)
      312 packets, 34890 bytes
      Match: access-group name COPP_MGMT
      police:
          cir 512000 bps, bc 16000 bytes
        conformed 312 packets, 34890 bytes; actions: transmit
        exceeded 0 packets, 0 bytes; actions: drop

    Class-map: CM_ICMP (match-all)
      4820 packets, 512400 bytes
      Match: access-group name COPP_ICMP
      police:
          cir 64000 bps, bc 8000 bytes
        conformed 980 packets, 96040 bytes; actions: transmit
        exceeded 3840 packets, 416360 bytes; actions: drop
```

In deze uitvoer is te zien dat normaal SSH-beheer (`CM_MGMT`) volledig wordt doorgelaten (`exceeded 0 packets`), terwijl een piek aan ICMP-verkeer (`CM_ICMP`) netjes wordt afgekapt op 64 kbps (`exceeded 3840 packets`) zonder de CPU te verstoren.

## Veelvoorkomende fouten

- **Direct `exceed-action drop` op `class-default` zetten:** Als je een essentieel protocol (zoals OSPF, BGP of DHCP-relay) bent vergeten in een aparte klasse, dropt CoPP legitiem netwerkverkeer. Begin daarom met `exceed-action transmit` om een baseline te meten.
- **Jezelf buitensluiten van SSH:** Wanneer beheerverkeer geen eigen klasse krijgt of een te krappe limiet heeft, verbreekt je eigen SSH-sessie tijdens een aanval of configuratiefout.
- **Data-plane QoS verwarren met CoPP:** Een `service-policy` op `GigabitEthernet0/0` reguleert doorgaand verkeer, niet het verkeer richting de CPU; CoPP hoort altijd onder `control-plane`.
- **Geen retourverkeer of fragmenten meerekenen:** Te strikte ACL's in CoPP kunnen legitieme antwoorden van NTP, DNS of TACACS+/RADIUS blokkeren.

## Controle achteraf

```cisco safe
show policy-map control-plane
show processes cpu sorted
show running-config | section control-plane
```

Controleer of de `exceeded`-tellers voor kritieke klassen (routing en beheer) op nul blijven, of `show processes cpu sorted` stabiele waarden toont en of alle routing-neighbors actief blijven.

---
id: cisco-ios-tftp-scp-config-backup-automatiseren
title: Automatische configuratieback-ups met TFTP, SCP en Archive in Cisco IOS
category: cisco
subcategory: Beheer
description: Handleiding voor het automatisch back-uppen van Cisco IOS-configuraties met het archive-commando, Kron en een veilige vergelijking tussen TFTP en SCP.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, Beheer, Security, Automation]
tags: [backup, archive, scp, tftp, kron, write-memory, configuratiebeheer, automatisering, ssh, copy-running-config, disaster-recovery]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [cisco-configuratie-opslaan-back-uppen, cisco-switch-hardening, cisco-ios-acl-logging-hit-counts-analyseren, cisco-ios-copp-control-plane-policing-concept]
status: practice
errorcodes: []
source: Cisco IOS / IOS XE Security & Switching Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert hoe je configuratieback-ups van Cisco IOS-routers en switches automatiseert met het `archive`-commando, zodat elke opgeslagen wijziging en periodieke kopie veilig naar een centrale server wordt weggeschreven.

## TFTP versus SCP voor configuratieback-ups

Handmatig `copy running-config tftp:` uitvoeren wordt in de praktijk vaak vergeten na een spoedwijziging. Bovendien verstuurt TFTP alle gegevens onversleuteld over het netwerk, inclusief wachtwoordhashes, SNMP-communitystrings en pre-shared keys. Kies in productie daarom bij voorkeur voor SCP (Secure Copy via SSH).

| Kenmerk | TFTP | SCP (Secure Copy) |
| :--- | :--- | :--- |
| Transport en poort | UDP poort 69 | TCP poort 22 (SSH) |
| Versleuteling | Geen (platte tekst) | Volledig versleuteld via SSH |
| Authenticatie | Geen gebruikersnaam/wachtwoord | Gebruikersnaam en wachtwoord (of SSH-key) |
| Betrouwbaarheid | Beperkt (UDP, eenvoudige foutcontrole) | Hoog (TCP-verbinding) |
| Geschiktheid | Alleen geisoleerde test- of labomgevingen | Aanbevolen voor productienetwerken |

> [!VERIFIEER] Voor SCP is een Cisco IOS/IOS XE-image met crypto-ondersteuning (`k9`) vereist. Let er daarnaast op dat inloggegevens in `archive path scp://gebruiker:wachtwoord@...` standaard leesbaar in de configuratie staan tenzij je Type-6-versleuteling (`key config-key password-encrypt` en `password encryption aes`) inschakelt of een pull-based back-uptool (zoals Oxidized/RANCID) vanaf een beheerserver gebruikt.

## Automatische back-up instellen met `archive`

Met `archive` maak je zowel **bij elke `write memory`** als **periodiek** (met `time-period` in minuten) automatisch een back-up. De variabelen `$h` (hostnaam) en `$t` (tijdstempel) zorgen voor unieke bestandsnamen.

```cisco admin
! Voorbeeld 1: Automatische back-up via SCP (productie)
configure terminal
ip ssh source-interface Vlan99
archive
 path scp://backupuser:SterkWachtwoord@10.99.0.50/backups/$h-$t
 write-memory
 time-period 1440
 exit
end
```

```cisco change
! Voorbeeld 2: Automatische back-up via TFTP (alleen in geisoleerd lab)
configure terminal
ip tftp source-interface Vlan99
archive
 path tftp://10.99.0.50/$h-$t
 write-memory
 time-period 1440
 exit
end
```

Test de automatische archivering direct door de configuratie op te slaan met `write memory` of handmatig een momentopname te starten met `archive config`:

```cisco change
write memory
archive config
```

## Voorbeeld

```text output
SW-DIST-01# show archive
The maximum archive configurations allowed is 10.
There are currently 3 archive configurations saved.
The next archive file will be named scp://backupuser:***@10.99.0.50/backups/SW-DIST-01-<timestamp>-3
 Archive #  Name
   1        scp://backupuser:***@10.99.0.50/backups/SW-DIST-01-Dec-06-08-00-01.112-0
   2        scp://backupuser:***@10.99.0.50/backups/SW-DIST-01-Dec-06-11-15-42.408-1
   3        scp://backupuser:***@10.99.0.50/backups/SW-DIST-01-Dec-06-14-30-05.910-2 <- Most Recent
   4
```

Uit de uitvoer blijkt dat de switch automatisch bestanden met hostnaam, tijdstempel en volgnummer naar de SCP-server heeft geschreven en dat archiefnummer `3` de meest recente kopie is.

## Veelvoorkomende fouten

- **TFTP gebruiken over een onbeveiligd netwerk:** Iedereen die verkeer kan afluisteren leest de volledige switch- of routerconfiguratie mee.
- **Broninterface of routing vergeten:** Zonder `ip ssh source-interface` of `ip tftp source-interface` stuurt de switch het verkeer mogelijk vanaf een verkeerde interface die door een firewall of ACL wordt geblokkeerd.
- **Schrijfrechten op de server ontbreken:** De SCP-gebruiker (of TFTP-daemon) moet rechten hebben om nieuwe bestanden in de doelmap aan te maken; anders mislukt `archive config` stil of met een toegangsweigering.
- **Tijd niet gesynchroniseerd (NTP):** Zonder NTP kloppen de tijdstempels (`$t`) in de bestandsnamen niet, waardoor je bij een herstelactie moeilijk de laatste juiste versie herkent.

## Controle achteraf

```cisco safe
show archive
show running-config | section archive
show clock
```

Controleer op de back-upserver of het aangemaakte bestand daadwerkelijk aanwezig en niet leeg is (0 bytes), en verifieer of een nieuwe `write memory` direct een verhoogd archiefnummer oplevert.
