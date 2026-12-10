---
id: cisco-ios-ntp-authenticatie-master-peer-verificatie
title: Cisco IOS NTP-authenticatie, master en peer configureren
category: cisco
subcategory: Beheer
description: Beveilig tijdssynchronisatie op Cisco IOS-switches met NTP-authenticatiesleutels, een lokale master, peers en verificatiecommando's.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, NTP, Security]
tags: [ntp, ntp authenticatie, ntp master, ntp peer, ntp trusted-key, tijdssynchronisatie, md5, sha1, stratum, show ntp associations, show ntp status, syslog]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [cisco-logging-klok-ntp, cisco-switch-hardening, cisco-ios-dhcp-snooping-trust-rate-limit-verify, cisco-ios-storm-control-broadcast-multicast-switch]
status: practice
errorcodes: []
source: Cisco IOS Switching & Security Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een nauwkeurige en betrouwbare systeemklok is essentieel voor syslog-correlatie, certificaatvalidatie en 802.1X-authenticatie. Met NTP-authenticatie voorkom je dat een malafide tijdserver via UDP-poort 123 de klok van Cisco IOS-switches manipuleert. Daarnaast leer je een interne NTP-master en symmetrische NTP-peers in te richten en te controleren.

| Commando | Rol | Werking |
| :--- | :--- | :--- |
| `ntp master 4` | Interne tijdbron | Stelt het apparaat in als autoritaire NTP-bron op stratum 4 |
| `ntp authentication-key 1 md5 ...` | Sleuteldefinitie | Koppelt sleutelnummer 1 aan een gedeeld geheim wachtwoord |
| `ntp trusted-key 1` | Vertrouwenslijst | Markeert sleutel 1 als geldig om tijd van te accepteren |
| `ntp authenticate` | Handhaving | Activeert verplichte authenticatie voor NTP-relaties |
| `ntp server 10.10.99.1 key 1` | Client-server | Synchroniseert eenrichting met de opgegeven NTP-server |
| `ntp peer 10.10.99.2 key 1` | Symmetrische peer | Synchroniseert wederzijds tussen twee gelijkwaardige switches |

Configureer eerst de kern- of distributieswitch als NTP-master met authenticatie en een vaste broninterface.

```cisco change
configure terminal
ntp source Vlan99
ntp master 4
ntp authentication-key 1 md5 NtpGeheim!2026
ntp trusted-key 1
ntp authenticate
end
```

Configureer vervolgens een toegangsswitch als NTP-client en optioneel als peer richting een tweede distributieswitch. Gebruik altijd dezelfde sleutel-ID en hetzelfde wachtwoord aan beide kanten.

```cisco change
configure terminal
ntp source Vlan99
ntp authentication-key 1 md5 NtpGeheim!2026
ntp trusted-key 1
ntp authenticate
ntp server 10.10.99.1 key 1 prefer
ntp peer 10.10.99.2 key 1
end
```

> [!VERIFIEER]
> Oudere Cisco IOS 15.x-versies ondersteunen alleen `md5` bij `ntp authentication-key`. Nieuwere IOS XE-releases ondersteunen ook `hmac-sha1` of `hmac-sha2-256`. Controleer op het doelapparaat met `ntp authentication-key 1 ?` welke hash-algoritmen beschikbaar zijn.

Controleer na enkele minuten (initiële synchronisatie kan 1 tot 5 minuten duren) de status, het stratum en de authenticatievlaggen.

```cisco safe
show clock detail
show ntp status
show ntp associations
show ntp associations detail
```

## Voorbeeld

```text output
SW-ACCESS-01# show ntp status
Clock is synchronized, stratum 5, reference is 10.10.99.1
nominal freq is 250.0000 Hz, actual freq is 250.0001 Hz, precision is 2**10
reference time is ED4A12C4.8A1B2C3D (14:22:12.539 CET Mon Dec 07 2026)

SW-ACCESS-01# show ntp associations
  address         ref clock       st   when   poll reach  delay  offset   disp
*~10.10.99.1      127.127.1.1      4     18     64   377  1.420   0.312  0.985
+~10.10.99.2      10.10.99.1       5     24     64   377  2.110  -0.145  1.120

SW-ACCESS-01# show ntp associations detail
10.10.99.1 configured, authenticated, our_master, sane, valid, stratum 4
```

## Veelvoorkomende fouten

- **`ntp trusted-key` vergeten:** Zonder `ntp trusted-key 1` weigert de switch de synchronisatie zodra `ntp authenticate` actief is, ook al klopt het wachtwoord in `ntp authentication-key`.
- **Sleutelnummer of wachtwoord ongelijk:** Bij een mismatch blijft `reach` wel oplopen, maar meldt `show ntp associations detail` de status `insane, invalid` of ontbreekt `authenticated`.
- **Verkeerde broninterface of ACL-blokkade:** Als `ntp source` ontbreekt of een firewall UDP-poort 123 blokkeert, blijft `reach` op `0` staan en blijft het apparaat op `Clock is unsynchronized`.
- **Te groot tijdsverschil:** Wanneer de lokale klok jaren afwijkt, kan NTP weigeren direct te corrigeren; stel de klok eerst ruwweg gelijk met `clock set`.

## Controle achteraf

1. Verifieer dat `show ntp status` exact `Clock is synchronized` en een stratum kleiner dan 16 toont.
2. Controleer in `show ntp associations` dat voor de primaire server het symbool `*~` en `reach 377` zichtbaar zijn.
3. Bevestig via `show ntp associations detail` dat `authenticated`, `sane` en `valid` achter de master staan.
4. Sla de wijzigingen op met `copy running-config startup-config`.
---
id: cisco-ios-vlan-database-vlan-dat-opschonen-reset
title: Cisco IOS VLAN-database en vlan.dat opschonen bij reset
category: cisco
subcategory: Switching
description: Verwijder achtergebleven VLAN's en VTP-instellingen uit flash:vlan.dat zodat een Cisco IOS-switch schoon terugkeert naar fabrieksinstellingen.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, Switching, VLAN]
tags: [vlan.dat, vlan database, switch reset, delete flash, vtp, normal-range vlan, extended-range vlan, write erase, reload, fabrieksinstellingen, opschonen]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-factory-reset-write-erase, cisco-switch-hardening, cisco-ios-spanning-tree-rootguard-loopguard-config, cisco-show-spanning-tree-lezen]
status: practice
errorcodes: []
source: Cisco IOS Switching & Security Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je een Cisco IOS-switch wist met alleen `write erase` of `erase startup-config`, blijven oude VLAN's (2 tot en met 1001) en VTP-instellingen vaak bestaan. Die gegevens worden niet in NVRAM opgeslagen, maar in een apart binair bestand `vlan.dat` in het flashgeheugen. Met deze procedure schoon je de VLAN-database veilig en volledig op tijdens een herinrichting of fabrieksreset.

| Gegevenstype | Opslaglocatie | Gewist door `write erase`? |
| :--- | :--- | :--- |
| Normal-range VLAN's (1–1005) in VTP Server/Client | `flash:vlan.dat` | Nee |
| VTP-modus, domeinnaam en revisienummer | `flash:vlan.dat` | Nee |
| Extended-range VLAN's (1006–4094) in VTP Transparent | `startup-config` | Ja |
| Poorttoewijzingen (`switchport access vlan`) | `startup-config` | Ja |

Inspecteer eerst het flashgeheugen, de huidige VLAN-tabel en de VTP-status voordat je bestanden verwijdert.

```cisco safe
dir flash:
show vlan brief
show vtp status
```

Wil je tijdens regulier beheer slechts één enkel VLAN verwijderen zonder de hele switch te resetten, verplaats dan eerst alle gekoppelde toegangspoorten naar een ander VLAN voordat je `no vlan 20` uitvoert. Anders worden die poorten inactief.

Voor een volledige opschoning naar fabrieksinstellingen verwijder je `flash:vlan.dat`, wis je de opstartconfiguratie en herstart je de switch zonder op te slaan.

```cisco danger
delete flash:vlan.dat
erase startup-config
reload
```

> [!VERIFIEER]
> Op Cisco Catalyst 9000-series (IOS XE) en switch-stacks kunnen extra flash-bestandssystemen bestaan, zoals `flash-2:vlan.dat` of `nvram:`. Controleer op gestapelde switches alle leden met `dir all-filesystems` en controleer of `delete /force flash:vlan.dat` op jouw IOS-versie vereist is.

Beantwoord bij `reload` de vraag `System configuration has been modified. Save? [yes/no]:` altijd met `no`. Na herstart draait de switch met een lege configuratie en uitsluitend de standaard-VLAN's.

## Voorbeeld

```text output
SW-LAB-01# dir flash:
Directory of flash:/
    2  -rwx        1248  Dec 07 2026 11:04:12 +01:00  vlan.dat
    3  -rwx        4120  Dec 07 2026 11:05:01 +01:00  config.text

SW-LAB-01# delete flash:vlan.dat
Delete filename [vlan.dat]?
Delete flash:/vlan.dat? [confirm]

SW-LAB-01# erase startup-config
Erasing the nvram filesystem will remove all configuration files! Continue? [confirm]
[OK]

SW-LAB-01# reload
System configuration has been modified. Save? [yes/no]: no
Proceed with reload? [confirm]
```

## Veelvoorkomende fouten

- **Opslaan bij `reload` bevestigen met `yes`:** Hierdoor schrijft IOS de actieve `running-config` opnieuw naar `startup-config`, waardoor de reset deels ongedaan wordt gemaakt.
- **Trunkkabels aangesloten laten tijdens reset:** Als de switch na herstart direct via een trunk aan een actief VTP-domein hangt, kan hij automatisch weer VLAN's overnemen. Koppel uplinks los tijdens het resetten.
- **Alleen `delete vlan.dat` zonder `reload`:** De actieve VLAN's blijven in het werkgeheugen staan totdat de switch opnieuw opstart.
- **Orphaned ports na los `no vlan`:** Wanneer je een VLAN verwijdert terwijl er nog access-poorten aan hangen, verliezen aangesloten clients direct verbinding tot je de poort opnieuw toewijst.

## Controle achteraf

1. Voer na herstart `show vlan brief` uit en controleer dat alleen VLAN 1 (default) en de gereserveerde VLAN's 1002–1005 aanwezig zijn.
2. Controleer met `show vtp status` dat het `Configuration Revision`-nummer op `0` staat en de VTP-domeinnaam leeg is.
3. Controleer met `dir flash:` dat `vlan.dat` is verdwenen (het bestand wordt pas opnieuw aangemaakt zodra je een nieuw VLAN of VTP-instelling configureert).
---
id: cisco-ios-spanning-tree-rootguard-loopguard-config
title: Cisco IOS Spanning Tree Root Guard en Loop Guard configureren
category: cisco
subcategory: Switching
description: Bescherm de Spanning Tree-topologie op Cisco IOS-switches met Root Guard tegen ongewenste root bridges en Loop Guard tegen unidirectionele linkfouten.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, Switching, STP, Security]
tags: [spanning tree, stp, root guard, loop guard, root-inconsistent, loop-inconsistent, bpdu, root bridge, unidirectionele link, rapid-pvst, layer 2 security]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [cisco-show-spanning-tree-lezen, cisco-switch-hardening, cisco-ios-storm-control-broadcast-multicast-switch, cisco-ios-vlan-database-vlan-dat-opschonen-reset]
status: practice
errorcodes: []
source: Cisco IOS Switching & Security Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gewijzigde Root Bridge of een defecte glasvezellink kan binnen seconden een netwerklus of suboptimale verkeersroute veroorzaken. Met **Root Guard** dwing je af dat downstream-poorten nooit de rol van Root Port kunnen aannemen. Met **Loop Guard** voorkom je dat een geblokkeerde (Alternate) poort onterecht naar Forwarding schakelt wanneer binnenkomende BPDU's wegvallen door een unidirectionele linkstoring.

| Mechanisme | Plaatsing | Trigger | Poortstatus bij ingrijpen | Automatisch herstel |
| :--- | :--- | :--- | :--- | :--- |
| Root Guard | Designated-poorten richting access/klanten | Ontvangst superieure BPDU | `root-inconsistent` (blocking) | Ja, zodra superieure BPDU's stoppen |
| Loop Guard | Non-designated uplinks / redundante trunks | Geen BPDU's meer ontvangen | `loop-inconsistent` (blocking) | Ja, zodra BPDU's terugkeren |
| BPDU Guard | Access-poorten met PortFast | Elke ontvangen BPDU | `err-disabled` | Alleen met `errdisable recovery` of `shut`/`no shut` |

Configureer Root Guard op distributie- of coreswitches op de poorten die naar toegangsswitches of externe segmenten wijzen, waar nooit een Root Bridge mag zitten.

```cisco change
configure terminal
interface range GigabitEthernet0/1 - 4
 description Downlink-Access-Switches
 spanning-tree guard root
exit
end
```

Configureer Loop Guard wereldwijd voor alle point-to-point trunks, of gericht per redundante uplink-interface op toegangsswitches. Combineer Root Guard en Loop Guard nooit op dezelfde interface.

```cisco change
configure terminal
spanning-tree loopguard default
interface GigabitEthernet0/24
 description Redundante-Uplink-Distributie
 spanning-tree guard loop
exit
end
```

> [!VERIFIEER]
> Op eenzelfde interface sluiten `spanning-tree guard root` en `spanning-tree guard loop` elkaar uit: het laatst ingevoerde commando overschrijft het vorige. Controleer met `show running-config interface` en `show spanning-tree summary` hoe Rapid-PVST+ of MST dit op jouw IOS/IOS XE-versie weergeeft.

Controleer na configuratie of beide beveiligingen actief zijn en of er geblokkeerde inconsistente poorten voorkomen.

```cisco safe
show spanning-tree summary
show spanning-tree inconsistentports
show spanning-tree interface GigabitEthernet0/1 detail
```

## Voorbeeld

```text output
%SPANTREE-2-ROOTGUARD_BLOCK: Root guard blocking port GigabitEthernet0/1 on VLAN0010.

SW-DIST-01# show spanning-tree inconsistentports
Name                 Interface                Inconsistency
-------------------- ------------------------ ------------------
VLAN0010             GigabitEthernet0/1       Root Inconsistent
VLAN0020             GigabitEthernet0/24      Loop Inconsistent

Number of inconsistent ports (segments) in the system : 2
```

## Veelvoorkomende fouten

- **Root Guard op uplinks naar de echte Root Bridge:** Zodra de primaire link uitvalt of een herverkiezing start, blokkeert Root Guard de legitieme weg naar de Root Bridge en raken VLAN's geïsoleerd.
- **Loop Guard op PortFast-accesspoorten:** Eindapparaten sturen geen BPDU's; schakel Loop Guard niet per ongeluk in op randpoorten met `spanning-tree portfast` (gebruik daar BPDU Guard).
- **Root Guard en Loop Guard tegelijk op één poort:** IOS staat slechts één guard-type per interface toe; kies per poortrol de juiste beveiliging.
- **Onnodig zoeken naar `err-disabled`:** Zowel Root Guard als Loop Guard zetten een poort niet in `err-disabled`, maar in een tijdelijke `inconsistent`-status die vanzelf herstelt zodra de oorzaak verdwijnt.

## Controle achteraf

1. Controleer met `show spanning-tree summary` dat `Loopguard Default` (indien globaal gezet) op `enabled` staat.
2. Verifieer met `show spanning-tree inconsistentports` dat er in normale bedrijfstoestand `0` inconsistente poorten zijn.
3. Controleer met `show spanning-tree interface GigabitEthernet0/1 detail` dat `Root guard is enabled on the port` zichtbaar is op elke beschermde downlink.
4. Sla de configuratie op met `copy running-config startup-config`.
---
id: cisco-ios-storm-control-broadcast-multicast-switch
title: Cisco IOS Storm Control voor broadcast en multicast instellen
category: cisco
subcategory: Beveiliging
description: Beperk broadcast-, multicast- en unknown-unicast-stormen op Cisco IOS-switchpoorten met Storm Control-drempelwaarden en gerichte acties.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, Switching, Security]
tags: [storm control, broadcast storm, multicast, unicast, drempelwaarde, rising threshold, falling threshold, err-disabled, trap, shutdown, switchpoort]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [cisco-switch-hardening, cisco-ios-spanning-tree-rootguard-loopguard-config, cisco-ios-dhcp-snooping-trust-rate-limit-verify, cisco-port-security-dhcp-snooping-dai]
status: practice
errorcodes: []
source: Cisco IOS Switching & Security Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een defecte netwerkkaart, malware of een niet-geblokkeerde Layer 2-lus kan een switch binnen enkele seconden overspoelen met broadcast- of multicastverkeer. **Storm Control** meet het inkomende verkeer per poort in intervallen van 1 seconde en blokkeert of schakelt de poort uit zodra de ingestelde bovengrens (rising threshold) wordt overschreden.

| Instelling | Betekenis | Gebruik in de praktijk |
| :--- | :--- | :--- |
| `level 10.00 5.00` | Percentage bandbreedte (boven- en ondergrens) | Eenvoudig voor access-poorten; filtert boven 10% en hervat onder 5% |
| `level pps 500 250` | Pakketten per seconde (`pps`) | Nauwkeurig op Gigabit-poorten waar 1% al veel pakketten zijn |
| `level bps 1m 500k` | Bits per seconde (`bps`) | Handig bij vaste bandbreedtelimieten onafhankelijk van linksnelheid |
| Standaardactie (geen) | Alleen filteren/droppen | Laat poort up; overmatig stormverkeer wordt tijdelijk weggegooid |
| `action trap` | SNMP-trap en syslog versturen | Geeft melding aan monitoring terwijl verkeer wordt gefilterd |
| `action shutdown` | Poort in `err-disabled` zetten | Isoleert de probleemclient direct tot herstel |

Configureer Storm Control op eindgebruikerspoorten met zowel een boven- als ondergrens (hysterese) zodat de poort niet continu klappert. Gebruik optioneel `errdisable recovery` wanneer je voor `action shutdown` kiest.

```cisco change
configure terminal
errdisable recovery cause storm-control
errdisable recovery interval 300
interface range GigabitEthernet0/1 - 20
 storm-control broadcast level 10.00 5.00
 storm-control multicast level 15.00 8.00
 storm-control unicast level pps 500 250
 storm-control action trap
exit
end
```

Wil je dat een verstorende access-poort direct wordt uitgeschakeld bij een storm, vervang dan `storm-control action trap` op die poortreeks door `storm-control action shutdown`.

> [!VERIFIEER]
> Niet elk Catalyst-model ondersteunt `bps`, `pps`, decimalen of `storm-control unicast`. Op sommige oudere 2960-modellen is alleen percentage-filtering beschikbaar of gelden vaste hardwarestappen. Controleer de beschikbare opties op de switch met `storm-control broadcast level ?`.

Controleer per verkeerstype de ingestelde grenzen, actuele belasting en filterstatus.

```cisco safe
show storm-control
show storm-control broadcast
show storm-control multicast
show errdisable recovery
```

## Voorbeeld

```text output
SW-ACCESS-01# show storm-control broadcast
Interface  Filter State   Upper        Lower        Current
---------  -------------  -----------  -----------  ----------
Gi0/1      Forwarding     10.00%       5.00%        0.12%
Gi0/2      Blocking       10.00%       5.00%        14.80%
Gi0/3      Forwarding     10.00%       5.00%        0.05%

%STORM_CONTROL-3-FILTERED: A Broadcast storm detected on Gi0/2. A packet filter action has been applied on the interface.
```

## Veelvoorkomende fouten

- **Te krappe drempels op uplinks en trunks:** Op trunks bundelt broadcast- en multicastverkeer van tientallen clients (ARP, DHCP, mDNS, routeringsprotocollen). Stel op trunks ruimere waarden in en vermijd daar `action shutdown`.
- **Ondergrens hoger dan bovengrens:** IOS vereist dat de `falling threshold` kleiner dan of gelijk aan de `rising threshold` is; anders wordt het commando geweigerd.
- **Verwachten dat de poort vanzelf uitgaat:** Zonder `storm-control action shutdown` blijft de interface `up/up` en zie je alleen `Blocking` bij `show storm-control` terwijl het overtollige verkeer wordt weggegooid.
- **Geen herstel bij `action shutdown`:** Zonder `errdisable recovery cause storm-control` blijft een uitgeschakelde poort offline totdat een beheerder handmatig `shutdown` en `no shutdown` uitvoert.
- **Drempels kiezen zonder meting:** Meet eerst het normale broadcast- en multicastniveau (`show storm-control`, `show interfaces counters`). Een drempel dicht bij normaal verkeer geeft valse blokkades; multicastdrempels kunnen legitiem IPTV-, voice- of videoverkeer of een Wake-on-LAN-job raken.
- **Storm Control als oplossing voor een lus zien:** Het dempt de gevolgen, maar de lus blijft bestaan; zoek de oorzaak met `show logging | include STORM`.

## Controle achteraf

1. Controleer via `show storm-control broadcast` en `show storm-control multicast` dat alle normale poorten op `Forwarding` staan met de juiste `Upper`- en `Lower`-waarden.
2. Controleer bij gebruik van `action shutdown` via `show errdisable recovery` dat `storm-control` op `Enabled` staat met het gewenste interval.
3. Sla de configuratie op met `copy running-config startup-config`.
---
id: cisco-ios-dhcp-snooping-trust-rate-limit-verify
title: Cisco IOS DHCP Snooping trust, rate-limit en verificatie
category: cisco
subcategory: Beveiliging
description: Voorkom rogue DHCP-servers en DHCP-starvation op Cisco IOS-switches met DHCP Snooping, trusted uplinks, rate-limiting en binding-verificatie.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, Switching, Security, DHCP]
tags: [dhcp snooping, rogue dhcp, dhcp starvation, ip dhcp snooping trust, rate limit, binding database, option 82, err-disabled, untrusted port, switch beveiliging]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [cisco-port-security-dhcp-snooping-dai, cisco-switch-hardening, cisco-ios-storm-control-broadcast-multicast-switch, cisco-ios-ntp-authenticatie-master-peer-verificatie]
status: practice
errorcodes: []
source: Cisco IOS Switching & Security Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder bescherming op Layer 2 kan elke gebruiker een eigen (rogue) DHCP-server aansluiten om verkeer om te leiden, of met duizenden aanvragen de DHCP-pool uitputten (DHCP starvation). **DHCP Snooping** maakt onderscheid tussen `trusted`-poorten (richting legitieme DHCP-servers) en `untrusted`-poorten (standaard alle poorten), begrenst de aanvraagsnelheid en bouwt de **DHCP Snooping Binding Database** op als basis voor Dynamic ARP Inspection (DAI).

| Commando | Scope | Functie |
| :--- | :--- | :--- |
| `ip dhcp snooping` | Globaal | Schakelt de DHCP Snooping-engine in op de switch |
| `ip dhcp snooping vlan 10,20` | Globaal | Activeert inspectie voor de opgegeven gebruikers-VLAN's |
| `no ip dhcp snooping information option` | Globaal | Schakelt Option 82-invoeging uit op L2-toegangsswitches |
| `ip dhcp snooping trust` | Interface | Staat `DHCPOFFER` en `DHCPACK` toe op uplink- of serverpoorten |
| `ip dhcp snooping limit rate 15` | Interface | Beperkt untrusted poorten tot maximaal 15 DHCP-pakketten per seconde |
| `ip dhcp snooping database flash:dhcp.txt` | Globaal | Slaat de binding-tabel op zodat leases bewaard blijven na een reboot |

Schakel eerst DHCP Snooping globaal en per VLAN in, configureer optioneel automatisch herstel bij rate-limit-overtreding, markeer de uplink als `trust` en stel een `limit rate` in op access-poorten.

```cisco change
configure terminal
ip dhcp snooping
ip dhcp snooping vlan 10,20
no ip dhcp snooping information option
errdisable recovery cause dhcp-rate-limit
errdisable recovery interval 300
interface GigabitEthernet0/24
 description Uplink-Core-DHCP
 ip dhcp snooping trust
exit
interface range GigabitEthernet0/1 - 20
 ip dhcp snooping limit rate 15
exit
end
```

> [!VERIFIEER]
> Laat je Option 82 standaard ingeschakeld op een Layer 2-switch terwijl een router of L3-switch `ip helper-address` gebruikt, dan verwerpt Cisco IOS vaak DHCP-pakketten met `giaddr 0.0.0.0` en Option 82. Gebruik daarom op L2-accessswitches meestal `no ip dhcp snooping information option`, of configureer op de DHCP-relay expliciet `ip dhcp relay information trust-all`. Controleer de exacte ondersteuning van `ip dhcp snooping database` per IOS/IOS XE-release.

Controleer na het inschakelen de status per interface, de opgebouwde binding-tabel en de drop-tellers.

```cisco safe
show ip dhcp snooping
show ip dhcp snooping binding
show ip dhcp snooping statistics
```

## Voorbeeld

```text output
SW-ACCESS-01# show ip dhcp snooping
Switch DHCP snooping is enabled
Switch DHCP gleaning is disabled
DHCP snooping is configured on following VLANs:
10,20
Insertion of option 82 is disabled
Interface                  Trusted    Allow option    Rate limit (pps)
-----------------------    -------    ------------    ----------------
GigabitEthernet0/1         no         no              15
GigabitEthernet0/24        yes        yes             unlimited

SW-ACCESS-01# show ip dhcp snooping binding
MacAddress          IpAddress        Lease(sec)  Type           VLAN  Interface
------------------  ---------------  ----------  -------------  ----  --------------------
00:50:56:9A:11:22   10.10.10.42      86120       dhcp-snooping   10    GigabitEthernet0/1
Total number of bindings: 1
```

## Veelvoorkomende fouten

- **Uplink vergeten op `trust` te zetten:** Alle poorten zijn standaard `untrusted`. Zonder `ip dhcp snooping trust` op de trunk naar de DHCP-server worden alle `DHCPOFFER`-berichten weggegooid en krijgt geen enkele client een IP-adres.
- **Option 82 veroorzaakt stille DHCP-storingen:** Bij een externe DHCP-server achter een relay laat `show ip dhcp snooping statistics` geen lokale fout zien, maar wijst de relay het pakket af zolang Option 82 actief is met een nul-giaddr.
- **Te lage `limit rate` op gedeelde poorten:** Een poort met IP-telefoon, werkstation of achterliggende mini-switch kan bij opstarten meer dan enkele pakketten per seconde sturen en daardoor in `err-disabled` schieten.
- **VLAN vergeten te activeren:** Alleen `ip dhcp snooping` zonder `ip dhcp snooping vlan` inspecteert geen enkel VLAN en bouwt geen binding-tabel op.

## Controle achteraf

1. Verifieer via `show ip dhcp snooping` dat de juiste VLAN's actief zijn, de uplink op `Trusted: yes` staat en access-poorten op `Trusted: no` met een rate-limit staan.
2. Vernieuw op een testclient het IP-adres (`ipconfig /renew`) en controleer dat het MAC- en IP-adres verschijnen in `show ip dhcp snooping binding`.
3. Inspecteer `show ip dhcp snooping statistics` op onverwachte pakketdrops en sla de configuratie op met `copy running-config startup-config`.
