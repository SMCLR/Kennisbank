---
id: cisco-ansible-ios-collectie
title: Ansible cisco.ios-collectie: ios_command, ios_config en resource modules
category: cisco
subcategory: automatisering
description: Kies per taak tussen ios_command, ios_config en de resource modules van de officiële Ansible-collectie cisco.ios.
kind: reference
platform: Cisco IOS / IOS XE, Ansible
difficulty: gemiddeld
tech: [Ansible, Cisco IOS, YAML]
tags: [ansible, cisco.ios, resource modules, ios_vlans, ios_l2_interfaces, idempotentie, netwerkautomatisering]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Ansible Documentation | https://docs.ansible.com/ansible/latest/collections/cisco/ios/index.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je kiest per beheertaak het juiste moduletype en voorkomt dat een playbook meer wijzigt of verwijdert dan bedoeld.

## Welke module wanneer

| Module | Gebruik | Idempotent |
| --- | --- | --- |
| `cisco.ios.ios_command` | `show`-commando's uitlezen | Alleen lezen, meldt geen `changed` |
| `cisco.ios.ios_config` | Losse CLI-regels | Alleen als de regels exact zo in de running-config staan |
| `cisco.ios.ios_vlans` | VLAN's als datastructuur | Ja |
| `cisco.ios.ios_l2_interfaces` | Access- en trunkpoorten | Ja |
| `cisco.ios.ios_l3_interfaces` | IP-adressen op interfaces | Ja |
| `cisco.ios.ios_acls` | Access-lists | Ja |

Schrijf bij `ios_config` commando's voluit (`interface GigabitEthernet1/0/5`, niet `int gi1/0/5`). Afkortingen herkent de vergelijking niet, waardoor de taak elke run `changed` meldt.

## De state van een resource module

| State | Effect |
| --- | --- |
| `merged` | Voegt toe of past aan (standaard) |
| `replaced` | Vervangt de configuratie van de genoemde objecten |
| `overridden` | Maakt het hele onderdeel gelijk aan jouw lijst |
| `deleted` | Verwijdert de configuratie |
| `gathered` | Leest de huidige toestand als gestructureerde data |
| `rendered` | Toont de CLI-regels zonder ze toe te passen |

> Let op: `overridden` en `deleted` kunnen VLAN's of instellingen wissen die niet in je lijst staan, ook die voor beheer.

## Voorbeeld

Lees eerst de bestaande VLAN's en voeg er daarna een toe.

```yaml
- name: VLAN-beheer
  hosts: cisco_switches
  gather_facts: false
  tasks:
    - name: Huidige VLAN's lezen
      cisco.ios.ios_vlans:
        state: gathered
      register: huidig

    - name: VLAN 30 toevoegen
      cisco.ios.ios_vlans:
        config:
          - vlan_id: 30
            name: PRINTERS
        state: merged

    - name: Poort in VLAN 30 plaatsen
      cisco.ios.ios_l2_interfaces:
        config:
          - name: GigabitEthernet1/0/5
            mode: access
            access:
              vlan: 30
        state: merged
```

Controleer eerst met check mode. Resource modules geven in `commands` terug wat ze zouden sturen.

```bash
ansible-playbook -i inventory.yml vlans.yml --check --diff -v
```

Opslaan in de startup-config doen resource modules niet zelf. Voeg een taak toe:

```yaml
    - name: Configuratie opslaan indien gewijzigd
      cisco.ios.ios_config:
        save_when: modified
```

## Controle achteraf

- Een tweede run meldt `changed=0` voor de VLAN- en poorttaken.
- `show vlan brief` toont VLAN 30 met de juiste poort.
- `show startup-config` bevat de wijziging.

---
id: cisco-catalyst-center-assurance
title: Cisco Catalyst Center Assurance: health scores en issues analyseren
category: cisco
subcategory: beheerplatformen
description: Beoordeel de gezondheid van netwerk, clients en applicaties met Assurance en werk issues gericht af.
kind: procedure
platform: Cisco Catalyst Center
difficulty: gemiddeld
tech: [Cisco Catalyst Center, Monitoring, REST API]
tags: [catalyst center, assurance, health score, issues, client 360, device 360, path trace, telemetrie]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco Catalyst Center | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je gebruikt Assurance om van een klacht ("de wifi is traag") naar een aantoonbare oorzaak te gaan, met historie van het moment waarop het misging.

## Voorwaarden

- Apparaten staan als *Managed* in de Inventory en zijn aan een site toegewezen.
- Telemetrie naar Catalyst Center is ingeschakeld.
- NTP is correct, anders kloppen tijdlijnen niet.
- Applicatiegezondheid vraagt daarnaast applicatietelemetrie op de relevante interfaces.

## Health scores lezen

Apparaten en clients krijgen een score van 1 tot en met 10. De overzichtspercentages geven aan welk deel gezond is.

| Score | Betekenis |
| --- | --- |
| 8 tot 10 | Goed |
| 4 tot 7 | Matig |
| 1 tot 3 | Slecht |
| Geen data | Controleer beheer en telemetrie |

## Werkwijze

1. Open **Assurance > Health** en bekijk de tabbladen voor netwerk, client en applicatie.
2. Kies het tijdvak waarin de klacht optrad en filter op de site.
3. Open **Assurance > Issues and Events** en werk van P1 naar P4.
4. Open een issue en lees de impact (aantal apparaten en clients) en de voorgestelde acties.
5. Gebruik **Client 360** (zoek op gebruikersnaam, IP- of MAC-adres) of **Device 360** voor de tijdlijn.
6. Voer zo nodig een **Path Trace** uit tussen bron en bestemming om de hop met het probleem te vinden.

Een issue dat veel ruis geeft, pas je aan bij de issue-instellingen van Assurance (drempel, prioriteit of uitschakelen). Leg die keuze vast, zodat een collega weet waarom iets niet meer meldt.

## Uitlezen via de API

Voor rapportage vraag je eerst een token op. `curl` vraagt het wachtwoord interactief.

```bash
curl -u <gebruiker> -X POST https://catc.example.local/dna/system/api/v1/auth/token
curl -H "X-Auth-Token: <token>" https://catc.example.local/dna/intent/api/v1/network-health
curl -H "X-Auth-Token: <token>" https://catc.example.local/dna/intent/api/v1/issues
```

## Voorbeeld

Gebruikers op één verdieping melden uitval rond 09:00. In Assurance filter je op die verdieping en zie je de client health dalen. Client 360 toont mislukte DHCP-aanvragen; de oorzaak ligt dan bij de DHCP-scope of relay en niet bij de radio.

## Controle achteraf

- Het issue is in Catalyst Center opgelost of gesloten met een notitie.
- De health score van de site is na de ingreep weer op het normale niveau.
- Een testclient op de locatie kan verbinden en de applicatie gebruiken.

---
id: cisco-catalyst-center-swim
title: Software Image Management (SWIM) in Cisco Catalyst Center
category: cisco
subcategory: beheerplatformen
description: Importeer images, wijs golden images aan en rol upgrades gecontroleerd uit met Catalyst Center.
kind: procedure
platform: Cisco Catalyst Center, IOS XE
difficulty: gevorderd
tech: [Cisco Catalyst Center, IOS XE]
tags: [swim, golden image, upgrade, image repository, readiness check, ios xe, lifecycle]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Cisco Catalyst Center | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je brengt apparaten van hetzelfde type op dezelfde, goedgekeurde softwareversie, met controles vooraf en een gepland onderhoudsvenster.

## Begrippen

| Begrip | Betekenis |
| --- | --- |
| Image repository | Verzameling geïmporteerde images |
| Golden image | Aangewezen standaardversie per apparaatfamilie, eventueel per site en rol |
| Distributie | Image naar het apparaat kopiëren |
| Activatie | Nieuwe software in gebruik nemen, meestal met herstart |
| Compliance | Vergelijking van de draaiende versie met het golden image |

## Stappen

1. Lees de release notes en controleer hardware, licenties en het aanbevolen upgradepad.
2. Open **Design > Image Repository** en importeer het image (vanaf Cisco.com met gekoppeld account, of als bestand of URL).
3. Markeer de versie als **golden** voor de juiste apparaatfamilie, site en rol.
4. Controleer in **Provision > Inventory** welke apparaten niet compliant zijn.
5. Selecteer een kleine testgroep en start de image-update.
6. Bekijk de readiness checks (onder meer vrije flashruimte en configuratie) en los fouten eerst op.
7. Plan de distributie overdag en de activatie in het onderhoudsvenster.
8. Rol na een geslaagde test in golven uit; houd redundante apparaten in verschillende golven.

> Let op: activatie herstart het apparaat in de regel. Een access-switch of enige WAN-router valt dan tijdelijk weg.

## Voorbereiding op het apparaat

Maak een configuratieback-up en leg de uitgangssituatie vast.

```cisco safe
show version
dir flash:
show install summary
show boot
```

`show install summary` hoort bij IOS XE in install mode. In `show version` zie je of het apparaat in install of bundle mode draait.

## Voorbeeld

Een school heeft twintig access-switches van dezelfde familie. Je wijst één versie aan als golden, test op de switch in de ICT-ruimte en plant de overige negentien in twee avonden. Na de eerste avond controleer je Assurance en de uplinks voordat de tweede golf start.

## Controle achteraf

- De apparaten staan in de Inventory als image compliant.
- `show version` toont de bedoelde versie.
- Uplinks, trunks, PoE-apparaten en authenticatie werken zoals vooraf vastgelegd.
- De nieuwe versie en datum staan in de wijzigingsregistratie.

---
id: cisco-sdwan-application-aware-routing
title: Application-aware routing in Cisco Catalyst SD-WAN: SLA-klassen en padkeuze
category: cisco
subcategory: wan
description: Zo meet Cisco Catalyst SD-WAN de tunnelkwaliteit met BFD en kiest het per applicatie een transport dat aan de SLA voldoet.
kind: concept
platform: Cisco Catalyst SD-WAN, IOS XE
difficulty: gevorderd
tech: [Cisco SD-WAN, BFD, WAN]
tags: [sd-wan, application-aware routing, sla-class, bfd, jitter, packet loss, preferred color]
wp: [B1-K1-W2, P2-K2-W1]
status: general
source: Cisco Catalyst SD-WAN | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je begrijpt waarom spraakverkeer via MPLS loopt en bulkverkeer via internet, en wanneer de router wisselt van pad.

## Meten met BFD

Tussen WAN Edge-routers draaien BFD-sessies in elke IPsec-tunnel. Daaruit volgen verlies, latency en jitter per tunnel. Standaard is de hello-interval 1 seconde. Voor de SLA-beoordeling worden metingen verzameld per poll-interval (standaard 10 minuten) en gemiddeld over meerdere intervallen (standaard multiplier 6). Daardoor reageert application-aware routing standaard niet binnen enkele seconden. Kortere waarden reageren sneller, maar vergroten de kans op heen en weer schakelen.

## SLA-klasse en actie

Een SLA-klasse bevat grenswaarden. Een app-route-policy koppelt verkeer (applicatie, DSCP, prefix) aan zo'n klasse. Je maakt dit in SD-WAN Manager; de Controller verspreidt het naar de routers. In het fragment hieronder zijn de vpn-list en de koppeling aan een sitelijst (`apply-policy`) weggelaten.

```text
policy
 sla-class SPRAAK
  latency 150
  loss    1
  jitter  30
 !
 app-route-policy AAR-SPRAAK
  vpn-list KANTOOR
   sequence 10
    match
     dscp 46
    !
    action
     sla-class SPRAAK preferred-color mpls
```

| Situatie | Resultaat |
| --- | --- |
| Voorkeurskleur voldoet | Verkeer gebruikt die kleur |
| Voorkeur voldoet niet, ander pad wel | Verkeer gaat over het voldoende pad |
| Geen pad voldoet | Verkeer volgt de gewone routering over beschikbare tunnels |
| `strict` ingesteld en geen pad voldoet | Verkeer wordt gedropt |
| `fallback-to-best-path` ingesteld | Het best scorende pad wordt gekozen, volgens criteria in de SLA-klasse |

Wees terughoudend met `strict`: een korte storing op beide verbindingen stopt dan de applicatie volledig.

## Voorbeeld

Een vestiging heeft MPLS en glasvezelinternet. MPLS loopt op naar 4% verlies. Na verwerking van de metingen valt die tunnel buiten klasse SPRAAK en gaan gesprekken over internet. Herstelt MPLS, dan keert het verkeer later terug.

## Controleren op de router

```cisco safe
show sdwan bfd sessions
show sdwan app-route statistics
show sdwan app-route sla-class
show sdwan policy from-vsmart
```

## Controle achteraf

- Alle verwachte BFD-sessies staan op `up`.
- De SLA-klasse en policy zijn zichtbaar bij de policy die van de Controller komt.
- De statistieken tonen per tunnel waarden die passen bij de gekozen drempels.
- Een testgesprek gebruikt het verwachte transport.

---
id: pt-activity-wizard-eigen-oefeningen
title: Packet Tracer Activity Wizard: eigen oefeningen met automatische beoordeling
category: cisco
subcategory: packet-tracer
description: Maak een .pka-opdracht met instructies, beginnetwerk, antwoordnetwerk en een automatische score.
kind: procedure
platform: Cisco Packet Tracer
difficulty: gemiddeld
tech: [Cisco Packet Tracer]
tags: [packet tracer, activity wizard, pka, answer network, assessment items, connectivity test, opdracht maken]
wp: [B1-K1-W3]
status: general
source: Cisco Networking Academy | https://www.netacad.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je maakt een oefening waarin een medestudent of nieuwe collega zelf configureert en direct ziet wat nog ontbreekt.

## Onderdelen van een activiteit

| Onderdeel | Inhoud |
| --- | --- |
| Instructions | Opdrachttekst, adrestabel en eisen |
| Answer Network | De volledig juiste eindtoestand |
| Initial Network | De toestand waarin de deelnemer begint |
| Assessment Items | Welke instellingen meetellen en voor hoeveel punten |
| Connectivity Tests | Verkeerstests die moeten slagen of juist falen |
| Test Activity | Proefrun als deelnemer |

## Stappen

1. Bouw en test eerst het complete netwerk als gewoon `.pkt`-bestand. Sla op elk apparaat de configuratie op.
2. Open **Extensions > Activity Wizard**.
3. Neem dit netwerk over als **Answer Network**.
4. Stel het **Initial Network** in: dezelfde apparaten, maar zonder de configuratie die de deelnemer moet maken.
5. Vink bij de assessment items alleen aan wat de opdracht vraagt, bijvoorbeeld hostnaam, VLAN-toewijzing en IP-adres.
6. Voeg connectivity tests toe, zoals een ping van PC1 naar de server.
7. Schrijf de instructies met alle waarden die gecontroleerd worden.
8. Beveilig de wizard met een wachtwoord en bewaar dat in je wachtwoordmanager.
9. Sla op als `.pka`.

## Eerlijk beoordelen

- Staat een naam of omschrijving in de beoordeling, noem de exacte schrijfwijze in de opdracht.
- Geef niet alleen punten voor losse regels: een werkende test toont of het geheel klopt.
- Beoordeel geen vrije keuzes, zoals een poort die niet is voorgeschreven.
- Vergrendel alleen wat de deelnemer niet mag aanpassen, en controleer dat de opdracht dan nog uitvoerbaar is.

## Voorbeeld

Opdracht: maak VLAN 10 en 20 op SW1, wijs twee accesspoorten toe en richt router-on-a-stick in. Je beoordeelt de VLAN's, poorttoewijzing, trunk en subinterfaces, en voegt een ping tussen de twee VLAN's toe.

Instructietekst voor de deelnemer:

```text
VLAN 10 heet VERKOOP, poort Fa0/1
VLAN 20 heet BEHEER, poort Fa0/2
Gateway VLAN 10: 192.168.10.1/24
Gateway VLAN 20: 192.168.20.1/24
```

## Controle achteraf

- Open de `.pka` opnieuw en klik op **Check Results**: het onbewerkte netwerk scoort niet de volle punten.
- Voer de opdracht uit volgens alleen de instructies: de score is 100%.
- Alle connectivity tests slagen na de uitwerking.

---
id: pt-iot-smart-home-registratieserver
title: Packet Tracer IoT: slimme apparaten, registratieserver en MCU-programmering
category: cisco
subcategory: packet-tracer
description: Koppel IoT-apparaten aan een registratieserver en stuur ze aan met regels of een microcontroller.
kind: procedure
platform: Cisco Packet Tracer 8.x
difficulty: gemiddeld
tech: [Cisco Packet Tracer, IoT, JavaScript]
tags: [packet tracer, iot, smart home, registratieserver, mcu, iot monitor, javascript]
wp: [B1-K1-W3, B1-K2-W1]
status: general
source: Cisco Networking Academy | https://www.netacad.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je simuleert een slim kantoor en ziet hoe apparaten zich aanmelden, op afstand bediend worden en op sensoren reageren.

## Onderdelen

| Onderdeel | Rol |
| --- | --- |
| Slimme apparaten (lamp, ventilator, deur) | Voeren een actie uit |
| Sensoren (beweging, rook, temperatuur) | Leveren een waarde |
| Home Gateway | Wifi en ingebouwde registratieserver |
| Server-PT met IoT-service | Losse registratieserver in een groter netwerk |
| MCU-PT of SBC-PT | Programmeerbare besturing |

## Apparaten registreren op een server

1. Geef de server een vast IP-adres en zet **Services > IoT** op *On*.
2. Open op een PC **Desktop > Web Browser**, ga naar het adres van de server en maak een account aan.
3. Plaats een apparaat, open **Config** en regel de netwerkverbinding. Kies zo nodig via **Advanced** een draadloze netwerkkaart.
4. Kies bij **IoT Server** de optie *Remote Server* en vul serveradres, gebruikersnaam en `<wachtwoord>` in.
5. Log op de PC in: het apparaat verschijnt in de lijst en is te bedienen.

Voeg onder **Conditions** regels toe, bijvoorbeeld: als de bewegingssensor aan staat, zet de lamp aan. Maak ook de tegenregel, anders blijft de lamp branden.

## MCU programmeren

Verbind een LED met pin D0 via de *IoT Custom Cable*. Open op de MCU het tabblad **Programming**, maak een JavaScript-project en voer dit uit:

```javascript
function setup() {
  pinMode(0, OUTPUT);
}

function loop() {
  digitalWrite(0, HIGH);
  delay(1000);
  digitalWrite(0, LOW);
  delay(1000);
}
```

Gebruik **Run** om te starten en **Stop** voordat je de code aanpast.

## Voorbeeld

In een slim kantoor zet je de IoT-apparaten in een apart VLAN en de registratieserver in het server-VLAN. Een router routeert ertussen en een ACL staat alleen het benodigde verkeer toe. Zo oefen je meteen segmentatie.

## Controle achteraf

- Elk apparaat staat in de webinterface van de registratieserver.
- Elke conditie werkt in beide richtingen (aan en uit).
- De LED knippert om de seconde terwijl het script draait.
- Na heropenen van het bestand melden de apparaten zich opnieuw aan.

---
id: pt-multiuser-topologieen-koppelen
title: Packet Tracer Multiuser: topologieen tussen computers koppelen
category: cisco
subcategory: packet-tracer
description: Verbind de netwerken van twee studenten via een multiuser-cloud en test routering tussen beide.
kind: procedure
platform: Cisco Packet Tracer, Windows
difficulty: gemiddeld
tech: [Cisco Packet Tracer, TCP, Windows Firewall]
tags: [packet tracer, multiuser, cloud, samenwerken, listen, peer, routering]
wp: [B1-K1-W3, P2-K2-W2]
status: general
source: Cisco Networking Academy | https://www.netacad.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Twee deelnemers bouwen elk een eigen site en koppelen die, zoals twee organisaties die een WAN-verbinding afspreken.

## Afspraken vooraf

- Gebruik bij voorkeur dezelfde Packet Tracer-versie.
- Kies unieke subnetten, bijvoorbeeld 192.168.1.0/24 en 192.168.2.0/24.
- Spreek een koppelnet af, zoals 10.0.0.0/30.
- Zorg dat beide computers elkaar via het netwerk kunnen bereiken.

## Stappen

1. **Deelnemer A** opent **Extensions > Multiuser > Listen** en noteert IP-adres en poort (standaard 38000). Stel een eigen `<wachtwoord>` in.
2. **Deelnemer B** plaatst een multiuser-cloud (Multiuser Connection) in de werkruimte en opent die.
3. B kiest een uitgaande verbinding en vult adres en poort van A, een herkenbare netwerknaam en het wachtwoord in.
4. A ziet een nieuwe cloud verschijnen.
5. Beide kanten verbinden hun router met de cloud en kiezen het afgesproken koppelpunt.
6. Configureer de koppelinterfaces en daarna routering.

```cisco change
! Router van deelnemer A
interface GigabitEthernet0/1
 ip address 10.0.0.1 255.255.255.252
 no shutdown
exit
ip route 192.168.2.0 255.255.255.0 10.0.0.2
```

B gebruikt 10.0.0.2 en een route naar 192.168.1.0/24 via 10.0.0.1.

## Firewall op computer A

Blokkeert Windows de verbinding, sta dan op een privénetwerk alleen het lokale subnet toe (PowerShell als administrator):

```powershell
New-NetFirewallRule -DisplayName "PT Multiuser" -Direction Inbound -Protocol TCP -LocalPort 38000 -RemoteAddress LocalSubnet -Profile Private -Action Allow
```

Een al bestaande, ruimere toestaanregel voor Packet Tracer blijft daarnaast gelden. Verwijder na afloop je eigen regel met `Remove-NetFirewallRule -DisplayName "PT Multiuser"`.

## Voorbeeld

B test vooraf vanaf zijn computer of A luistert:

```powershell
Test-NetConnection -ComputerName <ip-van-A> -Port 38000
```

## Controle achteraf

- De cloud toont aan beide kanten een actieve verbinding.
- Ping van 10.0.0.1 naar 10.0.0.2 slaagt.
- Een PC op site A bereikt een PC op site B en omgekeerd.
- Na afloop luistert Packet Tracer niet meer en is de tijdelijke regel verwijderd.

---
id: pt-bestandsformaten-pkt-pka-versies
title: Packet Tracer-bestanden: .pkt, .pka en .pkz en compatibiliteit tussen versies
category: cisco
subcategory: packet-tracer
description: Wat de Packet Tracer-bestandstypen bevatten en hoe je problemen tussen versies voorkomt.
kind: reference
platform: Cisco Packet Tracer
difficulty: beginner
tech: [Cisco Packet Tracer]
tags: [packet tracer, pkt, pka, pkz, versies, compatibiliteit, back-up, inleveren]
wp: [B1-K1-W3]
status: general
source: Cisco Networking Academy | https://www.netacad.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je levert een bestand in dat de ontvanger kan openen en raakt geen werk kwijt bij een versiewissel.

## Bestandstypen

| Extensie | Inhoud | Gebruik |
| --- | --- | --- |
| `.pkt` | Topologie, apparaten en configuraties | Gewone labs en eigen ontwerpen |
| `.pka` | Activiteit met instructies, antwoordnetwerk en beoordeling | Opdrachten met score |
| `.pkz` | Pakket met netwerkbestand en bijbehorende extra bestanden, zoals eigen afbeeldingen | Delen van labs met eigen media |

## Versies

| Situatie | Wat gebeurt er |
| --- | --- |
| Ouder bestand in nieuwere versie | Gaat in de regel open |
| Nieuwer bestand in oudere versie | Wordt geweigerd |
| Ouder bestand opnieuw opgeslagen in nieuwere versie | Oudere versie kan het daarna niet meer openen |

Hernoemen van de extensie verandert niets aan de inhoud en lost een versieprobleem niet op.

## Werkwijze

1. Vraag welke versie de ontvanger gebruikt. Je eigen versie vind je onder **Help > About**.
2. Maak een kopie voordat je een ouder bestand in een nieuwere versie opslaat.
3. Sla op elk apparaat de configuratie op voordat je het bestand bewaart, zodat niets verloren gaat bij een herstart.
4. Exporteer belangrijke configuraties ook als tekst, via het tabblad **Config** of door de uitvoer te kopiëren.

```cisco change
copy running-config startup-config
```

```cisco safe
show running-config
```

Tekstconfiguraties kun je in elke versie lezen en grotendeels opnieuw plakken. Controleer wel of het apparaatmodel en de commando's in die versie bestaan.

## Naamgeving

Zet onderwerp, versie en datum in de bestandsnaam, zodat kopieën niet door elkaar lopen:

```text
vlan-lab_pt-8.2_2026-12-10.pkt
```

## Voorbeeld

Je maakt thuis een lab in een nieuwere versie dan op school staat. Op school opent het niet. Oplossing: installeer thuis dezelfde versie als school, of werk de schoolcomputer bij. Het lab alsnog in de oude versie opbouwen kan met de geëxporteerde configuraties.

## Controle achteraf

- Het bestand opent op de computer van de ontvanger.
- Na heropenen zijn hostnamen, adressen en VLAN's nog aanwezig.
- Er is een kopie in de oorspronkelijke versie bewaard.
- Bij `.pkz` zijn de eigen afbeeldingen zichtbaar op een andere computer.

---
id: cisco-asdm-asa-grafisch-beheer
title: Cisco ASDM: de ASA grafisch beheren en monitoren
category: cisco
subcategory: firewall
description: Installeer ASDM, sta beheer alleen vanaf het beheersubnet toe en gebruik de belangrijkste schermen.
kind: procedure
platform: Cisco ASA, ASDM
difficulty: gemiddeld
tech: [Cisco ASA, ASDM, HTTPS]
tags: [asdm, asa, firewall, https, beheer, logviewer, packet tracer tool]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco ASA en ASDM | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je beheert een ASA via de grafische interface, zonder de beheertoegang breder open te zetten dan nodig.

## Voorbereiding

Controleer in de compatibiliteitsmatrix welke ASDM-versie bij jouw ASA-versie hoort en of de beheer-pc Java nodig heeft. Zet het bestand op de flash en controleer wat er al staat.

```cisco safe
show version
dir disk0:
show running-config asdm
show running-config http
```

## Toegang inschakelen

```cisco change
configure terminal
 asdm image disk0:/asdm-<versie>.bin
 username beheer password <wachtwoord> privilege 15
 aaa authentication http console LOCAL
 http server enable
 http 192.168.10.0 255.255.255.0 inside
end
write memory
```

De regel `http <netwerk> <masker> <interface>` bepaalt wie mag verbinden. Gebruik een klein beheersubnet en zet beheer niet open op `outside`.

Ga daarna naar `https://<adres-inside-interface>/admin`, installeer de ASDM-launcher en meld je aan.

## Belangrijkste schermen

| Plaats | Waarvoor |
| --- | --- |
| Home | Interfaces, verkeer, CPU en recente logregels |
| Configuration > Firewall > Access Rules | ACL's per interface |
| Configuration > Firewall > NAT Rules | NAT-regels en volgorde |
| Configuration > Firewall > Service Policy Rules | Inspecties en limieten |
| Monitoring > Logging | Realtime logviewer |
| Tools > Packet Tracer | Nagaan welke regel een pakket toestaat of blokkeert |

Zet bij de voorkeuren de optie aan die commando's vooraf toont. Je ziet dan precies wat ASDM naar de ASA stuurt. **Apply** wijzigt alleen de running-config; bewaar daarna met **Save**.

## Voorbeeld

Een gebruiker bereikt een webserver in de DMZ niet. Je start de packet tracer-tool met bron, bestemming en poort 443. De uitkomst wijst een deny in de access rule aan. Je past die regel aan en herhaalt de test.

## Controle achteraf

- ASDM verbindt vanaf het beheersubnet en niet vanaf een ander netwerk.
- `show asdm sessions` toont alleen verwachte sessies.
- De wijziging staat in de startup-config.

---
id: cisco-asa-modular-policy-framework
title: Modular Policy Framework op de Cisco ASA: class-map, policy-map en inspecties
category: cisco
subcategory: firewall
description: Stel met class-map, policy-map en service-policy protocolinspectie en verbindingslimieten in op een ASA.
kind: procedure
platform: Cisco ASA
difficulty: gevorderd
tech: [Cisco ASA, Firewall]
tags: [mpf, class-map, policy-map, service-policy, inspect, verbindingslimiet, global policy]
wp: [B1-K1-W2, P2-K2-W1]
status: general
source: Cisco ASA Configuration Guides | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je past extra behandeling toe op bepaald verkeer, zoals inspectie van ICMP of een limiet op verbindingen naar een server.

## Opbouw

| Onderdeel | Vraag die het beantwoordt |
| --- | --- |
| `class-map` | Welk verkeer? |
| `policy-map` | Wat gebeurt ermee? |
| `service-policy` | Waar geldt het: globaal of op een interface? |

Standaard bestaat `global_policy` met de klasse `inspection_default`. Er kan maar één globale policy actief zijn en per interface één. Voor dezelfde functie gaat de interfacepolicy voor op de globale.

## Bekijk eerst de huidige toestand

```cisco safe
show running-config class-map
show running-config policy-map
show running-config service-policy
show service-policy
```

## ICMP-inspectie toevoegen

Met inspectie laat de ASA bijbehorende echo-antwoorden terug door, zonder aparte ACL-regel op outside.

```cisco change
configure terminal
 policy-map global_policy
  class inspection_default
   inspect icmp
end
```

## Verbindingen naar een webserver begrenzen

```cisco change
configure terminal
 access-list ACL-WEB extended permit tcp any host 192.168.50.10 eq 443
 class-map CM-WEB
  match access-list ACL-WEB
 policy-map global_policy
  class CM-WEB
   set connection conn-max 2000 embryonic-conn-max 500 per-client-max 100
   set connection timeout idle 0:30:00
end
```

Gebruik in de ACL het echte (niet vertaalde) serveradres. `embryonic-conn-max` begrenst halfopen TCP-verbindingen en beschermt tegen SYN-floods. Kies waarden op basis van gemeten verkeer: te laag blokkeert legitieme gebruikers, zeker als velen achter één NAT-adres zitten.

## Voorbeeld

Controleer of de klasse verkeer raakt:

```cisco safe
show service-policy global
show conn address 192.168.50.10
```

In de uitvoer van `show service-policy` staan tellers per klasse en inspectie. Blijven die nul, dan komt het verkeer niet overeen met de class-map of passeert het de ASA niet.

## Controle achteraf

- Ping van inside naar outside krijgt antwoord, als de overige regels dat toelaten.
- De tellers van `inspect icmp` en klasse `CM-WEB` lopen op.
- De webserver blijft normaal bereikbaar.
- De configuratie is opgeslagen met `write memory`.
