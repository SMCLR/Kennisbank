---
id: cisco-catalyst-switchfamilies-overzicht
title: Cisco Catalyst-switchfamilies: 1000, 9200, 9300, 9400 en 9500 vergeleken
category: cisco
subcategory: beheer en hardware
description: Overzicht van de gangbare Catalyst-series en hun plek in de access-, distributie- en corelaag.
kind: reference
platform: Cisco Catalyst (IOS en IOS XE)
difficulty: beginner
tech: [Cisco Catalyst, IOS XE]
tags: [cisco, catalyst, switch, access, distributie, core]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Cisco Catalyst-switches | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Snel inschatten welke Catalyst-serie je voor je hebt en waarvoor die bedoeld is. Exacte poortaantallen, PoE-budgetten en doorvoer verschillen per model; controleer die altijd in de datasheet.

## Overzicht

| Serie | Bouwvorm | Besturingssysteem | Typische laag | Stapelen of koppelen |
|---|---|---|---|---|
| Catalyst 1000 | vast, compact | IOS | access in kleine omgevingen | niet stapelbaar zoals de 9000-serie |
| Catalyst 9200 en 9200L | vast | IOS XE | access in vestiging of middelgroot netwerk | StackWise |
| Catalyst 9300 | vast | IOS XE | access in campus, ook kleine distributie | StackWise, op sommige modellen StackPower |
| Catalyst 9400 | modulair chassis | IOS XE | grote access of distributie | supervisors en lijnkaarten, StackWise Virtual |
| Catalyst 9500 | vast, snelle poorten | IOS XE | distributie en core | StackWise Virtual |

## Kiezen per laag

- **Access**: hier sluit je werkplekken, telefoons en access points aan. Let op PoE-budget, uplinksnelheid en of stapelen nodig is.
- **Distributie**: bundelt accessswitches en routeert tussen VLAN's. Redundante voeding en voldoende 10G-poorten of sneller zijn hier belangrijk.
- **Core**: verwerkt vooral veel verkeer tussen distributieblokken. Hoge poortsnelheid en redundantie wegen zwaarder dan PoE.

In kleinere netwerken zijn distributie en core vaak samengevoegd (collapsed core).

## Licenties en levenscyclus

Op de Catalyst 9000-serie bepaalt het licentieniveau (Network Essentials of Network Advantage) welke functies beschikbaar zijn, vooral bij geavanceerde routing. Controleer vóór aanschaf of hergebruik ook de end-of-sale- en end-of-supportdata van het model.

## Het apparaat herkennen

```text
show version
show inventory
show switch
show license summary
```

`show version` toont model en softwareversie, `show inventory` de productcodes en serienummers van onderdelen en `show switch` de leden van een stack (alleen op stapelbare modellen).

## Controle achteraf

Noteer per switch het model (PID), serienummer, softwareversie, licentieniveau en de rol in het netwerk. Vergelijk dit met de documentatie en pas die aan waar ze afwijkt.

---
id: cisco-routerfamilies-isr-catalyst-8000
title: Cisco-routerfamilies: ISR 1000, ISR 4000 en Catalyst 8000 Edge
category: cisco
subcategory: beheer en hardware
description: Vergelijking van gangbare Cisco-routerplatformen voor vestigingen en hoofdkantoren.
kind: reference
platform: Cisco IOS XE
difficulty: gemiddeld
tech: [Cisco IOS XE, Routing]
tags: [cisco, router, isr, catalyst 8000, wan, vestiging]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Cisco routers | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een bestaand routerplatform herkennen en bij vervanging de juiste klasse kiezen. Alle hieronder genoemde series draaien IOS XE, dus de basisopdrachten in de CLI komen grotendeels overeen.

## Vergelijking

| Familie | Inzet | Uitbreiding | Aandachtspunt |
|---|---|---|---|
| ISR 1000 | kleine vestiging | beperkt; meestal vaste poorten, soms ingebouwde LTE of wifi | controleer per model wat ingebouwd is |
| ISR 4000 (4200, 4300, 4400) | vestiging tot hoofdkantoor | modulair met NIM-sleuven, op grotere modellen ook SM-X | oudere generatie, verkoop beëindigd of aflopend |
| Catalyst 8200 en 8300 | vestiging, opvolger van veel ISR-modellen | modules, aantal en type per model | geschikt voor SD-WAN |
| Catalyst 8500 | aggregatie op hoofdkantoor of datacenter | snelle ingebouwde poorten | bedoeld voor veel tunnels en bandbreedte |
| Catalyst 8000V | virtuele router | niet van toepassing | draait op een hypervisor of in de cloud |

## Waar let je op bij de keuze

1. **Werkelijke doorvoer met diensten aan.** Versleuteling, NAT en inspectie verlagen de snelheid. Vergelijk dus niet alleen de maximale routeringssnelheid.
2. **Licentie en doorvoerniveau.** Op veel modellen begrenst de licentie de bandbreedte, met name voor versleuteld verkeer.
3. **Modules.** Een bestaande WAN- of voicemodule past niet automatisch in het nieuwe platform. Controleer de compatibiliteit per module.
4. **Beheerwijze.** Een router kan zelfstandig via de CLI worden beheerd of onder een SD-WAN-controller. Dat bepaalt hoe je configureert.
5. **Levenscyclus.** Zoek de end-of-sale- en end-of-supportdata op in de officiële aankondigingen van Cisco.

## Platform en modules uitlezen

```text
show version
show inventory
show platform
show license summary
show ip interface brief
```

`show inventory` is het meest bruikbaar bij vervanging: je ziet de productcode van het chassis, de voeding en elke geplaatste module.

## Controle achteraf

Leg vast welk model, welke softwareversie, licentie en modules aanwezig zijn, en welke WAN-aansluitingen en diensten in gebruik zijn. Controleer dat elk van die punten in het voorgestelde vervangende model terugkomt.

---
id: cisco-sfp-compatibiliteit-unsupported-transceiver
title: Cisco SFP-modules: compatibiliteit en de melding unsupported transceiver
category: cisco
subcategory: switching
description: Waarom een Cisco-switch een SFP weigert, hoe je compatibiliteit controleert en wat de risico's van derde-partijmodules zijn.
kind: troubleshooting
platform: Cisco IOS en IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, SFP, Glasvezel]
tags: [cisco, sfp, transceiver, compatibiliteit, err-disabled, gbic-invalid]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Cisco Transceiver Compatibility Matrix | https://tmgmatrix.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vaststellen waarom een SFP niet werkt en een verantwoorde oplossing kiezen. Typische signalen zijn een logmelding over een unsupported transceiver, een poort in `err-disabled` met oorzaak `gbic-invalid`, of een module die niet wordt herkend.

## Oorzaken

| Oorzaak | Toelichting |
|---|---|
| Derde-partijmodule | De switch leest de identificatie uit de module en herkent die niet als Cisco |
| Niet ondersteund op dit platform | Een echte Cisco-module werkt niet op elk model of in elke sleuf |
| Software te oud | Ondersteuning voor een module begint vanaf een bepaalde versie |
| Defect of slecht geplaatst | Module niet goed vergrendeld of beschadigd |

## Controleren

```text
show interfaces status err-disabled
show inventory
show interfaces transceiver detail
show logging
show version
```

1. Noteer switchmodel, softwareversie en productcode van de module.
2. Zoek die combinatie op in de Cisco Transceiver Compatibility Matrix.
3. Test de module in een andere poort, of een bekende goede module in deze poort.
4. `show interfaces transceiver detail` toont zend- en ontvangstvermogen als de module DOM ondersteunt.

## Herstellen

De juiste oplossing is een ondersteunde module of een software-update. Haal daarna de poort uit `err-disabled`:

```text
configure terminal
 interface TenGigabitEthernet1/1/1
  shutdown
  no shutdown
```

## Niet-ondersteunde module toch toestaan

Op veel platformen bestaan deze verborgen opdrachten. Ze werken niet overal en zijn niet door Cisco ondersteund.

```text
configure terminal
 service unsupported-transceiver
 no errdisable detect cause gbic-invalid
```

Risico's: Cisco TAC kan vragen de module te verwijderen voordat er verder wordt geholpen, DOM-waarden kunnen ontbreken of onjuist zijn en na een software-update kan de module alsnog worden geweigerd. Gebruik dit alleen met toestemming van de beheerder en leg het vast.

## Controle achteraf

Controleer met `show interfaces status` dat de poort `connected` is, kijk in `show interfaces` of de CRC- en inputfouten niet oplopen en bevestig dat er geen nieuwe transceivermeldingen in het log staan.

---
id: cisco-sdm-templates-catalyst
title: SDM-templates op Cisco Catalyst-switches: TCAM-verdeling bekijken en wijzigen
category: cisco
subcategory: switching
description: Wat SDM-templates zijn, wanneer je ze aanpast en hoe je de verdeling controleert.
kind: procedure
platform: Cisco Catalyst (IOS en IOS XE)
difficulty: gevorderd
tech: [Cisco Catalyst, SDM, TCAM]
tags: [cisco, sdm, tcam, template, show sdm prefer, reload]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Cisco Catalyst configuratiehandleidingen | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een switch heeft een beperkte hoeveelheid TCAM en andere hardwaretabellen voor MAC-adressen, routes, ACL-regels en QoS. Een SDM-template (Switching Database Manager) bepaalt hoe die ruimte wordt verdeeld. Meer ruimte voor het ene betekent minder voor het andere.

## Wanneer aanpassen

- Een functie vraagt om een ander template, bijvoorbeeld statisch routeren op sommige Catalyst 2960-modellen.
- IPv6 is nodig op een ouder model dat standaard alleen IPv4-ruimte reserveert.
- Het log meldt dat een hardwaretabel vol is.

Zonder zo'n aanleiding laat je de standaardinstelling staan.

## Huidige verdeling bekijken

```text
show sdm prefer
```

Op Catalyst 9000 kun je daarnaast het werkelijke gebruik opvragen:

```text
show platform hardware fed switch active fwd-asic resource tcam utilization
```

## Template wijzigen

De beschikbare namen verschillen per model en softwareversie. Vraag ze eerst op:

```text
configure terminal
 sdm prefer ?
```

| Voorbeeld | Platform |
|---|---|
| `sdm prefer lanbase-routing` | Catalyst 2960-serie die dit ondersteunt |
| `sdm prefer dual-ipv4-and-ipv6 default` | verschillende oudere Catalyst-modellen |

Op Catalyst 9000 is de keuze per serie anders en soms is er maar één vast template.

Stappen:

1. Noteer het huidige template en maak een back-up van de configuratie.
2. Plan een onderhoudsvenster: de wijziging werkt pas na een herstart.
3. Kies het template met `sdm prefer <naam>`.
4. Sla op en herstart.

```text
copy running-config startup-config
reload
```

In een stack geldt het template voor alle leden, en de hele stack moet herstarten.

## Terugdraaien

Stel met `sdm prefer` het genoteerde oude template weer in, sla op en herstart opnieuw.

## Controle achteraf

Voer na de herstart `show sdm prefer` uit en controleer dat het nieuwe template actief is. Test de functie waarvoor je wijzigde en kijk met `show logging` of er geen meldingen over volle tabellen zijn.

---
id: cisco-interfacenamen-slot-module-poort
title: Cisco-interfacenamen begrijpen: FastEthernet, GigabitEthernet, TenGigabit en slot/module/poort
category: cisco
subcategory: basis CLI
description: Naamgeving en nummering van interfaces op Cisco-switches en -routers, inclusief afkortingen en stacknummers.
kind: reference
platform: Cisco IOS en IOS XE
difficulty: beginner
tech: [Cisco IOS]
tags: [cisco, interface, gigabitethernet, stack, naamgeving, afkorting]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Cisco IOS interfaceconfiguratie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Uit een interfacenaam kunnen aflezen om welk type poort het gaat en waar die fysiek zit, zodat je niet de verkeerde poort configureert.

## Typen en afkortingen

| Naam | Afkorting | Snelheid |
|---|---|---|
| FastEthernet | Fa | tot 100 Mbit/s |
| GigabitEthernet | Gi | tot 1 Gbit/s |
| TwoGigabitEthernet | Tw | tot 2,5 Gbit/s |
| TenGigabitEthernet | Te | tot 10 Gbit/s |
| TwentyFiveGigE | Twe | tot 25 Gbit/s |
| FortyGigabitEthernet | Fo | 40 Gbit/s |
| HundredGigE | Hu | 100 Gbit/s |

De naam geeft het poorttype aan, niet de snelheid die nu is onderhandeld. Een Gi-poort kan op 100 Mbit/s draaien.

## Nummering

| Voorbeeld | Betekenis |
|---|---|
| `Fa0/1` | module 0, poort 1 op een niet-stapelbare switch |
| `Gi1/0/5` | stacklid 1, module 0, poort 5 |
| `Te2/1/1` | stacklid 2, uplinkmodule 1, poort 1 |
| `Gi0/0/1` | op bijvoorbeeld een ISR 4000: slot 0, subslot 0, poort 1 |
| `Gi0/0.10` | subinterface 10 van poort Gi0/0 |

Op een switch staat het eerste cijfer bij stapelbare modellen voor het lidnummer, ook als er maar één switch is. Op Catalyst 9000 is `Gi0/0` de aparte managementpoort.

## Logische interfaces

`Vlan10` (Vl10), `Loopback0` (Lo0), `Port-channel1` (Po1) en `Tunnel0` (Tu0) hebben geen eigen fysieke aansluiting.

## Opzoeken en afkorten

```text
show ip interface brief
show interfaces status
show interfaces description
```

In de configuratie mag je afkorten zolang de afkorting uniek is:

```text
configure terminal
 interface gi1/0/5
```

`show interfaces status` werkt op switches, niet op gewone routerpoorten.

## Controle achteraf

Controleer vóór een wijziging met `show interfaces description` en `show mac address-table interface <interface>` dat je de bedoelde poort hebt. Vergelijk het poortnummer met de opdruk op het apparaat en let bij een stack op het lidnummer.

---
id: cisco-managementpoort-mgmt-vrf
title: Out-of-band beheer via de managementpoort en Mgmt-vrf op Catalyst 9000
category: cisco
subcategory: beheer en hardware
description: Hoe je de aparte managementpoort configureert en waarom die in een eigen VRF zit.
kind: procedure
platform: Cisco Catalyst 9000 (IOS XE)
difficulty: gemiddeld
tech: [Cisco IOS XE, VRF, SSH]
tags: [cisco, catalyst 9000, mgmt-vrf, out-of-band, managementpoort, ssh]
wp: [B1-K1-W3, B1-K2-W1]
status: general
source: Cisco Catalyst 9000 configuratiehandleidingen | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De switch beheren via een eigen netwerk, los van het gebruikersverkeer. De poort `GigabitEthernet0/0` zit standaard in de VRF `Mgmt-vrf`. Die heeft een eigen routeringstabel, zodat beheerverkeer niet naar de productiepoorten wordt gerouteerd en een routefout in productie het beheer niet meeneemt.

## Configureren

Vervang de adressen door die van je beheernetwerk.

```text
configure terminal
 interface GigabitEthernet0/0
  ip address 192.0.2.11 255.255.255.0
  no shutdown
 exit
 ip route vrf Mgmt-vrf 0.0.0.0 0.0.0.0 192.0.2.1
```

Laat de regel `vrf forwarding Mgmt-vrf` op de interface staan.

## Diensten in de juiste VRF

IOS XE gebruikt standaard de globale routeringstabel. Geef de VRF dus per dienst op:

```text
configure terminal
 ntp server vrf Mgmt-vrf 192.0.2.20
 logging host 192.0.2.30 vrf Mgmt-vrf
 ip tftp source-interface GigabitEthernet0/0
```

## SSH met toegangsbeperking

SSH en een lokale gebruiker moeten al zijn ingericht. Heeft de vty-lijn een `access-class`, voeg dan `vrf-also` toe, anders worden verbindingen via de VRF geweigerd.

```text
configure terminal
 ip access-list standard BEHEER
  permit 192.0.2.0 0.0.0.255
 exit
 line vty 0 15
  transport input ssh
  access-class BEHEER in vrf-also
```

De lijst geldt ook voor beheer via andere interfaces. Controleer dat je eigen adres erin valt en houd een consolesessie achter de hand.

## Testen

```text
show vrf
show ip route vrf Mgmt-vrf
ping vrf Mgmt-vrf 192.0.2.1
```

Een gewone `ping` zonder `vrf` gebruikt de globale tabel en mislukt dan, ook als alles goed staat.

## Controle achteraf

Open vanaf het beheernetwerk een nieuwe SSH-sessie, controleer met `show ntp associations` en op de syslogserver of de diensten aankomen en sla pas daarna op met `copy running-config startup-config`.

---
id: cisco-mode-knop-leds-catalyst
title: Mode-knop en ledjes op Cisco Catalyst-switches aflezen
category: cisco
subcategory: beheer en hardware
description: Betekenis van de systeem-, status-, duplex-, snelheids- en PoE-leds en het wisselen met de mode-knop.
kind: reference
platform: Cisco Catalyst (onder andere 2960 en 9300)
difficulty: beginner
tech: [Cisco Catalyst, PoE]
tags: [cisco, led, mode-knop, syst, poe, storing]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Cisco Catalyst hardware-installatiehandleidingen | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op locatie zonder laptop al zien of een switch of poort een probleem heeft. De betekenis verschilt iets per model; de hardwarehandleiding van het model is leidend.

## SYST-led

| Led | Betekenis |
|---|---|
| uit | geen voeding |
| groen knipperend | opstarten (op veel modellen) |
| groen | normaal in bedrijf |
| amber | wel voeding, maar er is een fout |

## Mode-knop

Elke korte druk wisselt wat de poortleds tonen. Het lampje naast STAT, DUPLX, SPEED, PoE en eventueel STACK geeft de actieve weergave aan. Na korte tijd valt de switch terug op STAT.

Houd de knop niet ingedrukt: lang indrukken kan op sommige modellen een installatie- of herstelfunctie starten.

## Poortleds per weergave

| Weergave | Led | Betekenis |
|---|---|---|
| STAT | uit | geen link of uitgeschakeld |
| STAT | groen | link |
| STAT | groen knipperend | verkeer |
| STAT | groen en amber afwisselend | linkfout |
| STAT | amber | poort stuurt geen verkeer door, bijvoorbeeld door STP |
| DUPLX | uit / groen | half / full duplex |
| SPEED | uit / groen / groen knipperend | 10 / 100 / 1000 Mbit/s op 10/100/1000-poorten |
| PoE | uit | geen voeding geleverd |
| PoE | groen | voeding geleverd |
| PoE | groen en amber afwisselend | geweigerd, budget onvoldoende |
| PoE | amber knipperend | uitgeschakeld door een fout |
| PoE | amber | PoE op de poort uitgeschakeld |

Multigigabitpoorten gebruiken voor SPEED een ander knipperpatroon.

## Bevestigen in de CLI

```text
show interfaces status
show spanning-tree interface GigabitEthernet1/0/1
show power inline
show environment all
```

## Controle achteraf

Bevestig wat je op de leds zag altijd in de CLI of het log voordat je iets vervangt. Controleer na het herstel dat SYST groen is en de poort in de STAT-weergave groen brandt of knippert.

---
id: cisco-interface-range-macro
title: Cisco interface range en define interface-range: veel poorten tegelijk configureren
category: cisco
subcategory: basis CLI
description: Meerdere poorten snel en foutloos instellen met interface range en benoemde macro's.
kind: command
platform: Cisco IOS en IOS XE (switches)
difficulty: beginner
tech: [Cisco IOS]
tags: [cisco, interface range, macro, poorten, vlan, configuratie]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Cisco IOS interfaceconfiguratie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Dezelfde instellingen in één keer op een groep poorten toepassen, zodat de configuratie gelijk blijft.

## Een bereik kiezen

```text
configure terminal
 interface range GigabitEthernet1/0/1 - 12
```

Zet spaties rond het koppelteken; oudere versies accepteren het anders niet. Meerdere blokken scheid je met een komma:

```text
configure terminal
 interface range gi1/0/1 - 12 , gi1/0/20 - 24
```

## Voorbeeld: toegangspoorten voor werkplekken

```text
configure terminal
 interface range gi1/0/1 - 12
  description Werkplek
  switchport mode access
  switchport access vlan 10
  spanning-tree portfast
  no shutdown
```

Gebruik `portfast` alleen op poorten naar eindapparaten, niet naar andere switches.

## Benoemde macro

Gebruik je dezelfde groep vaker, geef hem dan een naam:

```text
configure terminal
 define interface-range WERKPLEKKEN gi1/0/1 - 12 , gi1/0/20 - 24
 interface range macro WERKPLEKKEN
```

De definitie wordt in de configuratie bewaard. Verwijderen doe je met `no define interface-range WERKPLEKKEN`. Dat wist alleen de naam, niet de poortinstellingen.

## Aandachtspunten

- Controleer vooraf of er geen uplink, trunk of serverpoort in het bereik zit.
- Meldt de CLI een fout, kijk dan per poort wat wel en niet is toegepast.
- In een stack begint elk lid met een eigen nummer, zoals `gi2/0/1`.

## Let op: wissen

`default interface range` verwijdert de volledige configuratie van alle genoemde poorten. Bekijk en bewaar die eerst.

```text
default interface range gi1/0/1 - 12
```

## Controle achteraf

```text
show running-config interface gi1/0/1
show interfaces status
show vlan brief
```

Controleer de eerste en laatste poort van elk blok en de poort net erbuiten. Sla daarna op met `copy running-config startup-config`.

---
id: cisco-alias-exec-snelkoppelingen
title: Eigen sneltoetsen maken op Cisco IOS met het alias-commando
category: cisco
subcategory: basis CLI
description: Lange, veelgebruikte commando's afkorten met alias exec en de valkuilen daarbij.
kind: command
platform: Cisco IOS en IOS XE
difficulty: beginner
tech: [Cisco IOS]
tags: [cisco, alias, cli, afkorting, efficiency, beheer]
wp: [B1-K2-W1, B1-K3-W2]
status: general
source: Cisco IOS Configuration Fundamentals | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Typwerk besparen door een kort woord te koppelen aan een lang commando. Het gaat om tekstvervanging in de CLI, niet om echte toetsencombinaties.

## Aanmaken

De opbouw is `alias <modus> <naam> <commando>`.

```text
configure terminal
 alias exec sib show ip interface brief
 alias exec sis show interfaces status
 alias exec srun show running-config
```

Daarna typ je in exec-modus:

```text
sib
srun | include hostname
```

Tekst achter de alias wordt aan het commando toegevoegd.

## Bekijken en verwijderen

```text
show aliases
```

```text
configure terminal
 no alias exec sib
```

IOS heeft zelf ook enkele ingebouwde aliassen, zoals `s` voor `show` en `p` voor `ping`.

## Valkuilen

| Valkuil | Gevolg | Advies |
|---|---|---|
| Naam gelijk aan een bestaande afkorting | je voert iets anders uit dan verwacht | kies een duidelijke, eigen naam |
| Alias voor een ingrijpend commando | `reload` of wissen gebeurt per ongeluk | alleen aliassen voor `show`-commando's |
| Alias staat niet op elk apparaat | commando mislukt tijdens een storing | zet een vaste set in je standaardconfiguratie |
| Alias in documentatie of script | collega begrijpt het niet | schrijf commando's daar voluit |
| Niet opgeslagen | alias verdwijnt na herstart | `copy running-config startup-config` |

Een alias geeft geen extra rechten: de gebruiker moet het onderliggende commando zelf mogen uitvoeren.

## Controle achteraf

Voer `show aliases` uit en vergelijk de lijst met je standaardset. Test elke nieuwe alias in exec-modus en controleer dat de uitvoer overeenkomt met die van het volledige commando.

---
id: cisco-dns-lookup-name-server-ip-host
title: Naamresolutie op Cisco IOS: ip domain-lookup, ip name-server en ip host
category: cisco
subcategory: services
description: Hoe een Cisco-apparaat namen opzoekt, waarom typfouten tot wachttijd leiden en hoe je lokale hostnamen instelt.
kind: procedure
platform: Cisco IOS en IOS XE
difficulty: beginner
tech: [Cisco IOS, DNS]
tags: [cisco, dns, ip domain lookup, ip name-server, ip host, translating]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Cisco IOS IP Addressing Services | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een router of switch namen laten omzetten naar IP-adressen, bijvoorbeeld voor `ping`, NTP of een kopieeractie, zonder hinderlijke wachttijd bij typfouten.

## DNS instellen

```text
configure terminal
 ip domain lookup
 ip name-server 192.0.2.53 192.0.2.54
 ip domain name lab.example
```

Oudere versies tonen `ip domain-lookup` en `ip domain-name`, met een koppelteken. Gebruik de adressen van je eigen DNS-servers. Loopt het verkeer via de managementpoort van een Catalyst 9000, gebruik dan `ip name-server vrf Mgmt-vrf <adres>`.

## Lokale namen met ip host

```text
configure terminal
 ip host core-sw1 192.0.2.2
 ip host fileserver 192.0.2.10
```

Zo'n vermelding werkt alleen op dit apparaat en wordt niet automatisch bijgewerkt als een adres verandert.

## Waarom een typfout wachttijd geeft

Typ je in exec-modus een onbekend woord, dan ziet IOS dat als de naam van een host waarmee je een sessie wilt openen. Het probeert de naam eerst op te zoeken en toont `Translating ...`. Zonder bereikbare DNS-server duurt dat even. Afbreken doe je meestal met `Ctrl+Shift+6`.

## Wachttijd voorkomen

Op de lijnen uitschakelen dat een onbekend woord een sessie start, terwijl DNS blijft werken:

```text
configure terminal
 line console 0
  transport preferred none
 line vty 0 15
  transport preferred none
```

In een lab zonder DNS kun je het opzoeken ook helemaal uitzetten met `no ip domain lookup`. In productie werken namen in andere commando's dan niet meer via DNS.

## Controleren

```text
show hosts
ping fileserver
show running-config | include domain|name-server|ip host
```

`show hosts` toont het standaarddomein, de DNS-servers en de bekende namen. Lukt opzoeken niet, ping dan eerst het adres van de DNS-server en controleer route en ACL voor poort 53.

## Controle achteraf

Ping een naam uit DNS en een naam uit `ip host`, typ bewust een onzinwoord om te zien dat er geen lange wachttijd meer is en sla de configuratie op.
