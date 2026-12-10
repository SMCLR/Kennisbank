---
id: cisco-ios-banner-motd-login-exec-beheren
title: Cisco IOS banners (MOTD, login en exec) instellen en beheren
category: cisco
subcategory: Beheer
description: Stel MOTD-, login- en exec-banners op Cisco IOS-switches en -routers veilig in voor juridische waarschuwingen en beheercontext.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: beginner
tech: [Cisco IOS, Switching, Beheer]
tags: [banner, motd, login banner, exec banner, delimiter, cisco ios, switch beheer, hardening, cli, waarschuwing, ssh]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-cli-modi-navigatie, cisco-switch-hardening, cisco-ios-interface-description-conventies-beheer, cisco-ios-svi-management-vlan-default-gateway]
status: practice
errorcodes: []
source: Cisco IOS Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een banner op een Cisco IOS-apparaat toont automatisch een melding bij het verbinden of inloggen. In bedrijfsnetwerken gebruik je banners om onbevoegde toegang juridisch te ontmoedigen en om beheerders direct te laten zien op welke switch of router zij werken.

## Soorten banners en volgorde

Cisco IOS kent drie veelgebruikte bannertypen. Wanneer een gebruiker verbinding maakt, worden ze in vaste volgorde weergegeven: eerst `motd`, daarna `login` en pas na geslaagde authenticatie `exec`.

| Type | Commando | Moment van tonen | Typisch gebruik |
| :--- | :--- | :--- | :--- |
| MOTD | `banner motd` | Direct bij verbinding, voor authenticatie | Algemene systeem- of onderhoudsmelding |
| Login | `banner login` | Vlak voor de gebruikersnaam- en wachtwoordprompt | Juridische waarschuwing tegen onbevoegde toegang |
| EXEC | `banner exec` | Na succesvolle login bij start van EXEC-sessie | Beheerinfo, locatie of korte instructie voor admins |

Elke banner begint en eindigt met een scheidingsteken (delimiter), zoals `#`, `%` of `$`. Dit teken mag **niet** in de bannertekst zelf voorkomen, anders stopt IOS de banner halverwege en probeert het de resterende tekst als CLI-commando's uit te voeren. Binnen een banner kun je variabelen zoals `$(hostname)` of `$(line)` gebruiken om dynamisch de hostnaam of lijn weer te geven.

> [!VERIFIEER]
> Bij SSHv2-verbindingen wordt op sommige IOS- en IOS XE-versies de `banner login` of `banner motd` pas na het opzetten van het SSH-kanaal getoond, of worden beide direct na elkaar weergegeven. Controleer het gedrag altijd met een echte SSH-client op het doelplatform.

## Banners configureren en verwijderen

Gebruik duidelijke, zakelijke tekst zonder woorden als "Welkom". Vermeld geen vertrouwelijke gegevens zoals IP-plannen of softwareversies in een banner die voor het inloggen zichtbaar is.

```cisco change
SW-ACC-01# configure terminal
SW-ACC-01(config)# banner motd #
*** ONDERHOUD: Gepland onderhoud zondag 02:00-04:00 ***
#
SW-ACC-01(config)# banner login %
WAARSCHUWING: Alleen geautoriseerde beheerders mogen inloggen op $(hostname).
Alle sessies worden gelogd en gecontroleerd.
%
SW-ACC-01(config)# banner exec $
Ingelogd op $(hostname) via $(line). Vergeet na wijzigingen niet op te slaan.
$
SW-ACC-01(config)# end
SW-ACC-01# copy running-config startup-config
```

Wil je een bestaande banner volledig verwijderen, gebruik dan de `no`-vorm in global configuration mode.

```cisco danger
SW-ACC-01(config)# no banner motd
SW-ACC-01(config)# no banner login
SW-ACC-01(config)# no banner exec
```

Controleer de ingestelde banners met een filter op de running-config.

```cisco safe
SW-ACC-01# show running-config | section banner
```

## Voorbeeld

Hieronder zie je wat een beheerder ziet bij het openen van een console- of SSH-sessie op fictieve access-switch `SW-ACC-01`.

```text output
*** ONDERHOUD: Gepland onderhoud zondag 02:00-04:00 ***

WAARSCHUWING: Alleen geautoriseerde beheerders mogen inloggen op SW-ACC-01.
Alle sessies worden gelogd en gecontroleerd.

User Access Verification

Username: admin-lab
Password:

Ingelogd op SW-ACC-01 via vty 0. Vergeet na wijzigingen niet op te slaan.

SW-ACC-01>
```

## Veelvoorkomende fouten

- **Delimiter in de tekst gebruiken:** Als je `#` als delimiter kiest en ook `#` in de boodschap typt, breekt de banner direct af en ontstaan CLI-foutmeldingen.
- **Uitnodigende tekst plaatsen:** Teksten zoals "Welkom bij Bedrijf X" verzwakken de juridische waarschuwing bij ongeoorloofde toegang.
- **Interne informatie lekken:** Hostnamen met gevoelige klantnamen of IOS-versies in een `motd`- of `login`-banner geven aanvallers onnodige informatie; zet interne hints liever in `banner exec`.
- **Vergeten op te slaan:** Zonder `copy running-config startup-config` verdwijnen alle banners na een herstart.

## Controle achteraf

1. Voer `show running-config | section banner` uit en controleer of alle drie de banners compleet zijn afgesloten.
2. Open een nieuwe console- of SSH-sessie (zonder je huidige sessie te sluiten) en controleer de zichtbaarheid en leesbaarheid van de tekst.
3. Controleer of `$(hostname)` correct wordt ingevuld en of de configuratie is opgeslagen in `startup-config`.
---
id: cisco-ios-interface-description-conventies-beheer
title: Cisco IOS interface descriptions en naamgevingsconventies beheren
category: cisco
subcategory: Beheer
description: Documenteer switchpoorten en SVI-interfaces systematisch met duidelijke interface descriptions voor sneller beheer en troubleshooting.
kind: reference
platform: Cisco IOS / IOS XE
difficulty: beginner
tech: [Cisco IOS, Switching, Beheer]
tags: [interface description, documentatie, poortbeheer, naamgeving, conventies, show interfaces description, cisco ios, switchpoort, uplink, troubleshooting]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-cli-modi-navigatie, cisco-vlan-aanmaken-toewijzen, cisco-trunk-8021q-native-vlan, cisco-ios-banner-motd-login-exec-beheren]
status: practice
errorcodes: []
source: Cisco IOS Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met het `description`-commando voeg je een lokale tekstomschrijving toe aan fysieke switchpoorten, Port-Channels en SVI's. Een vaste naamgevingsconventie voorkomt gokwerk bij storingen en voorkomt dat je per ongeluk een uplink of kritieke serverpoort uitschakelt.

## Aanbevolen naamgevingsconventie

Een `description` heeft geen invloed op het netwerkverkeer, maar is onmisbaar in overzichten zoals `show interfaces status` en `show interfaces description`. Houd de opbouw kort, consequent en begin met de rol van de poort zodat het belangrijkste deel altijd zichtbaar blijft.

| Prefix | Betekenis | Formaat | Voorbeeld |
| :--- | :--- | :--- | :--- |
| `UPLINK` | Verbinding naar core- of distributieswitch | `UPLINK:<doel>:<poort>` | `UPLINK:SW-CORE-01:Gi1/0/1` |
| `AP` | Wireless Access Point | `AP:<naam>:<locatie>` | `AP:AP-V1-02:Lokaal-104` |
| `SRV` | Fysieke server of hypervisor | `SRV:<host>:<nic>` | `SRV:HV-01:NIC2` |
| `PRT` | Netwerkprinter of scanner | `PRT:<naam>:<locatie>` | `PRT:PRT-ADM-01:Gang-B` |
| `USER` | Werkplekpoort via patchpaneel | `USER:<patchpunt>` | `USER:PP-01-12` |
| `MGMT` | Beheerinterface (SVI) | `MGMT:<vlan-naam>` | `MGMT:VLAN99-Beheer` |
| `UNUSED` | Niet-gebruikte poort (shutdown) | `UNUSED` | `UNUSED` |

> [!VERIFIEER]
> Op klassieke Cisco IOS-switches accepteert `description` meestal maximaal 240 tekens, maar `show interfaces status` kort de kolom vaak in na ongeveer 18 tekens. Controleer op jouw IOS- of IOS XE-platform hoeveel tekens zichtbaar blijven en zet de kritieke prefix daarom altijd vooraan.

## Descriptions instellen en opvragen

Je stelt een omschrijving in per interface of in een keer op meerdere poorten via `interface range`.

```cisco change
SW-ACC-01# configure terminal
SW-ACC-01(config)# interface GigabitEthernet0/1
SW-ACC-01(config-if)# description UPLINK:SW-CORE-01:Gi1/0/1
SW-ACC-01(config-if)# interface FastEthernet0/1
SW-ACC-01(config-if)# description AP:AP-V1-02:Lokaal-104
SW-ACC-01(config-if)# interface FastEthernet0/2
SW-ACC-01(config-if)# description PRT:PRT-ADM-01:Gang-B
SW-ACC-01(config-if)# interface range FastEthernet0/13 - 24
SW-ACC-01(config-if-range)# description UNUSED
SW-ACC-01(config-if-range)# interface Vlan99
SW-ACC-01(config-if)# description MGMT:VLAN99-Beheer
SW-ACC-01(config-if)# end
SW-ACC-01# copy running-config startup-config
```

Om een omschrijving te wissen op een interface gebruik je `no description`.

```cisco change
SW-ACC-01(config)# interface FastEthernet0/2
SW-ACC-01(config-if)# no description
```

Gebruik de volgende veilige controlecommando's om poortomschrijvingen te inspecteren of te filteren.

```cisco safe
SW-ACC-01# show interfaces description
SW-ACC-01# show interfaces status
SW-ACC-01# show interfaces description | include UPLINK
```

## Voorbeeld

Uitvoer van `show interfaces description` op `SW-ACC-01` na het toepassen van de conventie.

```text output
SW-ACC-01# show interfaces description
Interface                      Status         Protocol Description
Vl1                            admin down     down
Vl99                           up             up       MGMT:VLAN99-Beheer
Fa0/1                          up             up       AP:AP-V1-02:Lokaal-104
Fa0/2                          up             up       PRT:PRT-ADM-01:Gang-B
Fa0/3                          up             up       USER:PP-01-03
Fa0/13                         admin down     down     UNUSED
Fa0/24                         admin down     down     UNUSED
Gi0/1                          up             up       UPLINK:SW-CORE-01:Gi1/0/1
```

## Veelvoorkomende fouten

- **Te lange of vage teksten:** Een tekst als `Poort van de printer op de eerste verdieping` wordt afgekapt in `show interfaces status`, waardoor je alleen `Poort van de print` ziet.
- **Verouderde omschrijvingen na ompatchen:** Als een kabel verhuist zonder de `description` bij te werken, kan een collega de verkeerde poort herstarten of uitzetten.
- **Gevoelige informatie opnemen:** Zet nooit wachtwoorden, pincodes of persoonsnamen van medewerkers in een interface-description.
- **SVI's en Port-Channels vergeten:** Documenteer naast fysieke accesspoorten ook altijd logische interfaces zoals `Port-channel1` en `Vlan99`.

## Controle achteraf

1. Voer `show interfaces description` uit en controleer of elke actieve poort en SVI een duidelijke omschrijving heeft.
2. Vergelijk `UPLINK`-omschrijvingen met `show cdp neighbors` of `show lldp neighbors` om te bevestigen dat de buurswitch en poort kloppen.
3. Sla de configuratie op met `copy running-config startup-config`.
---
id: cisco-ios-spanning-tree-portfast-bpduguard-verify
title: Spanning Tree PortFast en BPDU Guard configureren en verifiëren
category: cisco
subcategory: Switching
description: Versnel poortactivatie voor eindapparaten met PortFast en bescherm accesspoorten tegen ongewenste switches met BPDU Guard.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, Switching, STP]
tags: [spanning tree, stp, portfast, bpdu guard, bpduguard, accesspoort, err-disabled, switching, cisco ios, loop preventie, edge port]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [cisco-show-spanning-tree-lezen, cisco-switch-hardening, cisco-ios-errdisable-recovery-oorzaken-herstel, cisco-vlan-aanmaken-toewijzen]
status: practice
errorcodes: []
source: Cisco IOS Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een standaard Spanning Tree-poort duurt het bij PVST+ ongeveer 30 seconden (Listening en Learning) voordat verkeer wordt doorgelaten. Dat veroorzaakt vaak DHCP-time-outs of mislukte PXE-boots bij werkstations. Met **PortFast** gaat een accesspoort direct naar Forwarding, terwijl **BPDU Guard** de poort meteen uitschakelt (`err-disabled`) zodra er toch een BPDU van een aangesloten switch binnenkomt.

## Per-interface versus globaal instellen

Je kunt PortFast en BPDU Guard per poort activeren of als standaardregel voor alle accesspoorten tegelijk. In grotere switches is de globale methode overzichtelijker en minder foutgevoelig.

| Methode | Commando's | Bereik | Aandachtspunt |
| :--- | :--- | :--- | :--- |
| Per-interface | `spanning-tree portfast` en `spanning-tree bpduguard enable` | Alleen geconfigureerde poort | Werkt ook zonder globale default; handig voor losse uitzonderingen |
| Globaal (default) | `spanning-tree portfast default` en `spanning-tree portfast bpduguard default` | Alle niet-trunk (access) poorten | Geldt automatisch voor nieuwe accesspoorten; negeert trunks |

> [!VERIFIEER]
> Op nieuwere IOS 15- en IOS XE-versies gebruikt Cisco het sleutelwoord `edge`, zoals `spanning-tree portfast edge` en `spanning-tree portfast edge default`. Oudere Catalyst-switches gebruiken nog de kortere vorm zonder `edge` en zetten deze soms automatisch om in de running-config. Controleer de exacte syntaxis met `?` op de switch.

## PortFast en BPDU Guard configureren

Stel accesspoorten altijd eerst expliciet in als accesspoort (`switchport mode access`). Configureer daarna PortFast en BPDU Guard, per interface of globaal.

```cisco change
SW-ACC-01# configure terminal
SW-ACC-01(config)# interface range FastEthernet0/1 - 20
SW-ACC-01(config-if-range)# switchport mode access
SW-ACC-01(config-if-range)# spanning-tree portfast
SW-ACC-01(config-if-range)# spanning-tree bpduguard enable
SW-ACC-01(config-if-range)# exit
SW-ACC-01(config)# spanning-tree portfast default
SW-ACC-01(config)# spanning-tree portfast bpduguard default
SW-ACC-01(config)# end
SW-ACC-01# copy running-config startup-config
```

Gebruik `spanning-tree portfast trunk` nooit op een uplink tussen switches. Een tijdelijke Layer 2-lus kan dan direct een broadcast storm veroorzaken.

```cisco danger
SW-ACC-01(config-if)# spanning-tree portfast trunk
```

Alleen wanneer een trunk naar een router-on-a-stick of een beheerde hypervisor zonder STP-participatie gaat, kan `portfast trunk` overwogen worden — en dan nog altijd na zorgvuldige controle van de topologie.

Verifieer de actieve STP-instellingen met veilige `show`-commando's.

```cisco safe
SW-ACC-01# show spanning-tree summary
SW-ACC-01# show spanning-tree interface FastEthernet0/5 portfast
SW-ACC-01# show spanning-tree interface FastEthernet0/5 detail
```

## Voorbeeld

Controle-uitvoer op `SW-ACC-01` waarbij globale PortFast- en BPDU Guard-instellingen actief zijn en poort `Fa0/5` correct als PortFast-accesspoort draait.

```text output
SW-ACC-01# show spanning-tree summary
Switch is in pvst mode
Root bridge for: none
Extended system ID           is enabled
Portfast Default             is enabled
PortFast BPDU Guard Default  is enabled
Portfast BPDU Filter Default is disabled
Loopguard Default            is disabled
EtherChannel misconfig guard is enabled

SW-ACC-01# show spanning-tree interface FastEthernet0/5 detail
 Port 5 (FastEthernet0/5) of VLAN0010 is designated forwarding
   Port path cost 19, Port priority 128, Port Identifier 128.5.
   Designated root has priority 24586, address 001a.2b3c.4d5e
   The port is in the portfast mode
   Link type is point-to-point by default
   Bpdu guard is enabled
   BPDU: sent 42, received 0
```

## Veelvoorkomende fouten

- **PortFast op een switch-uplink inschakelen:** Dit omzeilt de STP-beveiliging en kan bij bekabelingsfouten direct een netwerklus veroorzaken.
- **PortFast zonder BPDU Guard gebruiken:** Als een gebruiker een eigen desktopswitch inplugt, kan die switch de Spanning Tree-topologie verstoren of zelfs Root Bridge worden.
- **Vergeten `switchport mode access` in te stellen:** Op poorten die nog op `dynamic auto` of `trunk` staan, wordt standaard PortFast niet actief.
- **BPDU Filter verwarren met BPDU Guard:** BPDU Filter negeert BPDU's en schakelt STP feitelijk uit op de poort; gebruik op accesspoorten standaard BPDU Guard.

## Controle achteraf

1. Controleer met `show spanning-tree summary` of `Portfast Default` en `PortFast BPDU Guard Default` op `enabled` staan.
2. Controleer op een actieve accesspoort met `show spanning-tree interface <poort> detail` dat `The port is in the portfast mode` en `Bpdu guard is enabled` zichtbaar zijn.
3. Controleer op de uplink-trunk met `show spanning-tree interface GigabitEthernet0/1 portfast` dat PortFast daar op `disabled` staat.
---
id: cisco-ios-errdisable-recovery-oorzaken-herstel
title: Cisco IOS err-disabled poorten onderzoeken en herstellen
category: cisco
subcategory: Switching
description: Diagnosticeer waarom een Cisco-switchpoort in err-disabled staat, herstel de poort handmatig en stel automatisch herstel verantwoord in.
kind: troubleshooting
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, Switching, Troubleshooting]
tags: [err-disabled, errdisable, recovery, bpduguard, psecure-violation, poort herstel, troubleshooting, shutdown, no shutdown, cisco ios, switchpoort]
wp: [B1-K2-W2, P2-K2-W1]
related: [cisco-port-security-dhcp-snooping-dai, cisco-ios-spanning-tree-portfast-bpduguard-verify, cisco-switch-hardening, cisco-ios-interface-description-conventies-beheer]
status: practice
errorcodes: []
source: Cisco IOS Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Cisco IOS-switch een beveiligings- of protocolovertreding op een poort detecteert, plaatst de switch die poort in de status `err-disabled`. De poort geeft dan geen verkeer meer door totdat de oorzaak is weggenomen en de poort handmatig of via een recovery-timer wordt hersteld.

## Veelvoorkomende oorzaken van err-disabled

Zoek altijd eerst de exacte reden op voordat je een poort herstart. Zonder het oplossen van de grondoorzaak klapt de poort vrijwel direct opnieuw in `err-disabled`.

| Oorzaak (`Reason`) | Betekenis | Eerste controle / actie |
| :--- | :--- | :--- |
| `bpduguard` | BPDU ontvangen op een PortFast-poort met BPDU Guard | Verwijder ongeoorloofde switch of fysieke patchlus |
| `psecure-violation` | Port Security-limiet of verkeerd MAC-adres overschreden | Controleer aangesloten apparaat en `show port-security` |
| `dhcp-rate-limit` | Te veel DHCP-pakketten per seconde (DHCP Snooping) | Onderzoek defecte client of DHCP starvation-aanval |
| `arp-inspection` | Te veel of ongeldige ARP-pakketten (DAI) | Controleer IP/MAC-binding en netwerkkaart |
| `storm-control` | Broadcast-, multicast- of unicast-drempel overschreden | Zoek naar netwerklus of defecte NIC |
| `link-flap` | Poort ging herhaaldelijk kort achter elkaar up en down | Test patchkabel, wandcontactdoos en netwerkkaart |
| `udld` | Unidirectional link gedetecteerd (meestal glasvezel) | Controleer RX/TX-vezels en SFP-transceivers |
| `loopback` | Lus gedetecteerd op de poort (keepalive komt terug) | Zoek de lus in patching of een aangesloten apparaat |

## Onderzoeken, handmatig herstellen en automatisch herstel

Begin met alleen-lezen diagnostiek om de getroffen poorten, oorzaken en huidige herstelinstellingen te zien.

```cisco safe
SW-ACC-01# show interfaces status err-disabled
SW-ACC-01# show logging | include ERR_DISABLE
SW-ACC-01# show errdisable detect
SW-ACC-01# show errdisable recovery
```

Los eerst het fysieke probleem of de beleidsfout op (bijvoorbeeld de ongeautoriseerde switch loskoppelen). Herstel de poort daarna handmatig met `shutdown` gevolgd door `no shutdown`.

```cisco change
SW-ACC-01# configure terminal
SW-ACC-01(config)# interface FastEthernet0/5
SW-ACC-01(config-if)# shutdown
SW-ACC-01(config-if)# no shutdown
SW-ACC-01(config-if)# end
```

Wil je dat de switch bepaalde overtredingen na een afkoelperiode automatisch opnieuw probeert in te schakelen, activeer dan gericht `errdisable recovery` voor specifieke oorzaken en stel een verstandig interval in (standaard 300 seconden).

```cisco change
SW-ACC-01# configure terminal
SW-ACC-01(config)# errdisable recovery cause bpduguard
SW-ACC-01(config)# errdisable recovery cause psecure-violation
SW-ACC-01(config)# errdisable recovery interval 300
SW-ACC-01(config)# end
SW-ACC-01# copy running-config startup-config
```

Activeer niet blindelings automatisch herstel voor alle oorzaken tegelijk op een productieswitch; bij een persistente lus of beveiligingsincident blijft de poort dan periodiek open- en dichtklappen.

```cisco danger
SW-ACC-01(config)# errdisable recovery cause all
SW-ACC-01(config)# errdisable recovery interval 30
```

> [!VERIFIEER]
> De beschikbare oorzaken onder `errdisable recovery cause ?` en het minimale herstelinterval (doorgaans 30 tot 86400 seconden) verschillen per Catalyst-model en IOS-/IOS XE-versie. Controleer altijd welke oorzaken jouw platform ondersteunt.

## Voorbeeld

Hieronder zie je op `SW-ACC-01` dat poort `Fa0/5` door `bpduguard` in `err-disabled` staat en na het instellen van recovery een afteltimer krijgt.

```text output
SW-ACC-01# show interfaces status err-disabled

Port      Name               Status       Reason               Err-disabled Vlans
Fa0/5     USER:PP-01-05      err-disabled bpduguard

SW-ACC-01# show errdisable recovery
ErrDisable Reason            Timer Status
-----------------            --------------
arp-inspection               Disabled
bpduguard                    Enabled
dhcp-rate-limit              Disabled
link-flap                    Disabled
psecure-violation            Enabled

Timer interval: 300 seconds

Interfaces that will be enabled at the next timeout:

Interface       Errdisable reason       Time left(sec)
---------       -----------------       --------------
Fa0/5           bpduguard               248
```

## Veelvoorkomende fouten

- **Direct `shutdown` en `no shutdown` zonder onderzoek:** Als de lus of het ongeoorloofde apparaat nog aangesloten zit, valt de poort binnen enkele seconden opnieuw uit.
- **Alleen `no shutdown` uitvoeren:** Een `err-disabled` poort herstelt niet met enkel `no shutdown`; je moet eerst expliciet `shutdown` geven.
- **Interval te laag instellen:** Een interval van 30 seconden kan bij een blijvende storing leiden tot herhaalde korte loops of overvolle syslogs.
- **Logging niet raadplegen:** `show logging` toont vaak het exacte tijdstip en soms het MAC-adres dat de overtreding veroorzaakte.

## Controle achteraf

1. Controleer met `show interfaces status err-disabled` dat de herstelde poort niet meer in de lijst voorkomt.
2. Controleer met `show interfaces FastEthernet0/5 status` dat de poort weer op `connected` staat (of `notconnect` als het apparaat is losgekoppeld).
3. Controleer `show logging` na enkele minuten om zeker te weten dat de foutmelding niet terugkeert.
---
id: cisco-ios-svi-management-vlan-default-gateway
title: SVI management-VLAN en default gateway instellen op een Layer 2-switch
category: cisco
subcategory: Switching
description: Configureer een Switch Virtual Interface (SVI) in een apart management-VLAN met ip default-gateway zodat een Layer 2-switch vanuit andere subnetten beheerbaar is.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, Switching, VLAN]
tags: [svi, interface vlan, management vlan, default gateway, ip default-gateway, layer 2 switch, remote management, ssh, cisco ios, vlan 99, vlan 1]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [cisco-vlan-aanmaken-toewijzen, cisco-trunk-8021q-native-vlan, cisco-switch-hardening, cisco-ios-banner-motd-login-exec-beheren]
status: practice
errorcodes: []
source: Cisco IOS Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Layer 2-switch schakelt frames op basis van MAC-adressen en heeft geen IP-adres nodig om dataverkeer door te geven. Voor beheer op afstand (zoals SSH, SNMP of Syslog) heb je wel een logische **Switch Virtual Interface (SVI)** nodig in een apart management-VLAN, plus een `ip default-gateway` zodat de switch beheerpakketten naar andere subnetten kan terugsturen.

## Voorwaarden voor een werkende management-SVI

Gebruik nooit het standaard VLAN 1 voor switchbeheer, maar richt een eigen management-VLAN in (bijvoorbeeld VLAN 99). Een SVI komt op een Layer 2-switch pas in de status `up/up` wanneer aan alle onderstaande onderdelen is voldaan.

| Onderdeel | Functie | Voorbeeld in lab (`SW-ACC-01`) |
| :--- | :--- | :--- |
| VLAN-database | VLAN moet bestaan op de switch | `vlan 99` met `name MGMT` |
| SVI-interface | IP-adres en subnetmasker voor beheer | `interface Vlan99` met `10.10.99.11 255.255.255.0` |
| Actieve L2-poort | Minimaal een `up/up` accesspoort of trunk voor VLAN 99 | Trunk `Gi0/1` laat VLAN 99 toe |
| Default gateway | Routeradres binnen het management-subnet | `ip default-gateway 10.10.99.1` |
| Oude SVI uitschakelen | Voorkomt beheertoegang via VLAN 1 | `interface Vlan1` met `shutdown` |

> [!VERIFIEER]
> Op een Layer 2-switch (waar `ip routing` uitstaat) bepaalt `ip default-gateway` de route voor beheerverkeer. Op een Layer 3-switch waarop `ip routing` aanstaat, wordt `ip default-gateway` genegeerd en moet je een statische default route instellen met `ip route 0.0.0.0 0.0.0.0 <next-hop>`. Daarnaast ondersteunen sommige pure L2-switches maar een actieve SVI tegelijk.

## Management-VLAN, SVI en default gateway configureren

Maak eerst het VLAN aan, controleer of de uplink-trunk dit VLAN toelaat en configureer daarna de SVI en de default gateway.

```cisco change
SW-ACC-01# configure terminal
SW-ACC-01(config)# vlan 99
SW-ACC-01(config-vlan)# name MGMT
SW-ACC-01(config-vlan)# exit
SW-ACC-01(config)# interface GigabitEthernet0/1
SW-ACC-01(config-if)# switchport trunk allowed vlan add 99
SW-ACC-01(config-if)# exit
SW-ACC-01(config)# interface Vlan99
SW-ACC-01(config-if)# description MGMT:VLAN99-Beheer
SW-ACC-01(config-if)# ip address 10.10.99.11 255.255.255.0
SW-ACC-01(config-if)# no shutdown
SW-ACC-01(config-if)# exit
SW-ACC-01(config)# ip default-gateway 10.10.99.1
SW-ACC-01(config)# end
```

Schakel `interface Vlan1` pas uit nadat je via `10.10.99.11` of de consolekabel hebt bevestigd dat beheer via VLAN 99 werkt. Doe je dit tijdens een actieve SSH-sessie op VLAN 1 zonder alternatieve toegang, dan sluit je jezelf direct buiten.

```cisco danger
SW-ACC-01(config)# interface Vlan1
SW-ACC-01(config-if)# no ip address
SW-ACC-01(config-if)# shutdown
SW-ACC-01(config-if)# end
SW-ACC-01# copy running-config startup-config
```

Controleer de status van de interfaces, de trunk en de bereikbaarheid naar de gateway en een beheerstation in een ander subnet.

```cisco safe
SW-ACC-01# show ip interface brief
SW-ACC-01# show interfaces trunk
SW-ACC-01# show running-config | include default-gateway
SW-ACC-01# ping 10.10.99.1
```

## Voorbeeld

Uitvoer op `SW-ACC-01` waarbij `Vlan99` actief is en `Vlan1` netjes is uitgeschakeld.

```text output
SW-ACC-01# show ip interface brief
Interface              IP-Address      OK? Method Status                Protocol
Vlan1                  unassigned      YES manual administratively down down
Vlan99                 10.10.99.11     YES manual up                    up
FastEthernet0/1        unassigned      YES unset  up                    up
GigabitEthernet0/1     unassigned      YES unset  up                    up

SW-ACC-01# show running-config | include default-gateway
ip default-gateway 10.10.99.1

SW-ACC-01# ping 10.10.99.1
Type escape sequence to abort.
Sending 5, 100-byte ICMP Echos to 10.10.99.1, timeout is 2 seconds:
!!!!!
Success rate is 100 percent (5/5), round-trip min/avg/max = 1/2/4 ms
```

## Veelvoorkomende fouten

- **SVI blijft `up/down`:** VLAN 99 bestaat niet in de VLAN-database, staat in `shutdown`, of heeft geen enkele actieve accesspoort of trunk in STP-forwarding.
- **VLAN 99 vergeten op de uplink-trunk:** Als `switchport trunk allowed vlan` wordt gebruikt zonder VLAN 99 toe te voegen, bereikt het beheerverkeer de router nooit.
- **Switch alleen binnen eigen subnet bereikbaar:** Ping vanaf de router werkt wel, maar SSH vanaf een ander VLAN faalt meestal doordat `ip default-gateway` ontbreekt of een verkeerd IP-adres heeft.
- **Jezelf buitensluiten tijdens migratie:** Werk bij het verplaatsen van VLAN 1 naar VLAN 99 bij voorkeur via console, of gebruik `reload in 10` als veiligheidsnet voordat je `interface Vlan1` uitschakelt.

## Controle achteraf

1. Bevestig met `show ip interface brief` dat `Vlan99` de status `up` en protocol `up` heeft en `Vlan1` op `administratively down` staat.
2. Ping zowel de default gateway (`10.10.99.1`) als een beheerstation in een ander VLAN/subnet.
3. Log via SSH in op `10.10.99.11` en sla de werkende configuratie op met `copy running-config startup-config`.
