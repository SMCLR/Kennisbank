---
id: cisco-rommon-tftpdnld-image-herstel
title: Cisco-router zonder werkend IOS-image herstellen vanuit ROMMON met tftpdnld
category: cisco
subcategory: Beheer
description: Herstel een Cisco-router die in ROMMON blijft hangen door een IOS-image via TFTP of USB te laden en daarna weer op flash te zetten.
kind: procedure
platform: Cisco IOS / IOS XE routers
difficulty: gevorderd
tech: [Cisco IOS, ROMMON, TFTP]
tags: [rommon, tftpdnld, ios image herstel, usb boot, router recovery]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: Cisco ROMMON en software-installatiehandleidingen | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een router toont `rommon 1 >` als hij geen bruikbaar image kan laden, bijvoorbeeld na een gewist of beschadigd bestand in flash. Vanuit ROMMON laad je tijdelijk een image via USB of TFTP en herstel je daarna de installatie.

## Eerst kijken wat er al is

Verbind via de console. Soms staat er nog een geldig image op flash of USB.

```cisco safe
dir flash:
dir bootflash:
dir usbflash0:
set
```

De naam van het bestandssysteem verschilt per model; `dev` toont op veel platforms welke apparaten beschikbaar zijn. Staat er een goed image, start het dan direct met `boot flash:<bestandsnaam>` (of vanaf USB met de bijbehorende apparaatnaam). Dat is sneller dan TFTP.

## Image laden met tftpdnld

Zet een laptop met TFTP-server op de eerste Ethernetpoort (of de beheerpoort, afhankelijk van het model). Variabelenamen zijn hoofdlettergevoelig.

```cisco change
IP_ADDRESS=192.168.1.2
IP_SUBNET_MASK=255.255.255.0
DEFAULT_GATEWAY=192.168.1.1
TFTP_SERVER=192.168.1.10
TFTP_FILE=<image>.bin
tftpdnld -r
```

De optie `-r` laadt het image alleen in het werkgeheugen en start ervan. Flash blijft ongemoeid.

> [!WAARSCHUWING]
> `tftpdnld` zonder `-r` schrijft naar flash en kan op sommige (oudere) modellen eerst alle bestanden in flash wissen. Lees de melding op het scherm en bevestig niet als er bestanden staan die je nog nodig hebt.

## Blijvend herstellen

Draait de router vanaf het geladen image, kopieer het dan naar flash vanuit IOS en leg het vast als bootimage.

```cisco change admin
copy tftp: flash:
verify /md5 flash:<image>.bin
configure terminal
 boot system flash:<image>.bin
 end
copy running-config startup-config
```

Vergelijk de MD5-waarde met die op de downloadpagina van Cisco.

## Veelvoorkomende fouten

- **Time-out bij TFTP**: verkeerde poort, firewall op de laptop die UDP 69 blokkeert, of een bestandsnaam die niet exact klopt.
- **Image past niet**: controleer of het image voor dit model is en of er genoeg DRAM is.
- **Router komt terug in ROMMON**: controleer met `confreg` of het config-register niet op ROMMON-start staat (normaal `0x2102`).

## Controle achteraf

Herstart de router en controleer of hij zonder tussenkomst opstart.

```cisco safe
show version
dir flash:
show running-config | include boot
```

`show version` moet het juiste image en config-register `0x2102` tonen.

---
id: cisco-catalyst-switch-prompt-boot-herstel
title: Catalyst-switch blijft hangen op de switch:-prompt: boot-variabele en image herstellen
category: cisco
subcategory: Beheer
description: Boot een Catalyst-switch handmatig vanuit de bootloader en zet daarna de juiste boot-variabele terug.
kind: troubleshooting
platform: Cisco Catalyst IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS XE, Catalyst, Bootloader]
tags: [switch prompt, bootloader, boot variabele, packages.conf, flash_init]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: Cisco Catalyst softwareconfiguratiehandleidingen | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Blijft een switch op `switch:` staan, dan draait alleen de bootloader. Meestal wijst de BOOT-variabele naar een bestand dat niet bestaat, staat handmatig booten aan, of is het image beschadigd. Je zoekt het image, start het met de hand en repareert de instelling.

## Onderzoeken in de bootloader

```cisco safe
flash_init
dir flash:
set
```

`flash_init` is vooral op oudere modellen nodig om flash zichtbaar te maken. Let bij `set` op `BOOT` en `MANUAL_BOOT`.

| Wat je ziet | Waarschijnlijke oorzaak |
| --- | --- |
| `BOOT` wijst naar een onbekende naam | Typefout of verwijderd bestand |
| `MANUAL_BOOT=yes` | Switch wacht bewust op een boot-commando |
| Geen `.bin` of `packages.conf` | Image ontbreekt |

## Handmatig starten

Gebruik precies de naam uit `dir flash:`. In install mode (IOS XE) start je `packages.conf`, anders het `.bin`-bestand.

```cisco change
boot flash:packages.conf
boot flash:<image>.bin
```

Ontbreekt het image, dan kun je op modellen met USB-ondersteuning in de bootloader een image van `usbflash0:` starten. Oudere switches ondersteunen ook overdracht via de console met `copy xmodem: flash:<image>.bin`, maar dat duurt lang.

## Instelling blijvend herstellen

Na het opstarten leg je de juiste waarde vast in IOS. Op stackbare IOS XE-switches:

```cisco change admin
configure terminal
 no boot system
 boot system switch all flash:packages.conf
 no boot manual
 end
write memory
```

Op een klassieke switch zoals de 2960 gebruik je `boot system flash:/<image>.bin`.

## Veelvoorkomende fouten

- **Alleen handmatig booten en niets aanpassen**: na de volgende stroomuitval staat de switch weer op `switch:`.
- **Een los .bin als BOOT in install mode**: de switch gaat dan in bundle mode draaien. Gebruik `packages.conf`.
- **Pakketbestanden opruimen met delete**: verwijder in install mode geen `.pkg`-bestanden met de hand; gebruik `install remove inactive`.

## Controle achteraf

```cisco safe
show boot
show version
```

Controleer dat `show boot` het juiste pad toont en dat handmatig booten uit staat. Herstart in een onderhoudsvenster en kijk of de switch zelfstandig opkomt.

---
id: cisco-boot-system-opstartvolgorde
title: Opstartvolgorde van images instellen met boot system op Cisco IOS
category: cisco
subcategory: Beheer
description: Leg met boot system een primair en een terugval-image vast en controleer welke volgorde het apparaat gebruikt.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, IOS XE, flash]
tags: [boot system, terugval image, boot variabele, config-register, show boot]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco IOS Configuration Fundamentals | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met `boot system` bepaal je welk image bij het opstarten wordt geladen. Zet er een tweede achter als terugval, zodat een mislukte upgrade niet meteen in ROMMON eindigt.

## Voor je begint

Controleer dat beide bestanden bestaan en intact zijn.

```cisco safe
dir flash:
verify /md5 flash:<nieuw-image>.bin
show running-config | include boot
show version
```

## Volgorde instellen op een router

De regels worden van boven naar beneden geprobeerd. Verwijder eerst oude regels, anders blijft een oude regel bovenaan staan.

```cisco change admin
configure terminal
 no boot system
 boot system flash:<nieuw-image>.bin
 boot system flash:<oud-image>.bin
 end
write memory
```

Op veel IOS XE-routers heet het bestandssysteem `bootflash:` in plaats van `flash:`.

## Op een Catalyst-switch

Een klassieke switch bewaart de volgorde in de BOOT-variabele. Meerdere images scheid je met een puntkomma in één regel.

```cisco change admin
configure terminal
 boot system flash:/<nieuw-image>.bin;flash:/<oud-image>.bin
 end
write memory
```

Draait een IOS XE-switch in install mode, laat de BOOT-variabele dan naar `packages.conf` wijzen. Versies wissel je daar met de `install`-commando's, niet met losse `.bin`-regels.

## Het config-register

Op routers worden de `boot system`-regels alleen gebruikt als het boot-veld (laatste teken) van het register daarom vraagt.

| Waarde | Gedrag |
| --- | --- |
| `0x2102` | Normaal: volg de `boot system`-regels |
| `0x2100` | Start in ROMMON |
| `0x2142` | Sla de startup-config over |

## Veelvoorkomende fouten

- **Niet opgeslagen**: zonder `write memory` kan de oude volgorde terugkomen.
- **Typefout in de bestandsnaam**: de regel wordt overgeslagen; kopieer de naam uit `dir`.
- **Oud image verwijderd**: dan is de terugvalregel waardeloos.

## Controle achteraf

Controleer de ingestelde volgorde vóór de herstart en het geladen image erna.

```cisco safe
show boot
show running-config | include boot system
show version | include System image
```

`show boot` is er vooral op switches. De regel `System image file is` laat zien welk image werkelijk draait. Is dat het terugval-image, zoek dan in de consolemeldingen waarom het eerste is overgeslagen.

---
id: cisco-iosxe-smu-hot-patches
title: Software Maintenance Upgrades (SMU) en hot patches op IOS XE
category: cisco
subcategory: Beheer
description: Installeer losse fixes op IOS XE zonder volledige upgrade en weet wanneer een herstart nodig is.
kind: procedure
platform: Cisco IOS XE (install mode)
difficulty: gevorderd
tech: [Cisco IOS XE, SMU, install mode]
tags: [smu, hot patch, cold patch, install activate, install commit]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco IOS XE installatie- en upgradehandleidingen | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Software Maintenance Upgrade (SMU) is een pakket met een gerichte fix voor één specifieke IOS XE-release. Zo los je een bug of kwetsbaarheid op zonder het hele image te vervangen.

| Type | Herstart | Betekenis |
| --- | --- | --- |
| Hot patch | Nee | De fix wordt actief terwijl het systeem draait |
| Cold patch | Ja | Activeren herstart het apparaat of de stack |

Het type staat in de bijbehorende readme op de downloadpagina. Een SMU voor een andere release werkt niet, en na een upgrade is de fix alleen aanwezig als die in de nieuwe release zit.

## Voorwaarden controleren

SMU's vereisen install mode.

```cisco safe
show version
show install summary
dir flash: | include smu
```

## Installeren

Kopieer het SMU-bestand naar flash en voer de drie stappen uit.

```cisco change admin
install add file flash:<smu-bestand>.smu.bin
install activate file flash:<smu-bestand>.smu.bin
install commit
```

Bij een cold patch vraagt `install activate` om een herstart. Plan daarvoor een onderhoudsvenster.

Zolang je niet hebt gecommit, loopt er een autoabort-timer. Verloopt die, dan draait het systeem de wijziging automatisch terug. Dat is je vangnet als het apparaat na activeren niet goed werkt. Commit dus pas na een test.

## Terugdraaien

```cisco change admin
install deactivate file flash:<smu-bestand>.smu.bin
install commit
install remove inactive
```

`install remove inactive` verwijdert niet-gebruikte pakketbestanden van flash. Bevestig pas als je de getoonde lijst hebt gecontroleerd.

## Veelvoorkomende fouten

- **Commit vergeten**: de fix verdwijnt na het verlopen van de timer, terwijl iedereen denkt dat hij is geïnstalleerd.
- **Hot patch aannemen**: lees de readme; sommige SMU's herstarten de hele stack.
- **Bundle mode**: converteer eerst volgens de upgradehandleiding van je platform; dat is een aparte wijziging.

## Controle achteraf

```cisco safe
show install summary
show version
show logging | include INSTALL
```

In `show install summary` hoort de SMU de status `C` (activated en committed) te hebben. `U` betekent geactiveerd maar nog niet gecommit. Controleer ook of de dienst waarvoor je patchte nu goed werkt en leg versie en SMU vast in de documentatie.

---
id: cisco-smart-install-vstack-uitschakelen
title: Cisco Smart Install (vstack): het beveiligingsrisico en uitschakelen
category: cisco
subcategory: Beveiliging
description: Controleer of Smart Install actief is en zet de dienst uit om misbruik via TCP-poort 4786 te voorkomen.
kind: procedure
platform: Cisco IOS / IOS XE switches
difficulty: gemiddeld
tech: [Cisco IOS, Smart Install, ACL]
tags: [smart install, vstack, tcp 4786, hardening, no vstack]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: Cisco Security Advisories | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Smart Install is bedoeld om nieuwe switches zonder handwerk te voorzien van een image en configuratie. Het protocol luistert op TCP-poort 4786 en vraagt geen authenticatie. Wie die poort kan bereiken, kan op een kwetsbare clientswitch onder meer de configuratie opvragen of vervangen en een ander image laten laden. Daarnaast zijn er ernstige lekken in de dienst gevonden, zoals CVE-2018-0171. Zet Smart Install uit als je het niet gebruikt.

## Controleren

```cisco safe
show vstack config
show tcp brief all
```

Kijk in de eerste uitvoer naar de rol en of Smart Install enabled of disabled is. Zie je in de tweede uitvoer een luisterende socket op poort 4786, dan is de dienst bereikbaar.

## Uitschakelen

```cisco change admin
configure terminal
 no vstack
 end
write memory
```

## Als no vstack niet kan

Ken jouw softwareversie het commando niet, of heb je Smart Install tijdelijk nodig, beperk dan de toegang met een ACL en plan een update.

```cisco change
configure terminal
 ip access-list extended BLOCK-SMI
  deny tcp any any eq 4786
  permit ip any any
 interface Vlan10
  ip access-group BLOCK-SMI in
 end
```

Pas de ACL toe op elke Layer 3-interface waarlangs verkeer de switch kan bereiken. Eén vergeten VLAN-interface laat de deur open. Gebruik je een Smart Install director, voeg dan boven de deny-regel een permit voor alleen dat adres toe.

## Veelvoorkomende fouten

- **Alleen de core controleren**: juist oudere access-switches hebben de dienst aan staan.
- **Instelling niet nagaan na herstart**: op sommige releases bleef `no vstack` niet behouden.
- **Nieuwe switches vergeten**: neem `no vstack` op in je standaardconfiguratie.

## Controle achteraf

Herhaal de controle, ook na de eerstvolgende herstart.

```cisco safe
show vstack config
show tcp brief all
show running-config | include vstack
```

Smart Install moet disabled zijn en poort 4786 mag niet meer luisteren. Test eventueel vanaf een beheerstation in een toegestaan testnetwerk of de poort gesloten is, en controleer de logging op eerdere verdachte wijzigingen in de configuratie.

---
id: cisco-device-tracking-sisf
title: Device tracking (SISF) op Catalyst-switches: policies en de bindingstabel
category: cisco
subcategory: Switching
description: Beheer hoe IOS XE de IP- en MAC-koppelingen van hosts bijhoudt met device-tracking-policies.
kind: concept
platform: Cisco IOS XE 16.x en nieuwer
difficulty: gevorderd
tech: [Cisco IOS XE, SISF, Catalyst]
tags: [device tracking, sisf, bindingstabel, policy, ip-mac koppeling]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco Catalyst Security Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Switch Integrated Security Features (SISF) volgt welke hosts achter welke poort zitten. De switch leert uit onder meer ARP, Neighbor Discovery en DHCP een koppeling van IP-adres, MAC-adres, VLAN en interface. Functies zoals 802.1X met downloadbare ACL's en verschillende first-hop-beveiligingen gebruiken die tabel. SISF vervangt het oudere `ip device tracking`.

## Beveiligingsniveaus

| Niveau | Gedrag |
| --- | --- |
| `glean` | Alleen leren, niets blokkeren |
| `inspect` | Leren en berichten controleren, ongeldige worden gedropt |
| `guard` | Als inspect, en daarnaast berichten van niet-vertrouwde bronnen zoals ongewenste DHCP-servers of RA's tegenhouden |

Een zelfgemaakte policy staat standaard op `guard`. Kies bewust, zeker op een bestaand netwerk.

## Policy maken en koppelen

```cisco change
configure terminal
 device-tracking policy DT-ACCESS
  security-level glean
  tracking enable
 exit
 interface GigabitEthernet1/0/5
  device-tracking attach-policy DT-ACCESS
 exit
 vlan configuration 10
  device-tracking attach-policy DT-ACCESS
 end
```

Koppelen kan per poort of per VLAN; meestal volstaat een van beide.

Op uplinks wil je geen bindingen van hosts achter andere switches leren.

```cisco change
configure terminal
 device-tracking policy DT-UPLINK
  device-role switch
  trusted-port
 exit
 interface TenGigabitEthernet1/1/1
  device-tracking attach-policy DT-UPLINK
 end
```

## Tabel bekijken

```cisco safe
show device-tracking policies
show device-tracking database
```

De status `REACHABLE` betekent recent gezien; `STALE` betekent dat de host een tijdje stil was.

## Veelvoorkomende fouten

- **Guard op een poort met een legitieme DHCP-server**: antwoorden verdwijnen. Controleer rol en niveau.
- **Uplinks niet als switchpoort gemarkeerd**: de tabel vult zich met hosts van het hele netwerk.
- **Meldingen over dubbele IP-adressen**: sommige besturingssystemen zien probes van de switch als conflict. Raadpleeg de Cisco-documentatie voor het bronadres van de probes.
- **Tabel leegmaken tijdens productie**: `clear device-tracking database` verwijdert bindingen waar andere functies op steunen.

## Controle achteraf

Controleer met `show device-tracking policies` dat elke policy op de bedoelde poort of het bedoelde VLAN staat. Sluit een testclient aan, controleer dat zijn IP- en MAC-adres met de juiste interface in de database verschijnen en dat DHCP en netwerktoegang nog werken.

---
id: cisco-vacl-vlan-access-map
title: VLAN access-maps (VACL) op Cisco Catalyst: verkeer binnen een VLAN filteren
category: cisco
subcategory: Switching
description: Filter verkeer tussen hosts in hetzelfde VLAN met vlan access-map en vlan filter.
kind: procedure
platform: Cisco Catalyst IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS XE, VACL, ACL]
tags: [vacl, vlan access-map, vlan filter, segmentatie, lateral movement]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco Catalyst Security Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een router-ACL ziet verkeer pas als het gerouteerd wordt. Met een VLAN access-map filter je ook verkeer dat binnen één VLAN wordt geswitcht, bijvoorbeeld om SMB tussen werkplekken te blokkeren.

## Opbouw

1. Een ACL selecteert verkeer. `permit` betekent hier alleen: dit pakket hoort bij de selectie.
2. De access-map koppelt aan die selectie een actie: `drop` of `forward`.
3. `vlan filter` past de map toe op een of meer VLAN's.

## Voorbeeld: SMB tussen werkplekken in VLAN 10 blokkeren

```cisco change
configure terminal
 ip access-list extended SMB-ONDERLING
  permit tcp 10.10.10.0 0.0.0.255 10.10.10.0 0.0.0.255 eq 445
 exit
 vlan access-map VACL-V10 10
  match ip address SMB-ONDERLING
  action drop
 vlan access-map VACL-V10 20
  action forward
 exit
 vlan filter VACL-V10 vlan-list 10
 end
```

Volgnummer 20 heeft geen `match` en laat al het overige verkeer door.

> [!WAARSCHUWING]
> Vergeet je de laatste forward-regel, dan wordt IP-verkeer dat nergens matcht gedropt en ligt het VLAN plat.

## Aandachtspunten

- Een VACL heeft geen richting. Hij geldt voor al het verkeer in het VLAN, ook voor verkeer dat het VLAN in of uit wordt gerouteerd.
- De filtering gebeurt per switch. Hosts op een andere switch bescherm je alleen als de map ook daar staat.
- Een bestandsserver in hetzelfde subnet valt ook onder de selectie. Zet daarvoor eerst een regel met `action forward` en een ACL voor die server, met een lager volgnummer.

## Veelvoorkomende fouten

- **`deny` in de ACL gebruiken om te blokkeren**: een deny betekent dat het pakket niet matcht en naar de volgende regel gaat.
- **Alleen op de core toepassen**: verkeer tussen twee poorten op een access-switch komt daar nooit.
- **Verkeerde VLAN-lijst**: controleer het VLAN van de poorten met `show vlan brief`.

## Controle achteraf

```cisco safe
show vlan access-map
show vlan filter
show ip access-lists SMB-ONDERLING
```

Test vanaf een werkplek in VLAN 10 dat poort 445 naar een andere werkplek niet meer bereikbaar is, en dat gateway, DNS en bestandsserver nog wel werken. Tellers op de ACL worden niet op elk platform bijgewerkt, dus vertrouw vooral op de test.

---
id: cisco-pacl-port-acl
title: Port ACL's (PACL) op Cisco-switchpoorten toepassen
category: cisco
subcategory: Switching
description: Zet een ACL direct op een Layer 2-poort en begrijp hoe die samenwerkt met VACL's en router-ACL's.
kind: procedure
platform: Cisco Catalyst IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS XE, PACL, ACL]
tags: [pacl, port acl, ip access-group, layer 2, verwerkingsvolgorde]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco Catalyst Security Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een port ACL filtert verkeer op de fysieke switchpoort waar het binnenkomt, dus voordat het wordt geswitcht. Handig voor een apparaat dat maar een paar diensten nodig heeft, zoals een kiosk of camera.

## Configureren

Voorbeeld: een camera mag alleen DHCP gebruiken en HTTPS-verkeer met de opnameserver voeren.

```cisco change
configure terminal
 ip access-list extended PACL-CAMERA
  permit udp any eq bootpc any eq bootps
  permit tcp any host 10.20.0.10 eq 443
  permit tcp any eq 443 host 10.20.0.10
  deny ip any any log
 exit
 interface GigabitEthernet1/0/5
  switchport mode access
  ip access-group PACL-CAMERA in
 end
```

De derde regel is voor antwoorden van de camera als de server de verbinding opzet. PACL's zijn niet stateful. Voor niet-IP-verkeer bestaat `mac access-group <naam> in` met een MAC-ACL.

## Plaats in de verwerking

Voor inkomend verkeer kun je met drie soorten filters te maken hebben:

| Filter | Plaats | Richting |
| --- | --- | --- |
| PACL | Layer 2-poort | Meestal alleen inkomend |
| VACL | VLAN | Geen richting |
| Router-ACL | SVI of routed poort | Inkomend of uitgaand |

Doorgaans komt de PACL eerst, dan de VACL en dan de router-ACL. Op sommige platforms vervangt een PACL de andere inkomende filters voor die poort in plaats van ze te stapelen. Controleer dit in de configuratiehandleiding van jouw model voordat je erop vertrouwt.

## Veelvoorkomende fouten

- **DHCP vergeten**: het apparaat krijgt geen adres door de afsluitende deny.
- **PACL op een trunk**: de lijst geldt dan voor alle VLAN's op die trunk.
- **ACL op een EtherChannel-lid**: dat wordt niet ondersteund.
- **Alleen de poort beveiligen**: verhuist het apparaat naar een andere poort, dan geldt de ACL daar niet.

## Controle achteraf

```cisco safe
show ip interface GigabitEthernet1/0/5
show ip access-lists PACL-CAMERA
show running-config interface GigabitEthernet1/0/5
```

Test dat de camera een adres krijgt en de opnameserver bereikt, en dat een andere bestemming niet bereikbaar is. Test dit door tijdelijk een laptop op de poort te zetten. Hardwarematige tellers en `log`-meldingen zijn niet op elk platform volledig.

---
id: cisco-interface-templates-macros
title: Poortconfiguratie hergebruiken op IOS XE met interface templates en macro's
category: cisco
subcategory: Switching
description: Leg standaardinstellingen voor poorten vast in een interface template of macro en pas ze gecontroleerd toe.
kind: template
platform: Cisco Catalyst IOS XE
difficulty: gemiddeld
tech: [Cisco IOS XE, interface template, macro]
tags: [interface template, source template, smartport macro, standaardisatie, poortprofiel]
wp: [B1-K2-W1, B1-K3-W2]
status: general
source: Cisco Catalyst IOS XE Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tientallen poorten met de hand instellen geeft verschillen en fouten. Met een template of macro leg je de standaard één keer vast.

| Kenmerk | Interface template | Macro |
| --- | --- | --- |
| Werking | Poort verwijst naar de template | Commando's worden eenmalig ingevoerd |
| Latere wijziging | Werkt door op gekoppelde poorten | Opnieuw toepassen |
| Variabelen | Nee | Ja |

## Interface template

```cisco change
configure terminal
 template WERKPLEK
  description Standaard werkplek
  switchport mode access
  switchport access vlan 10
  spanning-tree portfast
  spanning-tree bpduguard enable
 exit
 interface range GigabitEthernet1/0/1 - 12
  source template WERKPLEK
 end
```

Een instelling die rechtstreeks op de interface staat, gaat voor op dezelfde instelling uit de template. Zet een poort daarom eerst schoon met `default interface` als er oude configuratie op staat. Let op: dat wist alle instellingen van die poort.

## Macro met variabele

Een macro sluit je af met `@` op een eigen regel.

```cisco change
configure terminal
 macro name TOEGANG
 switchport mode access
 switchport access vlan $VLAN
 spanning-tree portfast
 @
 interface GigabitEthernet1/0/20
  macro apply TOEGANG $VLAN 20
 end
```

Met `macro trace` in plaats van `macro apply` zie je elk commando terwijl het wordt uitgevoerd, wat helpt bij fouten.

## Veelvoorkomende fouten

- **Template aanpassen zonder de impact te kennen**: de wijziging raakt direct alle gekoppelde poorten.
- **Macro niet idempotent**: oude instellingen blijven staan als de macro ze niet overschrijft.
- **Variabele verkeerd getypt**: de naam bij het toepassen moet exact gelijk zijn.
- **Alleen show running-config lezen**: bij templates zie je daar slechts de verwijzing.

## Controle achteraf

```cisco safe
show running-config interface GigabitEthernet1/0/1
show derived-config interface GigabitEthernet1/0/1
show parser macro brief
show interfaces status
```

`show derived-config` toont de samengevoegde instellingen van interface en template. Controleer VLAN en PortFast op een paar poorten en sla daarna pas op met `write memory`.

---
id: cisco-output-drops-buffers-microbursts
title: Output drops op Cisco-switchpoorten: buffers, microbursts en hold-queue
category: cisco
subcategory: Troubleshooting
description: Herken waardoor output drops oplopen en onderzoek gericht of het om congestie, microbursts of buffers gaat.
kind: troubleshooting
platform: Cisco Catalyst IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS XE, QoS, Catalyst]
tags: [output drops, microburst, buffers, hold-queue, congestie]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Cisco Catalyst troubleshooting-documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Output drops ontstaan als er meer verkeer naar een poort moet dan die op dat moment kan versturen en de buffer vol is. Je wilt weten of het structureel is of uit korte pieken bestaat.

## Eerst meten

Eén teller zegt weinig. Noteer de waarde en kijk hoe snel hij oploopt.

```cisco safe
show interfaces GigabitEthernet1/0/10
show interfaces counters errors
show platform hardware fed switch active qos queue stats interface GigabitEthernet1/0/10
```

Het laatste commando geldt voor platforms zoals de Catalyst 9000 en toont drops per wachtrij. Wil je opnieuw beginnen te tellen, gebruik dan `clear counters` nadat je de oude waarden hebt vastgelegd.

## Oorzaken herkennen

| Beeld | Waarschijnlijke oorzaak |
| --- | --- |
| Hoge gemiddelde belasting | Structurele congestie |
| Lage gemiddelde belasting, toch drops | Microbursts |
| Verkeer van 10 Gb/s naar 1 Gb/s | Snelheidsverschil |
| Drops in één wachtrij | QoS-verdeling |

## Microbursts onderzoeken

Een microburst duurt milliseconden. Het gemiddelde in `show interfaces` verbergt die, ook met `load-interval 30`. Maak een SPAN-kopie van het verkeer en bekijk in Wireshark een I/O-grafiek met een interval van 1 ms. Let op: de SPAN-doelpoort moet snel genoeg zijn, anders mist de opname juist de pieken.

## Maatregelen

1. Verhoog de capaciteit: snellere poort of EtherChannel.
2. Spreid zware taken zoals back-ups in de tijd.
3. Geef gevoelig verkeer met QoS een eigen wachtrij.
4. Sta op een Catalyst 9000 meer gebruik van de gedeelde buffer toe.

```cisco change admin
configure terminal
 qos queue-softmax-multiplier 1200
 end
```

Het commando `hold-queue <aantal> out` vergroot de softwarewachtrij van een interface, vooral relevant op routers. Hardwarematig geswitcht verkeer gaat daar niet doorheen, dus op switchpoorten lost het meestal niets op.

## Veelvoorkomende fouten

- **Alleen naar het totaal kijken**: oude drops van maanden geleden lijken actueel.
- **Buffers vergroten bij structurele overbelasting**: dat voegt vertraging toe en stelt drops alleen uit.
- **CRC-fouten en drops verwarren**: CRC wijst op bekabeling, output drops op congestie.

## Controle achteraf

Vergelijk de tellers voor en na de maatregel over een vergelijkbare periode, inclusief het drukke moment.

```cisco safe
show interfaces GigabitEthernet1/0/10 | include drops|rate
show interfaces counters errors
```

De toename moet duidelijk lager zijn en gebruikers of applicaties mogen geen vertraging meer melden.
