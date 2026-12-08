---
id: netwerk-glasvezel-connectoren-lc-sc-reinigen-demping
title: Glasvezelconnectoren (LC en SC), reinigen en optische demping
category: netwerken
subcategory: Fysieke laag
description: Overzicht van LC- en SC-glasvezelconnectoren, veilig reinigen van glasvezeluiteinden en het meten en beoordelen van optische demping.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Glasvezel, Fysieke laag]
tags: [glasvezel, fiber, lc, sc, upc, apc, demping, attenuation, sfp, dom, reinigen, one-click]
wp: [B1-K2-W1, P2-K1-W1]
related: [poe-bekabeling-utp-glasvezel, netwerkdocumentatie-kabelplan, netwerk-patchkast-inrichting-kabelmanagement-labeling]
status: general
errorcodes: []
source: TIA/EIA bekabelingsstandaarden en IETF RFC-documentatie | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Glasvezelverbindingen tussen switches, routers en patchpanelen betrouwbaar aansluiten, vervuiling op het glasoppervlak voorkomen en optische demping correct beoordelen. Een enkele stofdeeltje van enkele micrometers kan een single-mode kern van `9 µm` volledig blokkeren en link-flaps of hoge foutpercentages veroorzaken.

## Connectortypen en polijsting

In bedrijfsnetwerken en datacenters zijn `LC` (Lucent Connector) en `SC` (Subscriber Connector) de meest gebruikte glasvezelconnectoren. Daarnaast bepaalt de slijpvorm (polijsting) van de ferrule hoe licht wordt gereflecteerd en welke connectoren op elkaar mogen worden aangesloten.

| Eigenschap | LC-connector | SC-connector |
|---|---|---|
| Formaat | Klein (`1,25 mm` ferrule), hoge poortdichtheid | Groter (`2,5 mm` ferrule), robuust |
| Vergrendeling | Kliklipje (vergelijkbaar met RJ45) | Push-pull (indrukken en trekken) |
| Typische toepassing | SFP/SFP+/QSFP-transceivers op switches | Patchpanelen, FTTH-aansluitingen, oudere switches |
| Duplex-uitvoering | LC-duplex met clip (Tx/Rx gepaard) | SC-duplex met clip |

Let altijd op de kleurcode van de connectorbehuizing en de kabelmantel:

- **Blauw (`UPC` - Ultra Physical Contact)**: recht afgeslepen single-mode connector (`OS2`, gele mantel).
- **Groen (`APC` - Angled Physical Contact)**: onder een hoek van `8°` afgeslepen single-mode connector voor minimale terugreflectie (vaak bij provider-uplinks en FTTH).
- **Aqua of violet (`OM3`/`OM4`) / beige (`OM2`)**: multi-mode kabels en connectoren met `50 µm` of `62,5 µm` kern.

Sluit nooit een groene `APC`-connector direct aan op een blauwe `UPC`-koppeling. Door de hoek van `8°` ontstaat een luchtspleet met extreme demping en blijvende beschadiging van de ferrule.

## Veilig inspecteren en reinigen

Kijk nooit met het blote oog in een actieve glasvezel of transceiver; single-mode lasers zenden onzichtbaar infrarood licht uit (`1310 nm` of `1550 nm`) dat oogletsel kan veroorzaken. Gebruik altijd een digitale glasvezelinspectiemicroscoop of controleer vooraf of de poort is uitgeschakeld.

```text safe
Werkwijze reinigen glasvezelconnector (droog-eerst principe)
1. Verwijder de stofkap pas direct voor inspectie of aansluiten.
2. Controleer het uiteinde met een fiberscope (indien aanwezig).
3. Reinig de connector met een one-click cleaner (1,25 mm voor LC, 2,5 mm voor SC)
   of een pluisvrije reinigingscassette met een enkele stevige beweging.
4. Reinig ook de koppelbus (adapter) in het patchpaneel met de one-click cleaner.
5. Inspecteer opnieuw; herhaal met een druppel 99% IPA alleen bij hardnekkig vet
   en droog direct na met een droge pluisvrije doek.
6. Plaats ongebruikte stofkappen terug en klik de connector zonder kracht in de SFP.
```

## Optische demping en vermogensbudget

Demping (`attenuation`) is het signaalverlies over de verbinding, uitgedrukt in decibel (`dB`). Het optische zend- en ontvangstvermogen van een SFP-module wordt uitgedrukt in `dBm`. Elke koppeling, las en meter vezel verbruikt een deel van het vermogensbudget:

- **Glasvezel zelf**: ca. `0,35 dB/km` bij `1310 nm` (single-mode) en `3,0 dB/km` bij `850 nm` (multi-mode).
- **Connectorkoppeling**: richtwaarde maximaal `0,3` tot `0,5 dB` per schoon koppelpunt.
- **Fusielas (splice)**: richtwaarde maximaal `0,1 dB`.

Op beheerde switches controleer je het werkelijke signaal met DOM/DDM (`Digital Optical Monitoring`):

```bash safe
# Voorbeeld: optische waarden uitlezen op een Linux-router/switch met ethtool
ethtool -m eth0
```

## Voorbeeld

Uitvoer van een DOM-uitlezing op een `10GBASE-LR` SFP+-transceiver na het reinigen van een vervuilde LC-patchkabel:

```text output
Port       Temp     Voltage  Tx Power    Rx Power    Status
Te1/1/1    36.4 C   3.28 V   -2.1 dBm    -18.9 dBm   LOW-RX-WARN (voor reinigen)
Te1/1/1    36.5 C   3.28 V   -2.1 dBm    -4.8 dBm    OK (na reinigen LC + adapter)

Berekende linkdemping na reinigen: (-2.1) - (-4.8) = 2.7 dB (binnen budget van 10 dB)
```

## Veelvoorkomende fouten

- **Op de connector blazen of met vingers aanraken**: speeksel en huidvet laten een moeilijk verwijderbare film achter op de glaskern.
- **Nieuwe patchkabels niet reinigen**: ook fabriekskabels bevatten vaak stofdeeltjes uit de verpakking of stofkap.
- **Tx en Rx omgedraaid**: de transceiver zendt licht uit op `Tx` maar ontvangt niets op `Rx`; de link komt niet op (`down/down`) ondanks een schone kabel.
- **Single-mode en multi-mode mengen**: een gele `OS2`-patchkabel op een `850 nm` multi-mode SFP veroorzaakt instabiele links of direct signaalverlies.
- **Te krappe buigradius**: glasvezel strak vasttrekken met tie-wraps veroorzaakt macrobending-demping of kabelbreuk.

## Controle achteraf

- Controleer of de linkstatus op beide switches `up/up` is met de verwachte snelheid (`1G` of `10G`).
- Lees Tx- en Rx-power uit via DOM/DDM en verifieer dat Rx-power ruim boven de gevoeligheidsgrens (en onder de overbelastinggrens) ligt.
- Controleer de poorttellers gedurende enkele minuten op `CRC`-fouten, `input errors` en `link flaps`.
- Zorg dat ongebruikte SFP-poorten en patchpaneeladapters zijn voorzien van schone stofkappen.
---
id: netwerk-patchkast-inrichting-kabelmanagement-labeling
title: Patchkast inrichten, kabelmanagement en labeling
category: netwerken
subcategory: Fysieke laag
description: Richtlijnen voor een overzichtelijke 19-inch patchkast, veilige kabelgeleiding, koeling en consistente TIA-606-labeling.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Patchkast, Bekabeling]
tags: [patchkast, rack, 19-inch, kabelmanagement, labeling, patchpaneel, he, rackunit, koeling, tia-606]
wp: [B1-K2-W1, B1-K2-W2]
related: [poe-bekabeling-utp-glasvezel, netwerkdocumentatie-kabelplan, netwerk-glasvezel-connectoren-lc-sc-reinigen-demping]
status: general
errorcodes: []
source: TIA/EIA bekabelingsstandaarden en IETF RFC-documentatie | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een 19-inch patchkast zo indelen, bekabelen en labelen dat storingen binnen enkele minuten te traceren zijn, apparatuur voldoende koeling krijgt en uitbreiding zonder kabelspaghetti mogelijk blijft.

## Opbouw en indeling van een 19-inch kast

De hoogte in een patchkast wordt gemeten in rack-units (`U` of `HE`, waarbij `1U = 44,45 mm`). Een logische verticale opbouw voorkomt lange kruisende patchkabels en houdt het zwaartepunt laag.

| Zone in de kast | Aanbevolen apparatuur | Reden |
|---|---|---|
| Bovenin | Kabelinvoer, glasvezellade, kern-patchpanelen | Vaste gebouwbekabeling komt meestal van boven binnen |
| Midden | Afwisselend patchpaneel (`1U`) en switch (`1U`) | Korte patchkabels (`0,15` tot `0,5 m`) zonder kabelbrij |
| Tussenlagen | Horizontale kabelgoten (`1U`) en blindplaten | Nette geleiding en behoud van voor-naar-achter luchtstroom |
| Onderin | Routers, servers, NAS en UPS (noodstroom) | Zwaarste componenten onderaan voor stabiliteit |
| Zijkant/achter | Verticale PDU-stekkerblokken en kabelgoten | Gescheiden geleiding van stroom (links) en data (rechts) |

## Kabelmanagement en fysieke bescherming

Goed kabelmanagement verlengt de levensduur van kabels en voorkomt poortschade door trekbelasting:

- **Gebruik klittenband (Velcro)** in plaats van strak aangetrokken plastic tie-wraps; tie-wraps vervormen de twist in UTP-kabels en beschadigen glasvezel.
- **Respecteer de minimale buigradius**: minimaal `4x` de kabeldiameter voor UTP en minimaal `10x` tot `20x` voor glasvezel onder spanning.
- **Scheid voeding en datakabels**: voer 230V-voedingskabels bij voorkeur aan de ene achterstijl en netwerkkabels aan de andere zijde om elektromagnetische interferentie en verwarring te beperken.
- **Gebruik kleurcodering**: leg per organisatie een vaste kleurlijst vast (bijvoorbeeld blauw = werkplekken, geel = Wi-Fi AP's, rood = uplinks/WAN, groen = servers/management).
- **Sluit open ruimtes af met blindplaten**: voorkomt dat warme uitlaatlucht van achteren terug naar de koele voorzijde circuleert.

## Consistente labeling

Label elke vaste kabel, elk patchpaneel, elke switch en elke kritische patchkabel aan **beide uiteinden**. Een korte, eenduidige code op basis van TIA-606 maakt een patchlijst direct leesbaar:

```text safe
Labelformaat: <Ruimte>-<Kast>-<Paneel>-<Poort>
Voorbeeld vaste bekabeling:  SER1-R01-PP02-P14  (Serverruimte 1, Rack 1, Patchpaneel 2, Poort 14)
Voorbeeld werkplekdoos:      K2.04-W02          (Kamer 2.04, Wandcontactdoos 2)
Voorbeeld uplink-patchkabel: R01-SW01-G1/0/48 <-> R01-CORE01-Te1/0/2
```

Check bij het inrichten deze standaardstappen:

```text safe
Checklist oplevering patchkast
[ ] Kast geaard en waterpas geplaatst; slot werkt
[ ] Zware UPS onderin en aangesloten op juiste wandgroep
[ ] Korte patchkabels op lengte (geen overlengte opgerold voor ventilatoren)
[ ] Alle patchpanelen, switches en kritische uplinks tweezijdig gelabeld
[ ] Stroom- en datakabels gescheiden gebundeld met klittenband
[ ] Actuele patchlijst geprint in de kast en digitaal opgeslagen
```

## Voorbeeld

Overzicht van een rack-indeling en bijbehorende patchlijst voor een `12U` afdelingskast (`R02`):

```text output
U12: Glasvezel-patchpaneel (FPP01)  -- Uplink naar SER1-R01
U11: Kabelgeleider 1U (KGL01)
U10: Patchpaneel 24p Cat6A (PP01)   -- Werkplekken K1.01 t/m K1.12
U09: Access Switch 48p PoE (SW01)   -- Korte patchkabels (0,25 m) naar PP01 & PP02
U08: Patchpaneel 24p Cat6A (PP02)   -- Wi-Fi AP's en printers
U07: Blindplaat 1U                  -- Luchtstroomscheiding
U02: UPS 1500VA (UPS01)             -- Voedt SW01 via PDU-A

Patchlijst fragment:
PP01-P01 -> SW01-Gi1/0/1  | Blauw | VLAN 10 (Werkplek K1.01-W01)
PP02-P05 -> SW01-Gi1/0/29 | Geel  | VLAN 30 (Access Point AP-1E-02, PoE+)
FPP01-P1 -> SW01-Te1/1/1  | Geel  | Trunk   (Uplink naar CORE01-Te1/0/4)
```

## Veelvoorkomende fouten

- **Te lange patchkabels gebruiken**: `3 meter` kabel voor een afstand van `20 cm` verstopt de kast en blokkeert luchtstromen en status-LED's.
- **Alleen op de kabel labelen zonder documentatie**: losse labels zonder centrale patchlijst maken wijzigingen op afstand onmogelijk.
- **Switches en UPS zonder kooimoeren of met slechts twee schroeven monteren**: apparatuur kan scheef zakken en railgaten verbuigen.
- **Apparatuur achterstevoren monteren zonder op de luchtstroom te letten**: warme uitlaatlucht blaast direct in de inlaat van de bovenliggende switch.

## Controle achteraf

- Controleer of elke poort van de kast vrij toegankelijk is zonder andere kabels weg te trekken.
- Test steekproefsgewijs een aantal poorten met een kabeltester of switch-CLI (`show lldp neighbors`) en vergelijk de uitkomst met het label en de patchlijst.
- Controleer de temperatuur in de kast en luister of ventilatoren niet geblokkeerd raken door kabelbundels.
- Maak een overzichtsfoto van de voor- en achterzijde voor de beheerdocumentatie.
---
id: netwerk-wan-failover-4g-5g-backup-routing
title: WAN-failover met 4G/5G-backup en routing
category: netwerken
subcategory: WAN en routing
description: Hoe je een primaire internetverbinding automatisch laat overschakelen naar een 4G/5G-backupverbinding met health checks en routing.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, WAN, Routing]
tags: [wan, failover, 4g, 5g, lte, backup, routing, floating-static-route, health-check, cgnat, sla, high-availability]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [netwerkmonitoring-zabbix-prtg-pingsweep, netwerk-patchkast-inrichting-kabelmanagement-labeling, netwerk-sflow-netflow-ipfix-verschil-toepassing]
status: general
errorcodes: []
source: TIA/EIA bekabelingsstandaarden en IETF RFC-documentatie | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe automatische WAN-failover naar een mobiele `4G`/`5G`-verbinding werkt, hoe een router een storing betrouwbaar detecteert en welke routing- en beveiligingsaspecten belangrijk zijn tijdens een omschakeling.

## Active/Passive failover versus Load-balancing

Een bedrijfslocatie heeft vaak een snelle vaste hoofdlijn (glasvezel of kabel op `WAN1`) en een mobiele router of LTE/5G-modem op `WAN2`. Omdat mobiele abonnementen vaak datalimieten en hogere latency hebben, wordt meestal gekozen voor **Active/Passive failover**: `WAN2` verwerkt alleen verkeer wanneer `WAN1` uitvalt.

| Kenmerk | Active/Passive failover | Active/Active load-balancing |
|---|---|---|
| Gebruik van `WAN2` (4G/5G) | Alleen bij storing op `WAN1` | Continu mee in gebruik |
| Dataverbruik op SIM-kaart | Zeer laag (alleen probes) | Hoog risico op overschrijding bundel |
| Sessiestabiliteit | Eenvoudig (een uitgaand IP tegelijk) | Complexer (policy-based routing nodig) |
| Typische toepassing | Kantoren, winkels, pin- en VoIP-backup | Locaties met twee vaste lijnen |

## Storingsdetectie met health checks (SLA-probes)

Alleen controleren of de fysieke Ethernet-poort van `WAN1` nog `up` is, is onvoldoende. Als de glasvezel buiten het pand breekt of de ISP een routingstoring heeft, blijft de link tussen router en modem namelijk gewoon `up`. Daarom gebruikt de router actieve **health checks**:

- Stuur periodiek probes (ICMP ping, DNS-query of HTTP-check) via `WAN1` naar **minimaal twee onafhankelijke externe doelen** (bijvoorbeeld `1.1.1.1` en `9.9.9.9`).
- Schakel pas over als beide doelen bijvoorbeeld `3` keer achter elkaar niet reageren (voorkomt onnodige failover bij een losse pakketverliespiek).
- Stel een **hold-down / failback-timer** in (bijvoorbeeld `60` tot `120` seconden stabiele probes) voordat verkeer terugschakelt naar `WAN1`, zodat een klapperende lijn niet continu sessies verbreekt (`flapping`).

## Routingmechanisme: floating static route

Op routingniveau werkt failover vaak met twee default routes (`0.0.0.0/0`) met een verschillende **Administrative Distance (AD)** of **metric**:

```text safe
Primair pad (WAN1 - Glasvezel):
  0.0.0.0/0 via 203.0.113.1  distance 10  track sla-wan1

Backup pad (WAN2 - 4G/5G modem in bridge/IP-passthrough):
  0.0.0.0/0 via 192.168.50.1 distance 200

Werking:
- Zolang sla-wan1 = UP, wint distance 10 en gaat al het verkeer via WAN1.
- Zodra sla-wan1 = DOWN, wordt de primaire route uit de routingtabel verwijderd
  en wordt de backup-route (distance 200) direct actief.
```

## Praktische aandachtspunten bij 4G/5G-backup

- **CGNAT en inkomende verbindingen**: consumenten-SIM's krijgen meestal een privé-IP achter Carrier-Grade NAT (`100.64.0.0/10`). Inkomende port-forwarding en klassieke site-to-site VPN-initiatie van buitenaf werken dan niet; gebruik een zakelijke SIM met publiek IP of laat de locatie zelf een uitgaande VPN-tunnel opbouwen.
- **Verkeersbeperking tijdens failover**: blokkeer met firewallregels of QoS zwaar niet-kritisch verkeer over `WAN2` (zoals cloud-backups, Windows Updates en gast-Wi-Fi) zodat kassa's, VoIP en ERP bereikbaar blijven.
- **Antenneplaatsing**: plaats het 4G/5G-modem niet diep in een metalen patchkast in de kelder; gebruik een externe antenne of een PoE-modem nabij een raam.

## Voorbeeld

Log- en routingoverzicht van een router tijdens een gesimuleerde WAN1-uitval en herstel:

```text output
10:14:02 [SLA] wan1-probe target 1.1.1.1 timeout (3/3), target 9.9.9.9 timeout (3/3)
10:14:02 [ROUTE] Withdraw 0.0.0.0/0 via 203.0.113.1 (wan1, distance 10)
10:14:02 [ROUTE] Activate 0.0.0.0/0 via 192.168.50.1 (wan2-5g, distance 200)
10:14:03 [FW] Policy 'Block-Guest-On-WAN2' matched; VoIP and POS traffic routed via wan2-5g
10:14:05 [ALERT] SNMP trap / e-mail verzonden: Failover naar 5G-backup actief

10:21:40 [SLA] wan1-probe hersteld (60s stabiel)
10:21:40 [ROUTE] Restore 0.0.0.0/0 via 203.0.113.1 (wan1, distance 10)
```

## Veelvoorkomende fouten

- **Alleen pingen naar de lokale modem-gateway**: als het modem nog reageert maar de internetlijn eruit ligt, triggert de failover nooit.
- **Vergeten NAT-regels voor `WAN2` aan te maken**: verkeer wordt wel gerouteerd naar het 4G-modem, maar zonder masquerade/SNAT-regel komt er geen antwoord terug.
- **Verlopen prepaid- of ongeteste SIM-kaart**: tijdens een echte storing blijkt de SIM geblokkeerd door inactiviteit of staat de PIN-code nog aan.
- **Bestaande firewall-sessies blijven hangen**: na failback naar `WAN1` blijven UDP-sessies (zoals VoIP-registraties) soms aan `WAN2` plakken als de state-table niet selectief wordt geleegd.

## Controle achteraf

- Voer een geplande failover-test uit door de uplink achter het `WAN1`-modem los te koppelen (niet alleen de routerpoort).
- Verifieer met een externe IP-check of `traceroute` dat verkeer daadwerkelijk over de mobiele provider loopt en dat kritische diensten (pin, VoIP, VPN) blijven werken.
- Controleer of de monitoring een melding geeft bij omschakelen naar `WAN2`, zodat de storing op `WAN1` niet onopgemerkt blijft.
- Sluit `WAN1` weer aan en controleer of failback pas na de ingestelde wachttijd netjes plaatsvindt.
---
id: netwerk-dns-split-horizon-views-werking
title: Split-horizon DNS (DNS-views): werking en inrichting
category: netwerken
subcategory: DNS
description: Uitleg van split-horizon DNS waarbij interne en externe gebruikers verschillende IP-adressen ontvangen voor dezelfde domeinnaam.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, DNS]
tags: [dns, split-horizon, split-brain, views, bind, intern, extern, rfc1918, nat-hairpinning, zonebeheer]
wp: [B1-K2-W1, B1-K2-W2]
related: [dns-resolving-proces, netwerk-wan-failover-4g-5g-backup-routing, netwerkdocumentatie-kabelplan]
status: general
errorcodes: []
source: TIA/EIA bekabelingsstandaarden en IETF RFC-documentatie | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom organisaties split-horizon DNS (ook wel *split-brain DNS* of *DNS-views*) inzetten, hoe dezelfde domeinnaam intern en extern anders wordt opgelost en hoe je beheerfouten tussen beide zones voorkomt.

## Wat is split-horizon DNS?

Bij split-horizon DNS geeft een DNS-infrastructuur een **ander antwoord terug afhankelijk van het bron-IP-adres van de aanvrager**. Een medewerker op kantoor (of via bedrijfs-VPN) die `portal.voorbeeld.nl` opvraagt, krijgt direct het interne RFC 1918-adres (`10.20.10.50`). Een thuiswerker op internet die exact dezelfde naam opvraagt, krijgt het publieke IP-adres van de firewall of reverse proxy (`198.51.100.25`).

| Aspect | Interne view / interne DNS | Externe view / publieke DNS |
|---|---|---|
| Doelgroep | LAN, VLAN's en VPN-clients | Publiek internet |
| Antwoord voor `portal.voorbeeld.nl` | `10.20.10.50` (privé-IP) | `198.51.100.25` (publiek IP) |
| Interne hosts (`dc01`, `nas02`) | Wel opgenomen in zone | Niet gepubliceerd (beveiliging) |
| Beheeromgeving | Vaak AD DNS, BIND of Unbound | Externe DNS-hoster of DMZ-DNS |

## Voordelen van split-horizon DNS

- **Geen NAT-hairpinning (NAT-loopback)**: intern verkeer hoeft niet eerst naar het publieke IP van de firewall om vervolgens weer naar binnen te worden ge-NAT. Dat bespaart firewallbelasting en houdt interne bron-IP's zichtbaar in serverlogs.
- **Betere afscherming**: interne hostnamen zoals `fileserver.voorbeeld.nl` of `backup01.voorbeeld.nl` lekken niet naar publieke DNS-servers.
- **Consistente TLS-certificaten**: gebruikers gebruiken overal dezelfde FQDN (`https://portal.voorbeeld.nl`), waardoor een enkel geldig TLS-certificaat zowel intern als extern zonder waarschuwingen werkt.

## Twee veelgebruikte implementatievormen

1. **Gescheiden DNS-servers (meest gebruikelijk in MKB)**: een interne DNS-server (bijvoorbeeld Windows Server AD DNS) beheert een interne kopie van `voorbeeld.nl`, terwijl een externe registrar of cloud-DNS de publieke zone host.
2. **DNS-views op een server (bijvoorbeeld BIND9)**: een enkele DNS-server kiest op basis van ACL's (`match-clients`) welk zonebestand wordt gelezen.

```text safe
# Conceptueel voorbeeld van BIND9 views
acl "intern-netwerk" { 10.20.0.0/16; 192.168.100.0/24; };

view "intern" {
    match-clients { "intern-netwerk"; };
    zone "voorbeeld.nl" {
        type primary;
        file "/etc/bind/zones/db.voorbeeld.nl.intern";
    };
};

view "extern" {
    match-clients { any; };
    recursion no;
    zone "voorbeeld.nl" {
        type primary;
        file "/etc/bind/zones/db.voorbeeld.nl.extern";
    };
};
```

## Voorbeeld

Test met `dig` of `nslookup` vanuit het interne netwerk versus een publieke resolver (`1.1.1.1`):

```text output
# Vanaf een werkplek op het interne netwerk (via interne DNS 10.20.1.10):
$ dig +short @10.20.1.10 portal.voorbeeld.nl
10.20.10.50

$ dig +short @10.20.1.10 fileserver.voorbeeld.nl
10.20.20.15

# Vanaf internet (via publieke DNS 1.1.1.1):
$ dig +short @1.1.1.1 portal.voorbeeld.nl
198.51.100.25

$ dig +short @1.1.1.1 fileserver.voorbeeld.nl
(geen antwoord / NXDOMAIN)
```

## Veelvoorkomende fouten

- **Publieke records vergeten in de interne zone**: als de interne DNS gezaghebbend (*authoritative*) is voor `voorbeeld.nl`, maar een nieuw publiek record zoals `www.voorbeeld.nl` of `webshop.voorbeeld.nl` ontbreekt in de interne zone, krijgen medewerkers op kantoor `NXDOMAIN` terwijl de website buiten het pand wel werkt.
- **Gebruik van hetzelfde domein voor AD en website zonder voorzorg**: als het interne Active Directory-domein gelijk is aan het publieke hoofddomein (`voorbeeld.nl`), verwijst de apex-naam vaak naar de domain controllers in plaats van de externe webserver.
- **DNS-caching na VPN-verbinding**: laptops onthouden soms het publieke IP na het aanzetten van VPN totdat de TTL verloopt of de lokale DNS-cache wordt geleegd (`ipconfig /flushdns`).
- **DNSSEC-conflicten**: een ongesigneerde interne zone voor een extern DNSSEC-gesigneerd domein veroorzaakt validatiefouten als clients tegen een verkeerde resolver vragen.

## Controle achteraf

- Test alle belangrijke namen (`www`, `portal`, `mail`, `autodiscover` en interne servers) zowel tegen de interne DNS-server als tegen een externe publieke resolver.
- Verifieer dat externe queries geen interne RFC 1918-adressen of interne servernamen teruggeven.
- Controleer op de webserver/reverse proxy of het TLS-certificaat via zowel het interne als externe pad foutloos valideert.
- Documenteer in het beheerproces dat wijzigingen aan publieke subdomeinen (indien nodig) ook in de interne zone worden bijgewerkt.
---
id: netwerk-sflow-netflow-ipfix-verschil-toepassing
title: sFlow, NetFlow en IPFIX: verschillen en toepassing
category: netwerken
subcategory: Monitoring
description: Vergelijking van sFlow, NetFlow en IPFIX voor netwerkverkeeranalyse, capaciteitsplanning en incidentonderzoek.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Monitoring, Flow-analyse]
tags: [sflow, netflow, ipfix, flow, telemetrie, monitoring, snmp, collector, rfc7011, capaciteitsplanning, traffic-analysis]
wp: [B1-K2-W2, P2-K1-W1]
related: [snmp-concept, netwerkmonitoring-zabbix-prtg-pingsweep, netwerk-wan-failover-4g-5g-backup-routing]
status: general
errorcodes: []
source: TIA/EIA bekabelingsstandaarden en IETF RFC-documentatie | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het verschil kennen tussen `SNMP`-tellermetingen en flow-protocollen (`sFlow`, `NetFlow` en `IPFIX`), zodat je voor een netwerk het juiste protocol kiest om knelpunten, top-talkers en afwijkend verkeer in kaart te brengen.

## Waarom flows naast SNMP?

Met `SNMP` zie je *hoeveel* verkeer er over een interface gaat (bijvoorbeeld `950 Mbps` op de WAN-poort), maar niet *wat* die bandbreedte verbruikt. Flow-protocollen vullen dit aan door samenvattingen of steekproeven van verkeersstromen naar een centrale **flow-collector** te sturen. Zo zie je direct welke bron-IP's, doel-IP's, poorten en protocollen het netwerk belasten.

## Vergelijking van sFlow, NetFlow en IPFIX

| Kenmerk | NetFlow (v5 / v9) | IPFIX | sFlow |
|---|---|---|---|
| Standaardisatie | Oorspronkelijk Cisco (v9 in RFC 3954) | Open IETF-standaard (RFC 7011) | Open standaard (RFC 3176 / sFlow.org) |
| Meetmethode | Stateful flow-cache (1:1 of sampled) | Stateful flow-cache met flexibele templates | Stateless pakketsampling (bijv. `1 op 512`) + interface-counters |
| Netwerklagen | Vooral Layer 3/4 (v9 uitbreidbaar) | Layer 2 t/m 7 (via variabele velden) | Layer 2 t/m 7 (stuurt eerste bytes van gesamplede frames) |
| Belasting op apparaat | Hoger (houdt flow-tabel bij in RAM/CPU) | Hoger (vergelijkbaar met NetFlow v9) | Zeer laag (vaak direct in switch-ASIC) |
| Standaard UDP-poort | `2055` (of `9995`/`9996`) | `4739` (UDP, TCP of SCTP) | `6343` |
| Sterkste toepassing | Exacte sessielogging en security-onderzoek | Leveranciersonafhankelijke enterprise-omgevingen | Hoge-snelheid switching (`10G`/`40G`/`100G`) en top-talkers |

## Architectuur van flow-monitoring

Elke flow-oplossing bestaat uit drie vaste onderdelen:

1. **Flow Exporter**: de router, firewall of switch die flows verzamelt of pakketten samplet en periodiek verstuurt.
2. **Flow Collector**: de server (bijvoorbeeld `nfdump`, `ElastiFlow`, `PRTG` of `ntopng`) die de UDP-pakketten ontvangt en opslaat.
3. **Analyzer / Dashboard**: de webinterface waarmee beheerders filteren op top-talkers, VLAN's, applicaties of plotselinge pieken (zoals een DDoS-aanval of mislukte back-up).

```text safe
Keuzehulp in de praktijk
- Gebruik IPFIX (of NetFlow v9) op routers en firewalls als je elk kortstondig
  verbindingsverzoek wilt zien (bijv. voor security, portscans en auditing).
- Gebruik sFlow op drukke core- en access-switches met hoge poortsnelheden
  om zonder CPU-piek direct inzicht te krijgen in grote verbruikers en Layer 2-verkeer.
- Let op de active timeout (bijv. 60 seconden) bij NetFlow/IPFIX: zonder korte
  timeout worden langlopende downloads pas zichtbaar nadat de sessie stopt.
```

## Voorbeeld

Samenvatting van een flow-analyse op een collector (bijvoorbeeld `nfdump`) tijdens een onverklaarde uitgaande WAN-piek:

```text output
Top 3 flows (laatste 5 minuten, interface WAN1, IPFIX UDP/4739):
Src IP           Dst IP           Proto  Dst Port  Packets   Bytes      Duration
10.20.30.42      198.51.100.88    TCP    443       184210    261.4 MB   298s
10.20.10.14      203.0.113.55     UDP    4500      42900     48.2 MB    300s
10.20.40.9       192.0.2.12       TCP    22        8912      1.1 MB     18s

Conclusie:
- 10.20.30.42 (backup-server) synchroniseert overdag naar cloudopslag (HTTPS/443).
- 10.20.40.9 vertoont veel korte SSH-pogingen richting extern IP (nader onderzoeken).
```

## Veelvoorkomende fouten

- **Verkeerde sampling rate bij sFlow kiezen**: een te grove sampling (`1 op 10000` op een rustige 100 Mbps-lijn) mist kleine maar belangrijke pieken; een te fijne sampling (`1 op 10` op een 10G-poort) overbelast de collector.
- **Active timeout te hoog laten staan bij NetFlow/IPFIX**: de standaardwaarde van `30 minuten` op sommige routers veroorzaakt kunstmatige zaagtandpieken in grafieken.
- **Zowel ingress als egress op alle interfaces aanzetten zonder deduplicatie**: hetzelfde verkeer wordt dubbel geteld in rapportages.
- **Firewall blokkeert flow-poort of verkeerde source-interface**: de exporter verzendt wel flows, maar de collector ontvangt niets of wijst pakketten af omdat ze vanaf een onbekend interface-IP binnenkomen.

## Controle achteraf

- Controleer op de exporter of het aantal verzonden flow-pakketten oploopt (bijvoorbeeld via `show flow exporter statistics` of de switch-GUI).
- Verifieer op de collector dat de verwachte UDP-poort (`2055`, `4739` of `6343`) daadwerkelijk pakketten ontvangt en geen template-fouten meldt.
- Vergelijk de totale bandbreedte in de flow-analyzer met de SNMP-interfacegrafiek; bij `NetFlow`/`IPFIX` (1:1) moeten beide vrijwel overeenkomen.
- Controleer of de klokken van exporter en collector via `NTP` gesynchroniseerd zijn, zodat tijdstempels bij incidentonderzoek exact aansluiten.
