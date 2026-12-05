---
id: cisco-show-vlan-trunk-status
title: Cisco switch: VLAN- en trunkstatus lezen (show vlan brief en show interfaces trunk)
category: cisco
subcategory: VLAN
description: Hoe je op een Cisco IOS-switch de actieve VLAN's, poorttoewijzingen en 802.1Q-trunks controleert en de uitvoer van show vlan brief, show interfaces trunk en show interfaces switchport interpreteert.
kind: command
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: Basisopdrachten gelden voor vrijwel alle IOS- en IOS XE-versies; exacte kolombreedte kan per model verschillen
difficulty: beginner
tech: [Cisco IOS, VLAN, 802.1Q]
tags: [cisco, show vlan brief, show vlan id, show interfaces trunk, show interfaces switchport, show interfaces status, vlan controleren, trunk controleren, allowed vlans, native vlan, active, suspended, access port, trunk port, 802.1q, troubleshooting]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-vlan-aanmaken-toewijzen, cisco-trunk-8021q-native-vlan, cisco-dtp-uitschakelen, cisco-show-commando-overzicht-switch, cisco-l2-troubleshooting-diagnosepad]
rights: Privileged EXEC (veel show-opdrachten werken ook in user EXEC, maar privileged EXEC geeft volledige uitvoer)
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na het aanmaken van VLAN's of het inrichten van een trunk moet je controleren of de switch daadwerkelijk doet wat je hebt geconfigureerd. Met `show vlan brief`, `show interfaces trunk` en `show interfaces <poort> switchport` zie je in een oogopslag welke access-poorten bij welk VLAN horen, welke poorten als trunk werken en welke VLAN's daadwerkelijk over een trunk worden doorgelaten.

## Belangrijkste commando's

```cisco safe
show vlan brief
show vlan id 10
show interfaces trunk
show interfaces GigabitEthernet0/24 switchport
show interfaces status
```

| Commando | Wat zie je? | Wanneer gebruiken? |
|---|---|---|
| `show vlan brief` | Alle VLAN's, hun naam, status en toegewezen access-poorten | Snelle controle of VLAN's bestaan en access-poorten goed staan |
| `show vlan id <nr>` | Details van een specifiek VLAN, inclusief poorten en MTU | Gericht controleren van een enkel VLAN op een drukke switch |
| `show interfaces trunk` | Alle actieve trunks, encapsulation, native VLAN en toegestane/actieve VLAN's | Controleren of een uplink een trunk is en of alle benodigde VLAN's erover mogen |
| `show interfaces <int> switchport` | Volledige laag-2-instellingen van een enkele poort (administratief en operationeel) | Onderzoeken waarom een poort geen trunk wordt of welk voice/access VLAN actief is |
| `show interfaces status` | Overzicht van elke poort: naam, linkstatus, VLAN (of `trunk`), duplex en snelheid | Eerste overzicht van de hele switch |

## Voorbeelduitvoer: show vlan brief

```cisco output
SW-ACC-01# show vlan brief

VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Gi0/13, Gi0/14, Gi0/15, Gi0/16
10   GEBRUIKERS                       active    Gi0/1, Gi0/2, Gi0/3, Gi0/4
20   VOIP                             active    Gi0/1, Gi0/2, Gi0/3, Gi0/4
30   SERVERS                          active    Gi0/9, Gi0/10
99   BEHEER                           active    Gi0/12
999  ONGEBRUIKT                       active    Gi0/5, Gi0/6, Gi0/7, Gi0/8
1002 fddi-default                     act/unsup
1003 token-ring-default               act/unsup
1004 fddinet-default                  act/unsup
1005 trnet-default                    act/unsup
```

Let op de volgende punten in deze uitvoer:

- **Trunk-poorten ontbreken bewust:** Poort `Gi0/24` staat hier niet tussen omdat het een trunk-poort is. Zie je een poort niet terug in `show vlan brief`, controleer dan `show interfaces trunk`.
- **Dezelfde poort bij twee VLAN's:** `Gi0/1` t/m `Gi0/4` staan zowel bij VLAN 10 als bij VLAN 20 omdat VLAN 20 als voice VLAN op die poorten is geconfigureerd.
- **Status:** `active` betekent dat het VLAN werkt. Zie je `suspended` of `act/lshut`, dan is het VLAN uitgeschakeld en laat de switch geen verkeer in dat VLAN door.
- **VLAN 1002-1005:** Dit zijn verouderde standaard-VLAN's die altijd aanwezig zijn en niet verwijderd kunnen worden.

## Voorbeelduitvoer: show interfaces trunk

```cisco output
SW-ACC-01# show interfaces trunk

Port        Mode             Encapsulation  Status        Native vlan
Gi0/24      on               802.1q         trunking      998

Port        Vlans allowed on trunk
Gi0/24      10,20,30,99

Port        Vlans allowed and active in management domain
Gi0/24      10,20,30,99

Port        Vlans in spanning tree forwarding state and not pruned
Gi0/24      10,20,30,99
```

De uitvoer van `show interfaces trunk` bestaat uit vier blokken die van boven naar beneden steeds specifieker worden:

1. **Trunk-samenvatting:**
   - `Mode`: `on` betekent handmatig vastgezet met `switchport mode trunk`. Zie je `auto` of `desirable`, dan is DTP nog actief.
   - `Encapsulation`: moet `802.1q` zijn (of `n-802.1q` als dit via DTP is onderhandeld).
   - `Status`: `trunking` betekent dat de link actief als trunk werkt.
   - `Native vlan`: het VLAN waarvan frames zonder tag over de trunk gaan. Moet aan beide kanten van de link gelijk zijn.
2. **Vlans allowed on trunk:** De VLAN's die volgens `switchport trunk allowed vlan` op de poort zijn toegestaan (standaard `1-4094`).
3. **Vlans allowed and active in management domain:** De subset van toegestane VLAN's die ook echt bestaan in de lokale VLAN-database (`vlan.dat`) en de status `active` hebben.
4. **Vlans in spanning tree forwarding state and not pruned:** De VLAN's waarvoor daadwerkelijk verkeer over deze trunk loopt. Ontbreekt een VLAN alleen in dit laatste blok, dan blokkeert Spanning Tree de poort voor dat VLAN of is het VLAN via VTP pruning weggesnoeid.

## Voorbeelduitvoer: show interfaces switchport

Wanneer een poort niet doet wat je verwacht, geeft `show interfaces <int> switchport` het verschil tussen de geconfigureerde (`Administrative`) en de werkelijke (`Operational`) stand:

```cisco output
SW-ACC-01# show interfaces GigabitEthernet0/24 switchport
Name: Gi0/24
Switchport: Enabled
Administrative Mode: trunk
Operational Mode: trunk
Administrative Trunking Encapsulation: dot1q
Operational Trunking Encapsulation: dot1q
Negotiation of Trunking: Off
Access Mode VLAN: 1 (default)
Trunking Native Mode VLAN: 998 (NATIVE)
Voice VLAN: none
Trunking VLANs Enabled: 10,20,30,99
```

- `Negotiation of Trunking: Off` bevestigt dat `switchport nonegotiate` (DTP uit) actief is.
- Staat `Administrative Mode` op `dynamic auto` en `Operational Mode` op `static access`, dan is er geen trunk tot stand gekomen omdat de overkant ook op `dynamic auto` of `access` staat.

> [!TIP] Zie je bij `show interfaces trunk` helemaal geen uitvoer? Dan is er geen enkele actieve trunk-poort op de switch (of de trunk-poort is `down`/`notconnect`). Controleer dan eerst `show interfaces status`.

## Veelvoorkomende fouten

- **Verwachten dat een trunk-poort in `show vlan brief` staat:** Alleen access-poorten verschijnen in `show vlan brief`. Trunks controleer je altijd met `show interfaces trunk`.
- **VLAN wel in blok 2, maar niet in blok 3 van `show interfaces trunk`:** Het VLAN staat wel in `switchport trunk allowed vlan`, maar is op deze switch zelf nog niet aangemaakt met `vlan <nr>`.
- **Allowed VLAN overschreven zonder `add`:** Wie `switchport trunk allowed vlan 40` typt in plaats van `switchport trunk allowed vlan add 40`, verwijdert alle eerder toegestane VLAN's en verliest direct verbinding met de overige VLAN's.
- **Native VLAN mismatch:** Als kant A `Native vlan 1` toont en kant B `Native vlan 998`, verschijnen CDP- en STP-waarschuwingen en kan verkeer in het verkeerde VLAN terechtkomen.

## Controle achteraf

Voer op beide switches aan weerszijden van een trunk-link dezelfde controle uit en vergelijk `Native vlan` en de vierde lijst (`forwarding state`):

```cisco safe
show vlan brief
show interfaces trunk
show interfaces status
```

---
id: cisco-mac-adrestabel
title: Cisco MAC-adrestabel (CAM-tabel) bekijken en gebruiken bij troubleshooting
category: cisco
subcategory: Switching
description: Hoe een Cisco-switch MAC-adressen leert in de CAM-tabel, welke show-opdrachten je gebruikt om apparaten terug te vinden op een poort en hoe je problemen zoals MAC-flapping herkent.
kind: command
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: Op nieuwere IOS-versies is de opdracht show mac address-table; op oudere IOS-versies show mac-address-table
difficulty: beginner
tech: [Cisco IOS, Ethernet, Switching]
tags: [cisco, mac address-table, mac-address-table, cam tabel, mac-adrestabel, mac adres zoeken, dynamic, static, aging time, clear mac address-table, mac flapping, poort zoeken, layer 2, switching]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-show-commando-overzicht-switch, cisco-l2-troubleshooting-diagnosepad, arp-route-ip-neigh, cisco-show-vlan-trunk-status, cisco-switch-hardening]
rights: Privileged EXEC voor clear-opdrachten; show-opdrachten werken meestal ook in user EXEC
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Layer 2-switch beslist op basis van de MAC-adrestabel (ook wel CAM-tabel genoemd) via welke poort een Ethernet-frame wordt doorgestuurd. De switch leert automatisch het bron-MAC-adres van elk binnenkomend frame en koppelt dat aan de ontvangende poort en het VLAN. Voor beheerders is deze tabel een van de snelste manieren om te achterhalen op welke fysieke switchpoort een werkstation, printer of server is aangesloten.

## Hoe de MAC-adrestabel werkt

- **Learning:** Zodra een apparaat een frame verstuurt, noteert de switch het bron-MAC-adres, het VLAN en de inkomende poort als `DYNAMIC`.
- **Forwarding:** Staat het doel-MAC-adres in de tabel, dan stuurt de switch het frame alleen via die ene poort uit.
- **Flooding:** Is het doel-MAC-adres onbekend (of een broadcast `ffff.ffff.ffff`), dan stuurt de switch het frame uit op alle andere poorten in hetzelfde VLAN.
- **Aging:** Een dynamische regel verdwijnt automatisch na de aging-time (standaard **300 seconden** op Cisco IOS) als er geen nieuw verkeer vanaf dat MAC-adres binnenkomt.

## Belangrijkste commando's

```cisco safe
show mac address-table
show mac address-table dynamic
show mac address-table static
show mac address-table vlan 10
show mac address-table interface GigabitEthernet0/1
show mac address-table address 0050.7966.6801
show mac address-table count
show mac address-table aging-time
```

> [!VERIFIEER] Op oudere Cisco IOS-versies (bijvoorbeeld oudere Catalyst 2950/2960-images) staat een koppelteken in de opdracht: `show mac-address-table`. Controleer met `show mac?` welke vorm jouw switch gebruikt.

Dynamische regels handmatig wissen (bijvoorbeeld tijdens een test; de switch leert ze direct opnieuw bij nieuw verkeer):

```cisco change admin
clear mac address-table dynamic
clear mac address-table dynamic interface GigabitEthernet0/1
clear mac address-table dynamic vlan 10
```

> [!LET OP] Het wissen van de hele dynamische MAC-adrestabel op een drukke productieswitch veroorzaakt tijdelijk extra flooding totdat alle adressen opnieuw zijn geleerd. Wis waar mogelijk gericht op een enkele poort of een enkel VLAN.

## Voorbeelduitvoer

```cisco output
SW-ACC-01# show mac address-table
          Mac Address Table
-------------------------------------------

Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
 All    0100.0ccc.cccc    STATIC      CPU
 All    0180.c200.0000    STATIC      CPU
  10    0050.7966.6801    DYNAMIC     Gi0/1
  10    0050.7966.6802    DYNAMIC     Gi0/2
  10    a4bb.6d12.3456    DYNAMIC     Gi0/24
  20    001b.d4aa.1122    DYNAMIC     Gi0/1
  99    c025.5c99.0001    DYNAMIC     Gi0/24
Total Mac Addresses for this criterion: 7
```

Betekenis van de kolommen en waarden:

| Kolom / waarde | Betekenis |
|---|---|
| `Vlan` | Het VLAN waarin het MAC-adres is geleerd. `All` geldt voor interne controleprotocollen. |
| `Mac Address` | Altijd in Cisco-notatie met drie groepen van vier hexadecimale tekens, gescheiden door punten (`xxxx.xxxx.xxxx`). |
| `Type: DYNAMIC` | Automatisch geleerd uit binnenkomend verkeer; vervalt na de aging-time. |
| `Type: STATIC` | Handmatig geconfigureerd, vastgezet via Port Security (`sticky`) of een vast systeemadres van de switch zelf. |
| `Ports: CPU` | Verkeer bestemd voor de switch zelf (bijvoorbeeld CDP, STP of het eigen beheer-IP). |
| `Ports: Gi0/24` | Zie je veel MAC-adressen op een enkele poort, dan is dat vrijwel altijd een trunk/uplink naar een andere switch, een access point of een virtualisatiehost. |

## Praktisch: van IP-adres naar fysieke switchpoort

Een veelvoorkomende beheervraag is: *"Op welke poort zit het apparaat met IP-adres `10.20.10.45`?"*

1. Zoek eerst het MAC-adres bij het IP-adres op de default gateway (router of Layer 3-switch) met `show ip arp 10.20.10.45`. Krijg je geen resultaat, ping het IP-adres dan eerst zodat de ARP-tabel wordt gevuld.
2. Zoek dat MAC-adres op de core-switch met `show mac address-table address <mac>`.
3. Wijst de gevonden poort naar een uplink (bijvoorbeeld een trunk naar een andere switch)? Gebruik `show cdp neighbors` of `show lldp neighbors` om te zien welke switch daarachter hangt, log daarop in en herhaal stap 2 tot je op een access-poort uitkomt.

## Veelvoorkomende fouten

- **Verkeerde MAC-notatie invoeren:** Windows toont `00-50-79-66-68-01` en Linux `00:50:79:66:68:01`, maar Cisco IOS verwacht `0050.7966.6801`. Zonder omzetting krijg je `% Invalid input detected`.
- **Geen MAC-adres zichtbaar op een aangesloten poort:** Als een apparaat al langer dan 300 seconden geen verkeer heeft gestuurd, is de regel verlopen. Laat het apparaat verkeer genereren (of ping vanaf de gateway) en kijk opnieuw.
- **MAC-flapping:** Verschijnt een melding als `%SW_MATM-4-MACFLAP_NOTIF: Host ... in vlan 10 is flapping between port Gi0/1 and port Gi0/24`, dan komt hetzelfde MAC-adres via twee poorten binnen. Dit wijst bijna altijd op een Layer 2-loop of een verkeerd geconfigureerde bundel/VM-netwerkkaart.
- **Verwarring tussen ARP-tabel en MAC-tabel:** Een Layer 2-switch kent alleen MAC-adressen (behalve in zijn eigen beheer-VLAN). Voor de koppeling tussen IP en MAC moet je altijd op een Layer 3-apparaat (router of L3-switch) kijken.

## Controle achteraf

```cisco safe
show mac address-table interface GigabitEthernet0/1
show mac address-table count
```

---
id: cisco-show-spanning-tree-lezen
title: Cisco Spanning Tree (STP/RSTP) lezen met show spanning-tree
category: cisco
subcategory: Spanning Tree
description: Hoe je de uitvoer van show spanning-tree op een Cisco-switch leest: root bridge herkennen, bridge priority en Extended System ID, poortrollen (Root, Designated, Alternate) en poortstatussen (FWD, BLK).
kind: command
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: Voorbeelden gebaseerd op PVST+ en Rapid-PVST+ (standaard op Catalyst-switches)
difficulty: gemiddeld
tech: [Cisco IOS, STP, RSTP]
tags: [cisco, spanning tree, stp, rstp, rapid-pvst, pvst, show spanning-tree, root bridge, bridge id, priority, root port, designated port, alternate port, forwarding, blocking, portfast, bpdu guard, layer 2 loop]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-show-commando-overzicht-switch, cisco-l2-troubleshooting-diagnosepad, cisco-show-vlan-trunk-status, cisco-trunk-8021q-native-vlan, cisco-switch-hardening]
rights: Privileged EXEC (basisuitvoer werkt vaak ook in user EXEC)
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
source: IEEE 802.1D en 802.1w (Spanning Tree Protocol en Rapid STP) | https://www.ieee802.org/1/ | general | niet live gecontroleerd (2026-12)
---

## Doel

Redundante bekabeling tussen switches voorkomt uitval als een kabel stukgaat, maar veroorzaakt zonder beveiliging direct een broadcast storm (Layer 2-loop). Spanning Tree Protocol (STP) en de snellere opvolger Rapid STP (RSTP, op Cisco meestal `rapid-pvst`) voorkomen loops door een logische boomstructuur te bouwen rond een gekozen **Root Bridge** en overbodige paden tijdelijk te blokkeren. Met `show spanning-tree` controleer je welke switch de root bridge is en welke poorten verkeer doorlaten of blokkeren.

## Belangrijkste commando's

```cisco safe
show spanning-tree
show spanning-tree vlan 10
show spanning-tree summary
show spanning-tree root
show spanning-tree blockedports
show spanning-tree interface GigabitEthernet0/1 detail
```

| Commando | Wat zie je? |
|---|---|
| `show spanning-tree vlan <id>` | Root ID, eigen Bridge ID en alle actieve poorten voor een specifiek VLAN |
| `show spanning-tree summary` | Welke STP-modus actief is (`pvst`, `rapid-pvst`, `mst`), en of PortFast/BPDU Guard standaard aan staan |
| `show spanning-tree root` | Per VLAN wie de root bridge is, wat de root cost is en via welke poort de root bereikbaar is |
| `show spanning-tree blockedports` | Compacte lijst van alle poorten die door STP worden geblokkeerd |

## Voorbeelduitvoer: show spanning-tree vlan 10

```cisco output
SW-ACC-01# show spanning-tree vlan 10

VLAN0010
  Spanning tree enabled protocol rstp
  Root ID    Priority    24586
             Address     001a.a100.0100
             Cost        4
             Port        24 (GigabitEthernet0/24)
             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec

  Bridge ID  Priority    32778  (priority 32768 sys-id-ext 10)
             Address     001b.b200.0200
             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec
             Aging Time  300 sec

Interface           Role Sts Cost      Prio.Nbr Type
------------------- ---- --- --------- -------- --------------------------------
Gi0/1               Desg FWD 19        128.1    P2p Edge
Gi0/23              Altn BLK 4         128.23   P2p
Gi0/24              Root FWD 4         128.24   P2p
```

## De uitvoer stap voor stap lezen

### 1. Protocol

`Spanning tree enabled protocol rstp` betekent dat **Rapid-PVST+** draait (snelle convergentie in seconden). Zie je `ieee`, dan draait het oudere PVST+ waarbij een poort 30 tot 50 seconden nodig kan hebben om naar `FWD` te gaan.

### 2. Root ID versus Bridge ID

- **Root ID** beschrijft de switch die voor dit VLAN de **Root Bridge** is (de laagste Bridge ID wint: eerst laagste Priority, bij gelijke Priority het laagste MAC-adres).
- **Bridge ID** beschrijft **deze switch zelf**.
- Is deze switch zelf de root bridge? Dan staat onder `Root ID` letterlijk de regel `This bridge is the root`, en zijn de MAC-adressen onder Root ID en Bridge ID identiek.
- **Extended System ID:** Cisco telt het VLAN-nummer op bij de basis-priority (die in stappen van 4096 gaat). Voor VLAN 10 is de standaardpriority dus `32768 + 10 = 32778`. De root bridge in het voorbeeld heeft basis-priority `24576 + 10 = 24586`.

### 3. Poortrollen (`Role`) en statussen (`Sts`)

| Role | Betekenis | Standaard status (`Sts`) |
|---|---|---|
| `Root` | De ene poort op een niet-root switch met het kortste (goedkoopste) pad naar de root bridge | `FWD` (Forwarding) |
| `Desg` | Designated Port: poort die verkeer richting dat segment doorstuurt (alle poorten op de root bridge zijn `Desg`) | `FWD` (Forwarding) |
| `Altn` | Alternate Port: redundant back-uppad naar de root bridge; wordt actief als de huidige Root Port uitvalt | `BLK` (Blocking/Discarding) |
| `Back` | Backup Port: redundant pad op hetzelfde gedeelde segment (komt zelden voor bij moderne switches) | `BLK` (Blocking/Discarding) |

Overige statussen die je tijdelijk kunt zien tijdens het opkomen van een link:
- `LIS` (Listening) en `LRN` (Learning): overgangsfases in klassiek STP/PVST+. In `LRN` leert de switch al MAC-adressen maar stuurt nog geen dataverkeer door.
- `BKN*` (Broken): duidt op een inconsistentie, bijvoorbeeld een `PVID_Inc` (native VLAN mismatch) of `TYPE_Inc`.

### 4. Cost, Prio.Nbr en Type

- **Cost:** Padkosten gebaseerd op linksnelheid (korte STP-methode: 10 Mbps = 100, 100 Mbps = 19, 1 Gbps = 4, 10 Gbps = 2). In het voorbeeld is `Gi0/1` een 100 Mbps-link (`19`) en zijn de uplinks `Gi0/23` en `Gi0/24` 1 Gbps-links (`4`).
- **Prio.Nbr:** Poortprioriteit (standaard `128`) plus intern poortnummer, gebruikt als tie-breaker bij gelijke padkosten.
- **Type:** `P2p` betekent full-duplex point-to-point link. Zie je `Edge` (zoals bij `Gi0/1`), dan staat **PortFast** actief en gaat de poort direct naar `FWD` zonder te wachten.

> [!VERIFIEER] Bij nieuwere IOS XE-switches of wanneer `spanning-tree pathcost method long` is ingeschakeld, worden 32-bits padkosten gebruikt (bijvoorbeeld `20000` voor 1 Gbps in plaats van `4`). Controleer de actieve methode met `show spanning-tree summary`.

## Veelvoorkomende fouten

- **Willekeurige oude switch wordt Root Bridge:** Als nergens een prioriteit is ingesteld, wint de switch met het laagste (vaak oudste) MAC-adres. Dat kan een access-switch in een uithoek van het gebouw zijn, waardoor al het verkeer omrijdt. Stel op de core-switch altijd bewust een lage priority in (bijvoorbeeld `spanning-tree vlan 10 root primary`).
- **Denken dat een `BLK`-poort defect is:** Een poort met `Altn BLK` op een dubbele uplink is juist gezond gedrag van Spanning Tree. Zodra de `Root`-poort uitvalt, neemt de `Altn`-poort het over.
- **DHCP-time-out op werkstations bij het opstarten:** Als op access-poorten geen PortFast aan staat en het netwerk op klassiek PVST+ draait, blijft de poort ~30 seconden in `LIS`/`LRN`. Windows-clients geven dan soms al op met een APIPA-adres (`169.254.x.x`).
- **Poort gaat `err-disabled` door BPDU Guard:** Ontvangt een PortFast-poort met BPDU Guard toch een BPDU (bijvoorbeeld omdat iemand een eigen switchje inplugt), dan schakelt de switch de poort uit om een loop te voorkomen.

## Controle achteraf

```cisco safe
show spanning-tree summary
show spanning-tree root
show spanning-tree blockedports
```

---
id: cisco-l2-troubleshooting-diagnosepad
title: Cisco Layer 2 troubleshooting: diagnosepad voor switchproblemen
category: cisco
subcategory: Troubleshooting
description: Gestructureerd diagnosepad van Laag 1 naar Laag 2 op een Cisco-switch wanneer een client geen verbinding heeft, geen IP-adres krijgt of packet loss ervaart.
kind: troubleshooting
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: Gebaseerd op standaard IOS-switchingcommando's; specifieke security-features kunnen per platform verschillen
difficulty: gemiddeld
tech: [Cisco IOS, Switching, Troubleshooting]
tags: [cisco, troubleshooting, diagnosepad, layer 2, geen verbinding, geen dhcp, err-disabled, notconnect, duplex mismatch, vlan fout, trunk fout, mac flapping, spanning tree, port security, dhcp snooping]
wp: [B1-K2-W2, P2-K1-W2]
related: [cisco-show-vlan-trunk-status, cisco-mac-adrestabel, cisco-show-spanning-tree-lezen, cisco-show-interfaces-foutteller, netwerk-geen-verbinding-troubleshooting, dhcp-probleem-169-254-diagnosepad]
rights: Privileged EXEC; voor herstelacties global/interface configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een werkstation, printer of server op een Cisco-switch geen netwerkverbinding heeft, een `169.254.x.x`-adres (APIPA) krijgt of zijn default gateway niet kan pingen, ligt de oorzaak vaak op Laag 1 (fysiek) of Laag 2 (switching). Met dit diagnosepad werk je systematisch van de fysieke poort omhoog naar VLAN's, trunks, MAC-tabel, Spanning Tree en poortbeveiliging, zonder te gokken.

## Diagnosepad (stap voor stap)

### Stap 1: Controleer de poortstatus (Laag 1)

```cisco safe
show interfaces status
show interfaces status err-disabled
show interfaces GigabitEthernet0/1
```

**Beslismoment:**
- **Status is `disabled` (`administratively down`):** De poort is handmatig uitgezet. Controleer of dit bewust is (ongebruikte poort). Zo niet, activeer met `no shutdown`.
- **Status is `err-disabled`:** Een beveiligingsmechanisme (zoals Port Security, BPDU Guard of loop detectie) heeft de poort uitgeschakeld. Kijk in `show interfaces status err-disabled` en `show logging` naar de oorzaak, los de oorzaak op en herstel daarna met `shutdown` gevolgd door `no shutdown`.
- **Status is `notconnect` (`down/down`):** Geen fysiek signaal. Controleer patchkabel, wandcontactdoos, patchpaneel, voeding/NIC van het eindapparaat of PoE-status (`show power inline` bij IP-telefoons/AP's).
- **Status is `connected` (`up/up`):** Laag 1 is op. Ga door naar stap 2.

### Stap 2: Controleer snelheid, duplex en fouttellers

```cisco safe
show interfaces counters errors
show interfaces GigabitEthernet0/1 | include duplex|errors|CRC|collisions
```

**Beslismoment:**
- **Oplopende `CRC`, `Input errors`, `Late collisions` of `a-half` duplex op een moderne gigabit/100M-link:** Duide op een defecte kabel of een duplex mismatch (een kant handmatig op `full`, andere kant op `auto`). Zet beide kanten op `auto` of beide kanten gelijk en test een andere patchkabel.
- **Geen oplopende fouten en normale snelheid/duplex:** Ga door naar stap 3.

### Stap 3: Controleer het VLAN van de access-poort

```cisco safe
show vlan brief
show interfaces GigabitEthernet0/1 switchport
```

**Beslismoment:**
- **Poort staat in het verkeerde VLAN (vaak nog VLAN 1 of het parking-VLAN):** Zet de poort in het juiste VLAN met `switchport access vlan <nr>`.
- **VLAN ontbreekt of heeft status `suspended` / `act/lshut`:** Maak het VLAN aan of activeer het opnieuw (`vlan <nr>` en `no shutdown`).
- **Poort staat operationeel op `trunk` terwijl er een pc op zit (of andersom):** Zet de poort expliciet op `switchport mode access` en `switchport nonegotiate`.
- **VLAN klopt en is `active`:** Ga door naar stap 4.

### Stap 4: Controleer de uplink / trunk naar de volgende switch of router

Als apparaten op dezelfde switch in hetzelfde VLAN elkaar wel bereiken, maar de default gateway of DHCP-server niet, ligt het probleem vrijwel zeker op de uplink.

```cisco safe
show interfaces trunk
show cdp neighbors
```

**Beslismoment:**
- **Uplink staat niet in `show interfaces trunk`:** De link is geen trunk (bijvoorbeeld door een verkeerde modus of DTP-mismatch). Controleer beide kanten van de link.
- **Het VLAN van de client staat niet in alle drie de VLAN-lijsten van `show interfaces trunk`:**
  - Ontbreekt in `allowed`: voeg toe met `switchport trunk allowed vlan add <nr>`.
  - Ontbreekt in `active in management domain`: het VLAN bestaat niet op deze switch.
  - Ontbreekt in `spanning tree forwarding`: ga direct naar stap 6.
- **Native VLAN verschilt tussen beide switches:** Zet `switchport trunk native vlan <nr>` aan beide kanten gelijk.
- **Trunk is volledig in orde:** Ga door naar stap 5.

### Stap 5: Controleer de MAC-adrestabel

```cisco safe
show mac address-table interface GigabitEthernet0/1
show mac address-table vlan 10
```

**Beslismoment:**
- **Geen enkel MAC-adres geleerd op `Gi0/1`:** Het eindapparaat verstuurt niets, de NIC staat uit, of een L2-beveiliging (stap 6) blokkeert alle frames.
- **Het MAC-adres van de client is wel zichtbaar op `Gi0/1`, maar niet op de core-switch/gateway:** Er is een onderbreking op het L2-pad tussen beide switches (hercontroleer stap 4 op alle tussenliggende switches).
- **MAC-adres verspringt steeds tussen poorten (`MACFLAP` in `show logging`):** Er is een Layer 2-loop of een verkeerd aangesloten apparaat.
- **MAC-adres van client én gateway zijn normaal zichtbaar:** Ga door naar stap 6 (of schakel over naar Laag 3-troubleshooting).

### Stap 6: Controleer Spanning Tree en Layer 2-beveiliging

```cisco safe
show spanning-tree vlan 10
show port-security interface GigabitEthernet0/1
show ip dhcp snooping
show logging | include ERR_DISABLE|SECURITY|SPANTREE|DHCP_SNOOPING
```

**Beslismoment:**
- **Poort staat in `BLK` (of `BKN*`):** Onderzoek waarom STP blokkeert (redundante link, onbedoelde switch aangesloten, of native VLAN mismatch).
- **Port Security `Violation Count` loopt op bij modus `protect` of `restrict`:** De poort blijft wel `up`, maar nieuw verkeer van het afwijkende MAC-adres wordt stilzwijgend weggegooid.
- **DHCP Snooping actief, maar client krijgt geen IP-adres:** Controleer of de uplink naar de DHCP-server als `ip dhcp snooping trust` is ingesteld. Zonder `trust` blokkeert de switch alle DHCP-antwoorden vanaf die uplink.

## Voorbeelduitvoer van een diagnose

```cisco output
SW-ACC-01# show interfaces status err-disabled

Port      Name               Status       Reason               Err-disabled Vlans
Gi0/3     werkplek-balie-03  err-disabled psecure-violation

SW-ACC-01# show logging | include Gi0/3
*Dec  1 09:14:22.104: %PM-4-ERR_DISABLE: psecure-violation error detected on Gi0/3, putting Gi0/3 in err-disable state
*Dec  1 09:14:22.108: %PORT_SECURITY-2-PSECURE_VIOLATION: Security violation occurred, caused by MAC address a4bb.6d99.8877 on port GigabitEthernet0/3.
```

In dit voorbeeld is direct duidelijk dat iemand een ander apparaat (of eigen switch) heeft ingeplugd op `Gi0/3`, waardoor Port Security de poort heeft uitgeschakeld.

## Veelvoorkomende fouten

- **Meteen op Laag 3 (IP/routing) zoeken terwijl de poort in het verkeerde VLAN zit:** Controleer altijd eerst `show interfaces status` en `show vlan brief`.
- **Alleen een poort resetten met `shutdown`/`no shutdown` zonder de oorzaak te lezen:** Bij een loop of een aangesloten hub slaat `err-disabled` meteen weer toe. Lees eerst `show logging`.
- **Vergeten beide kanten van een trunk te controleren:** Een VLAN toevoegen op de access-switch helpt niet als het op de core-switch nog uit de `allowed vlan`-lijst ontbreekt.

## Controle achteraf

Na het verhelpen van de oorzaak:

```cisco safe
show interfaces GigabitEthernet0/1 status
show mac address-table interface GigabitEthernet0/1
show spanning-tree interface GigabitEthernet0/1
```

Test daarna vanaf de client met een ping naar de default gateway en controleer of het juiste IP-adres via DHCP wordt verkregen.

---
id: cisco-vlan-ontwerp-voorbeeld
title: Cisco VLAN-ontwerp: compleet voorbeeld voor een klein kantoor
category: cisco
subcategory: VLAN
description: Praktisch voorbeeld van een VLAN- en poortontwerp voor een klein kantoor op een Cisco Catalyst-switch, inclusief subnetkoppeling, management-VLAN, native-VLAN, blackhole-VLAN en voorbeeldconfiguratie.
kind: template
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: Voorbeeld voor een 24-poorts Layer 2-access-switch met een uplink naar een router of Layer 3-core-switch
difficulty: gemiddeld
tech: [Cisco IOS, VLAN, 802.1Q]
tags: [cisco, vlan ontwerp, vlan voorbeeld, klein kantoor, mkb, subnetplan, management vlan, native vlan, blackhole vlan, voice vlan, gasten wifi, access switch, sjabloon, best practice]
wp: [B1-K1-W1, B1-K2-W1, P2-K1-W1]
related: [cisco-vlan-aanmaken-toewijzen, cisco-trunk-8021q-native-vlan, vlan-subnetplan-vlsm, ip-adresplan-sjabloon, cisco-layer3-switch-ip-routing-svi, cisco-unused-ports-beveiligen]
rights: Privileged EXEC en global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
source: RFC 1918 (Address Allocation for Private Internets) | https://datatracker.ietf.org/doc/html/rfc1918 | official | niet live gecontroleerd (2026-12)
---

## Doel

Een goed VLAN-ontwerp scheidt verschillende soorten netwerkverkeer (werkplekken, telefonie, servers, gasten en beheer) zodat broadcast-domeinen klein blijven en firewallregels of ACL's gericht kunnen worden toegepast. Dit artikel geeft een volledig, fictief maar realistisch voorbeeld voor een klein kantoor (ongeveer 20 werkplekken) en laat zien hoe het ontwerp direct wordt vertaald naar een Cisco IOS-configuratie.

## Ontwerpuitgangspunten

- **Eenduidige nummering:** Het VLAN-nummer komt terug in het derde octet van het IPv4-subnet (`10.20.<VLAN>.0/24`). Dat maakt troubleshooten en lezen van logs veel sneller.
- **Geen gebruikersverkeer in VLAN 1:** VLAN 1 wordt nooit gebruikt voor gebruikers, servers of beheer.
- **Apart Management-VLAN:** Switches en access points worden beheerd vanuit een apart beheer-VLAN (`99`) waar gewone werkplekken niet zomaar bij mogen.
- **Apart Native-VLAN en Blackhole-VLAN:** Voor 802.1Q-trunks gebruiken we een leeg native VLAN (`998`) en voor ongebruikte poorten een apart parkeer-VLAN (`999`) dat niet over trunks wordt doorgelaten.

## VLAN- en IP-overzicht (fictief kantoor)

| VLAN ID | Naam | Subnet | Default Gateway | Doel |
|---|---|---|---|---|
| `10` | `GEBRUIKERS` | `10.20.10.0/24` | `10.20.10.1` | Werkstations, laptops en kantoorprinters |
| `20` | `VOIP` | `10.20.20.0/24` | `10.20.20.1` | IP-telefoons (als voice VLAN op werkplekpoorten) |
| `30` | `SERVERS` | `10.20.30.0/24` | `10.20.30.1` | Lokale servers, NAS en virtualisatiehost |
| `40` | `GASTEN_WIFI` | `10.20.40.0/24` | `10.20.40.1` | Gescheiden gastnetwerk via Wi-Fi access points |
| `99` | `BEHEER` | `10.20.99.0/24` | `10.20.99.1` | SSH/SNMP-beheer van switches, router en AP's |
| `998` | `NATIVE` | Geen IP-subnet | Geen | Leeg native VLAN voor 802.1Q-trunks |
| `999` | `ONGEBRUIKT` | Geen IP-subnet | Geen | Parkeer-VLAN (blackhole) voor ongebruikte poorten |

## Poortplan voor access-switch SW-ACC-01 (24 poorten)

| Poorten | Modus | VLAN('s) | Bestemming |
|---|---|---|---|
| `Gi0/1 - 12` | Access + Voice | Access `10`, Voice `20` | Werkplekken (pc achter IP-telefoon) |
| `Gi0/13 - 14` | Access | Access `30` | Lokale servers / NAS |
| `Gi0/15 - 16` | Trunk | Native `99`, Allowed `10,40,99` | Wi-Fi access points (beheer untagged in 99, SSID's in 10 en 40) |
| `Gi0/17 - 22` | Access (shutdown) | Access `999` | Ongebruikte poorten (beveiligd) |
| `Gi0/23 - 24` | Trunk | Native `998`, Allowed `10,20,30,40,99` | Uplinks naar core-switch / router |

> [!INFO] Bij sommige Wi-Fi access points verwacht het AP zijn eigen beheer-IP untagged (als native VLAN op de AP-poort) en de draadloze SSID's getagd. Pas het native VLAN op `Gi0/15-16` aan op wat de AP-fabrikant voorschrijft.

## Voorbeeldconfiguratie (SW-ACC-01)

```cisco change admin
configure terminal
hostname SW-ACC-01

vlan 10
 name GEBRUIKERS
vlan 20
 name VOIP
vlan 30
 name SERVERS
vlan 40
 name GASTEN_WIFI
vlan 99
 name BEHEER
vlan 998
 name NATIVE
vlan 999
 name ONGEBRUIKT
exit

interface Vlan99
 description Beheer-SVI SW-ACC-01
 ip address 10.20.99.11 255.255.255.0
 no shutdown
exit
ip default-gateway 10.20.99.1

interface range GigabitEthernet0/1 - 12
 description Werkplek (Data + VoIP)
 switchport mode access
 switchport access vlan 10
 switchport voice vlan 20
 switchport nonegotiate
 spanning-tree portfast
 spanning-tree bpduguard enable
 no shutdown

interface range GigabitEthernet0/13 - 14
 description Serverpoort
 switchport mode access
 switchport access vlan 30
 switchport nonegotiate
 spanning-tree portfast
 spanning-tree bpduguard enable
 no shutdown

interface range GigabitEthernet0/15 - 16
 description Wi-Fi Access Point
 switchport mode trunk
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,40,99
 switchport nonegotiate
 no shutdown

interface range GigabitEthernet0/17 - 22
 description ONGEBRUIKT
 switchport mode access
 switchport access vlan 999
 switchport nonegotiate
 shutdown

interface range GigabitEthernet0/23 - 24
 description Uplink naar Core-Switch
 switchport mode trunk
 switchport trunk native vlan 998
 switchport trunk allowed vlan 10,20,30,40,99
 switchport nonegotiate
 no shutdown
end
copy running-config startup-config
```

> [!VERIFIEER] Op sommige oudere Catalyst-switches (zoals 3560/3750) moet je voor `switchport mode trunk` eerst `switchport trunk encapsulation dot1q` ingeven. Controleer met `switchport trunk ?`.

## Voorbeelduitvoer na inrichting

```cisco output
SW-ACC-01# show interfaces trunk

Port        Mode             Encapsulation  Status        Native vlan
Gi0/15      on               802.1q         trunking      99
Gi0/24      on               802.1q         trunking      998

Port        Vlans allowed on trunk
Gi0/15      10,40,99
Gi0/24      10,20,30,40,99
```

## Veelvoorkomende fouten

- **Native VLAN ook als gewoon data-VLAN gebruiken op uplinks:** Verkeer in het native VLAN gaat untagged over de trunk. Door een leeg native VLAN (`998`) te kiezen verklein je het risico op VLAN hopping.
- **Blackhole-VLAN (`999`) per ongeluk toestaan op trunks:** Laat VLAN `999` weg uit `switchport trunk allowed vlan` zodat een ongebruikte poort nooit met andere switches kan communiceren.
- **Vergeten de SVI-gateway (`ip default-gateway`) in te stellen op een Layer 2-switch:** Zonder `ip default-gateway 10.20.99.1` is de switch alleen bereikbaar vanuit VLAN 99 zelf en niet vanaf een beheerwerkplek in een ander subnet.
- **Geen `description` per poort of poortgroep:** Bij storingen over een half jaar is zonder beschrijving niet meer te zien welke poort naar het access point of de uplink gaat.

## Controle achteraf

```cisco safe
show vlan brief
show interfaces trunk
show ip interface brief
show interfaces status
```

---
id: cisco-cdp-lldp
title: Cisco CDP en LLDP: buurapparaten ontdekken en beveiligen
category: cisco
subcategory: Beheer
description: Hoe je met CDP en LLDP direct aangesloten netwerkapparaten ontdekt op een Cisco-switch, wat de verschillen tussen beide protocollen zijn en hoe je ze veilig uitschakelt op access-poorten.
kind: command
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: CDP staat op Cisco-switches meestal standaard aan; LLDP moet vaak eerst globaal worden ingeschakeld met lldp run
difficulty: beginner
tech: [Cisco IOS, CDP, LLDP]
tags: [cisco, cdp, lldp, show cdp neighbors, show lldp neighbors, discovery protocol, buurapparaten, topologie, netwerkkaart, voice vlan, beveiliging, no cdp enable, lldp run, 802.1ab]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-show-commando-overzicht-switch, cisco-switch-hardening, cisco-l2-troubleshooting-diagnosepad, cisco-netwerkdocumentatie-sjabloon, cisco-voice-vlan]
rights: Privileged EXEC voor configuratie; show-opdrachten werken meestal ook in user EXEC
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
source: IEEE 802.1AB (Link Layer Discovery Protocol - LLDP) | https://www.ieee802.org/1/ | general | niet live gecontroleerd (2026-12)
---

## Doel

**CDP** (Cisco Discovery Protocol) en **LLDP** (Link Layer Discovery Protocol) zijn Layer 2-protocollen waarmee netwerkapparaten periodiek gegevens over zichzelf uitzenden naar direct aangesloten buren: hostnaam, model, lokale en externe poort, softwareversie, native VLAN en beheer-IP. Dit is enorm handig bij het in kaart brengen van een netwerk of het opsporen van een uplink, maar vormt ook een informatielek als het op publieke of gebruikerspoorten aan blijft staan.

## CDP versus LLDP

| Eigenschap | CDP | LLDP |
|---|---|---|
| Standaard | Cisco-eigen (proprietary) | Open standaard (IEEE 802.1AB) |
| Werkt met | Voornamelijk Cisco-apparatuur (en sommige IP-telefoons/hypervisors) | Vrijwel alle merken (HP/Aruba, Juniper, Ubiquiti, Linux, VMware, IP-telefoons) |
| Standaardstatus op Cisco IOS | Meestal **ingeschakeld** | Meestal **uitgeschakeld** (`lldp run` nodig) |
| Standaard advertentie-interval | 60 seconden | 30 seconden |
| Standaard holdtime | 180 seconden | 120 seconden |
| Gebruik bij VoIP | Automatische toewijzing van Cisco voice VLAN | Via uitbreiding **LLDP-MED** voor niet-Cisco IP-telefoons |

## Buurapparaten bekijken

```cisco safe
show cdp
show cdp neighbors
show cdp neighbors detail
show cdp interface
show lldp
show lldp neighbors
show lldp neighbors detail
```

## CDP en LLDP in- en uitschakelen

LLDP globaal aanzetten (nodig om buren van andere fabrikanten te zien):

```cisco change admin
configure terminal
lldp run
end
```

CDP of LLDP uitschakelen op specifieke poorten (aanbevolen op access-poorten en WAN-poorten):

```cisco change admin
configure terminal
interface range GigabitEthernet0/1 - 12
 no cdp enable
 no lldp transmit
 no lldp receive
end
```

CDP volledig op de hele switch uitschakelen (alleen doen als geen enkele poort of IP-telefoon CDP nodig heeft):

```cisco change admin
configure terminal
no cdp run
end
```

## Voorbeelduitvoer: show cdp neighbors

```cisco output
SW-ACC-01# show cdp neighbors
Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge
                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone,
                  D - Remote, C - CVTA, M - Two-port Mac Relay

Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID
SW-CORE-01       Gig 0/24          154              S I   WS-C3560  Gig 0/1
AP-KANTOOR-01    Gig 0/15          142              T B   AIR-AP280 Gig 0
SEP001BD4AA1122  Gig 0/1           168              H P   IP Phone  Port 1
```

Wat je hier direct uit haalt:
- **Local Intrfce (`Gig 0/24`)** is de poort op **deze** switch.
- **Port ID (`Gig 0/1`)** is de poort op het **buurapparaat** (`SW-CORE-01`).
- **Capability:** `S` = Switch, `R` = Router, `P` = Phone, `T` = Trans Bridge (vaak een access point).

Met `show cdp neighbors detail` zie je daarnaast het **beheer-IP-adres**, de **IOS-versie** en het **native VLAN** van de buur:

```cisco output
SW-ACC-01# show cdp neighbors detail
-------------------------
Device ID: SW-CORE-01
Entry address(es):
  IP address: 10.20.99.2
Platform: cisco WS-C3560-24PS,  Capabilities: Switch IGMP
Interface: GigabitEthernet0/24,  Port ID (outgoing port): GigabitEthernet0/1
Holdtime : 149 sec

Version :
Cisco IOS Software, C3560 Software ...

advertisement version: 2
VTP Management Domain Name: ''
Native VLAN: 998
Duplex: full
```

## Beveiligingsadvies

Omdat CDP en LLDP onversleuteld op Laag 2 worden uitgezonden, kan iedereen met Wireshark op een werkplekpoort direct het switchmodel, de IOS-versie, het beheer-IP en het VLAN-ontwerp uitlezen.
- **Zet CDP en LLDP uit** op poorten naar eindgebruikers, gasten, onbeheerde ruimtes en externe/ISP-links (`no cdp enable`, `no lldp transmit`, `no lldp receive`).
- **Laat CDP of LLDP alleen aan** op uplinks tussen beheerde netwerkapparaten en op poorten waar IP-telefoons of access points het nodig hebben voor voice VLAN of PoE-onderhandeling.

## Veelvoorkomende fouten

- **`no cdp run` uitvoeren terwijl Cisco IP-telefoons aangesloten zijn:** Veel Cisco IP-telefoons gebruiken CDP om het voice VLAN en hun PoE-vermogen te onderhandelen. Schakel CDP liever per poort uit op poorten zonder telefoon.
- **Verwachten dat `show lldp neighbors` direct werkt:** In tegenstelling tot CDP staat LLDP op de meeste Cisco IOS-switches standaard uit. Schakel het eerst in met `lldp run`.
- **Verwarring tussen `Local Intrfce` en `Port ID`:** `Local Intrfce` is altijd de poort op de switch waarop je het commando typt; `Port ID` is de poort aan de overkant.

## Controle achteraf

```cisco safe
show cdp interface GigabitEthernet0/1
show cdp neighbors
show lldp neighbors
```

---
id: cisco-switch-hardening
title: Cisco switch hardening: basisbeveiliging van beheer en Layer 2
category: cisco
subcategory: Beveiliging
description: Praktische hardening-procedure voor een Cisco IOS-switch: sterke wachtwoorden, SSHv2 in plaats van Telnet, VTY-beperking, onnodige services uitschakelen en basis Layer 2-beveiliging (Port Security, BPDU Guard en DHCP Snooping).
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: Sommige cryptografische en L2-beveiligingsopties zijn afhankelijk van de IOS-versie en licentie (bijv. crypto-image voor SSH)
difficulty: gemiddeld
tech: [Cisco IOS, SSH, Security]
tags: [cisco, switch hardening, beveiliging, ssh, telnet uitschakelen, enable secret, service password-encryption, banner motd, exec-timeout, port security, bpdu guard, dhcp snooping, vty, access-class, login block-for]
wp: [B1-K2-W1, P2-K1-W1, P2-K2-W1]
related: [cisco-unused-ports-beveiligen, cisco-cdp-lldp, cisco-dtp-uitschakelen, cisco-ios-switch-basis, cisco-acl-vty-access-class, hardening-checklist-windows-linux]
rights: Privileged EXEC en global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een nieuwe of geresette Cisco-switch heeft nauwelijks beveiliging: er zijn geen wachtwoorden, onversleutelde protocollen kunnen openstaan en elke poort accepteert onbeperkt MAC-adressen en DHCP-servers. Met switch hardening verklein je het aanvalsoppervlak op zowel het **beheervlak** (wie mag inloggen) als het **datavlak** (wat mag er op een switchpoort gebeuren).

## Overzicht van hardening-lagen

| Laag | Doel | Belangrijkste maatregelen |
|---|---|---|
| Beheertoegang | Onbevoegde logins en meelezen voorkomen | `enable secret`, lokale accounts met `secret`, SSHv2, Telnet uit, `access-class` op VTY, `exec-timeout` |
| Onnodige services | Aanvalsoppervlak en informatielek verkleinen | HTTP/HTTPS-webbeheer uit, `no ip domain-lookup`, CDP/LLDP uit op access-poorten |
| Poortbeveiliging (L2) | Rogue devices, loops en spoofing blokkeren | Ongebruikte poorten `shutdown`, DTP uit, Port Security, BPDU Guard, DHCP Snooping |
| Logging en tijd | Incidenten achteraf kunnen terugvinden | NTP voor juiste tijdstempels, `service timestamps`, syslog |

## Stap 1: Wachtwoorden, gebruikers en loginbescherming

```cisco change admin
configure terminal
service password-encryption
enable secret SterkEnableWachtwoord!2026
username beheerder privilege 15 secret SterkBeheerWachtwoord!2026
security passwords min-length 10
login block-for 120 attempts 3 within 60
banner motd # Alleen geautoriseerd beheer. Alle toegang wordt gelogd. #
end
```

- Gebruik altijd `secret` en nooit `password` (`secret` gebruikt een hash, terwijl `password` met `service password-encryption` slechts zwakke type-7-obfuscatie krijgt).
- `login block-for 120 attempts 3 within 60` blokkeert nieuwe logins 120 seconden lang na 3 mislukte pogingen binnen 60 seconden.

> [!VERIFIEER] Op nieuwere IOS/IOS XE-versies kun je `algorithm-type scrypt secret` gebruiken voor sterkere wachtwoordhashes (type 9) in plaats van het standaard type 5 (MD5). Controleer met `username test algorithm-type ?` of jouw switch dit ondersteunt.

## Stap 2: SSHv2 instellen en Telnet uitschakelen

Voor SSH zijn een `hostname`, een `ip domain-name` en een RSA-sleutelpaar (minimaal 2048 bits) vereist:

```cisco change admin
configure terminal
hostname SW-ACC-01
ip domain-name kantoor.local
crypto key generate rsa modulus 2048
ip ssh version 2
ip ssh time-out 60
ip ssh authentication-retries 3

line console 0
 login local
 exec-timeout 5 0
 logging synchronous

line vty 0 15
 login local
 transport input ssh
 exec-timeout 5 0
 logging synchronous
end
```

> [!WAARSCHUWING] Test SSH altijd in een tweede terminalvenster voordat je jouw huidige sessie sluit. Als je nog geen lokaal gebruikersaccount hebt aangemaakt en wel `login local` aanzet, sluit je jezelf buiten.

Beperk VTY-toegang daarnaast met een ACL (`access-class`) zodat alleen het beheersubnet mag verbinden (zie het artikel over `access-class` op VTY).

## Stap 3: Onnodige services uitschakelen

```cisco change admin
configure terminal
no ip http server
no ip http secure-server
no ip domain-lookup
no service pad
end
```

- `no ip http server` en `no ip http secure-server` schakelen de ingebouwde webinterface uit (die vaak niet gebruikt wordt maar wel kwetsbaarheden kan bevatten).
- `no ip domain-lookup` voorkomt dat de switch bij een typefout in de CLI secondenlang een DNS-opzoeking probeert te doen.

## Stap 4: Basis Layer 2-beveiliging op access-poorten

Naast het uitschakelen van ongebruikte poorten en DTP (`switchport nonegotiate`), zijn **Port Security**, **BPDU Guard** en **DHCP Snooping** de drie kernmaatregelen op access-poorten:

```cisco change admin
configure terminal
interface range GigabitEthernet0/1 - 12
 switchport mode access
 switchport nonegotiate
 switchport port-security
 switchport port-security maximum 2
 switchport port-security violation restrict
 switchport port-security mac-address sticky
 spanning-tree portfast
 spanning-tree bpduguard enable
 no cdp enable
end
```

- `maximum 2` laat ruimte voor bijvoorbeeld 1 IP-telefoon en 1 werkstation op dezelfde poort (pas aan naar `1` als er alleen een pc op zit).
- `violation restrict` blokkeert extra MAC-adressen en logt de overtreding, zonder dat de poort direct `err-disabled` gaat (de standaardmodus `shutdown` zet de poort wel volledig uit).
- `spanning-tree bpduguard enable` schakelt een access-poort uit zodra iemand er een eigen switch op aansluit die BPDU's verstuurt.

Basisopzet voor **DHCP Snooping** (voorkomt malafide DHCP-servers op access-poorten):

```cisco change admin
configure terminal
ip dhcp snooping
ip dhcp snooping vlan 10,20,30,40
no ip dhcp snooping information option
interface GigabitEthernet0/24
 ip dhcp snooping trust
end
```

> [!VERIFIEER] Controleer voordat je `ip dhcp snooping` op een productieswitch aanzet of jouw IOS-versie en eventuele DHCP-relay (`ip helper-address`) goed samenwerken met `no ip dhcp snooping information option` (Optie 82). Test dit eerst op een enkel test-VLAN.

## Voorbeelduitvoer na controle

```cisco output
SW-ACC-01# show ip ssh
SSH Enabled - version 2.0
Authentication methods:publickey,keyboard-interactive,password
Authentication timeout: 60 secs; Authentication retries: 3
Minimum expected Diffie Hellman key size : 1024 bits

SW-ACC-01# show port-security
Secure Port  MaxSecureAddr  CurrentAddr  SecurityViolation  Security Action
                (Count)       (Count)          (Count)
---------------------------------------------------------------------------
      Gi0/1              2            1                  0         Restrict
      Gi0/2              2            2                  0         Restrict
---------------------------------------------------------------------------
Total Addresses in System (excluding one mac per port)     : 1
Max Addresses limit in System (excluding one mac per port) : 8192
```

## Veelvoorkomende fouten

- **DHCP Snooping aanzetten zonder `ip dhcp snooping trust` op de uplink:** Alle poorten zijn standaard `untrusted`. Zonder `trust` op de uplink naar de DHCP-server krijgt geen enkele client nog een IP-adres.
- **`enable password` gebruiken naast of in plaats van `enable secret`:** Verwijder een oud `enable password` met `no enable password`.
- **Vergeten de configuratie op te slaan:** Na het genereren van RSA-sleutels en aanpassen van VTY/Port Security altijd `copy running-config startup-config` uitvoeren.

## Controle achteraf

```cisco safe
show ip ssh
show running-config | section line vty
show port-security
show ip dhcp snooping
show spanning-tree summary
```

---
id: cisco-unused-ports-beveiligen
title: Ongebruikte switchpoorten beveiligen op Cisco IOS (shutdown en blackhole-VLAN)
category: cisco
subcategory: Beveiliging
description: Hoe je ongebruikte poorten op een Cisco-switch veilig afsluit met shutdown, een apart blackhole-VLAN, geforceerde access-modus en uitgeschakelde DTP, en hoe je een poort later weer in gebruik neemt.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: Geldt voor alle standaard Catalyst-switches met Cisco IOS en IOS XE
difficulty: beginner
tech: [Cisco IOS, VLAN, Security]
tags: [cisco, unused ports, ongebruikte poorten, shutdown, blackhole vlan, parking vlan, switchport nonegotiate, interface range, switch beveiligen, hardening, vlan 999, access port]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-switch-hardening, cisco-vlan-aanmaken-toewijzen, cisco-dtp-uitschakelen, cisco-vlan-ontwerp-voorbeeld, cisco-cdp-lldp]
rights: Privileged EXEC en global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een standaard Cisco-switch staan alle poorten administratief aan (`no shutdown`), zitten ze in `VLAN 1` en staat DTP (`dynamic auto` of `dynamic desirable`) actief. Als een ongebruikte wandcontactdoos in een vergaderruimte of gang nog op zo'n standaardpoort is gepatcht, kan iemand zomaar een laptop of eigen switch inpluggen en toegang krijgen tot het netwerk of zelfs een trunk onderhandelen. Door ongebruikte poorten volgens een vaste procedure te beveiligen voorkom je dat risico.

## De vier maatregelen voor ongebruikte poorten

1. **Administratief uitschakelen (`shutdown`):** De poort geeft geen link meer en laat geen enkel frame door.
2. **Parkeren in een apart blackhole-VLAN (bijvoorbeeld VLAN `999`):** Mocht iemand de poort later per ongeluk aanzetten met `no shutdown` zonder het VLAN aan te passen, dan komt het apparaat in een leeg VLAN zonder gateway, zonder DHCP en zonder routing terecht.
3. **Forceren als access-poort zonder DTP (`switchport mode access` en `switchport nonegotiate`):** Voorkomt dat de poort ooit een trunk kan worden.
4. **Duidelijke beschrijving (`description ONGEBRUIKT`):** In `show interfaces status` is direct te zien welke poorten bewust zijn afgesloten.

## Voor je begint

Controleer eerst welke poorten daadwerkelijk ongebruikt zijn, zodat je geen actieve werkplek, printer of uplink uitschakelt:

```cisco safe
show interfaces status
show interfaces counters
```

Let op: een poort met status `notconnect` kan bij een pc horen die nu uitstaat. Controleer bij twijfel het patchplan of de `description` voordat je poorten afsluit.

## Procedure: ongebruikte poorten beveiligen

In dit voorbeeld zijn `Gi0/17` t/m `Gi0/22` ongebruikt en gebruiken we VLAN `999` als blackhole-VLAN.

```cisco change admin
configure terminal
vlan 999
 name ONGEBRUIKT
exit

interface range GigabitEthernet0/17 - 22
 description ONGEBRUIKT
 switchport mode access
 switchport access vlan 999
 switchport nonegotiate
 no cdp enable
 shutdown
end
copy running-config startup-config
```

Zorg daarnaast dat VLAN `999` **niet** wordt doorgelaten over trunks naar andere switches (laat `999` weg uit `switchport trunk allowed vlan` op alle uplinks) en maak **geen** `interface Vlan999` (SVI) aan.

## Een geparkeerde poort later weer in gebruik nemen

Komt er een nieuwe werkplek op `Gi0/17`? Werk dan in deze volgorde (eerst VLAN instellen, als laatste `no shutdown`):

```cisco change admin
configure terminal
interface GigabitEthernet0/17
 description Werkplek-Kantoor-17
 switchport mode access
 switchport access vlan 10
 switchport nonegotiate
 spanning-tree portfast
 spanning-tree bpduguard enable
 no shutdown
end
copy running-config startup-config
```

## Voorbeelduitvoer

```cisco output
SW-ACC-01# show interfaces status

Port      Name               Status       Vlan       Duplex  Speed Type
Gi0/1     Werkplek-01        connected    10         a-full  a-1000 10/100/1000BaseTX
Gi0/17    ONGEBRUIKT         disabled     999        auto    auto   10/100/1000BaseTX
Gi0/18    ONGEBRUIKT         disabled     999        auto    auto   10/100/1000BaseTX
Gi0/19    ONGEBRUIKT         disabled     999        auto    auto   10/100/1000BaseTX
Gi0/20    ONGEBRUIKT         disabled     999        auto    auto   10/100/1000BaseTX
Gi0/21    ONGEBRUIKT         disabled     999        auto    auto   10/100/1000BaseTX
Gi0/22    ONGEBRUIKT         disabled     999        auto    auto   10/100/1000BaseTX
Gi0/24    Uplink-Core        connected    trunk      a-full  a-1000 10/100/1000BaseTX
```

In `show interfaces status` zie je nu direct dat `Gi0/17` t/m `Gi0/22` de status `disabled` hebben en in VLAN `999` staan.

## Veelvoorkomende fouten

- **Alleen `shutdown` gebruiken en de poort in VLAN 1 laten staan:** Als een collega de poort later met `no shutdown` aanzet zonder op het VLAN te letten, zit de poort direct in VLAN 1. Het blackhole-VLAN werkt als extra vangnet (*defense in depth*).
- **Een actieve uplink meenemen in `interface range`:** Controleer het poortbereik altijd dubbel (`show interfaces status`) voordat je `shutdown` typt, zeker wanneer je via SSH werkt.
- **Blackhole-VLAN toestaan op trunks:** Als een trunk nog op `allowed vlan all` (standaard) staat, reist verkeer uit VLAN `999` alsnog naar andere switches. Beperk `switchport trunk allowed vlan` altijd tot alleen de benodigde VLAN's.
- **Vergeten op te slaan:** Zonder `copy running-config startup-config` staan alle afgesloten poorten na een stroomstoring weer open.

## Controle achteraf

```cisco safe
show interfaces status | include disabled
show vlan id 999
show interfaces trunk
```
