---
id: cisco-acl-extended-regels-en-volgorde
title: Cisco extended ACL: regels, volgorde, sequentienummers en plaatsing
category: cisco
subcategory: ACL en beveiliging
description: Hoe je uitgebreide (extended) Access Control Lists op Cisco IOS opbouwt, de regelvolgorde beheerst met sequentienummers, de juiste interface en richting kiest en verkeer nauwkeurig filtert op protocol, bron, doel en poort.
kind: procedure
platform: Cisco IOS en IOS XE (routers en Layer 3-switches)
difficulty: gemiddeld
tech: [Cisco IOS, ACL, TCP/IP]
tags: [cisco, ios, acl, extended acl, uitgebreide acl, access-list, ip access-list extended, ip access-group, volgorde, rule order, sequentienummer, sequence number, resequence, implicit deny, established, poorten, tcp, udp, icmp, wildcard, in, out, filtering, firewall, verkeer filteren]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-acl-wildcard-masker-rekenen, cisco-acl-standaard-genummerd-benoemd, cisco-acl-standaard-uitgebreid, cisco-acl-vty-access-class, cisco-acl-troubleshooting, poorten-veelgebruikt]
status: practice
errorcodes: []
source: Cisco IOS Security Configuration Guide - Configuring IP Access Lists | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met een uitgebreide (extended) ACL op Cisco IOS filter je netwerkverkeer niet alleen op bron-IP-adres, maar ook op protocol (`ip`, `tcp`, `udp`, `icmp`), doel-IP-adres en bron- of doelpoort. Omdat een router elke ACL strikt van boven naar beneden afwerkt en stopt bij de eerste overeenkomst (*first match*), bepaalt de volgorde van je regels of verkeer wel of niet wordt doorgelaten.

In dit artikel leer je:
- hoe een benoemde en genummerde extended ACL is opgebouwd;
- waarom regelvolgorde en de onzichtbare *implicit deny* cruciaal zijn;
- hoe je regels tussentijds invoegt, verwijdert en hernummert met sequentienummers;
- op welke interface en in welke richting (`in` of `out`) je een extended ACL plaatst.

## Opbouw en vergelijking met standaard ACL

| Kenmerk | Standaard ACL | Extended ACL |
|---|---|---|
| Nummerbereik | `1–99` en `1300–1999` | `100–199` en `2000–2699` |
| Benoemde variant | `ip access-list standard <NAAM>` | `ip access-list extended <NAAM>` |
| Filtert op | Alleen bron-IP | Protocol, bron-IP, doel-IP, poorten, TCP-vlaggen, ICMP-typen |
| Beste plaatsing | Zo dicht mogelijk bij het **doel** | Zo dicht mogelijk bij de **bron** |
| Typisch gebruik | NAT-verkeer selecteren, VTY-toegang | VLAN-segmentatie, gastnetwerk isoleren, serverpoorten afschermen |

> [!TIP] Gebruik in productie bij voorkeur **benoemde** extended ACL's (`ip access-list extended ...`). Een duidelijke naam zoals `GAST-NAAR-BUITEN` maakt direct duidelijk waar de lijst voor dient, en je kunt afzonderlijke regels aanpassen zonder de hele ACL te verwijderen.

## Syntaxis van een extended ACL-regel

Binnen `ip access-list extended <NAAM>` heeft een regel de volgende opbouw:

```text output
[sequentienummer] {permit | deny} <protocol> <bron> [poort] <doel> [poort] [opties]
```

Veelgebruikte onderdelen:
- **Protocol**: `ip` (alle IP-verkeer), `tcp`, `udp` of `icmp`.
- **Bron en doel**: `<netwerk> <wildcard>`, `host <ip-adres>` (korter voor wildcard `0.0.0.0`) of `any` (korter voor `0.0.0.0 255.255.255.255`).
- **Poortoperatoren** (alleen bij `tcp` en `udp`): `eq` (gelijk aan), `neq` (niet gelijk aan), `gt` (groter dan), `lt` (kleiner dan), `range <start> <eind>`.
- **Veelgebruikte opties**:
  - `established` (alleen bij `tcp`): laat alleen TCP-segmenten door met de ACK- of RST-vlag gezet (retourverkeer van een al opgezette sessie).
  - `log`: logt overeenkomsten naar de console/syslog-buffer (handig bij foutzoeken of het loggen van geblokkeerd verkeer, maar spaarzaam gebruiken bij druk verkeer).

## Regelvolgorde en de implicit deny

Cisco IOS verwerkt een ACL-regel per regel van het laagste naar het hoogste sequentienummer:
1. Zodra een pakket overeenkomt met een regel, wordt de actie (`permit` of `deny`) direct uitgevoerd. Verdere regels worden **niet** meer bekeken.
2. Komt een pakket met geen enkele regel overeen, dan geldt onderaan elke ACL een onzichtbare **implicit deny** (`deny ip any any`). Het pakket wordt weggegooid.

Hieruit volgen drie basisregels voor de volgorde:
- **Specifiek boven algemeen**: zet een uitzondering voor één host of één poort altijd vóór een bredere `deny`- of `permit`-regel voor het hele subnet.
- **Minimaal één `permit`**: een ACL met alleen `deny`-regels blokkeert uiteindelijk *alles* door de implicit deny onderaan.
- **Expliciete slotregel voor zichtbaarheid**: wil je in de tellers of logs zien hoeveel verkeer wordt tegengehouden, sluit dan af met een expliciete `deny ip any any log` (of zonder `log` op drukke links).

## Voorbeeld: gast-VLAN afschermen van intern netwerk

Stel dat een kantoor drie VLAN's gebruikt achter een router:
- `10.10.10.0/24` (VLAN 10 – Kantoor, met server `10.10.10.20`)
- `10.10.20.0/24` (VLAN 20 – Gast, gateway `10.10.20.1` op `GigabitEthernet0/0.20`)
- `10.10.99.0/24` (VLAN 99 – Beheer)

Eis voor VLAN 20 (Gast):
1. Wel DNS (`udp/53`) en HTTP/HTTPS (`tcp/80`, `tcp/443`) naar internet.
2. Wel toegang tot de interne gastenprinter `10.10.10.20` op poort `tcp/9100` (specifieke uitzondering).
3. Geen enkel ander verkeer naar de interne netwerken `10.10.10.0/24` en `10.10.99.0/24`.
4. Ping (`icmp`) naar de eigen gateway `10.10.20.1` toestaan voor snelle verbindingstest.

```cisco change
configure terminal
ip access-list extended GAST-IN
 remark Sta ping naar eigen gateway toe
 permit icmp 10.10.20.0 0.0.0.255 host 10.10.20.1 echo
 remark Uitzondering: printen op gastenprinter in VLAN 10
 permit tcp 10.10.20.0 0.0.0.255 host 10.10.10.20 eq 9100
 remark Blokkeer alle overige verkeer naar interne VLANs
 deny ip 10.10.20.0 0.0.0.255 10.10.10.0 0.0.0.255 log
 deny ip 10.10.20.0 0.0.0.255 10.10.99.0 0.0.0.255 log
 remark Sta DNS en webverkeer naar internet toe
 permit udp 10.10.20.0 0.0.0.255 any eq domain
 permit tcp 10.10.20.0 0.0.0.255 any eq www
 permit tcp 10.10.20.0 0.0.0.255 any eq 443
 remark Expliciete slotregel voor telleroverzicht
 deny ip any any
exit

interface GigabitEthernet0/0.20
 ip access-group GAST-IN in
end
```

> [!INFO] De ACL is hier geplaatst op `GigabitEthernet0/0.20` in richting `in` (dicht bij de bron). Ongewenst verkeer uit het gast-VLAN wordt meteen aan de poort tegengehouden voordat de router het naar andere interfaces hoeft te routeren.

## Regels aanpassen met sequentienummers

Cisco IOS nummert regels standaard in stappen van 10 (`10`, `20`, `30`, ...). Daardoor kun je later een regel tussenvoegen zonder de hele ACL opnieuw te typen.

Stel dat je alsnog `tcp/53` (DNS over TCP) wilt toevoegen tussen regel 40 en 50, en een oude regel wilt verwijderen:

```cisco change
configure terminal
ip access-list extended GAST-IN
 45 permit tcp 10.10.20.0 0.0.0.255 any eq domain
 no 10
exit
```

Zijn de tussennummers op (bijvoorbeeld 11, 12, 13 bezet), hernummer de ACL dan in global configuration mode:

```cisco change
configure terminal
ip access-list resequence GAST-IN 10 10
end
```

`10 10` betekent: begin bij nummer `10` en verhoog elke volgende regel met `10`.

> [!LET OP] Typ bij een benoemde ACL nooit `no ip access-list extended GAST-IN` als je maar één regel wilt verwijderen. Daarmee wis je de complete ACL. Ga eerst de ACL in (`ip access-list extended GAST-IN`) en verwijder daar het specifieke sequentienummer met `no <nummer>`.

## Plaatsing: `in` of `out`

Bepaal de richting altijd vanuit het perspectief van de **router**:
- `in`: pakketten die de router **binnenkomen** via deze interface (vóór de routingbeslissing).
- `out`: pakketten die de router **verlaten** via deze interface (ná de routingbeslissing).

Per interface en per richting mag je op Cisco IOS maximaal **één** IPv4-ACL toepassen. Koppel je een tweede ACL in dezelfde richting, dan vervangt die de eerste.

## Voorbeelduitvoer

Na het toepassen en genereren van testverkeer bekijk je de ACL en de tellers met `show access-lists`:

```cisco safe
show access-lists GAST-IN
```

```text output
Extended IP access list GAST-IN
    10 permit icmp 10.10.20.0 0.0.0.255 host 10.10.20.1 echo (4 matches)
    20 permit tcp 10.10.20.0 0.0.0.255 host 10.10.10.20 eq 9100 (12 matches)
    30 deny ip 10.10.20.0 0.0.0.255 10.10.10.0 0.0.0.255 log (5 matches)
    40 deny ip 10.10.20.0 0.0.0.255 10.10.99.0 0.0.0.255 log
    50 permit udp 10.10.20.0 0.0.0.255 any eq domain (38 matches)
    60 permit tcp 10.10.20.0 0.0.0.255 any eq www (19 matches)
    70 permit tcp 10.10.20.0 0.0.0.255 any eq 443 (142 matches)
    80 deny ip any any (3 matches)
```

## Veelvoorkomende fouten

- **Specifieke regel onder algemene regel gezet**: staat `deny ip 10.10.20.0 0.0.0.255 10.10.10.0 0.0.0.255` boven de uitzondering voor printer `10.10.10.20`, dan wordt de printerregel nooit bereikt (blijft op 0 matches).
- **Verkeerde richting (`in` versus `out`)**: een ACL met bron `10.10.20.0/24` op `GigabitEthernet0/0.20 out` werkt niet voor uitgaand gastverkeer, omdat verkeer vanaf gasten die interface `in` binnenkomt.
- **Retourverkeer vergeten**: filter je verkeer aan beide kanten of op een interface in de richting `in` waar antwoorden terugkomen, bedenk dan dat bron- en doelpoort omgedraaid zijn (doelpoort wordt een hoge ephemere poort). Gebruik voor TCP-retourverkeer zo nodig `established` of filter het verkeer op de binnenkomende interface aan de bronzijde.
- **Router-gegenereerd verkeer verwachten in `out`-ACL**: pakketten die de router *zelf* genereert (zoals pings vanaf de router CLI of eigen NTP/DNS) worden standaard niet geblokkeerd door een `out`-ACL op die router. Test ACL's daarom altijd vanaf een echte client of host.
- **Subnetmasker in plaats van wildcardmasker**: `255.255.255.0` in plaats van `0.0.0.255` levert onverwachte matches op.

## Controle achteraf

```cisco safe
show access-lists
show ip interface GigabitEthernet0/0.20 | include access list
show running-config | section ip access-list
```

Controleer of:
1. de juiste ACL aan de juiste interface en richting (`Inbound` of `Outbound`) hangt;
2. de volgorde van sequentienummers klopt;
3. legitiem verkeer werkt en de bijbehorende `permit`-tellers oplopen;
4. geblokkeerd verkeer echt wordt tegengehouden en de `deny`-teller oploopt;
5. de configuratie na een geslaagde test is opgeslagen met `copy running-config startup-config`.

---
id: cisco-acl-vty-access-class
title: Cisco VTY-lijnen beveiligen met access-class en SSH
category: cisco
subcategory: ACL en beveiliging
description: Hoe je remote beheertoegang (SSH) op VTY-lijnen van een Cisco-router of -switch beperkt tot alleen het beheer-VLAN of specifieke beheerhosts met access-class, zonder jezelf buiten te sluiten.
kind: procedure
platform: Cisco IOS en IOS XE (routers en switches)
difficulty: gemiddeld
tech: [Cisco IOS, ACL, SSH]
tags: [cisco, ios, vty, line vty, access-class, acl, ssh, telnet, remote management, beheertoegang, beheer-vlan, management, hardening, lockout, reload in, transport input ssh, standaard acl, extended acl]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-acl-standaard-genummerd-benoemd, cisco-acl-extended-regels-en-volgorde, cisco-acl-troubleshooting, cisco-switch-hardening, cisco-ios-switch-basis, cisco-configuratie-opslaan-back-uppen]
status: practice
errorcodes: []
source: Cisco IOS Security Configuration Guide - Controlling Access to a Virtual Terminal Line | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard kan elk apparaat dat de router of switch kan bereiken proberen in te loggen op de VTY-lijnen (SSH/Telnet). Met het commando `access-class` koppel je een ACL direct aan `line vty`, zodat alleen toegestane beheerhosts of het beheer-VLAN een beheersessie mogen openen.

In tegenstelling tot `ip access-group` (dat op een netwerkinterface staat en doorgaand verkeer filtert) geldt `access-class` voor **alle** IP-adressen van het apparaat zelf, ongeacht via welke interface het beheerverkeer binnenkomt.

## Verschil tussen `ip access-group` en `access-class`

| Eigenschap | `ip access-group` | `access-class` |
|---|---|---|
| Configuratiemodus | Interface (`config-if`) | Lijn (`config-line`, bijv. `line vty 0 15`) |
| Wat wordt gefilterd | Verkeer dat een specifieke interface passeert | Beheersessies naar (`in`) of vanaf (`out`) het apparaat zelf |
| Aanbevolen ACL-type | Extended (of standaard dicht bij doel) | Standaard benoemde ACL (eenvoudig en foutarm) |
| Geldt voor alle IP's van router/switch | Nee, alleen die interface | Ja, voor elke interface en loopback |

## Voorbereiding: jezelf niet buitensluiten

Werk je via SSH op een apparaat op afstand, tref dan eerst een vangnet voordat je VTY-regels aanpast:
1. Controleer met `show users` vanaf welk IP-adres je nu zelf bent ingelogd.
2. Plan een automatische herstart met `reload in 10` (zonder eerst op te slaan). Als je jezelf buitensluit, herstart het apparaat na 10 minuten met de oude `startup-config`.
3. Werkt je nieuwe SSH-verbinding? Annuleer de herstart direct met `reload cancel` en sla daarna pas op.

```cisco safe
show users
```

```cisco change
reload in 10
```

> [!WAARSCHUWING] Sla de configuratie tijdens `reload in 10` pas op nadat je in een **tweede** SSH-venster hebt getest dat inloggen nog werkt. Laat je huidige SSH-sessie open terwijl je test.

## Stap 1: standaard ACL voor beheertoegang maken

Maak een standaard benoemde ACL aan met de IP-adressen die mogen beheren. In dit voorbeeld zijn dat het beheer-VLAN (`10.10.99.0/24`) en één specifieke jumphost (`10.10.10.50`).

```cisco change
configure terminal
ip access-list standard VTY-BEHEER
 remark Beheer-VLAN
 permit 10.10.99.0 0.0.0.255
 remark Jumphost beheerder
 permit host 10.10.10.50
 remark Log overige pogingen
 deny any log
exit
```

## Stap 2: VTY-lijnen beveiligen met SSH en `access-class`

Controleer eerst hoeveel VTY-lijnen het apparaat heeft (`show running-config | section line vty`). Routers hebben vaak `line vty 0 4` (en soms `5 15`); Catalyst-switches hebben meestal `line vty 0 15`. Beveilig **alle** aanwezige VTY-lijnen.

```cisco change
configure terminal
line vty 0 4
 transport input ssh
 login local
 exec-timeout 10 0
 access-class VTY-BEHEER in
exit
line vty 5 15
 transport input ssh
 login local
 exec-timeout 10 0
 access-class VTY-BEHEER in
end
```

> [!LET OP] Zorg dat SSH al werkt (`hostname`, `ip domain-name`, RSA-sleutel via `crypto key generate rsa`, `ip ssh version 2` en een lokale gebruiker met `username ... privilege 15 secret ...`) vóórdat je `transport input ssh` instelt. Anders blokkeer je Telnet terwijl SSH nog niet actief is.

### Mag je een extended ACL gebruiken op VTY?

Ja, maar alleen met een belangrijke kanttekening: zet als doeladres altijd `any`, en niet het specifieke IP-adres van één interface. Op Cisco IOS evalueert `access-class` bij binnenkomend VTY-verkeer een extended ACL met bestemming `any` (of het specifieke router-IP, afhankelijk van de IOS-versie, wat vaak tot onverwachte weigeringen leidt). Daarom is een **standaard ACL** de meest betrouwbare keuze voor `access-class`, gecombineerd met `transport input ssh` om het protocol tot SSH te beperken.

## Stap 3: testen, herstart annuleren en opslaan

1. Open een **nieuw** terminalvenster vanaf een toegestane beheerhost (bijv. in `10.10.99.0/24`) en log in via SSH.
2. Test vanaf een **niet-toegestane** host (bijv. uit een gebruikers- of gast-VLAN) dat SSH wordt geweigerd (*Connection refused* of timeout).
3. Annuleer de geplande herstart en sla de configuratie op:

```cisco change
reload cancel
copy running-config startup-config
```

## Voorbeelduitvoer

Controle van de VTY-configuratie en de ACL-tellers na een geslaagde en een geweigerde SSH-poging:

```cisco safe
show running-config | section line vty
```

```text output
line vty 0 4
 access-class VTY-BEHEER in
 exec-timeout 10 0
 login local
 transport input ssh
line vty 5 15
 access-class VTY-BEHEER in
 exec-timeout 10 0
 login local
 transport input ssh
```

```cisco safe
show access-lists VTY-BEHEER
```

```text output
Standard IP access list VTY-BEHEER
    10 permit 10.10.99.0, wildcard bits 0.0.0.255 (6 matches)
    20 permit 10.10.10.50 (2 matches)
    30 deny   any log (3 matches)
```

In `show logging` verschijnt bij een geweigerde poging een melding vergelijkbaar met:

```text output
%SEC-6-IPACCESSLOGS: list VTY-BEHEER denied 10.10.20.15 1 packet
```

## Veelvoorkomende fouten

- **Alleen `line vty 0 4` geconfigureerd terwijl `5 15` bestaat**: zodra de eerste vijf sessies bezet zijn (of bij sessies op hogere lijnen) blijven `line vty 5 15` onbeschermd. Pas `access-class` en `transport input ssh` altijd op alle VTY-lijnen toe.
- **Verkeerde richting `out` gebruikt**: `access-class VTY-BEHEER out` beperkt uitgaande SSH/Telnet-sessies *vanaf* de router naar andere apparaten, niet inkomende beheersessies naar de router. Voor inkomend beheer gebruik je altijd `in`.
- **Eigen beheer-IP vergeten (vooral achter NAT of VPN)**: kom je via een VPN-pool of NAT-adres binnen, dan ziet de router dat vertaalde IP-adres als bron. Controleer altijd eerst `show users` om te zien welk IP-adres de router daadwerkelijk ziet.
- **Typfout in de ACL-naam**: een niet-bestaande ACL-naam bij `access-class` blokkeert op veel IOS-versies geen verkeer (alsof er geen filter is), of blokkeert juist alles afhankelijk van het platform. Controleer de exacte spelling (hoofdlettergevoelig) met `show access-lists`.

## Controle achteraf

```cisco safe
show running-config | section line vty
show access-lists VTY-BEHEER
show ssh
show users
show logging | include VTY-BEHEER
```

Verifieer dat:
1. alle VTY-lijnen `access-class <NAAM> in` en `transport input ssh` hebben;
2. `show ssh` actieve SSHv2-sessies toont;
3. de `permit`-teller oploopt bij legitieme logins en de `deny`-teller oploopt bij geweigerde hosts;
4. een eventuele `reload in`-timer is geannuleerd (`show reload`).

---
id: cisco-acl-troubleshooting
title: Cisco ACL troubleshooten: diagnosepad voor geblokkeerd of niet-gefilterd verkeer
category: cisco
subcategory: ACL en beveiliging
description: Stapsgewijs diagnosepad voor het oplossen van Cisco ACL-problemen: verkeer dat onbedoeld wordt geblokkeerd of juist onbedoeld wordt doorgelaten, met beslismomenten, tellers en controleopdrachten.
kind: troubleshooting
platform: Cisco IOS en IOS XE (routers en Layer 3-switches)
difficulty: gemiddeld
tech: [Cisco IOS, ACL, Troubleshooting]
tags: [cisco, ios, acl, troubleshooting, diagnosepad, storing, geblokkeerd, blocked, matches, show access-lists, show ip interface, clear access-list counters, implicit deny, wildcard, richting, in, out, volgorde, access-group, access-class, nat]
wp: [B1-K2-W2, B1-K3-W1]
related: [cisco-acl-extended-regels-en-volgorde, cisco-acl-standaard-genummerd-benoemd, cisco-acl-wildcard-masker-rekenen, cisco-acl-vty-access-class, cisco-routing-diagnosepad, cisco-nat-troubleshooting]
status: practice
errorcodes: []
source: Cisco IOS Security Configuration Guide - Configuring IP Access Lists | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een netwerkdienst na het plaatsen of aanpassen van een ACL niet meer werkt — of wanneer een ACL verkeer juist *niet* tegenhoudt — moet je systematisch achterhalen welke regel het pakket raakt. Dit diagnosepad leidt je in zes genummerde stappen met beslismomenten naar de oorzaak.

## Diagnosepad

### Stap 1: Controleer of het probleem echt een ACL is (basisconnectiviteit en routing)

Voordat je ACL-regels aanpast, sluit je eerst laag 1/2 en routing uit:
- Controleer op de router of de betrokken interfaces `up/up` zijn en of er een route naar bron én doel bestaat.
- Test vanaf een client (niet alleen vanaf de router zelf, omdat een `out`-ACL router-eigen verkeer niet filtert).

```cisco safe
show ip interface brief
show ip route
```

**Beslismoment**:
- Is een interface `down` of ontbreekt de route? Los eerst het interface- of routingprobleem op (zie `cisco-routing-diagnosepad`).
- Kloppen interfaces en routes wel, en stopte het verkeer na een ACL-wijziging? Ga naar stap 2.

### Stap 2: Controleer of de ACL op de juiste interface en in de juiste richting hangt

Een ACL die alleen in `running-config` bestaat maar niet aan een interface of VTY-lijn is gekoppeld, doet niets. Ook een verwisseling van `in` en `out` komt vaak voor.

```cisco safe
show ip interface GigabitEthernet0/0.20 | include line protocol|access list
show running-config | section line vty
```

**Beslismoment**:
- Staat er `Inbound access list is not set` / `Outbound access list is not set` terwijl je wel een filter verwacht? Koppel de ACL met `ip access-group <NAAM> {in | out}` (of `access-class <NAAM> in` op `line vty`).
- Staat de ACL op de verkeerde interface of in de verkeerde richting? Verwijder de oude koppeling (`no ip access-group ...`) en plaats hem op de juiste plek.
- Staat de koppeling goed? Ga naar stap 3.

### Stap 3: Controleer of de ACL-naam exact overeenkomt

Benoemde ACL's zijn hoofdlettergevoelig. `GAST-IN` en `gast-in` zijn voor Cisco IOS twee verschillende namen.

```cisco safe
show access-lists
show running-config | include access-group|access-class
```

**Beslismoment**:
- Verschilt de naam op de interface van de naam in `show access-lists`? Corrigeer de naam op de interface of lijn.
- Kloppen beide namen exact? Ga naar stap 4.

### Stap 4: Reset tellers en test live met `show access-lists`

Maak de tellers schoon (alleen van de verdachte ACL), voer één gerichte test uit vanaf de client (bijvoorbeeld `ping`, `Test-NetConnection` of een browseraanvraag) en lees direct de tellers uit.

```cisco change
clear access-list counters GAST-IN
```

```cisco safe
show access-lists GAST-IN
```

**Beslismoment**:
- **Geen enkele teller loopt op** terwijl het verkeer wél wordt tegengehouden: het pakket bereikt de *implicit deny* onderaan (die standaard niet zichtbaar is in `show access-lists`) óf het verkeer neemt een ander pad/interface. Voeg tijdelijk onderaan een expliciete `deny ip any any log` toe om te zien of het pakket de ACL daadwerkelijk raakt.
- **Een `deny`-regel loopt op**: je hebt de blokkerende regel gevonden. Ga naar stap 5.
- **Een `permit`-regel loopt op**, maar de applicatie werkt nog steeds niet: het heengaande verkeer mag door, maar controleer het **retourverkeer** op een andere interface/ACL, of een hostfirewall op de doelserver (zie stap 6).

### Stap 5: Controleer regelvolgorde, wildcardmasker en poorten

Inspecteer de regel die het pakket raakt én alle regels daarboven:
1. **Volgorde**: staat er een bredere `deny`- of `permit`-regel met een lager sequentienummer boven jouw specifieke regel?
2. **Wildcardmasker**: is het wildcardmasker correct omgekeerd ten opzichte van het subnetmasker? (Voor `/24` hoort `0.0.0.255`, niet `255.255.255.0`; voor één host gebruik je `host <ip>`.)
3. **Protocol en poort**: staat `tcp` waar `udp` nodig is (zoals DNS `udp/53`, DHCP `udp/67-68`, NTP `udp/123`), of staat de poort bij de bron in plaats van bij het doel?

**Beslismoment**:
- Fout gevonden? Pas de regel aan via het sequentienummer binnen `ip access-list extended <NAAM>` (`no <seq>` en nieuw `<seq> permit/deny ...`), reset tellers en hertest.

### Stap 6: Controleer retourverkeer, NAT-volgorde en logging

Werkt het heengaande verkeer (`permit`-teller loopt op), maar krijgt de client geen antwoord?
- **Asymmetrische of tweezijdige filtering**: staat er een ACL op de interface van het doelnetwerk of de WAN-interface die het antwoord blokkeert? Bedenk dat bij retourverkeer bron en doel zijn omgedraaid (de server antwoordt vanaf bijv. `eq 443` naar een hoge ephemere poort op de client).
- **Samenloop met NAT**: op Cisco IOS wordt een **inbound ACL** op een inside-interface uitgevoerd **vóór** NAT (dus op het private bron-IP), terwijl een **outbound ACL** op een outside-interface **ná** NAT wordt uitgevoerd (dus op het vertaalde publieke bron-IP).
- **Logging aanzetten op verdachte `deny`**: met `log` achter de `deny`-regel zie je in `show logging` exact bron-IP, doel-IP, protocol en poort van elk geweigerd pakket.

```cisco safe
show logging | include IPACCESSLOG
```

## Voorbeelduitvoer

In onderstaand voorbeeld meldt een gebruiker uit VLAN 20 (`10.10.20.14`) dat de printer op `10.10.10.20` (poort `9100`) niet werkt:

```cisco safe
show access-lists GAST-IN
```

```text output
Extended IP access list GAST-IN
    10 deny ip 10.10.20.0 0.0.0.255 10.10.10.0 0.0.0.255 log (14 matches)
    20 permit tcp 10.10.20.0 0.0.0.255 host 10.10.10.20 eq 9100
    30 permit udp 10.10.20.0 0.0.0.255 any eq domain (40 matches)
    40 permit tcp 10.10.20.0 0.0.0.255 any eq 443 (95 matches)
    50 deny ip any any (2 matches)
```

Direct zichtbaar in de uitvoer:
- Regel `20` voor printer `10.10.10.20` heeft geen enkele match.
- Regel `10` (`deny ip ... 10.10.10.0 0.0.0.255`) staat erboven en vangt het verkeer al af (`14 matches`).

Oplossing met sequentienummers:

```cisco change
configure terminal
ip access-list extended GAST-IN
 5 permit tcp 10.10.20.0 0.0.0.255 host 10.10.10.20 eq 9100
 no 20
exit
ip access-list resequence GAST-IN 10 10
end
```

## Veelvoorkomende fouten

- **ACL aanpassen door hem eerst te verwijderen**: doe je `no ip access-list extended GAST-IN` terwijl `ip access-group GAST-IN in` nog op de interface staat, dan valt de bescherming tijdelijk weg (op veel IOS-versies laat een niet-bestaande ACL alles door). Bewerk altijd *in* de ACL met sequentienummers.
- **`log` op alle regels laten staan**: `log` dwingt de router-CPU om elk matchend pakket in software te verwerken. Verwijder tijdelijke `log`-sleutelwoorden op drukke `permit`-regels zodra de storing is opgelost.
- **Testen vanaf de router zelf**: een `ping` vanaf de router CLI test geen `out`-ACL op diezelfde router. Gebruik altijd een client of server in het betreffende VLAN.
- **Vergeten dat ICMP uit twee delen bestaat**: blokkeer je alle IP-verkeer maar laat je alleen `icmp ... echo` door op de heenweg, dan moet `echo-reply` op de terugweg ook worden toegestaan als daar eveneens een ACL staat.

## Controle achteraf

```cisco safe
clear access-list counters GAST-IN
show access-lists GAST-IN
show ip interface GigabitEthernet0/0.20 | include access list
show logging | include IPACCESSLOG
```

1. Test zowel een **toegestane** verbinding (moet werken, `permit`-teller loopt op) als een **geblokkeerde** verbinding (moet falen, `deny`-teller loopt op).
2. Verwijder eventuele tijdelijke debug/log-regels die niet in productie horen.
3. Sla de gecorrigeerde configuratie op met `copy running-config startup-config`.

---
id: cisco-config-template-klein-kantoor
title: Cisco configuratiesjabloon: klein kantoor (router-on-a-stick, NAT/PAT, DHCP, SSH en ACL)
category: cisco
subcategory: Sjablonen
description: Compleet en direct aanpasbaar Cisco IOS-configuratiesjabloon voor een klein kantoor met een router en Layer 2-switch: VLAN-segmentatie, router-on-a-stick, DHCP, PAT naar internet, SSH-beheer met VTY access-class en gast-VLAN-isolatie.
kind: template
platform: Cisco IOS en IOS XE (router met 2 GigabitEthernet-interfaces en Catalyst Layer 2-switch)
difficulty: gevorderd
tech: [Cisco IOS, VLAN, NAT, DHCP, ACL, SSH]
tags: [cisco, ios, template, sjabloon, klein kantoor, small office, basisconfiguratie, router-on-a-stick, subinterfaces, vlan, trunk, dhcp, nat, pat, overload, acl, extended acl, vty, access-class, ssh, hardening, voorbeeldconfiguratie]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W2]
related: [cisco-router-subinterfaces-inter-vlan, cisco-nat-pat-overload, cisco-acl-extended-regels-en-volgorde, cisco-acl-vty-access-class, cisco-vlan-aanmaken-toewijzen, ip-adresplan-sjabloon]
status: practice
errorcodes: []
source: Cisco IOS Configuration Guides (LAN Switching, IP Addressing, NAT en Security) | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Dit sjabloon biedt een volledig, samenhangend startpunt voor een klein kantoornetwerk met één Cisco-router (`R1-KANTOOR`) en één Cisco Catalyst Layer 2-switch (`SW1-KANTOOR`). Je gebruikt dit sjabloon in practica, examencases of bij het inrichten van een kleine vestiging door de adressen, hostnamen en wachtwoorden aan te passen aan je eigen IP-plan.

## Voorbeeldtopologie en IP-plan

De router is via `GigabitEthernet0/1` verbonden met de ISP (WAN) en via `GigabitEthernet0/0` (802.1Q-trunk) met poort `GigabitEthernet0/1` van de switch.

| VLAN | Naam | Subnet | Gateway (router) | Doel en beleid |
|---|---|---|---|---|
| `10` | `KANTOOR` | `10.10.10.0/24` | `10.10.10.1` | Werkplekken en printers; toegang tot internet en interne diensten |
| `20` | `GAST` | `10.10.20.0/24` | `10.10.20.1` | Gasten-wifi; alleen DNS/HTTP/HTTPS naar internet, geen toegang tot VLAN 10/99 |
| `99` | `BEHEER` | `10.10.99.0/24` | `10.10.99.1` | Switch-SVI (`10.10.99.2`) en beheerhosts; enige VLAN met SSH-toegang |
| `999` | `ONGEBRUIKT` | Geen IP | Geen | Parkeer-VLAN voor ongebruikte switchpoorten (in `shutdown`) |
| WAN | `ISP-UPLINK` | `203.0.113.2/30` | `203.0.113.1` (ISP) | Fictief documentatiebereik (RFC 5737); vervang door ISP-adres of `ip address dhcp` |

> [!LET OP] Alle wachtwoorden, domeinnamen en IP-adressen in dit sjabloon zijn fictieve voorbeelden. Vervang ze vóór gebruik door unieke, sterke waarden uit je eigen ontwerp.

## Deel 1: Routerconfiguratie (`R1-KANTOOR`)

### 1. Basisinstellingen, SSH en logging

```cisco change
configure terminal
hostname R1-KANTOOR
no ip domain-lookup
service password-encryption
ip domain-name kantoor.local

enable secret SterkEnableWachtwoord!2026
username beheer privilege 15 secret SterkBeheerWachtwoord!2026

banner motd # Alleen geautoriseerd beheer. Onbevoegde toegang is verboden. #

crypto key generate rsa modulus 2048
ip ssh version 2
ip ssh time-out 60
ip ssh authentication-retries 3

logging buffered 16384 informational
service timestamps log datetime msec
```

### 2. Interfaces: WAN en router-on-a-stick subinterfaces

```cisco change
interface GigabitEthernet0/1
 description WAN-naar-ISP
 ip address 203.0.113.2 255.255.255.252
 ip nat outside
 no shutdown
exit

interface GigabitEthernet0/0
 description Trunk-naar-SW1-Gi0/1
 no ip address
 no shutdown
exit

interface GigabitEthernet0/0.10
 description VLAN10-KANTOOR
 encapsulation dot1Q 10
 ip address 10.10.10.1 255.255.255.0
 ip nat inside
exit

interface GigabitEthernet0/0.20
 description VLAN20-GAST
 encapsulation dot1Q 20
 ip address 10.10.20.1 255.255.255.0
 ip nat inside
 ip access-group GAST-IN in
exit

interface GigabitEthernet0/0.99
 description VLAN99-BEHEER
 encapsulation dot1Q 99
 ip address 10.10.99.1 255.255.255.0
 ip nat inside
exit
```

### 3. DHCP-pools voor Kantoor en Gast

```cisco change
ip dhcp excluded-address 10.10.10.1 10.10.10.50
ip dhcp excluded-address 10.10.20.1 10.10.20.20

ip dhcp pool POOL-KANTOOR
 network 10.10.10.0 255.255.255.0
 default-router 10.10.10.1
 dns-server 1.1.1.1 9.9.9.9
 lease 1
exit

ip dhcp pool POOL-GAST
 network 10.10.20.0 255.255.255.0
 default-router 10.10.20.1
 dns-server 1.1.1.1 9.9.9.9
 lease 0 4
exit
```

### 4. Default route en NAT/PAT (overload)

```cisco change
ip route 0.0.0.0 0.0.0.0 203.0.113.1

ip access-list standard NAT-INSIDE
 permit 10.10.10.0 0.0.0.255
 permit 10.10.20.0 0.0.0.255
 permit 10.10.99.0 0.0.0.255
exit

ip nat inside source list NAT-INSIDE interface GigabitEthernet0/1 overload
```

### 5. ACL's: gast-isolatie en VTY-beheertoegang

```cisco change
ip access-list extended GAST-IN
 remark Ping naar eigen gateway toestaan
 permit icmp 10.10.20.0 0.0.0.255 host 10.10.20.1 echo
 remark Geen verkeer naar interne VLANs
 deny ip 10.10.20.0 0.0.0.255 10.10.10.0 0.0.0.255 log
 deny ip 10.10.20.0 0.0.0.255 10.10.99.0 0.0.0.255 log
 remark Alleen DNS en webverkeer naar internet
 permit udp 10.10.20.0 0.0.0.255 any eq domain
 permit tcp 10.10.20.0 0.0.0.255 any eq www
 permit tcp 10.10.20.0 0.0.0.255 any eq 443
 deny ip any any
exit

ip access-list standard VTY-BEHEER
 remark Alleen beheer-VLAN mag via SSH inloggen
 permit 10.10.99.0 0.0.0.255
 deny any log
exit

line console 0
 login local
 exec-timeout 10 0
 logging synchronous
exit

line vty 0 4
 transport input ssh
 login local
 exec-timeout 10 0
 access-class VTY-BEHEER in
exit

end
copy running-config startup-config
```

> [!INFO] Heeft de router ook `line vty 5 15` (controleer met `show running-config | section line vty`), pas daar dan exact dezelfde VTY-regels op toe.

## Deel 2: Switchconfiguratie (`SW1-KANTOOR`)

```cisco change
configure terminal
hostname SW1-KANTOOR
no ip domain-lookup
service password-encryption
ip domain-name kantoor.local

enable secret SterkEnableWachtwoord!2026
username beheer privilege 15 secret SterkBeheerWachtwoord!2026
crypto key generate rsa modulus 2048
ip ssh version 2

vlan 10
 name KANTOOR
vlan 20
 name GAST
vlan 99
 name BEHEER
vlan 999
 name ONGEBRUIKT
exit

interface vlan 99
 description SVI-Beheer
 ip address 10.10.99.2 255.255.255.0
 no shutdown
exit
ip default-gateway 10.10.99.1

interface GigabitEthernet0/1
 description Trunk-naar-R1-Gi0/0
 switchport mode trunk
 switchport trunk allowed vlan 10,20,99
 switchport nonegotiate
 no shutdown
exit

interface range FastEthernet0/1 - 12
 description Werkplekken-VLAN10
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
 spanning-tree bpduguard enable
 no shutdown
exit

interface range FastEthernet0/13 - 16
 description Gasten-APs-of-poorten-VLAN20
 switchport mode access
 switchport access vlan 20
 spanning-tree portfast
 spanning-tree bpduguard enable
 no shutdown
exit

interface FastEthernet0/24
 description Beheerwerkplek-VLAN99
 switchport mode access
 switchport access vlan 99
 spanning-tree portfast
 spanning-tree bpduguard enable
 no shutdown
exit

interface range FastEthernet0/17 - 23
 description Ongebruikte-poorten
 switchport mode access
 switchport access vlan 999
 shutdown
exit

ip access-list standard VTY-BEHEER
 permit 10.10.99.0 0.0.0.255
 deny any log
exit

line vty 0 15
 transport input ssh
 login local
 exec-timeout 10 0
 access-class VTY-BEHEER in
exit

end
copy running-config startup-config
```

> [!VERIFIEER] Op sommige oudere Catalyst-switches (zoals 2960-series met oudere IOS-builds) is op een trunk eerst `switchport trunk encapsulation dot1q` nodig op Layer 3-switches, terwijl een pure Layer 2-switch dat commando niet kent. Controleer de poortnamen (`GigabitEthernet` versus `FastEthernet`) op jouw exacte switchmodel.

## Voorbeelduitvoer na uitrol

Controle van interfaces en subinterfaces op `R1-KANTOOR`:

```cisco safe
show ip interface brief
```

```text output
Interface                  IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0         unassigned      YES unset  up                    up
GigabitEthernet0/0.10      10.10.10.1      YES manual up                    up
GigabitEthernet0/0.20      10.10.20.1      YES manual up                    up
GigabitEthernet0/0.99      10.10.99.1      YES manual up                    up
GigabitEthernet0/1         203.0.113.2     YES manual up                    up
```

## Veelvoorkomende fouten bij het invullen van het sjabloon

- **`no shutdown` op de fysieke trunk-interface van de router vergeten**: subinterfaces zoals `Gi0/0.10` blijven `administratively down` zolang de hoofdinterface `Gi0/0` nog in `shutdown` staat.
- **DHCP-aanvragen in VLAN 20 geblokkeerd door ACL?** Nee: DHCP-verkeer van een client naar de router zelf gebruikt broadcasts (`0.0.0.0 -> 255.255.255.255` op `udp/67`) en wordt op Cisco IOS normaal afgehandeld door de lokale DHCP-server vóórdat een interface-ACL het blokkeert; gebruik je echter een externe DHCP-server met `ip helper-address`, sta dan `permit udp any eq bootpc any eq bootps` expliciet toe boven de `deny`-regels.
- **`ip nat inside` vergeten op een van de subinterfaces**: een VLAN krijgt dan wel een IP-adres en kan pingen naar de gateway, maar heeft geen internettoegang.
- **Verkeerde toegestane VLAN's op de trunk**: vergeet je VLAN `99` in `switchport trunk allowed vlan 10,20,99`, dan is de switch niet meer via de router te beheren.

## Controle achteraf

Voer onderstaande controles uit op de router en vanaf testclients in elk VLAN:

```cisco safe
show ip interface brief
show ip dhcp binding
show ip nat translations
show access-lists
show ip route
```

Acceptatiechecklist:
1. Client in VLAN 10 krijgt een IP in `10.10.10.51–254`, kan internet bereiken en kan niet via SSH op `10.10.10.1` of `10.10.99.2` inloggen.
2. Client in VLAN 20 krijgt een IP in `10.10.20.21–254`, kan websites openen (DNS + HTTPS), maar kan geen hosts in `10.10.10.0/24` of `10.10.99.0/24` bereiken (tellers op `GAST-IN` lopen op).
3. Beheerhost in VLAN 99 (`10.10.99.x`) kan via SSHv2 inloggen op zowel `10.10.99.1` (`R1-KANTOOR`) als `10.10.99.2` (`SW1-KANTOOR`).
4. Op zowel router als switch is de configuratie opgeslagen in `startup-config`.
