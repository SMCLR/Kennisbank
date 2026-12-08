---
id: cisco-ios-qos-auto-qos-trust-dscp-switch
title: QoS op Cisco Catalyst met AutoQoS en DSCP-trust configureren
category: cisco
subcategory: QoS en PoE
description: Configureer Quality of Service op een Cisco Catalyst-switch met AutoQoS en trust-grenzen voor DSCP of CoS op uplinks en access-poorten.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, Cisco IOS XE, Switching, QoS]
tags: [qos, auto qos, mls qos, dscp, cos, trust boundary, voip, catalyst, cisco ios, queuing, prioritering, spraakverkeer]
wp: [B1-K2-W1, P2-K2-W1]
related: [qos-concept, cisco-ios-poe-power-inline-status-diagnose, cisco-show-commando-overzicht-switch, cisco-cli-modi-navigatie]
status: practice
errorcodes: []
source: Cisco Catalyst IOS / IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Quality of Service (QoS) en AutoQoS geef je tijdgevoelig verkeer zoals VoIP en videoconferenties voorrang op standaard dataverkeer wanneer een switchlink tijdelijk volloopt. Daarnaast stel je een duidelijke **trust boundary** in: je bepaalt op welke poorten de switch bestaande DSCP- of CoS-markeringen vertrouwt (zoals uplinks en erkende IP-telefoons) en op welke werkplekpoorten markeringen juist worden genegeerd of gereset naar Best Effort.

| Verkeerstype | DSCP-naam | DSCP-waarde | CoS (L2) | Typische behandeling op switch |
| --- | --- | --- | --- | --- |
| VoIP-spraak (RTP) | `EF` | `46` | `5` | Priority Queue (lage vertraging en jitter) |
| VoIP-signalering (SIP/SCCP) | `CS3` / `AF31` | `24` / `26` | `3` | Gegarandeerde bandbreedte |
| Interactieve video | `AF41` | `34` | `4` | Hoge prioriteit met ruimere queue |
| Netwerkbeheer (SSH/SNMP) | `CS2` | `16` | `2` | Lichte bescherming bij congestie |
| Standaard werkplekdata | `BE` (default) | `0` | `0` | Best Effort (geen voorrang) |

Controleer eerst of QoS of AutoQoS al actief is op de switch en op de relevante poorten.

```cisco safe
show auto qos
show mls qos
show mls qos interface GigabitEthernet1/0/1
show policy-map interface GigabitEthernet1/0/1
```

Configureer vervolgens AutoQoS op een access-poort voor een Cisco IP-telefoon (waarbij pc-verkeer achter de telefoon naar CoS/DSCP 0 wordt gezet) en vertrouw DSCP op de uplink naar de distributieswitch.

```cisco change
configure terminal
! Access-poort met Cisco IP-telefoon en aangesloten pc
interface GigabitEthernet1/0/1
 auto qos voip cisco-phone
 exit
! Uplink naar distributie- of coreswitch: bestaande DSCP-markeringen behouden
interface GigabitEthernet1/0/48
 auto qos trust dscp
 end
write memory
```

Op oudere Catalyst-switches met klassieke MLS QoS (zonder MQC-AutoQoS) schakel je QoS eerst globaal in en zet je de trust-instelling expliciet per poort.

```cisco change
configure terminal
mls qos
interface GigabitEthernet0/1
 mls qos trust device cisco-phone
 mls qos trust cos
 exit
interface GigabitEthernet0/24
 mls qos trust dscp
 end
write memory
```

> [!VERIFIEER]
> Op oudere IOS-modellen (zoals Catalyst 2960, 3560 en 3750) werkt QoS met `mls qos` en `show mls qos`. Op nieuwere Catalyst IOS XE-switches (zoals 3650, 3850, 9200 en 9300) is `mls qos` vervangen door MQC-beleid via `auto qos voip` / `auto qos trust dscp` en controleer je de werking met `show policy-map interface`.

## Voorbeeld

Uitvoer van een gecontroleerde uplinkpoort op een klassieke Catalyst-switch na het instellen van DSCP-trust:

```text output
SW-ACC-01# show mls qos interface GigabitEthernet0/24
GigabitEthernet0/24
trust state: trust dscp
trust mode: trust dscp
trust enabled flag: ena
COS override: dis
default COS: 0
DSCP Mutation Map: Default DSCP Mutation Map
Trust device: none
qos mode: port-based
```

## Veelvoorkomende fouten

- **DSCP vertrouwen op gewone pc-poorten**: een gebruiker of applicatie kan zelf pakketten met `EF` (`46`) markeren en daarmee de priority queue kapen. Vertrouw alleen netwerkapparatuur of geverifieerde IP-telefoons.
- **Uplink-trust vergeten**: als `mls qos` aan staat maar de uplink geen `trust dscp` of `trust cos` heeft, reset de switch alle binnenkomende markeringen terug naar `0` (`Best Effort`).
- **AutoQoS aanzetten op een al handmatig getunede poort**: AutoQoS genereert zelf class-maps en policy-maps en kan botsen met bestaande handmatige QoS-regels. Controleer eerst de huidige configuratie met `show running-config`.

## Controle achteraf

Verifieer dat de trust-status op uplinks en access-poorten klopt en kijk of pakketten daadwerkelijk in de verwachte klassen of queues terechtkomen.

```cisco safe
show auto qos
show mls qos interface GigabitEthernet0/24 statistics
show policy-map interface GigabitEthernet1/0/1
show running-config interface GigabitEthernet1/0/48
```
---
id: cisco-ios-poe-power-inline-status-diagnose
title: PoE-status en foutdiagnose met show power inline
category: cisco
subcategory: QoS en PoE
description: Controleer PoE-vermogensbudget, poorttoewijzing en voedingsfouten op Cisco Catalyst-switches met power inline-commando's.
kind: command
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, Cisco IOS XE, Switching, PoE]
tags: [poe, poe+, upoe, power inline, show power inline, budget, powered device, access point, ip-telefoon, cisco ios, troubleshooting, voeding]
wp: [B1-K2-W2, P2-K2-W1]
related: [poe-bekabeling-utp-glasvezel, cisco-ios-qos-auto-qos-trust-dscp-switch, cisco-show-commando-overzicht-switch, cisco-ios-cdp-lldp-buren-beveiligen-uitschakelen]
status: practice
errorcodes: []
source: Cisco Catalyst IOS / IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met `show power inline` en het `power inline`-interfacecommando controleer je hoeveel Power over Ethernet (PoE)-budget een Catalyst-switch nog vrij heeft, welk vermogen elke poort levert en waarom een Powered Device (PD) zoals een access point, IP-telefoon of bewakingscamera niet opstart. Dit is een vast onderdeel bij het oplossen van laag 1- en voedingsstoringen op access-switches.

| PoE-standaard / status | Max. poortvermogen (PSE) | Betekenis bij diagnose |
| --- | --- | --- |
| IEEE 802.3af (PoE) | 15,4 W | Basisvoeding voor IP-telefoons en eenvoudige sensoren |
| IEEE 802.3at (PoE+) | 30,0 W | Standaard voor moderne Wi-Fi access points en PTZ-camera's |
| Cisco UPOE / 802.3bt | 60,0 W / 90,0 W | Zware AP's, switches of verlichting op ondersteunde modellen |
| `on` | Volgens klasse/LLDP | Poort levert actief voeding aan het aangesloten apparaat |
| `power-deny` | 0,0 W | Onvoldoende vrij PoE-budget op de switch voor deze poort |
| `faulty` / `err-disabled` | 0,0 W | Kortsluiting, kabeldefect of overbelasting (`Imax`) gedetecteerd |

Vraag eerst het totaaloverzicht van de switch en de detailinformatie van de verdachte poort op.

```cisco safe
show power inline
show power inline GigabitEthernet1/0/5 detail
show power inline police
show logging | include ILPOWER
```

Moet je een vastgelopen access point of camera op afstand herstarten, PoE blokkeren op een gewone pc-poort of een gegarandeerd budget reserveren voor een kritieke poort, gebruik dan `power inline` in interfaceconfiguratiemodus.

```cisco change
configure terminal
! PoE volledig uitschakelen op een niet-PoE werkplekpoort
interface GigabitEthernet1/0/10
 power inline never
 exit
! Vast vermogen (in mW) reserveren voor een kritiek access point
interface GigabitEthernet1/0/5
 power inline static max 30000
 exit
! Aangesloten PoE-apparaat geforceerd power-cyclen
interface GigabitEthernet1/0/6
 power inline never
 no power inline never
 end
write memory
```

> [!VERIFIEER]
> Het maximale PoE-budget hangt af van het switchmodel en de geplaatste voeding(en). Ook zijn opties zoals `power inline consumption`, `power inline police` en 60 W/90 W UPOE-modi afhankelijk van het Catalyst-platform en de gebruikte IOS- of IOS XE-versie.

## Voorbeeld

Uitvoer van `show power inline` waarop direct zichtbaar is dat poort `Gi1/0/6` is geweigerd door budgettekort (`power-deny`):

```text output
SW-ACC-02# show power inline
Module   Available     Used     Remaining
          (Watts)     (Watts)    (Watts)
------   ---------   --------   ---------
1           370.0      358.4       11.6
Interface Admin  Oper       Power   Device              Class Max
                            (Watts)
--------- ------ ---------- ------- ------------------- ----- ----
Gi1/0/1   auto   on         15.4    IP Phone 8841       3     30.0
Gi1/0/5   static on         30.0    AIR-AP3802I-E-K9    4     30.0
Gi1/0/6   auto   power-deny 0.0     Ieee PD             4     30.0
Gi1/0/10  off    off        0.0     n/a                 n/a   30.0
```

## Veelvoorkomende fouten

- **PoE-budget uitputten met `power inline static`**: bij `static` reserveert de switch het ingestelde vermogen permanent, zelfs als er niets op de poort is aangesloten. Daardoor komen andere poorten in `power-deny`.
- **CDP/LLDP uitgeschakeld op een PoE+-poort**: veel PoE+-access points starten op in Class 3 (15,4 W) en onderhandelen via LLDP-MED of CDP het hogere vermogen tot 30 W. Zonder dat protocol blijft het AP in verminderde modus werken.
- **Alleen op link-status kijken**: een poort kan `notconnect` lijken terwijl het apparaat gewoon geen voeding krijgt door `power inline never`, een kabelbreuk of een overschreden switchbudget.

## Controle achteraf

Controleer na aanpassingen opnieuw het resterende PoE-budget, de poortstatus en eventuele `ILPOWER`-meldingen in het logboek.

```cisco safe
show power inline
show power inline GigabitEthernet1/0/5 detail
show interfaces GigabitEthernet1/0/5 status
```
---
id: cisco-ios-stackwise-switch-stack-master-verificatie
title: Cisco StackWise switch-stack en master-verificatie beheren
category: cisco
subcategory: Switching
description: Controleer stack-leden, active/master-rol, prioriteiten en StackWise-kabels op gestapelde Cisco Catalyst-switches.
kind: reference
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, Cisco IOS XE, Switching, StackWise]
tags: [stackwise, switch stack, stack master, stack active, standby, show switch, priority, provision, catalyst, redundantie, cisco ios, high availability]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [cisco-show-commando-overzicht-switch, cisco-ios-poe-power-inline-status-diagnose, cisco-cli-modi-navigatie, cisco-switch-hardening]
status: practice
errorcodes: []
source: Cisco Catalyst IOS / IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Cisco StackWise koppel je meerdere fysieke Catalyst-switches via speciale stackkabels tot een enkele logische switch met een gezamenlijk management-IP en een configuratiebestand. Goede verificatie en een vaste prioriteitsindeling zorgen ervoor dat na een herstart of stroomuitval altijd de voorspelbare switch de leiding (`Active` of `Master`) neemt en dat een defecte stackkabel direct opvalt.

| Status of rol in `show switch` | Betekenis | Actie bij beheer of storing |
| --- | --- | --- |
| `Active` / `Master` | Beheert de gehele stack en de CLI/control plane | Geef deze switch prioriteit `15` |
| `Standby` | Warme reserve-controller (IOS XE SSO) | Geef deze switch prioriteit `14` |
| `Member` | Normaal stack-lid onder aansturing van Active/Master | Laat op lagere prioriteit (bijv. `1` t/m `10`) |
| `Ready` | Lid draait normaal en is gesynchroniseerd | Geen actie nodig |
| `V-Mismatch` | IOS-versie wijkt af van de Active/Master | Software gelijk trekken (of auto-upgrade) |
| `Provisioned` | Switch staat in config, maar is fysiek niet aangesloten | Hardware aansluiten of `no switch <nr> provision` |

Gebruik onderstaande read-only commando's om leden, prioriteiten, stackpoorten en ringstatus te controleren.

```cisco safe
show switch
show switch detail
show switch stack-ports
show switch stack-ring speed
```

Om voorspelbaar te bepalen welke switch de rol van `Active`/`Master` en `Standby` krijgt, stel je de prioriteit in (schaal `1` tot en met `15`, hoger wint). Een prioriteitswijziging wordt pas actief bij een volgende herstart of stack-verkiezing.

```cisco admin
! Prioriteit instellen vanuit privileged EXEC-modus (niet in conf t)
switch 1 priority 15
switch 2 priority 14
! Optioneel: een nieuw toegevoegde switch hernummeren (pas actief na reload)
switch 3 renumber 4
write memory
! Alleen tijdens onderhoudsvenster uitvoeren als nieuwe volgorde direct actief moet worden:
reload slot 4
```

> [!VERIFIEER]
> Op klassieke IOS-stacks (zoals Catalyst 3750 en 2960-S) heet de hoofdswitch `Master` en staan overige switches als `Member`. Op Catalyst IOS XE-stacks (zoals 3850, 9200 en 9300) gebruikt Cisco de rollen `Active`, `Standby` en `Member`, en ondersteunt de stack Stateful Switchover (SSO) naar de `Standby`.

## Voorbeeld

Gezonde stack van drie switches met volledige ringverbinding (`OK` op alle zes stackpoorten):

```text output
SW-STACK-01# show switch
Switch/Stack Mac Address : 00a3.8e12.4400 - Local Mac Address
Mac persistency wait time: Indefinite
                                             H/W   Current
Switch#   Role    Mac Address     Priority Version  State
---------------------------------------------------------------------
*1       Active   00a3.8e12.4400     15     V02     Ready
 2       Standby  00a3.8e12.5580     14     V02     Ready
 3       Member   00a3.8e12.6620     1      V02     Ready

SW-STACK-01# show switch stack-ports
Switch #    Port 1       Port 2
--------    ------       ------
  1           OK           OK
  2           OK           OK
  3           OK           OK
```

## Veelvoorkomende fouten

- **Alle switches op prioriteit 1 laten staan**: na een stroomstoring kan een willekeurige switch de `Active`/`Master`-rol winnen op basis van laagste MAC-adres of uptime, wat troubleshooting en uplink-beheer onoverzichtelijk maakt.
- **Halve ring (enkele kabel)**: als een stackpoort op `DOWN` staat werkt de stack vaak nog wel, maar is de bandbreedte gehalveerd en leidt een tweede kabelbreuk of uitval tot een **split-stack**.
- **Nieuwe switch zonder voorbereiding bijprikken**: een losse switch met hogere prioriteit of een andere IOS-versie kan een `V-Mismatch` geven of zelfs de configuratie van de bestaande stack overschrijven als de bestaande stack opnieuw opstart.

## Controle achteraf

Controleer na het instellen van prioriteiten of vervangen van een stackkabel of alle leden op `Ready` staan, dezelfde softwareversie draaien en alle stackpoorten `OK` melden.

```cisco safe
show switch
show switch stack-ports summary
show version | include Switch|Version
```
---
id: cisco-ios-cdp-lldp-buren-beveiligen-uitschakelen
title: CDP en LLDP op Cisco-switches beveiligen en selectief uitschakelen
category: cisco
subcategory: Beheer
description: Voorkom informatielekken over netwerktopologie door CDP en LLDP op user-facing access-poorten uit te schakelen en alleen gecontroleerd toe te staan waar nodig.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, Cisco IOS XE, Switching, Hardening]
tags: [cdp, lldp, hardening, beveiliging, no cdp enable, no lldp transmit, reconnaissance, access-poort, voip, catalyst, cisco ios, buren]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-cdp-lldp, cisco-switch-hardening, cisco-ios-poe-power-inline-status-diagnose, cisco-ios-mac-notification-traps-poortmonitoring]
status: practice
errorcodes: []
source: Cisco Catalyst IOS / IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Cisco Discovery Protocol (CDP) en Link Layer Discovery Protocol (LLDP) versturen periodiek laag 2-frames met gevoelige beheerinformatie, zoals de hostname, het management-IP-adres, het native VLAN, het hardwaremodel en de exacte IOS-versie. Op werkplekpoorten of externe aansluitingen kan een aanvaller deze gegevens direct meelezen met een packet sniffer (reconnaissance). Door CDP en LLDP selectief uit te schakelen beperk je het aanvalsoppervlak zonder VoIP- of PoE-functionaliteit te verstoren.

| Situatie / poorttype | CDP-advies | LLDP-advies | Reden |
| --- | --- | --- | --- |
| Gewone pc- of printerpoort | Uit (`no cdp enable`) | Uit (`no lldp transmit` / `receive`) | Voorkomt topologie- en versie-informatielek |
| Poort met Cisco IP-telefoon | Aan laten | Alleen indien nodig | Nodig voor Voice VLAN en PoE-onderhandeling |
| Poort met niet-Cisco AP of telefoon | Uit (`no cdp enable`) | Aan laten | Nodig voor LLDP-MED en 802.3at PoE+ |
| Interne switch-uplink (trunk) | Beleidsafhankelijk | Beleidsafhankelijk | Handig voor beheer, maar uit op untrusted randen |
| Externe/ISP-koppeling of DMZ | Uit | Uit | Geen interne netwerkgegevens delen met externen |

Inventariseer eerst welke protocollen actief zijn en op welke poorten op dit moment buren worden gezien.

```cisco safe
show cdp
show cdp neighbors
show lldp
show lldp neighbors
```

Schakel daarna CDP en LLDP per interface uit op alle gewone access-poorten (waar geen IP-telefoon of PoE+-access point op zit). Op randswitches waar helemaal geen L2-discovery gewenst is, kun je ze ook globaal uitschakelen.

```cisco change
configure terminal
! Selectief uitschakelen op gewone werkplekpoorten
interface range GigabitEthernet1/0/1 - 24
 no cdp enable
 no lldp transmit
 no lldp receive
 exit
! Optioneel: alleen als geen enkele poort op de switch CDP of LLDP nodig heeft
! no cdp run
! no lldp run
end
write memory
```

> [!VERIFIEER]
> Op Cisco Catalyst-switches staat CDP standaard globaal ingeschakeld, terwijl LLDP op veel IOS- en IOS XE-releases standaard uit staat totdat `lldp run` is geconfigureerd. Controleer vooraf met `show lldp` en `show power inline` of aangesloten access points of telefoons afhankelijk zijn van LLDP-MED of CDP.

## Voorbeeld

Controle-uitvoer voor een geharde werkplekpoort waarop zowel CDP als LLDP is uitgeschakeld:

```text output
SW-ACC-01# show cdp interface GigabitEthernet1/0/10
% CDP is not enabled on interface GigabitEthernet1/0/10

SW-ACC-01# show lldp interface GigabitEthernet1/0/10
GigabitEthernet1/0/10:
    Tx: disabled
    Rx: disabled
    Tx state: IDLE
    Rx state: IDLE
```

## Veelvoorkomende fouten

- **`no cdp run` globaal uitvoeren op een VoIP-switch**: Cisco IP-telefoons verliezen hierdoor de automatische Voice VLAN-toewijzing via CDP en kunnen niet meer registreren bij de telefoniecentrale.
- **LLDP blokkeren op een PoE+-access point**: moderne AP's schakelen zonder LLDP-onderhandeling terug naar 15,4 W (802.3af), waardoor radio's of antennestreams worden uitgeschakeld.
- **Alleen `no lldp transmit` uitzetten**: met `receive` nog aan kan een malafide apparaat op een access-poort nog steeds vervalste buurinformatie injecteren in de LLDP-tabel van de switch. Zet op untrusted poorten altijd zowel `transmit` als `receive` uit.

## Controle achteraf

Controleer dat de geharde poorten geen CDP- of LLDP-frames meer versturen of ontvangen en dat legitieme uplinks of VoIP-poorten nog steeds correct werken.

```cisco safe
show cdp interface GigabitEthernet1/0/10
show lldp interface GigabitEthernet1/0/10
show cdp neighbors
show running-config interface GigabitEthernet1/0/10
```
---
id: cisco-ios-mac-notification-traps-poortmonitoring
title: MAC-adreswijzigingen monitoren met MAC Notification Traps
category: cisco
subcategory: Beheer
description: Configureer Cisco IOS MAC Address Notification en SNMP-traps om aangesloten of verwijderde apparaten op access-poorten automatisch te loggen en melden.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, Cisco IOS XE, Switching, Monitoring]
tags: [mac notification, snmp traps, poortmonitoring, mac-adres, cam-tabel, switch monitoring, nac, beveiliging, cisco ios, syslog, snmp-server, access-poort]
wp: [B1-K2-W2, P2-K2-W1]
related: [cisco-switch-hardening, cisco-show-commando-overzicht-switch, cisco-ios-cdp-lldp-buren-beveiligen-uitschakelen, cisco-cli-modi-navigatie]
status: practice
errorcodes: []
source: Cisco Catalyst IOS / IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met MAC Address Notification stuurt een Cisco Catalyst-switch automatisch een SNMP-trap naar een beheer- of monitoringsysteem (NMS/SIEM) zodra een nieuw MAC-adres op een access-poort wordt geleerd of verwijderd. Zo krijg je direct inzicht in nieuwe of verplaatste apparaten op de werkvloer zonder dat je de poort meteen hoeft te blokkeren zoals bij strenge Port Security.

| Configuratielaag | Doel | Belangrijkste commando's |
| --- | --- | --- |
| 1. Globale functie | Zet bijhouden van MAC-wijzigingen aan en begrenst de zendfrequentie | `mac address-table notification change`, `interval`, `history-size` |
| 2. SNMP-trap & ontvanger | Bepaalt welke NMS-server de meldingen ontvangt | `snmp-server enable traps mac-notification change`, `snmp-server host` |
| 3. Per-interface selectie | Beperkt monitoring tot access-poorten (nooit trunks) | `snmp trap mac-notification change added`, `removed` |

Bekijk eerst de huidige status van MAC-notificaties en controleer op welke poorten de functie al actief staat.

```cisco safe
show mac address-table notification change
show mac address-table notification change interface GigabitEthernet1/0/1
show snmp
```

Schakel daarna de functie globaal in, koppel het juiste SNMP-traptype aan de monitoringserver en activeer de meldingen alleen op de gewenste access-poorten.

```cisco admin
configure terminal
! 1. Globaal activeren met veilig interval (seconden) en geschiedenisbuffer
mac address-table notification change
mac address-table notification change interval 5
mac address-table notification change history-size 200
! 2. SNMP-traps inschakelen en naar NMS-server sturen (gebruik in productie SNMPv3)
snmp-server enable traps mac-notification change
snmp-server group NMS-GRP v3 priv
snmp-server user nms-trap NMS-GRP v3 auth sha SterkAuthWachtwoord priv aes 128 SterkPrivWachtwoord
snmp-server host 10.10.20.50 traps version 3 priv nms-trap mac-notification
! 3. Alleen op access-poorten inschakelen (niet op uplinks/trunks)
interface range GigabitEthernet1/0/1 - 24
 snmp trap mac-notification change added
 snmp trap mac-notification change removed
 end
write memory
```

> [!VERIFIEER]
> Op oudere Catalyst IOS-releases (zoals IOS 12.2) werd het commando soms met koppelteken geschreven (`mac-address-table notification`) in plaats van spaties (`mac address-table notification change`). Controleer met `?` in configuratiemodus de exacte syntax voor jouw IOS- of IOS XE-versie.

## Voorbeeld

Uitvoer van `show mac address-table notification change` na het in gebruik nemen van de monitoring:

```text output
SW-ACC-01# show mac address-table notification change
MAC Notification Feature is Enabled on the switch
Interval between Notification Traps : 5 secs
Number of MAC Addresses Added : 14
Number of MAC Addresses Removed : 6
Number of Notifications sent to NMS : 9
Maximum Number of entries configured in History Table : 200
Current History Table Length : 20
MAC Notification Traps are Enabled
History Table contents
----------------------
History Index 0, Entry Timestamp 482190, Descr:
  Operation: Added, Vlan: 20, MAC Addr: 0050.569a.11c2, Dot1dBasePort: 1
```

## Veelvoorkomende fouten

- **Inschakelen op trunk- of uplinkpoorten**: via een uplink wisselen voortdurend tientallen tot honderden MAC-adressen (bijvoorbeeld door Wi-Fi roaming of STP-wijzigingen), wat een enorme golf aan SNMP-traps en hoge CPU-belasting veroorzaakt.
- **Alleen globaal configureren**: zonder `snmp trap mac-notification change added` en `removed` op de access-interfaces verstuurt de switch geen enkele trap, ook al staat de functie globaal op `Enabled`.
- **`interval 0` gebruiken op drukke switches**: bij `interval 0` wordt voor elke losse wijziging direct een aparte trap verstuurd. Een kort verzamelinterval (zoals `5` of `15` seconden) bundelt wijzigingen en ontlast zowel de switch als het NMS.

## Controle achteraf

Sluit bij een test een werkstation aan op een gemonitorde access-poort en controleer of de tellers `Number of MAC Addresses Added` en `Number of Notifications sent to NMS` oplopen.

```cisco safe
show mac address-table notification change
show mac address-table notification change interface GigabitEthernet1/0/1
show snmp | include Traps|SNMP packets output
```
